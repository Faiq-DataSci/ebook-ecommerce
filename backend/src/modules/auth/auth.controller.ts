import type { NextFunction, Request, Response } from 'express'
import { env } from '../../config/env.js'
import { AppError } from '../../utils/app-error.js'
import { sendSuccess } from '../../utils/response.js'
import { userService } from '../users/user.service.js'

export function getAuthPublicConfigController(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    const supabaseUrl = (env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '')
    const supabaseAnonKey = (env.SUPABASE_ANON_KEY ?? '').trim()
    const isConfigured = Boolean(
      supabaseUrl &&
        supabaseAnonKey &&
        !supabaseUrl.includes('PROJECT_REF') &&
        !supabaseAnonKey.includes('ganti_dengan'),
    )

    sendSuccess(
      res,
      {
        supabaseUrl: isConfigured ? supabaseUrl : '',
        supabaseAnonKey: isConfigured ? supabaseAnonKey : '',
        isConfigured,
      },
      200,
      undefined,
      'Konfigurasi autentikasi publik tersedia',
    )
  } catch (err) {
    next(err)
  }
}

export async function syncAuthController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHENTICATED', 'Token autentikasi diperlukan')
    }
    const user = await userService.syncUser(req.user, req.body)
    sendSuccess(res, user, 200, undefined, 'Profil pengguna berhasil disinkronkan')
  } catch (err) {
    next(err)
  }
}
