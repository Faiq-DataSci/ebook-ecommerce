import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../src/app.js'
import * as supabaseConfig from '../../src/config/supabase.js'
import { reviewService } from '../../src/modules/reviews/review.service.js'

const VALID_EBOOK_ID = '00000000-0000-4000-8000-000000000010'

describe('E-Book Reviews Routes Integration Tests', () => {
  const mockAuthAdmin = {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: {
          user: {
            id: 'supa-cust-review-1',
            email: 'reviewer@example.com',
            app_metadata: { role: 'CUSTOMER' },
          },
        },
        error: null,
      }),
    },
  }

  const mockSummary = {
    averageRating: 5,
    totalReviews: 1,
    distribution: [
      { star: 5, count: 1, percent: 100 },
      { star: 4, count: 0, percent: 0 },
      { star: 3, count: 0, percent: 0 },
      { star: 2, count: 0, percent: 0 },
      { star: 1, count: 0, percent: 0 },
    ],
  }

  const mockReview = {
    id: '00000000-0000-4000-8000-000000000901',
    ebookId: VALID_EBOOK_ID,
    userId: '00000000-0000-4000-8000-000000000801',
    reviewerName: 'Faiq Atha Rulloh',
    rating: 5,
    title: 'Materi sangat terstruktur',
    comment: 'Penjelasan arsitektur dan contoh kasus pada e-book ini sangat membantu.',
    isVerifiedPurchase: true,
    createdAt: new Date('2026-12-03T08:00:00.000Z'),
    updatedAt: new Date('2026-12-03T08:00:00.000Z'),
  }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('GET /api/v1/ebooks/:id/reviews', () => {
    it('allows guest visitors without authentication to view ratings and reviews', async () => {
      vi.spyOn(reviewService, 'getEbookReviews').mockResolvedValue({
        summary: mockSummary,
        items: [mockReview],
      })

      const res = await request(app).get(`/api/v1/ebooks/${VALID_EBOOK_ID}/reviews`)

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(res.body.data.summary.averageRating).toBe(5)
      expect(res.body.data.summary.totalReviews).toBe(1)
      expect(res.body.data.items).toHaveLength(1)
      expect(res.body.data.items[0].reviewerName).toBe('Faiq Atha Rulloh')
      expect(res.body.data.items[0].email).toBeUndefined()
    })

    it('rejects invalid UUID parameter with 400', async () => {
      const res = await request(app).get('/api/v1/ebooks/not-a-uuid/reviews')

      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(res.body.error.code).toBe('VALIDATION_ERROR')
    })

    it('rejects invalid rating filter query with 400', async () => {
      const res = await request(app).get(`/api/v1/ebooks/${VALID_EBOOK_ID}/reviews?rating=9`)

      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(res.body.error.code).toBe('VALIDATION_ERROR')
    })
  })

  describe('POST /api/v1/ebooks/:id/reviews', () => {
    it('rejects unauthenticated visitors with 401', async () => {
      const res = await request(app)
        .post(`/api/v1/ebooks/${VALID_EBOOK_ID}/reviews`)
        .send({
          rating: 5,
          title: 'Bagus sekali',
          comment: 'Sangat direkomendasikan untuk belajar sistem informasi modern.',
        })

      expect(res.status).toBe(401)
      expect(res.body.success).toBe(false)
      expect(res.body.error.code).toBe('UNAUTHENTICATED')
    })

    it('rejects out-of-range rating with 400', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAuthAdmin as any)

      const res = await request(app)
        .post(`/api/v1/ebooks/${VALID_EBOOK_ID}/reviews`)
        .set('Authorization', 'Bearer valid-customer-token')
        .send({
          rating: 6,
          title: 'Rating tidak valid',
          comment: 'Rating seharusnya hanya bernilai antara satu sampai lima.',
        })

      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(res.body.error.code).toBe('VALIDATION_ERROR')
    })

    it('returns 201 when authenticated customer creates a new review', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAuthAdmin as any)
      vi.spyOn(reviewService, 'upsertEbookReview').mockResolvedValue({
        review: mockReview,
        summary: mockSummary,
        isUpdated: false,
      })

      const res = await request(app)
        .post(`/api/v1/ebooks/${VALID_EBOOK_ID}/reviews`)
        .set('Authorization', 'Bearer valid-customer-token')
        .send({
          rating: 5,
          title: 'Materi sangat terstruktur',
          comment: 'Penjelasan arsitektur dan contoh kasus pada e-book ini sangat membantu.',
        })

      expect(res.status).toBe(201)
      expect(res.body.success).toBe(true)
      expect(res.body.data.review.rating).toBe(5)
      expect(res.body.data.review.isVerifiedPurchase).toBe(true)
      expect(res.body.meta.isUpdated).toBe(false)
    })

    it('returns 200 when authenticated customer updates their existing review', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAuthAdmin as any)
      vi.spyOn(reviewService, 'upsertEbookReview').mockResolvedValue({
        review: { ...mockReview, rating: 4 },
        summary: { ...mockSummary, averageRating: 4 },
        isUpdated: true,
      })

      const res = await request(app)
        .post(`/api/v1/ebooks/${VALID_EBOOK_ID}/reviews`)
        .set('Authorization', 'Bearer valid-customer-token')
        .send({
          rating: 4,
          title: 'Materi sangat terstruktur',
          comment: 'Diperbarui setelah selesai membaca seluruh bab pada e-book ini.',
        })

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(res.body.data.review.rating).toBe(4)
      expect(res.body.meta.isUpdated).toBe(true)
    })
  })

  describe('DELETE /api/v1/ebooks/:id/reviews/me', () => {
    it('rejects unauthenticated visitors with 401', async () => {
      const res = await request(app).delete(`/api/v1/ebooks/${VALID_EBOOK_ID}/reviews/me`)

      expect(res.status).toBe(401)
      expect(res.body.success).toBe(false)
      expect(res.body.error.code).toBe('UNAUTHENTICATED')
    })

    it('returns 200 when authenticated customer deletes their own review', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAuthAdmin as any)
      vi.spyOn(reviewService, 'deleteMyEbookReview').mockResolvedValue({
        deletedReviewId: mockReview.id,
        summary: {
          averageRating: 0,
          totalReviews: 0,
          distribution: [
            { star: 5, count: 0, percent: 0 },
            { star: 4, count: 0, percent: 0 },
            { star: 3, count: 0, percent: 0 },
            { star: 2, count: 0, percent: 0 },
            { star: 1, count: 0, percent: 0 },
          ],
        },
      })

      const res = await request(app)
        .delete(`/api/v1/ebooks/${VALID_EBOOK_ID}/reviews/me`)
        .set('Authorization', 'Bearer valid-customer-token')

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(res.body.data.deletedReviewId).toBe(mockReview.id)
      expect(res.body.data.summary.totalReviews).toBe(0)
    })
  })
})
