import { env } from '../../config/env.js'
import {
  calculateGrowthPct,
  computeSalesForecast,
  dateKeyToIsoDate,
  escapeCsvCell,
  resolveTimeBucket,
  roundCurrency,
  type DailySeriesPoint,
  type SalesForecastResult,
} from './bi-analytics.helpers.js'
import { biEtlService, type BiEtlService } from './bi-etl.service.js'
import { biRepository, type BiRepository, type FactSalesWithDims } from './bi.repository.js'
import type {
  BiCustomerRfmQuery,
  BiDateRangeQuery,
  BiExportQuery,
  BiForecastQuery,
  BiOlapCubeQuery,
  BiOverviewQuery,
  BiPeriod,
  RfmSegmentValue,
  RunEtlBody,
} from './bi.schema.js'
import { rfmSegmentValues } from './bi.schema.js'

const RFM_SEGMENT_META: Record<
  RfmSegmentValue,
  { label: string; description: string; actionHint: string }
> = {
  CHAMPION: {
    label: 'Champion',
    description: 'Aktif dalam 30 hari, minimal 3 pesanan lunas, belanja >= Rp 200.000.',
    actionHint: 'Pertahankan dengan akses awal katalog baru atau bundel eksklusif.',
  },
  LOYAL: {
    label: 'Loyal',
    description: 'Aktif dalam 60 hari dengan minimal 2 transaksi lunas.',
    actionHint: 'Tawarkan rekomendasi SAW lintas kategori untuk naik ke Champion.',
  },
  POTENTIAL: {
    label: 'Potensial',
    description: 'Baru menyelesaikan 1 transaksi lunas dalam 30 hari terakhir.',
    actionHint: 'Dorong pembelian kedua lewat rekomendasi buku sejenis.',
  },
  NEW: {
    label: 'Pengguna Baru',
    description: 'Terdaftar dalam 30 hari terakhir dan belum memiliki transaksi lunas.',
    actionHint: 'Arahkan ke e-book terlaris/gratis untuk konversi transaksi pertama.',
  },
  AT_RISK: {
    label: 'Berisiko Churn',
    description: 'Pernah bertransaksi namun tidak membeli lagi selama 31-90 hari.',
    actionHint: 'Kirim pengingat katalog terbaru pada kategori minat sebelumnya.',
  },
  INACTIVE: {
    label: 'Tidak Aktif',
    description: 'Tidak ada transaksi > 90 hari atau akun lama belum pernah membeli.',
    actionHint: 'Evaluasi re-engagement katalog atau promosi musiman.',
  },
}

function addUtcDays(isoDate: string, days: number): string {
  const dt = new Date(`${isoDate}T00:00:00Z`)
  dt.setUTCDate(dt.getUTCDate() + days)
  return dt.toISOString().slice(0, 10)
}

function diffDaysInclusive(startIso: string, endIso: string): number {
  const start = new Date(`${startIso}T00:00:00Z`).getTime()
  const end = new Date(`${endIso}T00:00:00Z`).getTime()
  return Math.max(1, Math.round((end - start) / 86_400_000) + 1)
}

function resolveOverviewRange(
  period: BiPeriod,
  customStart?: string,
  customEnd?: string,
): {
  startDate?: string
  endDate?: string
  previousStartDate?: string
  previousEndDate?: string
  periodLabel: string
} {
  const todayIso = new Date().toISOString().slice(0, 10)

  if (period === 'ALL') {
    return {
      periodLabel: 'Seluruh Riwayat Data Warehouse',
    }
  }

  if (period === 'CUSTOM') {
    const start = customStart
    const end = customEnd ?? todayIso
    if (start && end) {
      const span = diffDaysInclusive(start, end)
      return {
        startDate: start,
        endDate: end,
        previousStartDate: addUtcDays(start, -span),
        previousEndDate: addUtcDays(start, -1),
        periodLabel: `Rentang Kustom (${start} s/d ${end})`,
      }
    }
    return {
      startDate: start,
      endDate: customEnd,
      periodLabel: 'Rentang Kustom',
    }
  }

  if (period === 'YTD') {
    const year = Number(todayIso.slice(0, 4))
    const start = `${year}-01-01`
    const prevStart = `${year - 1}-01-01`
    const prevEnd = `${year - 1}-${todayIso.slice(5)}`
    return {
      startDate: start,
      endDate: todayIso,
      previousStartDate: prevStart,
      previousEndDate: prevEnd,
      periodLabel: `Tahun Berjalan (${year} YTD)`,
    }
  }

  const days = period === '7D' ? 7 : period === '90D' ? 90 : 30
  const start = addUtcDays(todayIso, -(days - 1))
  const prevEnd = addUtcDays(start, -1)
  const prevStart = addUtcDays(prevEnd, -(days - 1))
  const labelMap: Record<'7D' | '30D' | '90D', string> = {
    '7D': '7 Hari Terakhir',
    '30D': '30 Hari Terakhir',
    '90D': '90 Hari Terakhir',
  }

  return {
    startDate: start,
    endDate: todayIso,
    previousStartDate: prevStart,
    previousEndDate: prevEnd,
    periodLabel: labelMap[period],
  }
}

