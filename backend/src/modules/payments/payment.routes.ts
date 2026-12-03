import { Router } from 'express'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  demoQrisLookupController,
  demoQrisPayController,
  demoQrisStatusController,
  paymentWebhookController,
} from './payment.controller.js'
import {
  demoQrisLookupSchema,
  demoQrisPaySchema,
  paymentWebhookSchema,
} from './payment.schema.js'

export const paymentRouter = Router()

paymentRouter.post('/webhook', validate({ body: paymentWebhookSchema }), paymentWebhookController)
paymentRouter.get('/demo-qris/status', demoQrisStatusController)
paymentRouter.post(
  '/demo-qris/lookup',
  validate({ body: demoQrisLookupSchema }),
  demoQrisLookupController,
)
paymentRouter.post('/demo-qris/pay', validate({ body: demoQrisPaySchema }), demoQrisPayController)
