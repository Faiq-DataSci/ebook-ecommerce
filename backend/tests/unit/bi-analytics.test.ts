import { describe, expect, it, vi } from 'vitest'
import { env } from '../../src/config/env.js'
import {
  buildDimDateRow,
  calculateGrowthPct,
  calculateMdrBreakdown,
  classifyRfmSegment,
  computeSalesForecast,
  dateKeyToIsoDate,
  isoDateToDateKey,
  resolvePaymentMethodMeta,
  resolveTimeBucket,
  toDateKey,
} from '../../src/modules/bi/bi-analytics.helpers.js'
import type {
  BiRepository,
  DimCustomerSummaryRow,
  DimEbookSummaryRow,
  FactOrderFunnelRow,
  FactSalesWithDims,
  WarehouseStatusSnapshot,
} from '../../src/modules/bi/bi.repository.js'
import { BiService } from '../../src/modules/bi/bi.service.js'
import type { BiEtlService } from '../../src/modules/bi/bi-etl.service.js'

function createSampleWarehouseStatus(): WarehouseStatusSnapshot {
  return {
    schema: 'dw',
    latestSalesDateInDw: '2026-12-10',
    tables: {
      dimDate: 10,
      dimCategory: 2,
      dimEbook: 3,
      dimCustomer: 3,
      dimPaymentMethod: 1,
      factSales: 3,
      factOrderFunnel: 2,
    },
    oltpParity: {
      oltpTransactionsCount: 2,
      oltpOrderItemsPaidCount: 3,
      dwFactSalesCount: 3,
      isInSync: true,
      pendingSyncItems: 0,
    },
    lastSuccessfulRun: {
      id: 'run-1',
      runType: 'FULL',
      triggeredBy: 'admin-1',
      startedAt: '2026-12-15T08:00:00.000Z',
      finishedAt: '2026-12-15T08:00:02.000Z',
      durationMs: 2000,
      rowsExtracted: 25,
      rowsLoaded: 21,
    },
    recentRuns: [],
  }
}

