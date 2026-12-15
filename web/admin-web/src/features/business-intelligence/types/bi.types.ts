export type BiPeriod = '7D' | '30D' | '90D' | 'YTD' | 'ALL' | 'CUSTOM'
export type OlapGroupBy =
  | 'date'
  | 'category'
  | 'ebook'
  | 'paymentMethod'
  | 'customerSegment'
  | 'sawTier'
export type OlapGranularity = 'day' | 'week' | 'month' | 'quarter' | 'year'
export type OlapMetricKey = 'grossRevenue' | 'netRevenue' | 'unitsSold' | 'transactionsCount'
export type RfmSegmentCode = 'CHAMPION' | 'LOYAL' | 'POTENTIAL' | 'NEW' | 'AT_RISK' | 'INACTIVE'
export type BiViewTab = 'overview' | 'insights' | 'warehouse'

export interface BiKpiDelta {
  current: number
  previous: number | null
  growthPct: number | null
}

export interface BiOverviewResponse {
  period: {
    code: BiPeriod
    label: string
    startDate: string | null
    endDate: string | null
    previousStartDate: string | null
    previousEndDate: string | null
    latestSalesDateInDw: string | null
  }
  kpis: {
    grossRevenue: BiKpiDelta
    netRevenue: BiKpiDelta
    mdrFeeTotal: BiKpiDelta
    transactionsCount: BiKpiDelta
    unitsSold: BiKpiDelta
    averageOrderValue: BiKpiDelta
    conversionRatePct: BiKpiDelta
    topSawRevenueSharePct: BiKpiDelta
  }
  monthlyTarget: {
    monthKey: string
    monthStartDate: string
    monthEndDate: string
    targetAmount: number | null
    achievedAmount: number
    achievementPct: number | null
    remainingAmount: number | null
    isAchieved: boolean
  }
  activitySummary: {
    ordersCreated: number
    paidOrders: number
    accessesGranted: number
    newCustomers: number
    uniqueBuyers: number
  }
  availableFilters: {
    categories: Array<{ categoryId: string; name: string; slug: string }>
    paymentMethods: Array<{ provider: string; paymentMethod: string; displayLabel: string }>
    rfmSegments: Array<{ value: RfmSegmentCode; label: string }>
  }
  warehouse: {
    schema: string
    lastSyncedAt: string | null
    isInSync: boolean
    pendingSyncItems: number
    factSalesCount: number
  }
}

export interface OlapCubeRow {
  key: string
  label: string
  grossRevenue: number
  mdrFeeAmount: number
  netRevenue: number
  unitsSold: number
  transactionsCount: number
  uniqueBuyersCount: number
  distinctEbooksCount: number
  averageOrderValue: number
  shareOfRevenuePct: number
  topSawUnitsSold: number
  topSawRevenue: number
  meta: Record<string, unknown>
}

export interface BiOlapCubeResponse {
  dimensions: {
    groupBy: OlapGroupBy
    granularity: OlapGranularity | null
  }
  filters: {
    startDate: string | null
    endDate: string | null
    categoryId: string | null
    paymentMethod: string | null
    rfmSegment: RfmSegmentCode | null
    isTopSaw: boolean | null
  }
  totals: {
    grossRevenue: number
    mdrFeeTotal: number
    netRevenue: number
    transactionsCount: number
    unitsSold: number
    uniqueBuyersCount: number
    averageOrderValue: number
    topSawRevenue: number
    topSawUnits: number
    topSawRevenueSharePct: number
  }
  totalGroups: number
  rows: OlapCubeRow[]
  warehouse: {
    schema: string
    lastSyncedAt: string | null
    isInSync: boolean
  }
}

export interface BiFunnelResponse {
  period: {
    startDate: string | null
    endDate: string | null
  }
  summary: {
    totalOrdersCreated: number
    paidOrdersCount: number
    pendingOrdersCount: number
    expiredOrdersCount: number
    cancelledOrdersCount: number
    failedOrdersCount: number
    accessesGrantedCount: number
    newCustomersCount: number
    grossOrderValue: number
    paidOrderValue: number
    orderToPaidRatePct: number
    realizedValuePct: number
  }
  stages: Array<{
    id: string
    label: string
    count: number
    percentageOfBase: number
    dropOffPct: number | null
  }>
  statusBreakdown: Array<{
    status: string
    label: string
    count: number
  }>
  dailySeries: Array<{
    date: string
    totalOrdersCreated: number
    paidOrdersCount: number
    accessesGrantedCount: number
    newCustomersCount: number
    conversionRatePct: number
  }>
  warehouse: {
    lastSyncedAt: string | null
  }
}

