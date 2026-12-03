import { Router } from 'express'
import { authenticate, authorize } from '../../middlewares/auth.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import { getSignedAccessUrlController } from '../ebook-access/ebook-access.controller.js'
import { ebookAccessParamSchema } from '../ebook-access/ebook-access.schema.js'
import {
  deleteMyEbookReviewController,
  getEbookReviewsController,
  upsertEbookReviewController,
} from '../reviews/review.controller.js'
import {
  ebookReviewParamSchema,
  getReviewsQuerySchema,
  upsertReviewBodySchema,
} from '../reviews/review.schema.js'
import {
  getCategoriesController,
  getEbookDetailController,
  getEbooksController,
} from './catalog.controller.js'
import { ebookIdParamSchema, getEbooksQuerySchema } from './catalog.schema.js'

export const categoriesRouter = Router()
categoriesRouter.get('/', getCategoriesController)

export const ebooksRouter = Router()
ebooksRouter.get('/', validate({ query: getEbooksQuerySchema }), getEbooksController)
ebooksRouter.get('/:id', validate({ params: ebookIdParamSchema }), getEbookDetailController)
ebooksRouter.get(
  '/:id/reviews',
  validate({ params: ebookReviewParamSchema, query: getReviewsQuerySchema }),
  getEbookReviewsController,
)
ebooksRouter.post(
  '/:id/reviews',
  authenticate,
  authorize('CUSTOMER', 'ADMIN'),
  validate({ params: ebookReviewParamSchema, body: upsertReviewBodySchema }),
  upsertEbookReviewController,
)
ebooksRouter.delete(
  '/:id/reviews/me',
  authenticate,
  authorize('CUSTOMER', 'ADMIN'),
  validate({ params: ebookReviewParamSchema }),
  deleteMyEbookReviewController,
)
ebooksRouter.get(
  '/:id/access-url',
  authenticate,
  validate({ params: ebookAccessParamSchema }),
  getSignedAccessUrlController,
)