function createSampleFacts(): FactSalesWithDims[] {
  return [
    {
      salesKey: 1,
      orderId: 'ord-1',
      transactionId: 'trx-1',
      orderNumber: 'ORD-001',
      transactionCode: 'TRX-001',
      dateKey: 20261201,
      quantity: 1,
      grossAmount: 100_000,
      mdrFeeAmount: 700,
      netRevenueAmount: 99_300,
      sawScoreAtSync: 0.92,
      isTopSawBook: true,
      date: {
        dateKey: 20261201,
        dayOfMonth: 1,
        dayName: 'Selasa',
        weekOfYear: 49,
        month: 12,
        monthName: 'Desember',
        quarter: 4,
        year: 2026,
        isWeekend: false,
      },
      ebook: {
        ebookKey: 1,
        ebookId: '11111111-1111-4111-8111-111111111111',
        title: 'Arsitektur Data Warehouse',
        authorName: 'Budi Santoso',
        currentPrice: 100_000,
        ratingAvg: 4.9,
        reviewCount: 12,
        latestSawScore: 0.92,
        latestSawRank: 1,
        isTopSaw: true,
      },
      category: {
        categoryKey: 1,
        categoryId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        name: 'Basis Data',
        slug: 'basis-data',
      },
      customer: {
        customerKey: 1,
        userId: 'cust-1',
        fullName: 'Siti Aminah',
        email: 'siti@example.com',
        rfmSegment: 'CHAMPION',
      },
      paymentMethod: {
        paymentMethodKey: 1,
        provider: 'xendit',
        paymentMethod: 'QRIS',
        displayLabel: 'QRIS Dinamis (Xendit)',
        mdrRate: 0.007,
      },
    },
    {
      salesKey: 2,
      orderId: 'ord-1',
      transactionId: 'trx-1',
      orderNumber: 'ORD-001',
      transactionCode: 'TRX-001',
      dateKey: 20261201,
      quantity: 1,
      grossAmount: 80_000,
      mdrFeeAmount: 560,
      netRevenueAmount: 79_440,
      sawScoreAtSync: 0.65,
      isTopSawBook: false,
      date: {
        dateKey: 20261201,
        dayOfMonth: 1,
        dayName: 'Selasa',
        weekOfYear: 49,
        month: 12,
        monthName: 'Desember',
        quarter: 4,
        year: 2026,
        isWeekend: false,
      },
      ebook: {
        ebookKey: 2,
        ebookId: '22222222-2222-4222-8222-222222222222',
        title: 'Pengantar Jaringan',
        authorName: 'Rudi Hartono',
        currentPrice: 80_000,
        ratingAvg: 4.2,
        reviewCount: 4,
        latestSawScore: 0.65,
        latestSawRank: 6,
        isTopSaw: false,
      },
      category: {
        categoryKey: 2,
        categoryId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        name: 'Jaringan',
        slug: 'jaringan',
      },
      customer: {
        customerKey: 1,
        userId: 'cust-1',
        fullName: 'Siti Aminah',
        email: 'siti@example.com',
        rfmSegment: 'CHAMPION',
      },
      paymentMethod: {
        paymentMethodKey: 1,
        provider: 'xendit',
        paymentMethod: 'QRIS',
        displayLabel: 'QRIS Dinamis (Xendit)',
        mdrRate: 0.007,
      },
    },
    {
      salesKey: 3,
      orderId: 'ord-2',
      transactionId: 'trx-2',
      orderNumber: 'ORD-002',
      transactionCode: 'TRX-002',
      dateKey: 20261210,
      quantity: 1,
      grossAmount: 100_000,
      mdrFeeAmount: 700,
      netRevenueAmount: 99_300,
      sawScoreAtSync: 0.92,
      isTopSawBook: true,
      date: {
        dateKey: 20261210,
        dayOfMonth: 10,
        dayName: 'Kamis',
        weekOfYear: 50,
        month: 12,
        monthName: 'Desember',
        quarter: 4,
        year: 2026,
        isWeekend: false,
      },
      ebook: {
        ebookKey: 1,
        ebookId: '11111111-1111-4111-8111-111111111111',
        title: 'Arsitektur Data Warehouse',
        authorName: 'Budi Santoso',
        currentPrice: 100_000,
        ratingAvg: 4.9,
        reviewCount: 12,
        latestSawScore: 0.92,
        latestSawRank: 1,
        isTopSaw: true,
      },
      category: {
        categoryKey: 1,
        categoryId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        name: 'Basis Data',
        slug: 'basis-data',
      },
      customer: {
        customerKey: 2,
        userId: 'cust-2',
        fullName: 'Andi Wijaya',
        email: 'andi@example.com',
        rfmSegment: 'POTENTIAL',
      },
      paymentMethod: {
        paymentMethodKey: 1,
        provider: 'xendit',
        paymentMethod: 'QRIS',
        displayLabel: 'QRIS Dinamis (Xendit)',
        mdrRate: 0.007,
      },
    },
  ]
}

