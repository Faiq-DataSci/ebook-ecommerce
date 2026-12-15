import { prisma } from '../../config/prisma.js'
import { dateKeyToIsoDate, isoDateToDateKey } from './bi-analytics.helpers.js'
import type { RfmSegmentValue } from './bi.schema.js'

export interface FactSalesFilter {
  startDate?: string
  endDate?: string
  categoryId?: string
  paymentMethod?: string
  rfmSegment?: RfmSegmentValue
  isTopSaw?: boolean
}

export interface FactSalesWithDims {
  salesKey: number
  orderId: string
  transactionId: string
  orderNumber: string
  transactionCode: string
  dateKey: number
  quantity: number
  grossAmount: number
  mdrFeeAmount: number
  netRevenueAmount: number
  sawScoreAtSync: number
  isTopSawBook: boolean
  date: {
    dateKey: number
    dayOfMonth: number
    dayName: string
    weekOfYear: number
    month: number
    monthName: string
    quarter: number
    year: number
    isWeekend: boolean
  }
  ebook: {
    ebookKey: number
    ebookId: string
    title: string
    authorName: string
    currentPrice: number
    ratingAvg: number
    reviewCount: number
    latestSawScore: number
    latestSawRank: number | null
    isTopSaw: boolean
  }
  category: {
    categoryKey: number
    categoryId: string
    name: string
    slug: string
  }
  customer: {
    customerKey: number
    userId: string
    fullName: string
    email: string
    rfmSegment: RfmSegmentValue
  }
  paymentMethod: {
    paymentMethodKey: number
    provider: string
    paymentMethod: string
    displayLabel: string
    mdrRate: number
  }
}

export interface FactOrderFunnelRow {
  dateKey: number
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
  conversionRatePct: number
}

export interface DimCustomerSummaryRow {
  customerKey: number
  userId: string
  fullName: string
  email: string
  registeredDateKey: number
  firstOrderDateKey: number | null
  lastOrderDateKey: number | null
  recencyDays: number | null
  totalPaidOrders: number
  totalLifetimeSpend: number
  rfmSegment: RfmSegmentValue
  isActive: boolean
}

export interface DimEbookSummaryRow {
  ebookKey: number
  ebookId: string
  title: string
  authorName: string
  categoryId: string
  categoryName: string
  currentPrice: number
  ratingAvg: number
  reviewCount: number
  salesCount: number
  latestSawScore: number
  latestSawRank: number | null
  isTopSaw: boolean
  isActive: boolean
}

export interface WarehouseStatusSnapshot {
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
    summary: unknown
  }>
}

function buildDateKeyWhere(startDate?: string, endDate?: string) {
  if (!startDate && !endDate) return undefined
  const range: { gte?: number; lte?: number } = {}
  if (startDate) range.gte = isoDateToDateKey(startDate)
  if (endDate) range.lte = isoDateToDateKey(endDate)
  return range
}

