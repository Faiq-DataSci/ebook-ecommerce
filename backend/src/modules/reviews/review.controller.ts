import type { NextFunction, Request, Response } from 'express'
import { sendSuccess } from '../../utils/response.js'
import type {
  EbookReviewParam,
  GetReviewsQuery,
  UpsertReviewBody,
} from './review.schema.js'
import { reviewService } from './review.service.js'

export async function getEbookReviewsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = req.params as unknown as EbookReviewParam
    const query = req.query as unknown as GetReviewsQuery
    const data = await reviewService.getEbookReviews(params.id, query)

    sendSuccess(
      res,
      data,
      200,
      {
        totalReviews: data.summary.totalReviews,
        averageRating: data.summary.averageRating,
      },
      'Daftar rating dan ulasan e-book berhasil diambil',
    )
  } catch (err) {
    next(err)
  }
}

export async function upsertEbookReviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = req.params as unknown as EbookReviewParam
    const body = req.body as UpsertReviewBody
    const result = await reviewService.upsertEbookReview(req.user!, params.id, body)

    sendSuccess(
      res,
      {
        review: result.review,
        summary: result.summary,
      },
      result.isUpdated ? 200 : 201,
      {
        isUpdated: result.isUpdated,
      },
      result.isUpdated
        ? 'Rating dan ulasan Anda berhasil diperbarui'
        : 'Rating dan ulasan Anda berhasil disimpan',
    )
  } catch (err) {
    next(err)
  }
}

export async function deleteMyEbookReviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = req.params as unknown as EbookReviewParam
    const result = await reviewService.deleteMyEbookReview(req.user!, params.id)

    sendSuccess(
      res,
      result,
      200,
      undefined,
      'Ulasan Anda berhasil dihapus',
    )
  } catch (err) {
    next(err)
  }
}