function summarizeFacts(rows: FactSalesWithDims[]) {
  let grossRevenue = 0
  let mdrFeeTotal = 0
  let netRevenue = 0
  let unitsSold = 0
  let topSawRevenue = 0
  let topSawUnits = 0
  const txSet = new Set<string>()
  const customerSet = new Set<string>()

  for (const row of rows) {
    grossRevenue += row.grossAmount
    mdrFeeTotal += row.mdrFeeAmount
    netRevenue += row.netRevenueAmount
    unitsSold += row.quantity
    txSet.add(row.transactionId)
    customerSet.add(row.customer.userId)
    if (row.isTopSawBook) {
      topSawRevenue += row.grossAmount
      topSawUnits += row.quantity
    }
  }

  grossRevenue = roundCurrency(grossRevenue)
  mdrFeeTotal = roundCurrency(mdrFeeTotal)
  netRevenue = roundCurrency(netRevenue)
  topSawRevenue = roundCurrency(topSawRevenue)

  const transactionsCount = txSet.size
  const averageOrderValue =
    transactionsCount > 0 ? roundCurrency(grossRevenue / transactionsCount) : 0
  const topSawRevenueSharePct =
    grossRevenue > 0 ? Math.round((topSawRevenue / grossRevenue) * 1000) / 10 : 0

  return {
    grossRevenue,
    mdrFeeTotal,
    netRevenue,
    transactionsCount,
    unitsSold,
    uniqueBuyersCount: customerSet.size,
    averageOrderValue,
    topSawRevenue,
    topSawUnits,
    topSawRevenueSharePct,
  }
}

export class BiService {
  constructor(
    private repo: BiRepository = biRepository,
    private etl: BiEtlService = biEtlService,
  ) {}

  async runEtl(body: RunEtlBody, triggeredBy: string) {
    return this.etl.runEtl(body, triggeredBy)
  }

  async getWarehouseStatus() {
    return this.repo.getWarehouseStatus()
  }

