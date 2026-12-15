import { createHash, timingSafeEqual } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { env } from '../../config/env.js'
import { AppError } from '../../utils/app-error.js'
import { sendSuccess } from '../../utils/response.js'
import { biService } from './bi.service.js'
import type {
  BiCustomerRfmQuery,
  BiDateRangeQuery,
  BiExportQuery,
  BiForecastQuery,
  BiOlapCubeQuery,
  BiOverviewQuery,
  RunEtlBody,
} from './bi.schema.js'

function isMatchingCronSecret(provided: string, expected: string): boolean {
  const providedDigest = createHash('sha256').update(provided).digest()
  const expectedDigest = createHash('sha256').update(expected).digest()
  return timingSafeEqual(providedDigest, expectedDigest)
}

export async function runDwEtl(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.body as RunEtlBody
    const triggeredBy = req.user?.id ?? 'ADMIN'
    const result = await biService.runEtl(body, triggeredBy)
    sendSuccess(res, result, 200, undefined, 'Sinkronisasi ETL Data Warehouse berhasil dijalankan')
  } catch (err) {
    next(err)
  }
}

export async function runScheduledDwEtl(req: Request, res: Response, next: NextFunction) {
  try {
    const expectedSecret = env.CRON_SECRET
    if (!expectedSecret) {
      throw new AppError(
        503,
        'CRON_NOT_CONFIGURED',
        'Penjadwalan ETL otomatis belum dikonfigurasi pada server',
      )
    }

    const authorization = req.headers.authorization
    const bearerSecret = authorization?.startsWith('Bearer ')
      ? authorization.slice(7).trim()
      : undefined
    const headerSecret = req.headers['x-cron-secret']
    const providedSecret =
      bearerSecret || (typeof headerSecret === 'string' ? headerSecret.trim() : '')

    if (!providedSecret || !isMatchingCronSecret(providedSecret, expectedSecret)) {
      throw new AppError(401, 'UNAUTHORIZED', 'Secret penjadwal ETL tidak valid')
    }

    const result = await biService.runEtl({ runType: 'INCREMENTAL' }, 'SCHEDULER')
    sendSuccess(
      res,
      result,
      200,
      undefined,
      'Sinkronisasi ETL Data Warehouse terjadwal berhasil dijalankan',
    )
  } catch (err) {
    next(err)
  }
}

export async function getDwStatus(_req: Request, res: Response, next: NextFunction) {
  try {
    const status = await biService.getWarehouseStatus()
    sendSuccess(res, status, 200, undefined, 'Status Data Warehouse berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function getBiOverview(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as BiOverviewQuery
    const overview = await biService.getOverview(query)
    sendSuccess(res, overview, 200, undefined, 'Ringkasan Business Intelligence berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function getBiOlapCube(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as BiOlapCubeQuery
    const cube = await biService.getOlapCube(query)
    sendSuccess(res, cube, 200, undefined, 'Data OLAP cube berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function getBiFunnel(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as BiDateRangeQuery
    const funnel = await biService.getFunnelAnalysis(query)
    sendSuccess(res, funnel, 200, undefined, 'Analisis corong konversi berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function getBiSawImpact(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as BiDateRangeQuery
    const impact = await biService.getSawImpactAnalysis(query)
    sendSuccess(res, impact, 200, undefined, 'Analisis dampak SPK SAW berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function getBiCustomerRfm(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as BiCustomerRfmQuery
    const rfm = await biService.getCustomerRfmAnalysis(query)
    sendSuccess(res, rfm, 200, undefined, 'Analisis segmentasi pelanggan RFM berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function getBiForecast(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as BiForecastQuery
    const forecast = await biService.getSalesForecast(query)
    sendSuccess(res, forecast, 200, undefined, 'Proyeksi penjualan berhasil dihitung')
  } catch (err) {
    next(err)
  }
}

export async function exportBiDataset(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as BiExportQuery
    const exported = await biService.exportOlapDataset(query)
    res.setHeader('Content-Type', exported.contentType)
    res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`)
    res.status(200).send(exported.content)
  } catch (err) {
    next(err)
  }
}
