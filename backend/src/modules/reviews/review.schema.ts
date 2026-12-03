import { z } from 'zod'

export const ebookReviewParamSchema = z.object({
  id: z.string().uuid('ID e-book harus berupa UUID valid'),
})

export const getReviewsQuerySchema = z.object({
  sort: z.enum(['newest', 'highest', 'lowest']).default('newest'),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  verifiedOnly: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((val) => val === true || val === 'true')
    .optional(),
})

export const upsertReviewBodySchema = z.object({
  rating: z.coerce
    .number()
    .int('Rating harus berupa bilangan bulat antara 1 sampai 5')
    .min(1, 'Rating minimal 1 bintang')
    .max(5, 'Rating maksimal 5 bintang'),
  title: z
    .string()
    .trim()
    .min(3, 'Judul ulasan minimal 3 karakter')
    .max(120, 'Judul ulasan maksimal 120 karakter'),
  comment: z
    .string()
    .trim()
    .min(10, 'Isi ulasan minimal 10 karakter')
    .max(2000, 'Isi ulasan maksimal 2000 karakter'),
})

export type EbookReviewParam = z.infer<typeof ebookReviewParamSchema>
export type GetReviewsQuery = z.infer<typeof getReviewsQuerySchema>
export type UpsertReviewBody = z.infer<typeof upsertReviewBodySchema>