describe('BI Data Warehouse Pure Helpers', () => {
  it('converts dates accurately to DimDate surrogate keys and metadata', () => {
    const dt = new Date('2026-12-13T10:30:00Z') // Sunday
    expect(toDateKey(dt)).toBe(20261213)
    expect(isoDateToDateKey('2026-12-13')).toBe(20261213)
    expect(dateKeyToIsoDate(20261213)).toBe('2026-12-13')

    const dimRow = buildDimDateRow(dt)
    expect(dimRow.dayOfWeek).toBe(0)
    expect(dimRow.dayName).toBe('Minggu')
    expect(dimRow.month).toBe(12)
    expect(dimRow.monthName).toBe('Desember')
    expect(dimRow.quarter).toBe(4)
    expect(dimRow.isWeekend).toBe(true)
  })

  it('resolves payment method MDR and computes net revenue without negative values', () => {
    const qris = resolvePaymentMethodMeta('xendit', 'QRIS', 100_000)
    expect(qris.mdrRate).toBe(0.007)
    expect(calculateMdrBreakdown(100_000, qris.mdrRate)).toEqual({
      grossAmount: 100_000,
      mdrFeeAmount: 700,
      netRevenueAmount: 99_300,
    })

    const free = resolvePaymentMethodMeta('xendit', 'QRIS', 0)
    expect(free.provider).toBe('free')
    expect(free.paymentMethod).toBe('FREE')
    expect(free.mdrRate).toBe(0)
    expect(calculateMdrBreakdown(0, free.mdrRate)).toEqual({
      grossAmount: 0,
      mdrFeeAmount: 0,
      netRevenueAmount: 0,
    })
  })

  it('classifies all 6 RFM customer segments deterministically', () => {
    expect(
      classifyRfmSegment({
        totalPaidOrders: 4,
        totalLifetimeSpend: 350_000,
        recencyDays: 10,
        accountAgeDays: 90,
      }),
    ).toBe('CHAMPION')

    expect(
      classifyRfmSegment({
        totalPaidOrders: 2,
        totalLifetimeSpend: 120_000,
        recencyDays: 40,
        accountAgeDays: 80,
      }),
    ).toBe('LOYAL')

    expect(
      classifyRfmSegment({
        totalPaidOrders: 1,
        totalLifetimeSpend: 75_000,
        recencyDays: 12,
        accountAgeDays: 20,
      }),
    ).toBe('POTENTIAL')

    expect(
      classifyRfmSegment({
        totalPaidOrders: 0,
        totalLifetimeSpend: 0,
        recencyDays: null,
        accountAgeDays: 15,
      }),
    ).toBe('NEW')

    expect(
      classifyRfmSegment({
        totalPaidOrders: 1,
        totalLifetimeSpend: 75_000,
        recencyDays: 60,
        accountAgeDays: 100,
      }),
    ).toBe('AT_RISK')

    expect(
      classifyRfmSegment({
        totalPaidOrders: 1,
        totalLifetimeSpend: 75_000,
        recencyDays: 120,
        accountAgeDays: 200,
      }),
    ).toBe('INACTIVE')
  })

  it('computes honest Period-over-Period growth percentages', () => {
    expect(calculateGrowthPct(150, 100)).toBe(50)
    expect(calculateGrowthPct(75, 100)).toBe(-25)
    expect(calculateGrowthPct(0, 0)).toBe(0)
    expect(calculateGrowthPct(100, 0)).toBeNull()
  })

  it('rolls up dates cleanly across OLAP granularities', () => {
    const dim = {
      dateKey: 20261215,
      dayOfMonth: 15,
      weekOfYear: 51,
      month: 12,
      monthName: 'Desember',
      quarter: 4,
      year: 2026,
    }

    expect(resolveTimeBucket(dim, 'day').key).toBe('2026-12-15')
    expect(resolveTimeBucket(dim, 'week').key).toBe('2026-W51')
    expect(resolveTimeBucket(dim, 'month')).toMatchObject({
      key: '2026-12',
      label: 'Desember 2026',
    })
    expect(resolveTimeBucket(dim, 'quarter').key).toBe('2026-Q4')
    expect(resolveTimeBucket(dim, 'year').key).toBe('2026')
  })

  it('computes sales forecast with trend direction and confidence grading', () => {
    const empty = computeSalesForecast([], 14, 60)
    expect(empty.confidenceLevel).toBe('INSUFFICIENT')
    expect(empty.forecast).toHaveLength(0)

    const growingHistory = Array.from({ length: 16 }, (_, idx) => ({
      date: `2026-11-${String(idx + 1).padStart(2, '0')}`,
      revenue: 100_000 + idx * 25_000,
      units: 2 + Math.floor(idx / 3),
      transactions: 1 + Math.floor(idx / 4),
    }))

    const result = computeSalesForecast(growingHistory, 7, 60)
    expect(result.confidenceLevel).toBe('HIGH')
    expect(result.trendDirection).toBe('UP')
    expect(result.forecast).toHaveLength(7)
    expect(result.projectedTotalRevenue).toBeGreaterThan(0)
    expect(result.forecast.every((pt) => pt.lowerBoundRevenue >= 0)).toBe(true)
    expect(result.forecast.every((pt) => pt.upperBoundRevenue >= pt.projectedRevenue)).toBe(true)
  })
})

