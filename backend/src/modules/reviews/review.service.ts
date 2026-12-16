import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js'
import { AppError } from '../../utils/app-error.js'
import { invalidateCatalogAndSawCache } from '../../utils/ttl-cache.js'
import { userRepository, type UserRepository } from '../users/user.repository.js'
import {
  reviewRepository,
  type ReviewRepository,
  type ReviewSummaryData,
} from './review.repository.js'
import type { GetReviewsQuery, UpsertReviewBody } from './review.schema.js'

export interface PublicReviewItem {
  id: string
  ebookId: string
  userId: string
  reviewerName: string
  rating: number
  title: string
  comment: string
  isVerifiedPurchase: boolean
  createdAt: Date
  updatedAt: Date
}

function toPublicReview(raw: {
  id: string
  ebookId: string
  userId: string
  rating: number
  title: string
  comment: string
  isVerifiedPurchase: boolean
  createdAt: Date
  updatedAt: Date
  user: { id: string; fullName: string }
}): PublicReviewItem {
  return {
    id: raw.id,
    ebookId: raw.ebookId,
    userId: raw.userId,
    reviewerName: raw.user.fullName,
    rating: raw.rating,
    title: raw.title,
    comment: raw.comment,
    isVerifiedPurchase: raw.isVerifiedPurchase,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  }
}

export class ReviewService {
  constructor(
    private reviewRepo: ReviewRepository = reviewRepository,
    private userRepo: UserRepository = userRepository,
  ) {}

  async getEbookReviews(
    ebookId: string,
    query: GetReviewsQuery,
  ): Promise<{ summary: ReviewSummaryData; items: PublicReviewItem[] }> {
    const ebook = await this.reviewRepo.findActiveEbook(ebookId)
    if (!ebook) {
      throw new AppError(404, 'NOT_FOUND', 'E-book tidak ditemukan atau sedang tidak aktif')
    }

    const [summary, rows] = await Promise.all([
      this.reviewRepo.getReviewSummary(ebookId),
      this.reviewRepo.findReviewsByEbookId(ebookId, query),
    ])

    return {
      summary,
      items: rows.map(toPublicReview),
    }
  }

  async upsertEbookReview(
    authUser: AuthenticatedUser,
    ebookId: string,
    input: UpsertReviewBody,
  ): Promise<{ review: PublicReviewItem; summary: ReviewSummaryData; isUpdated: boolean }> {
    const ebook = await this.reviewRepo.findActiveEbook(ebookId)
    if (!ebook) {
      throw new AppError(404, 'NOT_FOUND', 'E-book tidak ditemukan atau sedang tidak aktif')
    }

    let user = await this.userRepo.findBySupabaseId(authUser.id)
    if (!user && authUser.email) {
      user = await this.userRepo.upsertFromSupabase({
        supabaseUserId: authUser.id,
        email: authUser.email,
        role: authUser.role,
        emailVerified: authUser.emailVerified,
      })
    }

    if (!user) {
      throw new AppError(404, 'NOT_FOUND', 'Pengguna belum terdaftar di database sistem')
    }

    if (!user.isActive) {
      throw new AppError(403, 'FORBIDDEN', 'Akun pengguna telah dinonaktifkan')
    }

    const isVerifiedPurchase = await this.reviewRepo.hasActiveEbookAccess(user.id, ebookId)

    const { review, isUpdated } = await this.reviewRepo.upsertReviewAndRecalculateRating({
      ebookId,
      userId: user.id,
      rating: input.rating,
      title: input.title,
      comment: input.comment,
      isVerifiedPurchase,
    })

    invalidateCatalogAndSawCache()

    const summary = await this.reviewRepo.getReviewSummary(ebookId)

    return {
      review: toPublicReview(review),
      summary,
      isUpdated,
    }
  }

  async deleteMyEbookReview(
    authUser: AuthenticatedUser,
    ebookId: string,
  ): Promise<{ deletedReviewId: string; summary: ReviewSummaryData }> {
    const ebook = await this.reviewRepo.findActiveEbook(ebookId)
    if (!ebook) {
      throw new AppError(404, 'NOT_FOUND', 'E-book tidak ditemukan atau sedang tidak aktif')
    }

    const user = await this.userRepo.findBySupabaseId(authUser.id)
    if (!user) {
      throw new AppError(404, 'NOT_FOUND', 'Pengguna belum terdaftar di database sistem')
    }

    if (!user.isActive) {
      throw new AppError(403, 'FORBIDDEN', 'Akun pengguna telah dinonaktifkan')
    }

    const deleted = await this.reviewRepo.deleteReviewAndRecalculateRating(user.id, ebookId)
    if (!deleted) {
      throw new AppError(404, 'NOT_FOUND', 'Ulasan Anda untuk e-book ini tidak ditemukan')
    }

    invalidateCatalogAndSawCache()

    const summary = await this.reviewRepo.getReviewSummary(ebookId)

    return {
      deletedReviewId: deleted.deletedReviewId,
      summary,
    }
  }
}

export const reviewService = new ReviewService()