  async getOverview(query: BiOverviewQuery) {
    const todayIso = new Date().toISOString().slice(0, 10)
    const monthlyStartDate = `${todayIso.slice(0, 7)}-01`
    const resolved = resolveOverviewRange(query.period, query.startDate, query.endDate)

    const [
      currentFacts,
      previousFacts,
      currentFunnels,
      previousFunnels,
      monthlyFacts,
      warehouseStatus,
      latestSalesDateKey,
      categories,
      paymentMethods,
    ] = await Promise.all([
      this.repo.findFactSales({ startDate: resolved.startDate, endDate: resolved.endDate }),
      resolved.previousStartDate && resolved.previousEndDate
        ? this.repo.findFactSales({
            startDate: resolved.previousStartDate,
            endDate: resolved.previousEndDate,
          })
        : Promise.resolve([]),
      this.repo.findFactOrderFunnel(resolved.startDate, resolved.endDate),
      resolved.previousStartDate && resolved.previousEndDate
        ? this.repo.findFactOrderFunnel(resolved.previousStartDate, resolved.previousEndDate)
        : Promise.resolve([]),
      this.repo.findFactSales({ startDate: monthlyStartDate, endDate: todayIso }),
      this.repo.getWarehouseStatus(),
      this.repo.getLatestSalesDateKey(),
      this.repo.findDimCategories(),
      this.repo.findDimPaymentMethods(),
    ])

    const current = summarizeFacts(currentFacts)
    const previous = summarizeFacts(previousFacts)
    const monthlyAchieved = summarizeFacts(monthlyFacts).grossRevenue
    const monthlyTargetAmount =
      env.BI_MONTHLY_REVENUE_TARGET > 0 ? roundCurrency(env.BI_MONTHLY_REVENUE_TARGET) : null

    const currentOrdersCreated = currentFunnels.reduce((s, r) => s + r.totalOrdersCreated, 0)
    const currentPaidOrders = currentFunnels.reduce((s, r) => s + r.paidOrdersCount, 0)
    const currentAccessesGranted = currentFunnels.reduce((s, r) => s + r.accessesGrantedCount, 0)
    const currentNewCustomers = currentFunnels.reduce((s, r) => s + r.newCustomersCount, 0)
    const currentConversionPct =
      currentOrdersCreated > 0
        ? Math.round((currentPaidOrders / currentOrdersCreated) * 1000) / 10
        : 0

    const prevOrdersCreated = previousFunnels.reduce((s, r) => s + r.totalOrdersCreated, 0)
    const prevPaidOrders = previousFunnels.reduce((s, r) => s + r.paidOrdersCount, 0)
    const prevConversionPct =
      prevOrdersCreated > 0 ? Math.round((prevPaidOrders / prevOrdersCreated) * 1000) / 10 : 0

    const hasComparison = Boolean(resolved.previousStartDate && resolved.previousEndDate)

    return {
      period: {
        code: query.period,
        label: resolved.periodLabel,
        startDate: resolved.startDate ?? null,
        endDate: resolved.endDate ?? null,
        previousStartDate: resolved.previousStartDate ?? null,
        previousEndDate: resolved.previousEndDate ?? null,
        latestSalesDateInDw: latestSalesDateKey ? dateKeyToIsoDate(latestSalesDateKey) : null,
      },
      kpis: {
        grossRevenue: {
          current: current.grossRevenue,
          previous: hasComparison ? previous.grossRevenue : null,
          growthPct: hasComparison
            ? calculateGrowthPct(current.grossRevenue, previous.grossRevenue)
            : null,
        },
        netRevenue: {
          current: current.netRevenue,
          previous: hasComparison ? previous.netRevenue : null,
          growthPct: hasComparison
            ? calculateGrowthPct(current.netRevenue, previous.netRevenue)
            : null,
        },
        mdrFeeTotal: {
          current: current.mdrFeeTotal,
          previous: hasComparison ? previous.mdrFeeTotal : null,
          growthPct: hasComparison
            ? calculateGrowthPct(current.mdrFeeTotal, previous.mdrFeeTotal)
            : null,
        },
        transactionsCount: {
          current: current.transactionsCount,
          previous: hasComparison ? previous.transactionsCount : null,
          growthPct: hasComparison
            ? calculateGrowthPct(current.transactionsCount, previous.transactionsCount)
            : null,
        },
        unitsSold: {
          current: current.unitsSold,
          previous: hasComparison ? previous.unitsSold : null,
          growthPct: hasComparison
            ? calculateGrowthPct(current.unitsSold, previous.unitsSold)
            : null,
        },
        averageOrderValue: {
          current: current.averageOrderValue,
          previous: hasComparison ? previous.averageOrderValue : null,
          growthPct: hasComparison
            ? calculateGrowthPct(current.averageOrderValue, previous.averageOrderValue)
            : null,
        },
        conversionRatePct: {
          current: currentConversionPct,
          previous: hasComparison ? prevConversionPct : null,
          growthPct: hasComparison
            ? Math.round((currentConversionPct - prevConversionPct) * 10) / 10
            : null,
        },
        topSawRevenueSharePct: {
          current: current.topSawRevenueSharePct,
          previous: hasComparison ? previous.topSawRevenueSharePct : null,
          growthPct: hasComparison
            ? Math.round((current.topSawRevenueSharePct - previous.topSawRevenueSharePct) * 10) / 10
            : null,
        },
      },
      monthlyTarget: {
        monthKey: todayIso.slice(0, 7),
        monthStartDate: monthlyStartDate,
        monthEndDate: todayIso,
        targetAmount: monthlyTargetAmount,
        achievedAmount: monthlyAchieved,
        achievementPct:
          monthlyTargetAmount !== null
            ? Math.round((monthlyAchieved / monthlyTargetAmount) * 1000) / 10
            : null,
        remainingAmount:
          monthlyTargetAmount !== null
            ? Math.max(0, roundCurrency(monthlyTargetAmount - monthlyAchieved))
            : null,
        isAchieved: monthlyTargetAmount !== null && monthlyAchieved >= monthlyTargetAmount,
      },
      activitySummary: {
        ordersCreated: currentOrdersCreated,
        paidOrders: currentPaidOrders,
        accessesGranted: currentAccessesGranted,
        newCustomers: currentNewCustomers,
        uniqueBuyers: current.uniqueBuyersCount,
      },
      availableFilters: {
        categories,
        paymentMethods,
        rfmSegments: rfmSegmentValues.map((seg) => ({
          value: seg,
          label: RFM_SEGMENT_META[seg].label,
        })),
      },
      warehouse: {
        schema: warehouseStatus.schema,
        lastSyncedAt: warehouseStatus.lastSuccessfulRun?.finishedAt ?? null,
        isInSync: warehouseStatus.oltpParity.isInSync,
        pendingSyncItems: warehouseStatus.oltpParity.pendingSyncItems,
        factSalesCount: warehouseStatus.tables.factSales,
      },
    }
  }