export class BiRepository {
  async findFactSales(filter: FactSalesFilter = {}): Promise<FactSalesWithDims[]> {
    const where: Record<string, unknown> = {}

    const dateRange = buildDateKeyWhere(filter.startDate, filter.endDate)
    if (dateRange) where.dateKey = dateRange
    if (filter.categoryId) where.category = { categoryId: filter.categoryId }
    if (filter.paymentMethod) {
      where.paymentMethod = {
        paymentMethod: { equals: filter.paymentMethod, mode: 'insensitive' },
      }
    }
    if (filter.rfmSegment) where.customer = { rfmSegment: filter.rfmSegment }
    if (filter.isTopSaw !== undefined) where.isTopSawBook = filter.isTopSaw

    const rows = await prisma.factSales.findMany({
      where,
      include: {
        date: true,
        ebook: true,
        category: true,
        customer: true,
        paymentMethod: true,
      },
      orderBy: [{ dateKey: 'asc' }, { salesKey: 'asc' }],
    })

    return rows.map((row) => ({
      salesKey: row.salesKey,
      orderId: row.orderId,
      transactionId: row.transactionId,
      orderNumber: row.orderNumber,
      transactionCode: row.transactionCode,
      dateKey: row.dateKey,
      quantity: row.quantity,
      grossAmount: Number(row.grossAmount),
      mdrFeeAmount: Number(row.mdrFeeAmount),
      netRevenueAmount: Number(row.netRevenueAmount),
      sawScoreAtSync: Number(row.sawScoreAtSync),
      isTopSawBook: row.isTopSawBook,
      date: {
        dateKey: row.date.dateKey,
        dayOfMonth: row.date.dayOfMonth,
        dayName: row.date.dayName,
        weekOfYear: row.date.weekOfYear,
        month: row.date.month,
        monthName: row.date.monthName,
        quarter: row.date.quarter,
        year: row.date.year,
        isWeekend: row.date.isWeekend,
      },
      ebook: {
        ebookKey: row.ebook.ebookKey,
        ebookId: row.ebook.ebookId,
        title: row.ebook.title,
        authorName: row.ebook.authorName,
        currentPrice: Number(row.ebook.currentPrice),
        ratingAvg: Number(row.ebook.ratingAvg),
        reviewCount: row.ebook.reviewCount,
        latestSawScore: Number(row.ebook.latestSawScore),
        latestSawRank: row.ebook.latestSawRank,
        isTopSaw: row.ebook.isTopSaw,
      },
      category: {
        categoryKey: row.category.categoryKey,
        categoryId: row.category.categoryId,
        name: row.category.name,
        slug: row.category.slug,
      },
      customer: {
        customerKey: row.customer.customerKey,
        userId: row.customer.userId,
        fullName: row.customer.fullName,
        email: row.customer.email,
        rfmSegment: row.customer.rfmSegment as RfmSegmentValue,
      },
      paymentMethod: {
        paymentMethodKey: row.paymentMethod.paymentMethodKey,
        provider: row.paymentMethod.provider,
        paymentMethod: row.paymentMethod.paymentMethod,
        displayLabel: row.paymentMethod.displayLabel,
        mdrRate: Number(row.paymentMethod.mdrRate),
      },
    }))
  }

  async findFactOrderFunnel(
    startDate?: string,
    endDate?: string,
  ): Promise<FactOrderFunnelRow[]> {
    const dateRange = buildDateKeyWhere(startDate, endDate)
    const rows = await prisma.factOrderFunnel.findMany({
      where: dateRange ? { dateKey: dateRange } : undefined,
      orderBy: { dateKey: 'asc' },
    })

    return rows.map((row) => ({
      dateKey: row.dateKey,
      totalOrdersCreated: row.totalOrdersCreated,
      paidOrdersCount: row.paidOrdersCount,
      pendingOrdersCount: row.pendingOrdersCount,
      expiredOrdersCount: row.expiredOrdersCount,
      cancelledOrdersCount: row.cancelledOrdersCount,
      failedOrdersCount: row.failedOrdersCount,
      accessesGrantedCount: row.accessesGrantedCount,
      newCustomersCount: row.newCustomersCount,
      grossOrderValue: Number(row.grossOrderValue),
      paidOrderValue: Number(row.paidOrderValue),
      conversionRatePct: Number(row.conversionRatePct),
    }))
  }

  async findDimCustomers(segment?: RfmSegmentValue): Promise<DimCustomerSummaryRow[]> {
    const rows = await prisma.dimCustomer.findMany({
      where: segment ? { rfmSegment: segment } : undefined,
      orderBy: [{ totalLifetimeSpend: 'desc' }, { totalPaidOrders: 'desc' }],
    })

    return rows.map((row) => ({
      customerKey: row.customerKey,
      userId: row.userId,
      fullName: row.fullName,
      email: row.email,
      registeredDateKey: row.registeredDateKey,
      firstOrderDateKey: row.firstOrderDateKey,
      lastOrderDateKey: row.lastOrderDateKey,
      recencyDays: row.recencyDays,
      totalPaidOrders: row.totalPaidOrders,
      totalLifetimeSpend: Number(row.totalLifetimeSpend),
      rfmSegment: row.rfmSegment as RfmSegmentValue,
      isActive: row.isActive,
    }))
  }

