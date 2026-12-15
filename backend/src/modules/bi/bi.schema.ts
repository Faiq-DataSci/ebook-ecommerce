import { z } from 'zod'

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/

const optionalIsoDateSchema = z
  .string()
  .regex(isoDateRegex, 'Format tanggal harus YYYY-MM-DD')
  .optional()

export const rfmSegmentValues = [
  'CHAMPION',
  'LOYAL',
  'POTENTIAL',
  'NEW',
  'AT_RISK',
  'INACTIVE',
] as const

export type RfmSegmentValue = (typeof rfmSegmentValues)[number]

export const olapGroupByValues = [
  'date',
  'category',
  'ebook',
  'paymentMethod',
  'customerSegment',
  'sawTier',
] as const

export type OlapGroupBy = (typeof olapGroupByValues)[number]

export const olapGranularityValues = [
  'day',
  'week',
  'month',
  'quarter',
  'year',
] as const

export type OlapGranularity = (typeof olapGranularityValues)[number]

export const biPeriodValues = ['7D', '30D', '90D', 'YTD', 'ALL', 'CUSTOM'] as const
export type BiPeriod = (typeof biPeriodValues)[number]

function hasValidDateOrder(data: { startDate?: string; endDate?: string }): boolean {
  if (!data.startDate || !data.endDate) return true
  return data.startDate <= data.endDate
}

export const runEtlBodySchema = z.object({
  runType: z.enum(['FULL', 'INCREMENTAL']).default('FULL'),
})

export type RunEtlBody = z.infer<typeof runEtlBodySchema>

export const biDateRangeQuerySchema = z
  .object({
    startDate: optionalIsoDateSchema,
    endDate: optionalIsoDateSchema,
  })
  .refine(hasValidDateOrder, {
    message: 'startDate harus lebih kecil atau sama dengan endDate',
    path: ['endDate'],
  })

export type BiDateRangeQuery = z.infer<typeof biDateRangeQuerySchema>

export const biOverviewQuerySchema = z
  .object({
    period: z.enum(biPeriodValues).default('30D'),
    startDate: optionalIsoDateSchema,
    endDate: optionalIsoDateSchema,
  })
  .refine(hasValidDateOrder, {
    message: 'startDate harus lebih kecil atau sama dengan endDate',
    path: ['endDate'],
  })

export type BiOverviewQuery = z.infer<typeof biOverviewQuerySchema>

const optionalBooleanQuerySchema = z
  .enum(['true', 'false'])
  .transform((val) => val === 'true')
  .optional()

const biOlapCubeBaseSchema = z.object({
  groupBy: z.enum(olapGroupByValues).default('date'),
  granularity: z.enum(olapGranularityValues).default('day'),
  startDate: optionalIsoDateSchema,
  endDate: optionalIsoDateSchema,
  categoryId: z.string().uuid('categoryId harus berupa UUID valid').optional(),
  paymentMethod: z.string().trim().min(1).max(50).optional(),
  rfmSegment: z.enum(rfmSegmentValues).optional(),
  isTopSaw: optionalBooleanQuerySchema,
  sortBy: z
    .enum(['grossRevenue', 'netRevenue', 'unitsSold', 'transactionsCount', 'label'])
    .default('grossRevenue'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

export const biOlapCubeQuerySchema = biOlapCubeBaseSchema.refine(hasValidDateOrder, {
  message: 'startDate harus lebih kecil atau sama dengan endDate',
  path: ['endDate'],
})

export type BiOlapCubeQuery = z.infer<typeof biOlapCubeQuerySchema>

export const biCustomerRfmQuerySchema = z.object({
  segment: z.enum(rfmSegmentValues).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export type BiCustomerRfmQuery = z.infer<typeof biCustomerRfmQuerySchema>

export const biForecastQuerySchema = z.object({
  horizonDays: z.coerce.number().int().min(7).max(30).default(14),
  lookbackDays: z.coerce.number().int().min(14).max(90).default(60),
})

export type BiForecastQuery = z.infer<typeof biForecastQuerySchema>

export const biExportQuerySchema = biOlapCubeBaseSchema
  .extend({
    format: z.enum(['csv', 'json']).default('csv'),
  })
  .refine(hasValidDateOrder, {
    message: 'startDate harus lebih kecil atau sama dengan endDate',
    path: ['endDate'],
  })

export type BiExportQuery = z.infer<typeof biExportQuerySchema>
