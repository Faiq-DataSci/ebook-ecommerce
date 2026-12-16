import cors from 'cors'
import express, { type Request } from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler } from './middlewares/error.middleware.js'
import { notFoundHandler } from './middlewares/not-found.middleware.js'
import {
  adminEndpointLimiter,
  apiRateLimiter,
  authEndpointLimiter,
  sensitiveEndpointLimiter,
} from './middlewares/rate-limit.middleware.js'
import {
  noStoreCacheHeaders,
  sanitizeRequestBody,
} from './middlewares/security.middleware.js'
import { adminRouter } from './modules/admin/admin.routes.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { runScheduledDwEtl } from './modules/bi/bi.controller.js'
import { renderAuthCallbackPage } from './modules/auth/auth-verification-page.js'
import { categoriesRouter, ebooksRouter } from './modules/catalog/catalog.routes.js'
import { orderRouter } from './modules/orders/order.routes.js'
import { paymentRouter } from './modules/payments/payment.routes.js'
import { recommendationRouter } from './modules/recommendations/recommendation.routes.js'
import { transactionRouter } from './modules/transactions/transaction.routes.js'
import { userRouter } from './modules/users/user.routes.js'
import { sendSuccess } from './utils/response.js'

export interface RequestWithRawBody extends Request {
  rawBody?: Buffer
}

const vercelAutoOrigins = [
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : '',
].filter(Boolean)

const allowedOrigins = Array.from(
  new Set([
    ...env.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    ...vercelAutoOrigins,
  ]),
)

const isLocalhostDevOrigin = (origin: string): boolean =>
  env.NODE_ENV === 'development' &&
  /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$/.test(
    origin,
  )

export const app = express()

app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use(
  helmet({
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'no-referrer' },
    hsts: env.NODE_ENV === 'production' ? { maxAge: 31536000, includeSubDomains: true } : false,
  }),
)
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || isLocalhostDevOrigin(origin)) {
        callback(null, true)
        return
      }
      callback(new Error('Origin tidak diizinkan oleh kebijakan CORS'))
    },
    credentials: true,
  }),
)
app.use(
  express.json({
    limit: '1mb',
    verify(req, _res, buf) {
      ;(req as RequestWithRawBody).rawBody = buf
    },
  }),
)
app.use(sanitizeRequestBody)

app.get('/', renderAuthCallbackPage)
app.get('/auth/verified', renderAuthCallbackPage)

app.get('/api/v1/health', (_req, res) => {
  sendSuccess(
    res,
    {
      status: 'ok',
      environment: env.NODE_ENV,
    },
    200,
    undefined,
    'Backend E-Book Store siap',
  )
})

app.use('/api/v1', apiRateLimiter)
app.get('/api/v1/internal/bi/etl/run', noStoreCacheHeaders, runScheduledDwEtl)
app.post('/api/v1/internal/bi/etl/run', noStoreCacheHeaders, runScheduledDwEtl)
app.use('/api/v1/admin', noStoreCacheHeaders, adminEndpointLimiter, adminRouter)

app.use('/api/v1/auth', noStoreCacheHeaders, authEndpointLimiter, authRouter)
app.use('/api/v1/users', noStoreCacheHeaders, userRouter)
app.use('/api/v1/categories', noStoreCacheHeaders, categoriesRouter)
app.use('/api/v1/ebooks', noStoreCacheHeaders, ebooksRouter)
app.use('/api/v1/orders', noStoreCacheHeaders, orderRouter)
app.use('/api/v1/payments', noStoreCacheHeaders, sensitiveEndpointLimiter, paymentRouter)
app.use('/api/v1/transactions', transactionRouter)
app.use('/api/v1/recommendations', recommendationRouter)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