  async getOlapCube(query: BiOlapCubeQuery) {
    const [facts, warehouseStatus] = await Promise.all([
      this.repo.findFactSales({
        startDate: query.startDate,
        endDate: query.endDate,
        categoryId: query.categoryId,
        paymentMethod: query.paymentMethod,
        rfmSegment: query.rfmSegment,
        isTopSaw: query.isTopSaw,
      }),
      this.repo.getWarehouseStatus(),
    ])

    interface CubeAccumulator {
      key: string
      label: string
      sortKey: string
      grossRevenue: number
      mdrFeeAmount: number
      netRevenue: number
      unitsSold: number
      topSawUnitsSold: number
      topSawRevenue: number
      transactionIds: Set<string>
      customerIds: Set<string>
      ebookIds: Set<string>
      meta: Record<string, unknown>
    }

    const bucketMap = new Map<string, CubeAccumulator>()

    for (const row of facts) {
      let key = ''
      let label = ''
      let sortKey = ''
      let meta: Record<string, unknown> = {}

      switch (query.groupBy) {
        case 'date': {
          const tb = resolveTimeBucket(row.date, query.granularity)
          key = tb.key
          label = tb.label
          sortKey = tb.sortKey
          meta = { granularity: query.granularity, year: row.date.year, quarter: row.date.quarter }
          break
        }
        case 'category': {
          key = row.category.categoryId
          label = row.category.name
          sortKey = row.category.name
          meta = {
            categoryId: row.category.categoryId,
            slug: row.category.slug,
            canDrillDownTo: 'ebook',
          }
          break
        }
        case 'ebook': {
          key = row.ebook.ebookId
          label = row.ebook.title
          sortKey = row.ebook.title
          meta = {
            ebookId: row.ebook.ebookId,
            authorName: row.ebook.authorName,
            categoryId: row.category.categoryId,
            categoryName: row.category.name,
            currentPrice: row.ebook.currentPrice,
            ratingAvg: row.ebook.ratingAvg,
            reviewCount: row.ebook.reviewCount,
            latestSawScore: row.ebook.latestSawScore,
            latestSawRank: row.ebook.latestSawRank,
            isTopSaw: row.ebook.isTopSaw,
          }
          break
        }
        case 'paymentMethod': {
          key = `${row.paymentMethod.provider}:${row.paymentMethod.paymentMethod}`
          label = row.paymentMethod.displayLabel
          sortKey = row.paymentMethod.displayLabel
          meta = {
            provider: row.paymentMethod.provider,
            paymentMethod: row.paymentMethod.paymentMethod,
            mdrRate: row.paymentMethod.mdrRate,
          }
          break
        }
        case 'customerSegment': {
          const seg = row.customer.rfmSegment
          key = seg
          label = RFM_SEGMENT_META[seg].label
          sortKey = seg
          meta = {
            rfmSegment: seg,
            description: RFM_SEGMENT_META[seg].description,
          }
          break
        }
        case 'sawTier': {
          key = row.isTopSawBook ? 'TOP_SAW' : 'REGULAR'
          label = row.isTopSawBook ? 'Top 5 Rekomendasi SAW' : 'Katalog Non-Top SAW'
          sortKey = row.isTopSawBook ? '1_TOP_SAW' : '2_REGULAR'
          meta = { isTopSaw: row.isTopSawBook }
          break
        }
      }

      let acc = bucketMap.get(key)
      if (!acc) {
        acc = {
          key,
          label,
          sortKey,
          grossRevenue: 0,
          mdrFeeAmount: 0,
          netRevenue: 0,
          unitsSold: 0,
          topSawUnitsSold: 0,
          topSawRevenue: 0,
          transactionIds: new Set(),
          customerIds: new Set(),
          ebookIds: new Set(),
          meta,
        }
        bucketMap.set(key, acc)
      }

      acc.grossRevenue += row.grossAmount
      acc.mdrFeeAmount += row.mdrFeeAmount
      acc.netRevenue += row.netRevenueAmount
      acc.unitsSold += row.quantity
      acc.transactionIds.add(row.transactionId)
      acc.customerIds.add(row.customer.userId)
      acc.ebookIds.add(row.ebook.ebookId)
      if (row.isTopSawBook) {
        acc.topSawUnitsSold += row.quantity
        acc.topSawRevenue += row.grossAmount
      }
    }

    const totals = summarizeFacts(facts)
    const rawRows = Array.from(bucketMap.values()).map((acc) => {
      const grossRevenue = roundCurrency(acc.grossRevenue)
      const mdrFeeAmount = roundCurrency(acc.mdrFeeAmount)
      const netRevenue = roundCurrency(acc.netRevenue)
      const transactionsCount = acc.transactionIds.size
      const averageOrderValue =
        transactionsCount > 0 ? roundCurrency(grossRevenue / transactionsCount) : 0
      const shareOfRevenuePct =
        totals.grossRevenue > 0
          ? Math.round((grossRevenue / totals.grossRevenue) * 1000) / 10
          : 0

      return {
        key: acc.key,
        label: acc.label,
        sortKey: acc.sortKey,
        grossRevenue,
        mdrFeeAmount,
        netRevenue,
        unitsSold: acc.unitsSold,
        transactionsCount,
        uniqueBuyersCount: acc.customerIds.size,
        distinctEbooksCount: acc.ebookIds.size,
        averageOrderValue,
        shareOfRevenuePct,
        topSawUnitsSold: acc.topSawUnitsSold,
        topSawRevenue: roundCurrency(acc.topSawRevenue),
        meta: acc.meta,
      }
    })

    const direction = query.sortOrder === 'asc' ? 1 : -1
    rawRows.sort((a, b) => {
      if (query.groupBy === 'date' && query.sortBy === 'label') {
        return a.sortKey.localeCompare(b.sortKey) * direction
      }
      if (query.sortBy === 'label') {
        return a.label.localeCompare(b.label) * direction
      }
      const diff = (a[query.sortBy] - b[query.sortBy]) * direction
      return diff !== 0 ? diff : a.sortKey.localeCompare(b.sortKey)
    })

    const rows = rawRows.slice(0, query.limit).map((r) => ({
      key: r.key,
      label: r.label,
      grossRevenue: r.grossRevenue,
      mdrFeeAmount: r.mdrFeeAmount,
      netRevenue: r.netRevenue,
      unitsSold: r.unitsSold,
      transactionsCount: r.transactionsCount,
      uniqueBuyersCount: r.uniqueBuyersCount,
      distinctEbooksCount: r.distinctEbooksCount,
      averageOrderValue: r.averageOrderValue,
      shareOfRevenuePct: r.shareOfRevenuePct,
      topSawUnitsSold: r.topSawUnitsSold,
      topSawRevenue: r.topSawRevenue,
      meta: r.meta,
    }))

    return {
      dimensions: {
        groupBy: query.groupBy,
        granularity: query.groupBy === 'date' ? query.granularity : null,
      },
      filters: {
        startDate: query.startDate ?? null,
        endDate: query.endDate ?? null,
        categoryId: query.categoryId ?? null,
        paymentMethod: query.paymentMethod ?? null,
        rfmSegment: query.rfmSegment ?? null,
        isTopSaw: query.isTopSaw ?? null,
      },
      totals,
      totalGroups: rawRows.length,
      rows,
      warehouse: {
        schema: warehouseStatus.schema,
        lastSyncedAt: warehouseStatus.lastSuccessfulRun?.finishedAt ?? null,
        isInSync: warehouseStatus.oltpParity.isInSync,
      },
    }
  }

