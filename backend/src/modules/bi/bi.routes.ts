import { Router } from 'express'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  exportBiDataset,
  getBiCustomerRfm,
  getBiForecast,
  getBiFunnel,
  getBiOlapCube,
  getBiOverview,
  getBiSawImpact,
  getDwStatus,
  runDwEtl,
} from './bi.controller.js'
import {
  biCustomerRfmQuerySchema,
  biDateRangeQuerySchema,
  biExportQuerySchema,
  biForecastQuerySchema,
  biOlapCubeQuerySchema,
  biOverviewQuerySchema,
  runEtlBodySchema,
} from './bi.schema.js'

export const biRouter = Router()

// Seluruh rute di sini dipasang di bawah adminRouter (/api/v1/admin/bi)
// sehingga dilindungi authenticate + authorize('ADMIN') + noStoreCacheHeaders
biRouter.post('/etl/run', validate({ body: runEtlBodySchema }), runDwEtl)
biRouter.get('/etl/status', getDwStatus)
biRouter.get('/overview', validate({ query: biOverviewQuerySchema }), getBiOverview)
biRouter.get('/olap/cube', validate({ query: biOlapCubeQuerySchema }), getBiOlapCube)
biRouter.get('/funnel', validate({ query: biDateRangeQuerySchema }), getBiFunnel)
biRouter.get('/saw-impact', validate({ query: biDateRangeQuerySchema }), getBiSawImpact)
biRouter.get('/customers/rfm', validate({ query: biCustomerRfmQuerySchema }), getBiCustomerRfm)
biRouter.get('/forecast', validate({ query: biForecastQuerySchema }), getBiForecast)
biRouter.get('/export', validate({ query: biExportQuerySchema }), exportBiDataset)
