import { afterEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../src/config/prisma.js'
import { Prisma } from '../../src/generated/prisma/client.js'
import { UserRepository } from '../../src/modules/users/user.repository.js'

describe('UserRepository.upsertFromSupabase Unit Tests', () => {
  const repo = new UserRepository()

  const baseUser = {
    id: '00000000-0000-4000-8000-000000000011',
    supabaseUserId: 'old-supa-id-001',
    fullName: 'Pelanggan Lama',
    email: 'pelanggan@example.com',
    phone: '081234567890',
    role: 'CUSTOMER' as const,
    isActive: true,
    createdAt: new Date('2026-11-01T00:00:00.000Z'),
    updatedAt: new Date('2026-11-01T00:00:00.000Z'),
  }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('updates existing user matched by supabaseUserId without altering role', async () => {
    const findUniqueSpy = vi
      .spyOn(prisma.user, 'findUnique')
      .mockResolvedValueOnce(baseUser)
    const updateSpy = vi.spyOn(prisma.user, 'update').mockResolvedValueOnce({
      ...baseUser,
      fullName: 'Nama Diperbarui',
    })
    const createSpy = vi.spyOn(prisma.user, 'create')

    const result = await repo.upsertFromSupabase({
      supabaseUserId: baseUser.supabaseUserId,
      email: 'Pelanggan@Example.com',
      fullName: 'Nama Diperbarui',
      role: 'ADMIN',
      emailVerified: true,
    })

    expect(findUniqueSpy).toHaveBeenCalledWith({
      where: { supabaseUserId: baseUser.supabaseUserId },
    })
    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: baseUser.id },
      data: {
        email: 'pelanggan@example.com',
        fullName: 'Nama Diperbarui',
      },
    })
    expect(createSpy).not.toHaveBeenCalled()
    expect(result.fullName).toBe('Nama Diperbarui')
  })

  it('reconciles supabaseUserId when verified email already exists under a previous Supabase ID', async () => {
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValueOnce(null)
    const findFirstSpy = vi
      .spyOn(prisma.user, 'findFirst')
      .mockResolvedValueOnce(baseUser)
    const updateSpy = vi.spyOn(prisma.user, 'update').mockResolvedValueOnce({
      ...baseUser,
      supabaseUserId: 'new-supa-id-002',
    })
    const createSpy = vi.spyOn(prisma.user, 'create')

    const result = await repo.upsertFromSupabase({
      supabaseUserId: 'new-supa-id-002',
      email: '  Pelanggan@Example.com ',
      role: 'CUSTOMER',
      emailVerified: true,
    })

    expect(findFirstSpy).toHaveBeenCalledWith({
      where: {
        email: {
          equals: 'pelanggan@example.com',
          mode: 'insensitive',
        },
      },
    })
    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: baseUser.id },
      data: {
        supabaseUserId: 'new-supa-id-002',
        email: 'pelanggan@example.com',
      },
    })
    expect(createSpy).not.toHaveBeenCalled()
    expect(result.id).toBe(baseUser.id)
    expect(result.supabaseUserId).toBe('new-supa-id-002')
  })

  it('rejects email reconciliation with 409 CONFLICT when email is not verified', async () => {
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValueOnce(null)
    vi.spyOn(prisma.user, 'findFirst').mockResolvedValueOnce(baseUser)
    const updateSpy = vi.spyOn(prisma.user, 'update')

    await expect(
      repo.upsertFromSupabase({
        supabaseUserId: 'attacker-supa-id',
        email: baseUser.email,
        emailVerified: false,
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'CONFLICT',
    })

    expect(updateSpy).not.toHaveBeenCalled()
  })

  it('returns deactivated user without mutating supabaseUserId so kill-switch blocks login', async () => {
    const inactiveUser = { ...baseUser, isActive: false }
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValueOnce(null)
    vi.spyOn(prisma.user, 'findFirst').mockResolvedValueOnce(inactiveUser)
    const updateSpy = vi.spyOn(prisma.user, 'update')

    const result = await repo.upsertFromSupabase({
      supabaseUserId: 'new-supa-id-002',
      email: inactiveUser.email,
      emailVerified: true,
    })

    expect(result.isActive).toBe(false)
    expect(result.supabaseUserId).toBe(inactiveUser.supabaseUserId)
    expect(updateSpy).not.toHaveBeenCalled()
  })

  it('recovers from concurrent P2002 unique constraint race during user creation', async () => {
    const p2002Error = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed on email',
      {
        code: 'P2002',
        clientVersion: '7.10.1',
      },
    )

    const racedCreatedUser = {
      ...baseUser,
      supabaseUserId: 'concurrent-supa-id',
      email: 'baru@example.com',
    }

    vi.spyOn(prisma.user, 'findUnique')
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(racedCreatedUser)
    vi.spyOn(prisma.user, 'findFirst').mockResolvedValueOnce(null)
    vi.spyOn(prisma.user, 'create').mockRejectedValueOnce(p2002Error)
    const updateSpy = vi
      .spyOn(prisma.user, 'update')
      .mockResolvedValueOnce(racedCreatedUser)

    const result = await repo.upsertFromSupabase({
      supabaseUserId: 'concurrent-supa-id',
      email: 'baru@example.com',
      fullName: 'Pengguna Baru',
      emailVerified: true,
    })

    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: racedCreatedUser.id },
      data: {
        email: 'baru@example.com',
        fullName: 'Pengguna Baru',
      },
    })
    expect(result.supabaseUserId).toBe('concurrent-supa-id')
  })

  it('rejects changing email to an address owned by a different user record', async () => {
    const otherUser = {
      ...baseUser,
      id: '00000000-0000-4000-8000-000000000022',
      supabaseUserId: 'other-supa-id',
      email: 'lain@example.com',
    }

    vi.spyOn(prisma.user, 'findUnique').mockResolvedValueOnce(baseUser)
    vi.spyOn(prisma.user, 'findFirst').mockResolvedValueOnce(otherUser)
    const updateSpy = vi.spyOn(prisma.user, 'update')

    await expect(
      repo.upsertFromSupabase({
        supabaseUserId: baseUser.supabaseUserId,
        email: 'lain@example.com',
        emailVerified: true,
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'CONFLICT',
    })

    expect(updateSpy).not.toHaveBeenCalled()
  })
})
