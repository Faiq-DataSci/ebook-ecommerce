import { describe, expect, it, vi } from 'vitest'
import { ReviewService } from '../../src/modules/reviews/review.service.js'
import * as ttlCache from '../../src/utils/ttl-cache.js'

describe('ReviewService Unit Tests', () => {
  const ebookId = '00000000-0000-4000-8000-000000000010'
  const authUser = {
    id: 'supa-user-01',
    email: 'pembeli@example.com',
    role: 'CUSTOMER' as const,
  }

  it('sets isVerifiedPurchase=true from server ebook_accesses and invalidates cache on upsert', async () => {
    const invalidateSpy = vi.spyOn(ttlCache, 'invalidateCatalogAndSawCache')
    const mockReviewRepo = {
      findActiveEbook: vi.fn().mockResolvedValue({ id: ebookId, title: 'AI Engineering' }),
      hasActiveEbookAccess: vi.fn().mockResolvedValue(true),
      upsertReviewAndRecalculateRating: vi.fn().mockResolvedValue({
        review: {
          id: 'rev-1',
          ebookId,
          userId: 'db-user-1',
          rating: 5,
          title: 'Sangat bermanfaat',
          comment: 'Referensi AI Engineering yang rapi dan mudah diikuti.',
          isVerifiedPurchase: true,
          createdAt: new Date('2026-12-03T08:00:00.000Z'),
          updatedAt: new Date('2026-12-03T08:00:00.000Z'),
          user: { id: 'db-user-1', fullName: 'Faiq' },
        },
        isUpdated: false,
      }),
      getReviewSummary: vi.fn().mockResolvedValue({
        averageRating: 5,
        totalReviews: 1,
        distribution: [
          { star: 5, count: 1, percent: 100 },
          { star: 4, count: 0, percent: 0 },
          { star: 3, count: 0, percent: 0 },
          { star: 2, count: 0, percent: 0 },
          { star: 1, count: 0, percent: 0 },
        ],
      }),
    }
    const mockUserRepo = {
      findBySupabaseId: vi.fn().mockResolvedValue({
        id: 'db-user-1',
        supabaseUserId: authUser.id,
        email: authUser.email,
        fullName: 'Faiq',
        isActive: true,
      }),
    }

    const service = new ReviewService(mockReviewRepo as any, mockUserRepo as any)
    const result = await service.upsertEbookReview(authUser, ebookId, {
      rating: 5,
      title: 'Sangat bermanfaat',
      comment: 'Referensi AI Engineering yang rapi dan mudah diikuti.',
    })

    expect(mockReviewRepo.hasActiveEbookAccess).toHaveBeenCalledWith('db-user-1', ebookId)
    expect(mockReviewRepo.upsertReviewAndRecalculateRating).toHaveBeenCalledWith(
      expect.objectContaining({
        isVerifiedPurchase: true,
        rating: 5,
      }),
    )
    expect(invalidateSpy).toHaveBeenCalled()
    expect(result.review.isVerifiedPurchase).toBe(true)
    expect(result.summary.averageRating).toBe(5)
  })

  it('rejects review creation when ebook does not exist or is inactive', async () => {
    const mockReviewRepo = {
      findActiveEbook: vi.fn().mockResolvedValue(null),
    }
    const service = new ReviewService(mockReviewRepo as any, {} as any)

    await expect(
      service.upsertEbookReview(authUser, ebookId, {
        rating: 4,
        title: 'Judul contoh',
        comment: 'Komentar ulasan minimal sepuluh karakter.',
      }),
    ).rejects.toMatchObject({ statusCode: 404, code: 'NOT_FOUND' })
  })

  it('rejects review deletion with 404 when customer has no review for the ebook', async () => {
    const mockReviewRepo = {
      findActiveEbook: vi.fn().mockResolvedValue({ id: ebookId, title: 'AI Engineering' }),
      deleteReviewAndRecalculateRating: vi.fn().mockResolvedValue(null),
    }
    const mockUserRepo = {
      findBySupabaseId: vi.fn().mockResolvedValue({
        id: 'db-user-1',
        supabaseUserId: authUser.id,
        email: authUser.email,
        fullName: 'Faiq',
        isActive: true,
      }),
    }

    const service = new ReviewService(mockReviewRepo as any, mockUserRepo as any)

    await expect(service.deleteMyEbookReview(authUser, ebookId)).rejects.toMatchObject({
      statusCode: 404,
      code: 'NOT_FOUND',
    })
  })
})