  async findDimEbooks(): Promise<DimEbookSummaryRow[]> {
    const rows = await prisma.dimEbook.findMany({
      orderBy: [{ latestSawRank: 'asc' }, { salesCount: 'desc' }],
    })

    return rows.map((row) => ({
      ebookKey: row.ebookKey,
      ebookId: row.ebookId,
      title: row.title,
      authorName: row.authorName,
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      currentPrice: Number(row.currentPrice),
      ratingAvg: Number(row.ratingAvg),
      reviewCount: row.reviewCount,
      salesCount: row.salesCount,
      latestSawScore: Number(row.latestSawScore),
      latestSawRank: row.latestSawRank,
      isTopSaw: row.isTopSaw,
      isActive: row.isActive,
    }))
  }

  async findDimCategories(): Promise<Array<{ categoryId: string; name: string; slug: string }>> {
    return prisma.dimCategory.findMany({
      select: { categoryId: true, name: true, slug: true },
      orderBy: { name: 'asc' },
    })
  }

  async findDimPaymentMethods(): Promise<
    Array<{ provider: string; paymentMethod: string; displayLabel: string }>
  > {
    return prisma.dimPaymentMethod.findMany({
      select: { provider: true, paymentMethod: true, displayLabel: true },
      orderBy: { displayLabel: 'asc' },
    })
  }

  async getLatestSalesDateKey(): Promise<number | null> {
    const latest = await prisma.factSales.findFirst({
      orderBy: { dateKey: 'desc' },
      select: { dateKey: true },
    })
    return latest?.dateKey ?? null
  }

  async getWarehouseStatus(): Promise<WarehouseStatusSnapshot> {
    const [
      dimDate,
      dimCategory,
      dimEbook,
      dimCustomer,
      dimPaymentMethod,
      factSales,
      factOrderFunnel,
      oltpTransactionsCount,
      oltpOrderItemsPaidCount,
      latestSales,
      lastSuccess,
      recentRuns,
    ] = await Promise.all([
      prisma.dimDate.count(),
      prisma.dimCategory.count(),
      prisma.dimEbook.count(),
      prisma.dimCustomer.count(),
      prisma.dimPaymentMethod.count(),
      prisma.factSales.count(),
      prisma.factOrderFunnel.count(),
      prisma.transaction.count(),
      prisma.orderItem.count({ where: { order: { transaction: { isNot: null } } } }),
      prisma.factSales.findFirst({
        orderBy: { dateKey: 'desc' },
        select: { dateKey: true },
      }),
      prisma.etlRunLog.findFirst({
        where: { status: 'SUCCESS' },
        orderBy: { finishedAt: 'desc' },
      }),
      prisma.etlRunLog.findMany({
        orderBy: { startedAt: 'desc' },
        take: 10,
      }),
    ])

    const pendingSyncItems = Math.max(0, oltpOrderItemsPaidCount - factSales)

    return {
      schema: 'dw',
      latestSalesDateInDw: latestSales ? dateKeyToIsoDate(latestSales.dateKey) : null,
      tables: {
        dimDate,
        dimCategory,
        dimEbook,
        dimCustomer,
        dimPaymentMethod,
        factSales,
        factOrderFunnel,
      },
      oltpParity: {
        oltpTransactionsCount,
        oltpOrderItemsPaidCount,
        dwFactSalesCount: factSales,
        isInSync: pendingSyncItems === 0 && (oltpOrderItemsPaidCount === 0 || lastSuccess !== null),
        pendingSyncItems,
      },
      lastSuccessfulRun: lastSuccess
        ? {
            id: lastSuccess.id,
            runType: lastSuccess.runType,
            triggeredBy: lastSuccess.triggeredBy,
            startedAt: lastSuccess.startedAt.toISOString(),
            finishedAt: lastSuccess.finishedAt?.toISOString() ?? null,
            durationMs: lastSuccess.durationMs,
            rowsExtracted: lastSuccess.rowsExtracted,
            rowsLoaded: lastSuccess.rowsLoaded,
          }
        : null,
      recentRuns: recentRuns.map((run) => ({
        id: run.id,
        runType: run.runType,
        status: run.status,
        triggeredBy: run.triggeredBy,
        startedAt: run.startedAt.toISOString(),
        finishedAt: run.finishedAt?.toISOString() ?? null,
        durationMs: run.durationMs,
        rowsExtracted: run.rowsExtracted,
        rowsLoaded: run.rowsLoaded,
        errorMessage: run.errorMessage,
        summary: run.summary,
      })),
    }
  }
}

export const biRepository = new BiRepository()
