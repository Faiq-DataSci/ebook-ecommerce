import 'dotenv/config'
import { z } from 'zod'

function cleanEnvString(val: unknown): unknown {
  if (typeof val !== 'string') {
    return val
  }
  let trimmed = val.trim()
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    trimmed = trimmed.slice(1, -1).trim()
  }
  return trimmed === '' ? undefined : trimmed
}

const optionalTrimmedString = z.preprocess(cleanEnvString, z.string().min(1).optional())
const optionalTrimmedUrl = z.preprocess(cleanEnvString, z.string().url().optional())

const envSchema = z
  .object({
    PORT: z.preprocess(
      cleanEnvString,
      z.coerce.number().int().positive().default(3000),
    ),
    NODE_ENV: z.preprocess(
      cleanEnvString,
      z.enum(['development', 'test', 'production']).default('development'),
    ),
    CORS_ORIGINS: z.preprocess(
      cleanEnvString,
      z.string().default('http://localhost:5173,http://localhost:5174'),
    ),
    DATABASE_URL: optionalTrimmedString,
    DIRECT_URL: optionalTrimmedString,
    SUPABASE_URL: optionalTrimmedUrl,
    SUPABASE_ANON_KEY: optionalTrimmedString,
    SUPABASE_SERVICE_ROLE_KEY: optionalTrimmedString,
    SUPABASE_EBOOK_BUCKET: z.preprocess(
      cleanEnvString,
      z.string().min(1).default('ebooks-private'),
    ),
    SUPABASE_COVER_BUCKET: z.preprocess(
      cleanEnvString,
      z.string().min(1).default('ebook-covers'),
    ),
    PAYMENT_GATEWAY_PROVIDER: z.preprocess(
      cleanEnvString,
      z.enum(['xendit']).default('xendit'),
    ),
    PAYMENT_GATEWAY_IS_PRODUCTION: z.preprocess((val) => {
      const cleaned = cleanEnvString(val)
      if (typeof cleaned === 'boolean') {
        return cleaned
      }
      if (typeof cleaned === 'string') {
        const normalized = cleaned.toLowerCase()
        if (normalized === 'true' || normalized === '1') {
          return true
        }
        if (normalized === 'false' || normalized === '0') {
          return false
        }
      }
      return cleaned
    }, z.boolean().default(false)),
    PAYMENT_GATEWAY_BASE_URL: optionalTrimmedUrl,
    PAYMENT_GATEWAY_SERVER_KEY: optionalTrimmedString,
    PAYMENT_GATEWAY_WEBHOOK_SECRET: optionalTrimmedString,
    CRON_SECRET: optionalTrimmedString,
    BI_MONTHLY_REVENUE_TARGET: z.preprocess(
      cleanEnvString,
      z.coerce.number().nonnegative().default(0),
    ),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV !== 'production') {
      return
    }

    const requiredInProduction: Array<keyof typeof data> = [
      'DATABASE_URL',
      'SUPABASE_URL',
      'SUPABASE_SERVICE_ROLE_KEY',
      'PAYMENT_GATEWAY_SERVER_KEY',
    ]

    for (const key of requiredInProduction) {
      if (!data[key]) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: `${key} wajib diisi pada mode production`,
        })
      }
    }
  })

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors)
  process.exit(1)
}

export const env = parsed.data