describe('BiService OLAP, Funnel, SAW Impact, RFM & Export', () => {
  const sampleFacts = createSampleFacts()
  const sampleFunnel: FactOrderFunnelRow[] = [
    {
      dateKey: 20261201,
      totalOrdersCreated: 4,
      paidOrdersCount: 2,
      pendingOrdersCount: 1,
      expiredOrdersCount: 1,
      cancelledOrdersCount: 0,
      failedOrdersCount: 0,
      accessesGrantedCount: 3,
      newCustomersCount: 2,
      grossOrderValue: 400_000,
      paidOrderValue: 280_000,
      conversionRatePct: 50,
    },
  ]
  const sampleCustomers: DimCustomerSummaryRow[] = [
    {
      customerKey: 1,
      userId: 'cust-1',
      fullName: 'Siti Aminah',
      email: 'siti@example.com',
      registeredDateKey: 20261001,
      firstOrderDateKey: 20261101,
      lastOrderDateKey: 20261201,
      recencyDays: 14,
      totalPaidOrders: 3,
      totalLifetimeSpend: 280_000,
      rfmSegment: 'CHAMPION',
      isActive: true,
    },
    {
      customerKey: 2,
      userId: 'cust-2',
      fullName: 'Andi Wijaya',
      email: 'andi@example.com',
      registeredDateKey: 20261201,
      firstOrderDateKey: 20261210,
      lastOrderDateKey: 20261210,
      recencyDays: 5,
      totalPaidOrders: 1,
      totalLifetimeSpend: 100_000,
      rfmSegment: 'POTENTIAL',
      isActive: true,
    },
    {
      customerKey: 3,
      userId: 'cust-3',
      fullName: 'Dewi Lestari',
      email: 'dewi@example.com',
      registeredDateKey: 20261210,
      firstOrderDateKey: null,
      lastOrderDateKey: null,
      recencyDays: null,
      totalPaidOrders: 0,
      totalLifetimeSpend: 0,
      rfmSegment: 'NEW',
      isActive: true,
    },
  ]
  const sampleEbooks: DimEbookSummaryRow[] = [
    {
      ebookKey: 1,
      ebookId: '11111111-1111-4111-8111-111111111111',
      title: 'Arsitektur Data Warehouse',
      authorName: 'Budi Santoso',
      categoryId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      categoryName: 'Basis Data',
      currentPrice: 100_000,
      ratingAvg: 4.9,
      reviewCount: 12,
      salesCount: 2,
      latestSawScore: 0.92,
      latestSawRank: 1,
      isTopSaw: true,
      isActive: true,
    },
    {
      ebookKey: 2,
      ebookId: '22222222-2222-4222-8222-222222222222',
      title: 'Pengantar Jaringan',
      authorName: 'Rudi Hartono',
      categoryId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      categoryName: 'Jaringan',
      currentPrice: 80_000,
      ratingAvg: 4.2,
      reviewCount: 4,
      salesCount: 1,
      latestSawScore: 0.65,
      latestSawRank: 6,
      isTopSaw: false,
      isActive: true,
    },
  ]

  function createService() {
    const repo = {
      findFactSales: vi.fn().mockResolvedValue(sampleFacts),
      findFactOrderFunnel: vi.fn().mockResolvedValue(sampleFunnel),
      findDimCustomers: vi.fn().mockResolvedValue(sampleCustomers),
      findDimEbooks: vi.fn().mockResolvedValue(sampleEbooks),
      findDimCategories: vi.fn().mockResolvedValue([]),
      findDimPaymentMethods: vi.fn().mockResolvedValue([]),
      getLatestSalesDateKey: vi.fn().mockResolvedValue(20261210),
      getWarehouseStatus: vi.fn().mockResolvedValue(createSampleWarehouseStatus()),
    } as unknown as BiRepository

    const etl = {
      runEtl: vi.fn(),
    } as unknown as BiEtlService

    return new BiService(repo, etl)
  }

  it('aggregates OLAP cube by category with accurate revenue shares and distinct transaction counts', async () => {
    const service = createService()
    const cube = await service.getOlapCube({
      groupBy: 'category',
      granularity: 'day',
      sortBy: 'grossRevenue',
      sortOrder: 'desc',
      limit: 50,
    })

    expect(cube.totals.grossRevenue).toBe(280_000)
    expect(cube.totals.transactionsCount).toBe(2)
    expect(cube.totals.unitsSold).toBe(3)
    expect(cube.rows).toHaveLength(2)
    expect(cube.rows[0]?.label).toBe('Basis Data')
    expect(cube.rows[0]?.grossRevenue).toBe(200_000)
    expect(cube.rows[0]?.unitsSold).toBe(2)
    expect(cube.rows[0]?.transactionsCount).toBe(2)
  })

  it('computes real funnel conversion and SAW impact uplift from DW facts', async () => {
    const service = createService()
    const funnel = await service.getFunnelAnalysis({})
    expect(funnel.summary.totalOrdersCreated).toBe(4)
    expect(funnel.summary.paidOrdersCount).toBe(2)
    expect(funnel.summary.orderToPaidRatePct).toBe(50)
    expect(funnel.summary.realizedValuePct).toBe(70)

    const sawImpact = await service.getSawImpactAnalysis({})
    expect(sawImpact.comparison.topSaw.unitsSold).toBe(2)
    expect(sawImpact.comparison.regular.unitsSold).toBe(1)
    expect(sawImpact.comparison.upliftUnitsPerBookPct).toBe(100)
  })

  it('computes monthly revenue target progress from configured target', async () => {
    const service = createService()
    const originalTarget = env.BI_MONTHLY_REVENUE_TARGET
    env.BI_MONTHLY_REVENUE_TARGET = 500_000

    try {
      const overview = await service.getOverview({ period: 'ALL' })
      expect(overview.monthlyTarget.targetAmount).toBe(500_000)
      expect(overview.monthlyTarget.achievedAmount).toBe(280_000)
      expect(overview.monthlyTarget.achievementPct).toBe(56)
      expect(overview.monthlyTarget.remainingAmount).toBe(220_000)
      expect(overview.monthlyTarget.isAchieved).toBe(false)
    } finally {
      env.BI_MONTHLY_REVENUE_TARGET = originalTarget
    }
  })

  it('computes customer RFM distribution and CSV export with Data Warehouse header', async () => {
    const service = createService()
    const rfm = await service.getCustomerRfmAnalysis({ limit: 10 })
    expect(rfm.summary.totalCustomers).toBe(3)
    expect(rfm.summary.payingCustomersCount).toBe(2)
    expect(rfm.summary.repeatBuyersCount).toBe(1)
    expect(rfm.summary.repeatBuyerRatePct).toBe(50)

    const csvExport = await service.exportOlapDataset({
      groupBy: 'category',
      granularity: 'day',
      sortBy: 'grossRevenue',
      sortOrder: 'desc',
      limit: 50,
      format: 'csv',
    })
    expect(csvExport.contentType).toContain('text/csv')
    expect(csvExport.content).toContain('DATA WAREHOUSE (SCHEMA dw)')
    expect(csvExport.content).toContain('Basis Data')
    expect(csvExport.content).not.toContain('DATA SIMULASI')
  })
})