export interface BiSawImpactResponse {
  period: {
    startDate: string | null
    endDate: string | null
  }
  comparison: {
    topSaw: {
      catalogBooksCount: number
      unitsSold: number
      grossRevenue: number
      netRevenue: number
      revenueSharePct: number
      avgUnitsPerBook: number
      avgRevenuePerBook: number
      avgSawScore: number
    }
    regular: {
      catalogBooksCount: number
      unitsSold: number
      grossRevenue: number
      netRevenue: number
      revenueSharePct: number
      avgUnitsPerBook: number
      avgRevenuePerBook: number
    }
    upliftUnitsPerBookPct: number | null
    upliftRevenuePerBookPct: number | null
  }
  topSawBooks: Array<{
    ebookId: string
    title: string
    authorName: string
    categoryName: string
    sawRank: number | null
    sawScore: number
    ratingAvg: number
    unitsSoldInPeriod: number
    grossRevenueInPeriod: number
  }>
  warehouse: {
    lastSyncedAt: string | null
  }
}

export interface BiCustomerRfmResponse {
  summary: {
    totalCustomers: number
    payingCustomersCount: number
    repeatBuyersCount: number
    repeatBuyerRatePct: number
    avgCustomerLtv: number
    totalLifetimeRevenue: number
  }
  segments: Array<{
    segment: RfmSegmentCode
    label: string
    description: string
    actionHint: string
    customersCount: number
    sharePct: number
    totalSpend: number
    avgSpend: number
  }>
  selectedSegment: RfmSegmentCode | null
  customers: Array<{
    userId: string
    fullName: string
    email: string
    rfmSegment: RfmSegmentCode
    rfmLabel: string
    totalPaidOrders: number
    totalLifetimeSpend: number
    recencyDays: number | null
    registeredDate: string
    lastOrderDate: string | null
    isActive: boolean
  }>
  warehouse: {
    lastSyncedAt: string | null
  }
}

export interface BiForecastResponse {
  method: string
  horizonDays: number
  historyDaysObserved: number
  activeSalesDays: number
  confidenceLevel: 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT'
  trendDirection: 'UP' | 'DOWN' | 'STABLE'
  dailySlopeRevenue: number
  trailingAvgDailyRevenue: number
  projectedTotalRevenue: number
  projectedTotalUnits: number
  projectedTotalTransactions: number
  disclaimer: string
  history: Array<{
    date: string
    revenue: number
    units: number
    transactions: number
  }>
  forecast: Array<{
    date: string
    projectedRevenue: number
    projectedUnits: number
    projectedTransactions: number
    lowerBoundRevenue: number
    upperBoundRevenue: number
  }>
  warehouse: {
    lastSyncedAt: string | null
  }
}

export interface BiWarehouseStatusResponse {
  schema: string
  latestSalesDateInDw: string | null
  tables: {
    dimDate: number
    dimCategory: number
    dimEbook: number
    dimCustomer: number
    dimPaymentMethod: number
    factSales: number
    factOrderFunnel: number
  }
  oltpParity: {
    oltpTransactionsCount: number
    oltpOrderItemsPaidCount: number
    dwFactSalesCount: number
    isInSync: boolean
    pendingSyncItems: number
  }
  lastSuccessfulRun: {
    id: string
    runType: string
    triggeredBy: string | null
    startedAt: string
    finishedAt: string | null
    durationMs: number | null
    rowsExtracted: number
    rowsLoaded: number
  } | null
  recentRuns: Array<{
    id: string
    runType: string
    status: string
    triggeredBy: string | null
    startedAt: string
    finishedAt: string | null
    durationMs: number | null
    rowsExtracted: number
    rowsLoaded: number
    errorMessage: string | null
    summary: Record<string, number> | null
  }>
}

export interface BiEtlRunResponse {
  runId: string
  runType: 'FULL' | 'INCREMENTAL'
  status: 'SUCCESS'
  triggeredBy: string
  startedAt: string
  finishedAt: string
  durationMs: number
  rowsExtracted: number
  rowsLoaded: number
  summary: {
    dimDate: number
    dimCategory: number
    dimEbook: number
    dimCustomer: number
    dimPaymentMethod: number
    factSales: number
    factOrderFunnel: number
    topSawCutoffRank: number
  }
}