  async getFunnelAnalysis(query: BiDateRangeQuery) {
    const [funnelRows, warehouseStatus] = await Promise.all([
      this.repo.findFactOrderFunnel(query.startDate, query.endDate),
      this.repo.getWarehouseStatus(),
    ])

    let totalOrdersCreated = 0
    let paidOrdersCount = 0
    let pendingOrdersCount = 0
    let expiredOrdersCount = 0
    let cancelledOrdersCount = 0
    let failedOrdersCount = 0
    let accessesGrantedCount = 0
    let newCustomersCount = 0
    let grossOrderValue = 0
    let paidOrderValue = 0

    for (const row of funnelRows) {
      totalOrdersCreated += row.totalOrdersCreated
      paidOrdersCount += row.paidOrdersCount
      pendingOrdersCount += row.pendingOrdersCount
      expiredOrdersCount += row.expiredOrdersCount
      cancelledOrdersCount += row.cancelledOrdersCount
      failedOrdersCount += row.failedOrdersCount
      accessesGrantedCount += row.accessesGrantedCount
      newCustomersCount += row.newCustomersCount
      grossOrderValue += row.grossOrderValue
      paidOrderValue += row.paidOrderValue
    }

    grossOrderValue = roundCurrency(grossOrderValue)
    paidOrderValue = roundCurrency(paidOrderValue)

    const orderToPaidRatePct =
      totalOrdersCreated > 0
        ? Math.round((paidOrdersCount / totalOrdersCreated) * 1000) / 10
        : 0
    const realizedValuePct =
      grossOrderValue > 0 ? Math.round((paidOrderValue / grossOrderValue) * 1000) / 10 : 0
    const dropOffFromCreatedPct =
      totalOrdersCreated > 0
        ? Math.round(((totalOrdersCreated - paidOrdersCount) / totalOrdersCreated) * 1000) / 10
        : 0

    const stages = [
      {
        id: 'orders_created',
        label: 'Pesanan Dibuat (Checkout)',
        count: totalOrdersCreated,
        percentageOfBase: totalOrdersCreated > 0 ? 100 : 0,
        dropOffPct: null as number | null,
      },
      {
        id: 'orders_paid',
        label: 'Pembayaran Terverifikasi (Lunas)',
        count: paidOrdersCount,
        percentageOfBase: orderToPaidRatePct,
        dropOffPct: dropOffFromCreatedPct,
      },
      {
        id: 'access_granted',
        label: 'Lisensi Baca E-Book Terbit',
        count: accessesGrantedCount,
        percentageOfBase:
          totalOrdersCreated > 0
            ? Math.min(100, Math.round((accessesGrantedCount / totalOrdersCreated) * 1000) / 10)
            : 0,
        dropOffPct: null as number | null,
      },
    ]

    return {
      period: {
        startDate: query.startDate ?? null,
        endDate: query.endDate ?? null,
      },
      summary: {
        totalOrdersCreated,
        paidOrdersCount,
        pendingOrdersCount,
        expiredOrdersCount,
        cancelledOrdersCount,
        failedOrdersCount,
        accessesGrantedCount,
        newCustomersCount,
        grossOrderValue,
        paidOrderValue,
        orderToPaidRatePct,
        realizedValuePct,
      },
      stages,
      statusBreakdown: [
        { status: 'PAID', label: 'Lunas', count: paidOrdersCount },
        { status: 'PENDING', label: 'Menunggu Bayar', count: pendingOrdersCount },
        { status: 'EXPIRED', label: 'Kedaluwarsa', count: expiredOrdersCount },
        { status: 'CANCELLED', label: 'Dibatalkan', count: cancelledOrdersCount },
        { status: 'FAILED', label: 'Gagal', count: failedOrdersCount },
      ],
      dailySeries: funnelRows.map((row) => ({
        date: dateKeyToIsoDate(row.dateKey),
        totalOrdersCreated: row.totalOrdersCreated,
        paidOrdersCount: row.paidOrdersCount,
        accessesGrantedCount: row.accessesGrantedCount,
        newCustomersCount: row.newCustomersCount,
        conversionRatePct: row.conversionRatePct,
      })),
      warehouse: {
        lastSyncedAt: warehouseStatus.lastSuccessfulRun?.finishedAt ?? null,
      },
    }
  }

