import { formatRupiah } from '../../../shared/utils/formatters'
import {
  fetchAdminOfficialTransactions,
  fetchAdminSalesReport,
} from '../../transactions/services/transactionAdmin.service'
import type {
  AnalyticsDataset,
  AnalyticsPeriod,
  CategoryBreakdownItem,
  PaymentMethodShare,
  TimeSeriesPoint,
  TopPerformingEbook,
} from '../types/analytics'

const CATEGORY_COLORS = ['#FFE135', '#74C0FC', '#51CF66', '#FF8787', '#B8A9FA']

export function createEmptyAnalyticsDataset(
  period: AnalyticsPeriod,
): AnalyticsDataset {
  const periodLabel =
    period === '7D'
      ? '7 Hari Terakhir'
      : period === '90D'
        ? '90 Hari Terakhir'
        : period === 'YTD'
          ? 'Tahun Berjalan (YTD)'
          : period === 'CUSTOM'
            ? 'Rentang Kustom'
            : '30 Hari Terakhir'

  return {
    period,
    periodLabel,
    kpis: [
      {
        id: 'kpi-revenue',
        title: 'Total Pendapatan',
        value: 'Rp 0',
        numericValue: 0,
        comparisonText: 'Data transaksi terverifikasi',
        growthPercentage: 0,
        isPositive: true,
        accentColor: '#51CF66',
        icon: '💰',
        helpTooltip: 'Total omzet dari transaksi lunas di database.',
      },
      {
        id: 'kpi-orders',
        title: 'Total Transaksi',
        value: '0',
        unit: 'trx',
        numericValue: 0,
        comparisonText: 'Transaksi lunas di database',
        growthPercentage: 0,
        isPositive: true,
        accentColor: '#FFE135',
        icon: '🧾',
        helpTooltip: 'Jumlah transaksi terverifikasi.',
      },
      {
        id: 'kpi-aov',
        title: 'Rata-Rata Transaksi',
        value: 'Rp 0',
        numericValue: 0,
        comparisonText: 'Nilai rata-rata per pesanan',
        growthPercentage: 0,
        isPositive: true,
        accentColor: '#74C0FC',
        icon: '📊',
        helpTooltip: 'Rata-rata nilai order lunas.',
      },
      {
        id: 'kpi-units',
        title: 'E-Book Terjual',
        value: '0',
        unit: 'lisensi',
        numericValue: 0,
        comparisonText: 'Total lisensi e-book terjual',
        growthPercentage: 0,
        isPositive: true,
        accentColor: '#B8A9FA',
        icon: '📚',
        helpTooltip: 'Jumlah unit e-book terjual.',
      },
    ],
    timeSeries: [],
    categoryBreakdown: [],
    funnelStages: [],
    paymentShares: [],
    topBooks: [],
    sawCorrelation: {
      topSawAvgConversion: '-',
      regularAvgConversion: '-',
      upliftPercentage: '-',
      avgSawScore: 0,
    },
  }
}

function resolveDateRange(
  period: AnalyticsPeriod,
  customStart?: string,
  customEnd?: string,
): { startDate?: string; endDate?: string; groupBy: 'day' | 'month' } {
  const today = new Date()
  const toIsoDate = (d: Date) => d.toISOString().slice(0, 10)

  if (period === 'CUSTOM') {
    return {
      startDate: customStart || undefined,
      endDate: customEnd || undefined,
      groupBy: 'day',
    }
  }

  if (period === 'YTD') {
    return {
      startDate: `${today.getUTCFullYear()}-01-01`,
      endDate: toIsoDate(today),
      groupBy: 'month',
    }
  }

  const days = period === '7D' ? 7 : period === '90D' ? 90 : 30
  const start = new Date(today)
  start.setUTCDate(start.getUTCDate() - days)
  return {
    startDate: toIsoDate(start),
    endDate: toIsoDate(today),
    groupBy: period === '90D' ? 'month' : 'day',
  }
}

