import crypto from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { env } from '../config/env.js'
import { prisma } from '../config/prisma.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { AppError } from '../utils/app-error.js'
import { recordSecurityEvent } from '../utils/audit-logger.js'
import { authCache } from '../utils/ttl-cache.js'

export type UserRole = 'CUSTOMER' | 'ADMIN'

export interface AuthenticatedUser {
  id: string
  email: string
  role: UserRole
  emailVerified?: boolean
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser
    }
  }
}

/**
 * Verifies the Bearer token against Supabase Auth and attaches the user context.
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError(401, 'UNAUTHENTICATED', 'Token autentikasi diperlukan'))
    return
  }

  const token = authHeader.slice('Bearer '.length).trim()
  if (!token) {
    next(new AppError(401, 'UNAUTHENTICATED', 'Token autentikasi tidak valid'))
    return
  }

  const tokenHash =
    env.NODE_ENV !== 'test'
      ? crypto.createHash('sha256').update(token).digest('hex')
      : ''

  if (env.NODE_ENV !== 'test') {
    const cachedUser = authCache.get(tokenHash)
    if (cachedUser) {
      req.user = cachedUser
      next()
      return
    }
  }

  try {
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase.auth.getUser(token)

    if (error || !data.user) {
      recordSecurityEvent({
        action: 'AUTH_INVALID_TOKEN',
        entityType: 'Auth',
        req,
      })
      next(new AppError(401, 'UNAUTHENTICATED', 'Sesi tidak valid atau kedaluwarsa'))
      return
    }

    const normalizedEmail = (data.user.email ?? '').trim().toLowerCase()
    const emailVerified = Boolean(data.user.email_confirmed_at || data.user.confirmed_at)

    // Kill-switch akun + resolusi role otoritatif dari tabel `users` di database.
    // app_metadata Supabase Auth hanya menjadi fallback untuk akun yang belum
    // tersinkronkan ke database (mis. login pertama sebelum /auth/sync).
    let dbUser: { role: 'ADMIN' | 'CUSTOMER'; isActive: boolean } | null = null
    if (env.NODE_ENV !== 'test') {
      dbUser = await prisma.user.findUnique({
        where: { supabaseUserId: data.user.id },
        select: { role: true, isActive: true },
      })
      if (!dbUser && normalizedEmail && emailVerified) {
        dbUser = await prisma.user.findFirst({
          where: {
            email: {
              equals: normalizedEmail,
              mode: 'insensitive',
            },
          },
          select: { role: true, isActive: true },
        })
      }
      if (dbUser && !dbUser.isActive) {
        recordSecurityEvent({
          action: 'AUTH_BLOCKED_INACTIVE_USER',
          entityType: 'User',
          actorSupabaseId: data.user.id,
          req,
        })
        next(new AppError(403, 'FORBIDDEN', 'Akun dinonaktifkan oleh administrator'))
        return
      }
    }

    const rawRole = dbUser?.role ?? data.user.app_metadata?.role
    const role: UserRole = rawRole === 'ADMIN' ? 'ADMIN' : 'CUSTOMER'

    const authenticatedUser: AuthenticatedUser = {
      id: data.user.id,
      email: normalizedEmail,
      role,
      emailVerified,
    }

    if (env.NODE_ENV !== 'test') {
      authCache.set(tokenHash, authenticatedUser)
    }

    req.user = authenticatedUser
    next()
  } catch (err) {
    next(err)
  }
}

/**
 * Enforces role-based authorization on protected routes.
 */
export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHENTICATED', 'Autentikasi diperlukan'))
      return
    }

    if (!allowedRoles.includes(req.user.role)) {
      recordSecurityEvent({
        action: 'AUTH_ROLE_FORBIDDEN',
        entityType: 'Authorization',
        actorSupabaseId: req.user.id,
        req,
        metadata: { actualRole: req.user.role, allowedRoles },
      })
      next(new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki hak akses'))
      return
    }

    next()
  }
}