  async getSawImpactAnalysis(query: BiDateRangeQuery) {
    const [facts, dimEbooks, warehouseStatus] = await Promise.all([
      this.repo.findFactSales({ startDate: query.startDate, endDate: query.endDate }),
      this.repo.findDimEbooks(),
      this.repo.getWarehouseStatus(),
    ])

    const activeEbooks = dimEbooks.filter((e) => e.isActive)
    const topSawCatalog = activeEbooks.filter((e) => e.isTopSaw)
    const regularCatalog = activeEbooks.filter((e) => !e.isTopSaw)

    const topSawFacts = facts.filter((f) => f.isTopSawBook)
    const regularFacts = facts.filter((f) => !f.isTopSawBook)

    const topStats = summarizeFacts(topSawFacts)
    const regStats = summarizeFacts(regularFacts)
    const allStats = summarizeFacts(facts)

    const topAvgUnitsPerBook =
      topSawCatalog.length > 0
        ? Math.round((topStats.unitsSold / topSawCatalog.length) * 100) / 100
        : 0
    const regAvgUnitsPerBook =
      regularCatalog.length > 0
        ? Math.round((regStats.unitsSold / regularCatalog.length) * 100) / 100
        : 0

    const topAvgRevenuePerBook =
      topSawCatalog.length > 0 ? Math.round(topStats.grossRevenue / topSawCatalog.length) : 0
    const regAvgRevenuePerBook =
      regularCatalog.length > 0 ? Math.round(regStats.grossRevenue / regularCatalog.length) : 0

    const avgTopSawScore =
      topSawCatalog.length > 0
        ? Math.round(
            (topSawCatalog.reduce((sum, b) => sum + b.latestSawScore, 0) / topSawCatalog.length) *
              10000,
          ) / 10000
        : 0

    // Performa riil per e-book Top SAW
    const salesByEbookId = new Map<string, { unitsSold: number; grossRevenue: number }>()
    for (const f of facts) {
      const cur = salesByEbookId.get(f.ebook.ebookId) ?? { unitsSold: 0, grossRevenue: 0 }
      cur.unitsSold += f.quantity
      cur.grossRevenue = roundCurrency(cur.grossRevenue + f.grossAmount)
      salesByEbookId.set(f.ebook.ebookId, cur)
    }

    const topSawBooks = topSawCatalog.map((book) => {
      const perf = salesByEbookId.get(book.ebookId) ?? { unitsSold: 0, grossRevenue: 0 }
      return {
        ebookId: book.ebookId,
        title: book.title,
        authorName: book.authorName,
        categoryName: book.categoryName,
        sawRank: book.latestSawRank,
        sawScore: book.latestSawScore,
        ratingAvg: book.ratingAvg,
        unitsSoldInPeriod: perf.unitsSold,
        grossRevenueInPeriod: perf.grossRevenue,
      }
    })

    return {
      period: {
        startDate: query.startDate ?? null,
        endDate: query.endDate ?? null,
      },
      comparison: {
        topSaw: {
          catalogBooksCount: topSawCatalog.length,
          unitsSold: topStats.unitsSold,
          grossRevenue: topStats.grossRevenue,
          netRevenue: topStats.netRevenue,
          revenueSharePct: allStats.topSawRevenueSharePct,
          avgUnitsPerBook: topAvgUnitsPerBook,
          avgRevenuePerBook: topAvgRevenuePerBook,
          avgSawScore: avgTopSawScore,
        },
        regular: {
          catalogBooksCount: regularCatalog.length,
          unitsSold: regStats.unitsSold,
          grossRevenue: regStats.grossRevenue,
          netRevenue: regStats.netRevenue,
          revenueSharePct:
            allStats.grossRevenue > 0
              ? Math.round((regStats.grossRevenue / allStats.grossRevenue) * 1000) / 10
              : 0,
          avgUnitsPerBook: regAvgUnitsPerBook,
          avgRevenuePerBook: regAvgRevenuePerBook,
        },
        upliftUnitsPerBookPct: calculateGrowthPct(topAvgUnitsPerBook, regAvgUnitsPerBook),
        upliftRevenuePerBookPct: calculateGrowthPct(topAvgRevenuePerBook, regAvgRevenuePerBook),
      },
      topSawBooks,
      warehouse: {
        lastSyncedAt: warehouseStatus.lastSuccessfulRun?.finishedAt ?? null,
      },
    }
  }

