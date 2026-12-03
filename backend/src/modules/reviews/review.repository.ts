import { prisma } from '../../config/prisma.js'
import type { GetReviewsQuery } from './review.schema.js'

export interface ReviewDistributionRow {
  star: number
  count: number
  percent: number
}

export interface ReviewSummaryData {
  averageRating: number
  totalReviews: number
  distribution: ReviewDistributionRow[]
}

export interface UpsertReviewRepoInput {
  ebookId: string
  userId: string
  rating: number
  title: string
  comment: string
  isVerifiedPurchase: boolean
}

const reviewWithUserSelect = {
  id: true,
  ebookId: true,
  userId: true,
  rating: true,
  title: true,
  comment: true,
  isVerifiedPurchase: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      fullName: true,
    },
  },
} as const

export class ReviewRepository {
  async findActiveEbook(ebookId: string) {
    return prisma.ebook.findFirst({
      where: {
        id: ebookId,
        isActive: true,
        category: {
          isActive: true,
        },
      },
      select: {
        id: true,
        title: true,
      },
    })
  }

  async hasActiveEbookAccess(userId: string, ebookId: string): Promise<boolean> {
    const access = await prisma.ebookAccess.findFirst({
      where: {
        userId,
        ebookId,
        isRevoked: false,
      },
      select: { id: true },
    })
    return Boolean(access)
  }

  async findReviewsByEbookId(ebookId: string, query: GetReviewsQuery) {
    const where: Record<string, unknown> = { ebookId }
    if (query.rating !== undefined) {
      where.rating = query.rating
    }
    if (query.verifiedOnly) {
      where.isVerifiedPurchase = true
    }

    const orderBy =
      query.sort === 'highest'
        ? [{ rating: 'desc' as const }, { updatedAt: 'desc' as const }]
        : query.sort === 'lowest'
          ? [{ rating: 'asc' as const }, { updatedAt: 'desc' as const }]
          : [{ updatedAt: 'desc' as const }]

    return prisma.ebookReview.findMany({
      where,
      select: reviewWithUserSelect,
      orderBy,
    })
  }

  async getReviewSummary(ebookId: string): Promise<ReviewSummaryData> {
    const grouped = await prisma.ebookReview.groupBy({
      by: ['rating'],
      where: { ebookId },
      _count: { rating: true },
    })

    const countByStar = new Map<number, number>()
    let totalReviews = 0
    let weightedSum = 0

    for (const row of grouped) {
      const count = row._count.rating
      countByStar.set(row.rating, count)
      totalReviews += count
      weightedSum += row.rating * count
    }

    const averageRating =
      totalReviews > 0 ? Number((weightedSum / totalReviews).toFixed(2)) : 0

    const distribution: ReviewDistributionRow[] = [5, 4, 3, 2, 1].map((star) => {
      const count = countByStar.get(star) ?? 0
      const percent = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0
      return { star, count, percent }
    })

    return {
      averageRating,
      totalReviews,
      distribution,
    }
  }

  async upsertReviewAndRecalculateRating(input: UpsertReviewRepoInput) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.ebookReview.findUnique({
        where: {
          userId_ebookId: {
            userId: input.userId,
            ebookId: input.ebookId,
          },
        },
        select: { id: true },
      })

      const savedReview = await tx.ebookReview.upsert({
        where: {
          userId_ebookId: {
            userId: input.userId,
            ebookId: input.ebookId,
          },
        },
        update: {
          rating: input.rating,
          title: input.title,
          comment: input.comment,
          isVerifiedPurchase: input.isVerifiedPurchase,
        },
        create: {
          ebookId: input.ebookId,
          userId: input.userId,
          rating: input.rating,
          title: input.title,
          comment: input.comment,
          isVerifiedPurchase: input.isVerifiedPurchase,
        },
        select: reviewWithUserSelect,
      })

      const aggregate = await tx.ebookReview.aggregate({
        where: { ebookId: input.ebookId },
        _avg: { rating: true },
      })

      const nextRatingAvg =
        aggregate._avg.rating !== null ? aggregate._avg.rating.toFixed(2) : '0.00'

      await tx.ebook.update({
        where: { id: input.ebookId },
        data: { ratingAvg: nextRatingAvg },
      })

      return {
        review: savedReview,
        isUpdated: Boolean(existing),
      }
    })
  }

  async deleteReviewAndRecalculateRating(userId: string, ebookId: string) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.ebookReview.findUnique({
        where: {
          userId_ebookId: {
            userId,
            ebookId,
          },
        },
        select: { id: true },
      })

      if (!existing) {
        return null
      }

      await tx.ebookReview.delete({
        where: { id: existing.id },
      })

      const aggregate = await tx.ebookReview.aggregate({
        where: { ebookId },
        _avg: { rating: true },
      })

      const nextRatingAvg =
        aggregate._avg.rating !== null ? aggregate._avg.rating.toFixed(2) : '0.00'

      await tx.ebook.update({
        where: { id: ebookId },
        data: { ratingAvg: nextRatingAvg },
      })

      return { deletedReviewId: existing.id }
    })
  }
}

export const reviewRepository = new ReviewRepository()