export async function fetchAnalyticsDataset(
  period: AnalyticsPeriod,
  customStart?: string,
  customEnd?: string,
): Promise<{ dataset: AnalyticsDataset; isSimulated: boolean }> {
  const emptyBase = createEmptyAnalyticsDataset(period)
  const range = resolveDateRange(period, customStart, customEnd)

  try {
    const [initialReport, transactions] = await Promise.all([
      fetchAdminSalesReport(range),
      fetchAdminOfficialTransactions({ page: 1, limit: 100 }).catch(() => []),
    ])

    let report = initialReport
    if (report && report.summary.totalTransactions === 0 && period !== 'CUSTOM') {
      const allTimeReport = await fetchAdminSalesReport({ groupBy: range.groupBy })
      if (allTimeReport && allTimeReport.summary.totalTransactions > 0) {
        report = allTimeReport
      }
    }

    if (!report) {
      return { dataset: emptyBase, isSimulated: false }
    }

    const totalRevenue = report.summary.totalRevenue
    const totalTransactions = report.summary.totalTransactions
    const averageOrderValue = report.summary.averageOrderValue
    const totalUnits = report.topEbooks.reduce((acc, item) => acc + item.unitsSold, 0)

    const liveKpis = emptyBase.kpis.map((kpi) => {
      if (kpi.id === 'kpi-revenue') {
        return {
          ...kpi,
          value: formatRupiah(totalRevenue),
          numericValue: totalRevenue,
        }
      }
      if (kpi.id === 'kpi-orders') {
        return {
          ...kpi,
          value: String(totalTransactions),
          numericValue: totalTransactions,
        }
      }
      if (kpi.id === 'kpi-aov') {
        return {
          ...kpi,
          value: formatRupiah(averageOrderValue),
          numericValue: averageOrderValue,
        }
      }
      if (kpi.id === 'kpi-units') {
        return {
          ...kpi,
          value: String(totalUnits),
          numericValue: totalUnits,
        }
      }
      return kpi
    })

    const liveSeries: TimeSeriesPoint[] = report.series.map((pt) => ({
      date: pt.period,
      label: pt.period,
      revenue: pt.revenue,
      revenueFormatted: formatRupiah(pt.revenue),
      units: pt.transactionsCount,
      orders: pt.transactionsCount,
      sawInfluencedUnits: pt.transactionsCount,
    }))

    const liveTopBooks: TopPerformingEbook[] = report.topEbooks.map((book, idx) => ({
      id: book.ebookId,
      title: book.title,
      author: 'Penulis Terdaftar',
      category: book.categoryName,
      coverUrl: null,
      price: formatRupiah(
        book.unitsSold > 0 ? Math.round(book.revenue / book.unitsSold) : book.revenue,
      ),
      unitsSold: book.unitsSold,
      totalRevenue: formatRupiah(book.revenue),
      revenueNumeric: book.revenue,
      conversionRate: '-',
      rating: '-',
      sawScore: 0,
      sawRank: idx + 1,
      growthRate: 0,
    }))

    const categoryMap = new Map<
      string,
      { revenue: number; units: number; count: number; topBookTitle: string }
    >()
    for (const book of report.topEbooks) {
      const cat = book.categoryName || 'Umum'
      const cur = categoryMap.get(cat) ?? {
        revenue: 0,
        units: 0,
        count: 0,
        topBookTitle: book.title,
      }
      cur.revenue += book.revenue
      cur.units += book.unitsSold
      cur.count += 1
      categoryMap.set(cat, cur)
    }

    const totalCatRevenue = Array.from(categoryMap.values()).reduce(
      (sum, item) => sum + item.revenue,
      0,
    )

    const liveCategories: CategoryBreakdownItem[] = Array.from(
      categoryMap.entries(),
    ).map(([name, val], idx) => ({
      id: `cat-live-${idx + 1}`,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      revenue: val.revenue,
      revenueFormatted: formatRupiah(val.revenue),
      percentage:
        totalCatRevenue > 0 ? Math.round((val.revenue / totalCatRevenue) * 100) : 0,
      unitsSold: val.units,
      activeBookCount: val.count,
      topBookTitle: val.topBookTitle,
    }))

    const paymentMap = new Map<string, { count: number; volume: number }>()
    for (const trx of transactions) {
      const key =
        trx.paymentMethod?.toUpperCase() === 'QRIS'
          ? 'QRIS Dinamis (Xendit)'
          : trx.paymentMethod || 'QRIS Dinamis (Xendit)'
      const cur = paymentMap.get(key) ?? { count: 0, volume: 0 }
      cur.count += 1
      cur.volume += trx.amount
      paymentMap.set(key, cur)
    }
    const totalPayVolume = Array.from(paymentMap.values()).reduce(
      (sum, item) => sum + item.volume,
      0,
    )
    const livePaymentShares: PaymentMethodShare[] = Array.from(
      paymentMap.entries(),
    ).map(([name, val], idx) => ({
      id: `pay-share-${idx + 1}`,
      name,
      category: 'QRIS',
      sharePercentage:
        totalPayVolume > 0 ? Math.round((val.volume / totalPayVolume) * 100) : 100,
      transactionCount: val.count,
      volumeFormatted: formatRupiah(val.volume),
      successRate: 100,
      color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
    }))

    return {
      dataset: {
        ...emptyBase,
        kpis: liveKpis,
        timeSeries: liveSeries,
        topBooks: liveTopBooks,
        categoryBreakdown: liveCategories,
        paymentShares: livePaymentShares,
      },
      isSimulated: false,
    }
  } catch {
    return { dataset: emptyBase, isSimulated: false }
  }
}