  async getCustomerRfmAnalysis(query: BiCustomerRfmQuery) {
    const [allCustomers, warehouseStatus] = await Promise.all([
      this.repo.findDimCustomers(),
      this.repo.getWarehouseStatus(),
    ])

    const totalCustomers = allCustomers.length
    const payingCustomers = allCustomers.filter((c) => c.totalPaidOrders > 0)
    const repeatBuyers = payingCustomers.filter((c) => c.totalPaidOrders >= 2)
    const totalLifetimeRevenue = roundCurrency(
      payingCustomers.reduce((sum, c) => sum + c.totalLifetimeSpend, 0),
    )

    const segmentDistribution = rfmSegmentValues.map((segment) => {
      const members = allCustomers.filter((c) => c.rfmSegment === segment)
      const totalSpend = roundCurrency(
        members.reduce((sum, c) => sum + c.totalLifetimeSpend, 0),
      )
      const avgSpend = members.length > 0 ? roundCurrency(totalSpend / members.length) : 0
      const sharePct =
        totalCustomers > 0 ? Math.round((members.length / totalCustomers) * 1000) / 10 : 0

      return {
        segment,
        label: RFM_SEGMENT_META[segment].label,
        description: RFM_SEGMENT_META[segment].description,
        actionHint: RFM_SEGMENT_META[segment].actionHint,
        customersCount: members.length,
        sharePct,
        totalSpend,
        avgSpend,
      }
    })

    const filteredCustomers = query.segment
      ? allCustomers.filter((c) => c.rfmSegment === query.segment)
      : allCustomers

    const topCustomers = filteredCustomers.slice(0, query.limit).map((c) => ({
      userId: c.userId,
      fullName: c.fullName,
      email: c.email,
      rfmSegment: c.rfmSegment,
      rfmLabel: RFM_SEGMENT_META[c.rfmSegment].label,
      totalPaidOrders: c.totalPaidOrders,
      totalLifetimeSpend: c.totalLifetimeSpend,
      recencyDays: c.recencyDays,
      registeredDate: dateKeyToIsoDate(c.registeredDateKey),
      lastOrderDate: c.lastOrderDateKey ? dateKeyToIsoDate(c.lastOrderDateKey) : null,
      isActive: c.isActive,
    }))

    return {
      summary: {
        totalCustomers,
        payingCustomersCount: payingCustomers.length,
        repeatBuyersCount: repeatBuyers.length,
        repeatBuyerRatePct:
          payingCustomers.length > 0
            ? Math.round((repeatBuyers.length / payingCustomers.length) * 1000) / 10
            : 0,
        avgCustomerLtv:
          payingCustomers.length > 0
            ? roundCurrency(totalLifetimeRevenue / payingCustomers.length)
            : 0,
        totalLifetimeRevenue,
      },
      segments: segmentDistribution,
      selectedSegment: query.segment ?? null,
      customers: topCustomers,
      warehouse: {
        lastSyncedAt: warehouseStatus.lastSuccessfulRun?.finishedAt ?? null,
      },
    }
  }

