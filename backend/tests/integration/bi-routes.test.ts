import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../src/app.js'
import { env } from '../../src/config/env.js'
import * as supabaseConfig from '../../src/config/supabase.js'
import { biService } from '../../src/modules/bi/bi.service.js'

const mockAdminSupabase = {
  auth: {
    getUser: vi.fn().mockResolvedValue({
      data: {
        user: {
          id: 'admin-user-uuid',
          email: 'admin@ebookstore.com',
          app_metadata: { role: 'ADMIN' },
        },
      },
      error: null,
    }),
  },
}

const mockCustomerSupabase = {
  auth: {
    getUser: vi.fn().mockResolvedValue({
      data: {
        user: {
          id: 'customer-user-uuid',
          email: 'customer@ebookstore.com',
          app_metadata: { role: 'CUSTOMER' },
        },
      },
      error: null,
    }),
  },
}

describe('BI & Data Warehouse Routes Integration Tests (/api/v1/admin/bi)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Authentication & RBAC Guards', () => {
    it('rejects unauthenticated requests with 401 UNAUTHENTICATED', async () => {
      const res = await request(app).get('/api/v1/admin/bi/etl/status')
      expect(res.status).toBe(401)
      expect(res.body.success).toBe(false)
      expect(res.body.error.code).toBe('UNAUTHENTICATED')
    })

    it('rejects CUSTOMER role on BI endpoints with 403 FORBIDDEN', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockCustomerSupabase as never)

      const res = await request(app)
        .get('/api/v1/admin/bi/overview')
        .set('Authorization', 'Bearer customer-token')

      expect(res.status).toBe(403)
      expect(res.body.success).toBe(false)
      expect(res.body.error.code).toBe('FORBIDDEN')
    })
  })

  describe('Scheduled ETL Endpoint (/api/v1/internal/bi/etl/run)', () => {
    it('returns 503 when CRON_SECRET is not configured and 401 when secret is invalid', async () => {
      const originalSecret = env.CRON_SECRET

      try {
        env.CRON_SECRET = undefined
        const notConfigured = await request(app).get('/api/v1/internal/bi/etl/run')
        expect(notConfigured.status).toBe(503)
        expect(notConfigured.body.error.code).toBe('CRON_NOT_CONFIGURED')

        env.CRON_SECRET = 'test-cron-secret'
        const invalid = await request(app)
          .get('/api/v1/internal/bi/etl/run')
          .set('Authorization', 'Bearer wrong-secret')
        expect(invalid.status).toBe(401)
        expect(invalid.body.error.code).toBe('UNAUTHORIZED')
      } finally {
        env.CRON_SECRET = originalSecret
      }
    })

    it('runs INCREMENTAL ETL with valid Vercel cron bearer secret', async () => {
      const originalSecret = env.CRON_SECRET
      env.CRON_SECRET = 'test-cron-secret'
      const spy = vi.spyOn(biService, 'runEtl').mockResolvedValue({
        runId: 'etl-cron-123',
        runType: 'INCREMENTAL',
        status: 'SUCCESS',
        triggeredBy: 'SCHEDULER',
        startedAt: '2026-12-15T18:00:00.000Z',
        finishedAt: '2026-12-15T18:00:01.000Z',
        durationMs: 1000,
        rowsExtracted: 12,
        rowsLoaded: 8,
        summary: {
          dimDate: 2,
          dimCategory: 2,
          dimEbook: 2,
          dimCustomer: 1,
          dimPaymentMethod: 1,
          factSales: 1,
          factOrderFunnel: 1,
          topSawCutoffRank: 5,
        },
      })

      try {
        const res = await request(app)
          .get('/api/v1/internal/bi/etl/run')
          .set('Authorization', 'Bearer test-cron-secret')

        expect(res.status).toBe(200)
        expect(res.body.success).toBe(true)
        expect(res.body.data.runType).toBe('INCREMENTAL')
        expect(spy).toHaveBeenCalledWith({ runType: 'INCREMENTAL' }, 'SCHEDULER')
      } finally {
        env.CRON_SECRET = originalSecret
      }
    })
  })

  describe('Input Validation Guards (Zod)', () => {
    it('returns 400 when startDate > endDate on /overview', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAdminSupabase as never)

      const res = await request(app)
        .get('/api/v1/admin/bi/overview?period=CUSTOM&startDate=2026-12-20&endDate=2026-12-01')
        .set('Authorization', 'Bearer admin-token')

      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(res.body.error.code).toBe('VALIDATION_ERROR')
    })

    it('returns 400 when OLAP cube receives invalid groupBy or non-UUID categoryId', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAdminSupabase as never)

      const badGroup = await request(app)
        .get('/api/v1/admin/bi/olap/cube?groupBy=invalid_dim')
        .set('Authorization', 'Bearer admin-token')
      expect(badGroup.status).toBe(400)

      const badCat = await request(app)
        .get('/api/v1/admin/bi/olap/cube?categoryId=not-a-uuid')
        .set('Authorization', 'Bearer admin-token')
      expect(badCat.status).toBe(400)
    })

    it('returns 400 when forecast horizonDays is out of bounds', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAdminSupabase as never)

      const res = await request(app)
        .get('/api/v1/admin/bi/forecast?horizonDays=99')
        .set('Authorization', 'Bearer admin-token')

      expect(res.status).toBe(400)
      expect(res.body.error.code).toBe('VALIDATION_ERROR')
    })
  })

  describe('Authorized ADMIN BI Endpoints', () => {
    it('POST /api/v1/admin/bi/etl/run triggers DW ETL and returns summary', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAdminSupabase as never)
      const spy = vi.spyOn(biService, 'runEtl').mockResolvedValue({
        runId: 'etl-123',
        runType: 'FULL',
        status: 'SUCCESS',
        triggeredBy: 'admin-user-uuid',
        startedAt: '2026-12-15T10:00:00.000Z',
        finishedAt: '2026-12-15T10:00:01.000Z',
        durationMs: 1000,
        rowsExtracted: 40,
        rowsLoaded: 35,
        summary: {
          dimDate: 10,
          dimCategory: 5,
          dimEbook: 8,
          dimCustomer: 6,
          dimPaymentMethod: 1,
          factSales: 3,
          factOrderFunnel: 2,
          topSawCutoffRank: 5,
        },
      })

      const res = await request(app)
        .post('/api/v1/admin/bi/etl/run')
        .set('Authorization', 'Bearer admin-token')
        .send({ runType: 'FULL' })

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(res.body.data.runId).toBe('etl-123')
      expect(spy).toHaveBeenCalledWith({ runType: 'FULL' }, 'admin-user-uuid')
    })

    it('GET /api/v1/admin/bi/etl/status returns Star Schema table counts and sync status', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAdminSupabase as never)
      vi.spyOn(biService, 'getWarehouseStatus').mockResolvedValue({
        schema: 'dw',
        latestSalesDateInDw: '2026-12-10',
        tables: {
          dimDate: 12,
          dimCategory: 4,
          dimEbook: 10,
          dimCustomer: 15,
          dimPaymentMethod: 2,
          factSales: 20,
          factOrderFunnel: 8,
        },
        oltpParity: {
          oltpTransactionsCount: 18,
          oltpOrderItemsPaidCount: 20,
          dwFactSalesCount: 20,
          isInSync: true,
          pendingSyncItems: 0,
        },
        lastSuccessfulRun: null,
        recentRuns: [],
      })

      const res = await request(app)
        .get('/api/v1/admin/bi/etl/status')
        .set('Authorization', 'Bearer admin-token')

      expect(res.status).toBe(200)
      expect(res.body.data.schema).toBe('dw')
      expect(res.body.data.oltpParity.isInSync).toBe(true)
    })

    it('GET /api/v1/admin/bi/overview returns KPI comparison metrics', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAdminSupabase as never)
      const spy = vi.spyOn(biService, 'getOverview').mockResolvedValue({
        period: {
          code: '30D',
          label: '30 Hari Terakhir',
          startDate: '2026-11-16',
          endDate: '2026-12-15',
          previousStartDate: '2026-10-17',
          previousEndDate: '2026-11-15',
          latestSalesDateInDw: '2026-12-10',
        },
        kpis: {
          grossRevenue: { current: 500_000, previous: 250_000, growthPct: 100 },
          netRevenue: { current: 496_500, previous: 248_250, growthPct: 100 },
          mdrFeeTotal: { current: 3_500, previous: 1_750, growthPct: 100 },
          transactionsCount: { current: 5, previous: 2, growthPct: 150 },
          unitsSold: { current: 6, previous: 3, growthPct: 100 },
          averageOrderValue: { current: 100_000, previous: 125_000, growthPct: -20 },
          conversionRatePct: { current: 62.5, previous: 50, growthPct: 12.5 },
          topSawRevenueSharePct: { current: 70, previous: 60, growthPct: 10 },
        },
        monthlyTarget: {
          monthKey: '2026-12',
          monthStartDate: '2026-12-01',
          monthEndDate: '2026-12-15',
          targetAmount: 500_000,
          achievedAmount: 500_000,
          achievementPct: 100,
          remainingAmount: 0,
          isAchieved: true,
        },
        activitySummary: {
          ordersCreated: 8,
          paidOrders: 5,
          accessesGranted: 6,
          newCustomers: 4,
          uniqueBuyers: 4,
        },
        availableFilters: { categories: [], paymentMethods: [], rfmSegments: [] },
        warehouse: {
          schema: 'dw',
          lastSyncedAt: '2026-12-15T10:00:00.000Z',
          isInSync: true,
          pendingSyncItems: 0,
          factSalesCount: 6,
        },
      })

      const res = await request(app)
        .get('/api/v1/admin/bi/overview?period=30D')
        .set('Authorization', 'Bearer admin-token')

      expect(res.status).toBe(200)
      expect(res.body.data.kpis.grossRevenue.current).toBe(500_000)
      expect(spy).toHaveBeenCalled()
    })

    it('GET /api/v1/admin/bi/olap/cube parses boolean isTopSaw and returns cube rows', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAdminSupabase as never)
      const spy = vi.spyOn(biService, 'getOlapCube').mockResolvedValue({
        dimensions: { groupBy: 'category', granularity: null },
        filters: {
          startDate: null,
          endDate: null,
          categoryId: null,
          paymentMethod: null,
          rfmSegment: null,
          isTopSaw: true,
        },
        totals: {
          grossRevenue: 200_000,
          mdrFeeTotal: 1_400,
          netRevenue: 198_600,
          transactionsCount: 2,
          unitsSold: 2,
          uniqueBuyersCount: 2,
          averageOrderValue: 100_000,
          topSawRevenue: 200_000,
          topSawUnits: 2,
          topSawRevenueSharePct: 100,
        },
        totalGroups: 1,
        rows: [],
        warehouse: { schema: 'dw', lastSyncedAt: null, isInSync: true },
      })

      const res = await request(app)
        .get('/api/v1/admin/bi/olap/cube?groupBy=category&isTopSaw=true')
        .set('Authorization', 'Bearer admin-token')

      expect(res.status).toBe(200)
      expect(spy).toHaveBeenCalledWith(
        expect.objectContaining({ groupBy: 'category', isTopSaw: true }),
      )
    })

    it('GET /api/v1/admin/bi/funnel, /saw-impact, /customers/rfm, /forecast return 200', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAdminSupabase as never)
      vi.spyOn(biService, 'getFunnelAnalysis').mockResolvedValue({
        period: { startDate: null, endDate: null },
        summary: {
          totalOrdersCreated: 5,
          paidOrdersCount: 4,
          pendingOrdersCount: 1,
          expiredOrdersCount: 0,
          cancelledOrdersCount: 0,
          failedOrdersCount: 0,
          accessesGrantedCount: 4,
          newCustomersCount: 2,
          grossOrderValue: 400_000,
          paidOrderValue: 320_000,
          orderToPaidRatePct: 80,
          realizedValuePct: 80,
        },
        stages: [],
        statusBreakdown: [],
        dailySeries: [],
        warehouse: { lastSyncedAt: null },
      })
      vi.spyOn(biService, 'getSawImpactAnalysis').mockResolvedValue({
        period: { startDate: null, endDate: null },
        comparison: {
          topSaw: {
            catalogBooksCount: 5,
            unitsSold: 10,
            grossRevenue: 900_000,
            netRevenue: 893_700,
            revenueSharePct: 75,
            avgUnitsPerBook: 2,
            avgRevenuePerBook: 180_000,
            avgSawScore: 0.88,
          },
          regular: {
            catalogBooksCount: 5,
            unitsSold: 4,
            grossRevenue: 300_000,
            netRevenue: 297_900,
            revenueSharePct: 25,
            avgUnitsPerBook: 0.8,
            avgRevenuePerBook: 60_000,
          },
          upliftUnitsPerBookPct: 150,
          upliftRevenuePerBookPct: 200,
        },
        topSawBooks: [],
        warehouse: { lastSyncedAt: null },
      })
      vi.spyOn(biService, 'getCustomerRfmAnalysis').mockResolvedValue({
        summary: {
          totalCustomers: 10,
          payingCustomersCount: 6,
          repeatBuyersCount: 2,
          repeatBuyerRatePct: 33.3,
          avgCustomerLtv: 150_000,
          totalLifetimeRevenue: 900_000,
        },
        segments: [],
        selectedSegment: null,
        customers: [],
        warehouse: { lastSyncedAt: null },
      })
      vi.spyOn(biService, 'getSalesForecast').mockResolvedValue({
        method: 'Hybrid Linear Trend (60%) + 7-Day Moving Average (40%)',
        horizonDays: 14,
        historyDaysObserved: 10,
        activeSalesDays: 6,
        confidenceLevel: 'LOW',
        trendDirection: 'UP',
        dailySlopeRevenue: 15_000,
        trailingAvgDailyRevenue: 120_000,
        projectedTotalRevenue: 1_800_000,
        projectedTotalUnits: 20,
        projectedTotalTransactions: 16,
        disclaimer: 'Indikasi awal',
        history: [],
        forecast: [],
        warehouse: { lastSyncedAt: null },
      })

      const [funnelRes, sawRes, rfmRes, forecastRes] = await Promise.all([
        request(app).get('/api/v1/admin/bi/funnel').set('Authorization', 'Bearer admin-token'),
        request(app).get('/api/v1/admin/bi/saw-impact').set('Authorization', 'Bearer admin-token'),
        request(app)
          .get('/api/v1/admin/bi/customers/rfm')
          .set('Authorization', 'Bearer admin-token'),
        request(app)
          .get('/api/v1/admin/bi/forecast?horizonDays=14')
          .set('Authorization', 'Bearer admin-token'),
      ])

      expect(funnelRes.status).toBe(200)
      expect(sawRes.status).toBe(200)
      expect(rfmRes.status).toBe(200)
      expect(forecastRes.status).toBe(200)
    })

    it('GET /api/v1/admin/bi/export returns downloadable CSV attachment', async () => {
      vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockAdminSupabase as never)
      vi.spyOn(biService, 'exportOlapDataset').mockResolvedValue({
        format: 'csv',
        filename: 'bi-dw-category-2026-12-15.csv',
        contentType: 'text/csv; charset=utf-8',
        content: '"Kunci","Label Dimensi"\n"cat-1","Basis Data"',
      })

      const res = await request(app)
        .get('/api/v1/admin/bi/export?groupBy=category&format=csv')
        .set('Authorization', 'Bearer admin-token')

      expect(res.status).toBe(200)
      expect(res.headers['content-type']).toContain('text/csv')
      expect(res.headers['content-disposition']).toContain('bi-dw-category-2026-12-15.csv')
      expect(res.text).toContain('Basis Data')
    })
  })
})
