import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'

const skipInTest = () => env.NODE_ENV === 'test'
const isDev = env.NODE_ENV === 'development'

/**
 * General API rate limiter for all /api/v1 endpoints.
 * Strict in production; relaxed in development to prevent false 429s during dashboard polling.
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 2000 : 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Terlalu banyak permintaan dari IP ini, silakan coba lagi nanti',
    },
  },
})

/**
 * Rate limiter khusus endpoint autentikasi (/api/v1/auth/*) agar tidak
 * berbagi kuota dengan polling dasbor admin atau pembayaran.
 */
export const authEndpointLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 300 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Terlalu banyak percobaan autentikasi dari IP ini, silakan coba lagi beberapa menit lagi',
    },
  },
})

/**
 * Rate limiter khusus rute konsol admin (/api/v1/admin/*).
 * Kuota produksi lebih longgar daripada endpoint sensitif publik karena
 * satu muatan dasbor admin memicu beberapa permintaan paralel.
 */
export const adminEndpointLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 600 : 180,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Terlalu banyak permintaan admin dari IP ini, silakan coba lagi nanti',
    },
  },
})

/**
 * Stricter rate limiter for sensitive payment endpoints.
 */
export const sensitiveEndpointLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 300 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Terlalu banyak permintaan, silakan coba lagi nanti',
    },
  },
})