  async getSalesForecast(query: BiForecastQuery): Promise<
    SalesForecastResult & { warehouse: { lastSyncedAt: string | null } }
  > {
    const [facts, warehouseStatus] = await Promise.all([
      this.repo.findFactSales(),
      this.repo.getWarehouseStatus(),
    ])

    const byDate = new Map<
      string,
      { revenue: number; units: number; transactions: Set<string> }
    >()

    for (const row of facts) {
      const iso = dateKeyToIsoDate(row.dateKey)
      const cur = byDate.get(iso) ?? { revenue: 0, units: 0, transactions: new Set<string>() }
      cur.revenue = roundCurrency(cur.revenue + row.grossAmount)
      cur.units += row.quantity
      cur.transactions.add(row.transactionId)
      byDate.set(iso, cur)
    }

    const dailyPoints: DailySeriesPoint[] = Array.from(byDate.entries()).map(([date, val]) => ({
      date,
      revenue: val.revenue,
      units: val.units,
      transactions: val.transactions.size,
    }))

    const result = computeSalesForecast(dailyPoints, query.horizonDays, query.lookbackDays)
    return {
      ...result,
      warehouse: {
        lastSyncedAt: warehouseStatus.lastSuccessfulRun?.finishedAt ?? null,
      },
    }
  }

  async exportOlapDataset(query: BiExportQuery): Promise<{
    format: 'csv' | 'json'
    filename: string
    contentType: string
    content: string
  }> {
    const cube = await this.getOlapCube(query)
    const timestamp = new Date().toISOString().slice(0, 10)
    const filenameBase = `bi-dw-${query.groupBy}-${timestamp}`

    if (query.format === 'json') {
      return {
        format: 'json',
        filename: `${filenameBase}.json`,
        contentType: 'application/json; charset=utf-8',
        content: JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            dataSource: 'DATA_WAREHOUSE_POSTGRESQL_SCHEMA_DW',
            ...cube,
          },
          null,
          2,
        ),
      }
    }

    const lines: string[] = [
      [escapeCsvCell('LAPORAN BUSINESS INTELLIGENCE — DATA WAREHOUSE (SCHEMA dw)')].join(','),
      [escapeCsvCell('Sumber Data'), escapeCsvCell('PostgreSQL Data Warehouse (schema dw)')].join(','),
      [
        escapeCsvCell('Sinkronisasi ETL Terakhir'),
        escapeCsvCell(cube.warehouse.lastSyncedAt ?? 'Belum pernah disinkronkan'),
      ].join(','),
      [escapeCsvCell('Dimensi OLAP'), escapeCsvCell(cube.dimensions.groupBy)].join(','),
      [
        escapeCsvCell('Granularitas'),
        escapeCsvCell(cube.dimensions.granularity ?? '-'),
      ].join(','),
      [
        escapeCsvCell('Filter Rentang'),
        escapeCsvCell(
          `${cube.filters.startDate ?? 'Awal'} s/d ${cube.filters.endDate ?? 'Terbaru'}`,
        ),
      ].join(','),
      '',
      [
        'Kunci',
        'Label Dimensi',
        'Omzet Kotor (IDR)',
        'Beban MDR (IDR)',
        'Pendapatan Bersih (IDR)',
        'Unit Terjual',
        'Jumlah Transaksi',
        'Pembeli Unik',
        'AOV (IDR)',
        'Kontribusi Omzet (%)',
        'Unit Top SAW',
      ]
        .map(escapeCsvCell)
        .join(','),
      ...cube.rows.map((row) =>
        [
          row.key,
          row.label,
          row.grossRevenue,
          row.mdrFeeAmount,
          row.netRevenue,
          row.unitsSold,
          row.transactionsCount,
          row.uniqueBuyersCount,
          row.averageOrderValue,
          row.shareOfRevenuePct,
          row.topSawUnitsSold,
        ]
          .map(escapeCsvCell)
          .join(','),
      ),
    ]

    return {
      format: 'csv',
      filename: `${filenameBase}.csv`,
      contentType: 'text/csv; charset=utf-8',
      content: lines.join('\n'),
    }
  }
}

export const biService = new BiService()
