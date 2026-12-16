import { prisma } from '../../config/prisma.js'
import { Prisma, type User, type UserRole } from '../../generated/prisma/client.js'
import { AppError } from '../../utils/app-error.js'
import { recordSecurityEvent } from '../../utils/audit-logger.js'

export interface UpsertUserData {
  supabaseUserId: string
  email: string
  fullName?: string
  phone?: string | null
  role?: UserRole
  emailVerified?: boolean
}

export interface UpdateUserProfileData {
  fullName?: string
  phone?: string | null
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export class UserRepository {
  async findBySupabaseId(supabaseUserId: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { supabaseUserId },
    })
  }

  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
    })
  }

  async findByEmail(email: string): Promise<User | null> {
    const normalized = normalizeEmail(email)
    if (!normalized) {
      return null
    }
    return prisma.user.findFirst({
      where: {
        email: {
          equals: normalized,
          mode: 'insensitive',
        },
      },
    })
  }

  private async reconcileExistingByEmail(
    existingByEmail: User,
    data: UpsertUserData,
    normalizedEmail: string,
    profileUpdateFields: UpdateUserProfileData,
  ): Promise<User> {
    if (!data.emailVerified) {
      throw new AppError(
        409,
        'CONFLICT',
        'Email sudah terdaftar. Verifikasi email Anda terlebih dahulu sebelum masuk.',
      )
    }

    // Pertahankan status nonaktif tanpa mengubah supabaseUserId agar kill-switch
    // di UserService langsung menolak sesi ini dengan 403 FORBIDDEN.
    if (!existingByEmail.isActive) {
      return existingByEmail
    }

    const previousSupabaseUserId = existingByEmail.supabaseUserId
    const reconciled = await prisma.user.update({
      where: { id: existingByEmail.id },
      data: {
        supabaseUserId: data.supabaseUserId,
        email: normalizedEmail,
        ...profileUpdateFields,
        // Role & isActive tidak diubah: kolom di tabel `users` tetap menjadi sumber otoritatif.
      },
    })

    recordSecurityEvent({
      action: 'USER_SUPABASE_ID_RECONCILED',
      entityType: 'User',
      entityId: reconciled.id,
      actorSupabaseId: data.supabaseUserId,
      metadata: {
        previousSupabaseUserIdPrefix: previousSupabaseUserId.slice(0, 12),
      },
    })

    return reconciled
  }

  async upsertFromSupabase(data: UpsertUserData): Promise<User> {
    const normalizedEmail = normalizeEmail(data.email)
    const fallbackName = data.fullName?.trim() || normalizedEmail.split('@')[0] || 'User'
    const profileUpdateFields: UpdateUserProfileData = {
      ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
    }

    const existingBySupabaseId = await this.findBySupabaseId(data.supabaseUserId)
    if (existingBySupabaseId) {
      if (
        normalizedEmail &&
        normalizeEmail(existingBySupabaseId.email) !== normalizedEmail
      ) {
        const emailOwner = await this.findByEmail(normalizedEmail)
        if (emailOwner && emailOwner.id !== existingBySupabaseId.id) {
          throw new AppError(409, 'CONFLICT', 'Email sudah digunakan oleh akun lain')
        }
      }

      return prisma.user.update({
        where: { id: existingBySupabaseId.id },
        data: {
          ...(normalizedEmail ? { email: normalizedEmail } : {}),
          ...profileUpdateFields,
          // Role tidak ikut diperbarui: kolom `users.role` di database adalah
          // sumber otoritatif, sehingga sinkronisasi tidak boleh menurunkan
          // ADMIN menjadi CUSTOMER hanya karena app_metadata belum memuat role.
        },
      })
    }

    if (normalizedEmail) {
      const existingByEmail = await this.findByEmail(normalizedEmail)
      if (existingByEmail) {
        return this.reconcileExistingByEmail(
          existingByEmail,
          data,
          normalizedEmail,
          profileUpdateFields,
        )
      }
    }

    try {
      return await prisma.user.create({
        data: {
          supabaseUserId: data.supabaseUserId,
          email: normalizedEmail,
          fullName: fallbackName,
          phone: data.phone ?? null,
          role: data.role ?? 'CUSTOMER',
        },
      })
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        // Tangani race condition saat dua request /auth/sync masuk secara bersamaan
        const racedBySupabaseId = await this.findBySupabaseId(data.supabaseUserId)
        if (racedBySupabaseId) {
          return prisma.user.update({
            where: { id: racedBySupabaseId.id },
            data: {
              ...(normalizedEmail ? { email: normalizedEmail } : {}),
              ...profileUpdateFields,
            },
          })
        }

        if (normalizedEmail) {
          const racedByEmail = await this.findByEmail(normalizedEmail)
          if (racedByEmail) {
            return this.reconcileExistingByEmail(
              racedByEmail,
              data,
              normalizedEmail,
              profileUpdateFields,
            )
          }
        }
      }

      throw err
    }
  }

  async updateProfile(id: string, data: UpdateUserProfileData): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
      },
    })
  }
}

export const userRepository = new UserRepository()
