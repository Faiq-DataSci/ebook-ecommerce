import { prisma } from '../../../config/prisma.js'
import { AppError } from '../../../utils/app-error.js'
import type {
  CreateAuthorInput,
  GetAdminAuthorsQuery,
  UpdateAuthorInput,
} from '../admin.schema.js'

const authorInclude = {
  _count: {
    select: {
      ebooks: true,
    },
  },
} as const

export async function findAdminAuthorRecords(query: GetAdminAuthorsQuery) {
  const skip = (query.page - 1) * query.limit
  const where: Record<string, unknown> = {}

  if (query.status === 'AKTIF') {
    where.isActive = true
  } else if (query.status === 'NONAKTIF') {
    where.isActive = false
  }

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
      { affiliation: { contains: query.search, mode: 'insensitive' } },
    ]
  }

  const orderBy =
    query.sortBy === 'ebookCount'
      ? { ebooks: { _count: query.sortOrder } }
      : { [query.sortBy]: query.sortOrder }

  const [items, total] = await Promise.all([
    prisma.author.findMany({
      where,
      include: authorInclude,
      orderBy,
      skip,
      take: query.limit,
    }),
    prisma.author.count({ where }),
  ])

  return {
    items,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  }
}

export async function createAdminAuthorRecord(data: CreateAuthorInput) {
  const normalizedEmail = data.email ? data.email.trim().toLowerCase() : null

  const duplicateChecks: Array<Record<string, unknown>> = [
    { name: { equals: data.name, mode: 'insensitive' } },
  ]
  if (normalizedEmail) {
    duplicateChecks.push({ email: { equals: normalizedEmail, mode: 'insensitive' } })
  }

  const existing = await prisma.author.findFirst({
    where: { OR: duplicateChecks },
  })

  if (existing) {
    throw new AppError(
      409,
      'CONFLICT',
      'Nama atau email penulis sudah terdaftar di direktori',
    )
  }

  return prisma.author.create({
    data: {
      name: data.name,
      email: normalizedEmail,
      affiliation: data.affiliation,
      bio: data.bio?.trim() ? data.bio.trim() : null,
      isActive: data.isActive ?? true,
    },
    include: authorInclude,
  })
}

export async function updateAdminAuthorRecord(id: string, data: UpdateAuthorInput) {
  const existing = await prisma.author.findUnique({ where: { id } })
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Penulis tidak ditemukan')
  }

  const nextName = data.name ?? existing.name
  const nextEmail =
    data.email !== undefined
      ? data.email
        ? data.email.trim().toLowerCase()
        : null
      : existing.email

  const duplicateChecks: Array<Record<string, unknown>> = [
    { name: { equals: nextName, mode: 'insensitive' } },
  ]
  if (nextEmail) {
    duplicateChecks.push({ email: { equals: nextEmail, mode: 'insensitive' } })
  }

  const duplicate = await prisma.author.findFirst({
    where: {
      id: { not: id },
      OR: duplicateChecks,
    },
  })

  if (duplicate) {
    throw new AppError(
      409,
      'CONFLICT',
      'Nama atau email penulis sudah digunakan oleh penulis lain',
    )
  }

  const nameChanged = data.name !== undefined && data.name !== existing.name

  return prisma.$transaction(async (tx) => {
    const updated = await tx.author.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.email !== undefined && { email: nextEmail }),
        ...(data.affiliation !== undefined && { affiliation: data.affiliation }),
        ...(data.bio !== undefined && {
          bio: data.bio && data.bio.trim() ? data.bio.trim() : null,
        }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
      include: authorInclude,
    })

    if (nameChanged) {
      await tx.ebook.updateMany({
        where: { authorId: id },
        data: { author: nextName },
      })
    }

    return updated
  })
}

export async function toggleAdminAuthorStatusRecord(id: string, isActive: boolean) {
  const existing = await prisma.author.findUnique({ where: { id } })
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Penulis tidak ditemukan')
  }

  return prisma.author.update({
    where: { id },
    data: { isActive },
    include: authorInclude,
  })
}

export async function deleteAdminAuthorRecord(id: string) {
  const existing = await prisma.author.findUnique({ where: { id } })
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Penulis tidak ditemukan')
  }

  const relatedEbooksCount = await prisma.ebook.count({ where: { authorId: id } })
  if (relatedEbooksCount > 0) {
    throw new AppError(
      409,
      'CONFLICT',
      `Penulis tidak dapat dihapus karena masih digunakan oleh ${relatedEbooksCount} e-book`,
    )
  }

  return prisma.author.delete({ where: { id } })
}
