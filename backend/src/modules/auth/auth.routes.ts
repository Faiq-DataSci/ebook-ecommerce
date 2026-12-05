import { Router } from 'express'
import { authenticate } from '../../middlewares/auth.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import { syncUserSchema } from '../users/user.schema.js'
import {
  getAuthPublicConfigController,
  syncAuthController,
} from './auth.controller.js'

export const authRouter = Router()

authRouter.get('/public-config', getAuthPublicConfigController)
authRouter.post('/sync', authenticate, validate({ body: syncUserSchema }), syncAuthController)
