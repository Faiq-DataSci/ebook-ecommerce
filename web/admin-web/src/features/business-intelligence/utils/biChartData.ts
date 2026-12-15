import type {
  BiCustomerRfmResponse,
  BiForecastResponse,
  BiFunnelResponse,
  BiSawImpactResponse,
  OlapCubeRow,
  OlapGroupBy,
  OlapMetricKey,
  RfmSegmentCode,
} from '../types/bi.types'

export interface SalesTrendAxesConfig {
  revenueKey: 'grossRevenue' | 'netRevenue'
  revenueLabel: string
  volumeKey: 'unitsSold' | 'transactionsCount'
  volumeLabel: string
  volumeUnit: string
  primarySeries: 'revenue' | 'volume'
}

export interface SalesTrendPoint {
  key: string
  label: string
  axisLabel: string
  grossRevenue: number
  netRevenue: number
  mdrFeeAmount: number
  unitsSold: number
  transactionsCount: number
  averageOrderValue: number
  shareOfRevenuePct: number
  topSawRevenue: number
  topSawUnitsSold: number
}

export interface SalesTrendSummary {
  totalPoints: number
  totalRevenue: number
  totalVolume: number
  avgRevenuePerPoint: number
  peakRevenuePoint: SalesTrendPoint | null
  peakVolumePoint: SalesTrendPoint | null
  showBrush: boolean
}

export interface ForecastChartPoint {
  date: string
  shortDate: string
  kind: 'history' | 'bridge' | 'forecast'
  actualRevenue: number | null
  projectedRevenue: number | null
  lowerBoundRevenue: number | null
  upperBoundRevenue: number | null
  bandBase: number | null
  bandRange: number | null
  units: number
  transactions: number
}

export interface ForecastChartModel {
  points: ForecastChartPoint[]
  splitDate: string | null
  lastForecastDate: string | null
  maxY: number
  historyCount: number
  forecastCount: number
  avgProjectedDailyRevenue: number
}

export interface ParetoChartPoint {
  rank: number
  key: string
  label: string
  axisLabel: string
  value: number
  barValueLabel: string
  sharePct: number
  cumulativePct: number
  isCorePareto: boolean
  grossRevenue: number
  netRevenue: number
  unitsSold: number
  transactionsCount: number
  categoryId: string | null
  sawRank: number | null
}

export interface ParetoChartModel {
  points: ParetoChartPoint[]
  pareto80Count: number | null
  pareto80SharePct: number | null
  totalDisplayedSharePct: number
  maxMetricValue: number
}

export interface CompositionSlice {
  key: string
  label: string
  value: number
  sharePct: number
  fill: string
  secondaryText: string
  tooltipRows: Array<{ label: string; value: string; strong?: boolean }>
}

export interface CompositionDonutModel {
  slices: CompositionSlice[]
  totalValue: number
  centerLabel: string
  centerValue: string
  hasPositiveData: boolean
}

export interface OrderFunnelStagePoint {
  step: number
  id: string
  label: string
  shortLabel: string
  count: number
  percentageOfBase: number
  dropOffPct: number | null
  valueLabel: string
  fill: string
}

export interface DailyConversionPoint {
  date: string
  shortDate: string
  totalOrdersCreated: number
  paidOrdersCount: number
  unpaidOrdersCount: number
  accessesGrantedCount: number
  newCustomersCount: number
  conversionRatePct: number
}

export interface RfmSegmentBarPoint {
  segment: RfmSegmentCode
  label: string
  shortLabel: string
  customersCount: number
  sharePct: number
  totalSpend: number
  avgSpend: number
  description: string
  actionHint: string
  fill: string
}

export interface DailyConversionSummary {
  daysCount: number
  totalOrders: number
  totalPaid: number
  avgConversionPct: number
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const ISO_MONTH_RE = /^(\d{4})-(\d{2})$/
const MONTH_LABELS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const
const DONUT_PALETTE = ['#FFD23F', '#74B9FF', '#88D498', '#FFA552', '#B8A9FA', '#FF6B6B']
const DONUT_MUTED = '#E8E4D8'
const DONUT_LAVENDER = '#B8A9FA'
const DONUT_YELLOW = '#FFD23F'
const FUNNEL_STAGE_COLORS = ['#74B9FF', '#88D498', '#FFD23F']
const RFM_SEGMENT_COLORS: Record<RfmSegmentCode, string> = {
  CHAMPION: '#FFD23F',
  LOYAL: '#88D498',
  POTENTIAL: '#74B9FF',
  NEW: '#B8A9FA',
  AT_RISK: '#FFA552',
  INACTIVE: '#E8E4D8',
}

export function truncateAxisLabel(raw: string, maxLength = 24): string {
  const clean = raw.trim()
  if (clean.length <= maxLength) return clean
  return `${clean.slice(0, Math.max(1, maxLength - 3)).trimEnd()}...`
}

export function formatCompactMetricAxis(
  value: number,
  metric: OlapMetricKey,
): string {
  if (metric === 'unitsSold' || metric === 'transactionsCount') {
    return Math.round(value).toLocaleString('id-ID')
  }
  return formatCompactRupiahAxis(value)
}

export function formatCompactMetricValue(
  value: number,
  metric: OlapMetricKey,
): string {
  if (metric === 'unitsSold') return `${Math.round(value).toLocaleString('id-ID')} buku`
  if (metric === 'transactionsCount') return `${Math.round(value).toLocaleString('id-ID')} trx`
  return formatCompactRupiahAxis(value)
}

export function formatShortAxisDate(raw: string): string {
  const clean = raw.trim()
  const match = ISO_DATE_RE.exec(clean)
  if (match) {
    const monthIdx = Number(match[2]) - 1
    const monthName = MONTH_LABELS_ID[monthIdx]
    if (monthName) return `${Number(match[3])} ${monthName}`
    return `${match[3]}/${match[2]}`
  }
  const monthMatch = ISO_MONTH_RE.exec(clean)
  if (monthMatch) {
    const monthIdx = Number(monthMatch[2]) - 1
    const monthName = MONTH_LABELS_ID[monthIdx]
    if (monthName) return `${monthName} ${monthMatch[1].slice(2)}`
  }
  return raw
}

export function formatReadableDateId(raw: string): string {
  const clean = raw.trim()
  const match = ISO_DATE_RE.exec(clean)
  if (match) {
    const monthIdx = Number(match[2]) - 1
    const monthName = MONTH_LABELS_ID[monthIdx]
    if (monthName) return `${Number(match[3])} ${monthName} ${match[1]}`
  }
  const monthMatch = ISO_MONTH_RE.exec(clean)
  if (monthMatch) {
    const monthIdx = Number(monthMatch[2]) - 1
    const monthName = MONTH_LABELS_ID[monthIdx]
    if (monthName) return `${monthName} ${monthMatch[1]}`
  }
  return raw
}

export function formatCompactRupiahAxis(value: number): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs === 0) return 'Rp 0'
  if (abs >= 1_000_000_000) {
    const num = abs / 1_000_000_000
    const formatted = Number.isInteger(num) ? String(num) : num.toFixed(1)
    return `${sign}Rp ${formatted}M`
  }
  if (abs >= 1_000_000) {
    const num = abs / 1_000_000
    const formatted = Number.isInteger(num) ? String(num) : num.toFixed(1)
    return `${sign}Rp ${formatted}jt`
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)}rb`
  }
  return `${sign}Rp ${Math.round(abs)}`
}

export function resolveSalesTrendAxes(metric: OlapMetricKey): SalesTrendAxesConfig {
  if (metric === 'netRevenue') {
    return {
      revenueKey: 'netRevenue',
      revenueLabel: 'Pendapatan Bersih',
      volumeKey: 'unitsSold',
      volumeLabel: 'Buku Terjual',
      volumeUnit: 'buku',
      primarySeries: 'revenue',
    }
  }
  if (metric === 'unitsSold') {
    return {
      revenueKey: 'grossRevenue',
      revenueLabel: 'Omzet Kotor',
      volumeKey: 'unitsSold',
      volumeLabel: 'Buku Terjual',
      volumeUnit: 'buku',
      primarySeries: 'volume',
    }
  }
  if (metric === 'transactionsCount') {
    return {
      revenueKey: 'grossRevenue',
      revenueLabel: 'Omzet Kotor',
      volumeKey: 'transactionsCount',
      volumeLabel: 'Jumlah Transaksi',
      volumeUnit: 'trx',
      primarySeries: 'volume',
    }
  }
  return {
    revenueKey: 'grossRevenue',
    revenueLabel: 'Omzet Kotor',
    volumeKey: 'unitsSold',
    volumeLabel: 'Buku Terjual',
    volumeUnit: 'buku',
    primarySeries: 'revenue',
  }
}

export function buildSalesTrendSeries(rows: OlapCubeRow[]): SalesTrendPoint[] {
  return [...rows]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((row) => ({
      key: row.key,
      label: row.label,
      axisLabel: ISO_DATE_RE.test(row.label)
        ? formatShortAxisDate(row.label)
        : row.label,
      grossRevenue: row.grossRevenue,
      netRevenue: row.netRevenue,
      mdrFeeAmount: row.mdrFeeAmount,
      unitsSold: row.unitsSold,
      transactionsCount: row.transactionsCount,
      averageOrderValue: row.averageOrderValue,
      shareOfRevenuePct: row.shareOfRevenuePct,
      topSawRevenue: row.topSawRevenue,
      topSawUnitsSold: row.topSawUnitsSold,
    }))
}

export function summarizeSalesTrend(
  points: SalesTrendPoint[],
  axes: SalesTrendAxesConfig,
  brushThreshold = 14,
): SalesTrendSummary {
  if (points.length === 0) {
    return {
      totalPoints: 0,
      totalRevenue: 0,
      totalVolume: 0,
      avgRevenuePerPoint: 0,
      peakRevenuePoint: null,
      peakVolumePoint: null,
      showBrush: false,
    }
  }

  let peakRevenuePoint = points[0]
  let peakVolumePoint = points[0]
  let totalRevenue = 0
  let totalVolume = 0

  for (const pt of points) {
    totalRevenue += pt[axes.revenueKey]
    totalVolume += pt[axes.volumeKey]
    if (pt[axes.revenueKey] > peakRevenuePoint[axes.revenueKey]) {
      peakRevenuePoint = pt
    }
    if (pt[axes.volumeKey] > peakVolumePoint[axes.volumeKey]) {
      peakVolumePoint = pt
    }
  }

  return {
    totalPoints: points.length,
    totalRevenue,
    totalVolume,
    avgRevenuePerPoint: Math.round(totalRevenue / points.length),
    peakRevenuePoint,
    peakVolumePoint,
    showBrush: points.length > brushThreshold,
  }
}

export function buildForecastChartModel(
  forecast: BiForecastResponse | null,
  maxHistoryPoints = 30,
): ForecastChartModel | null {
  if (!forecast) return null

  const histSlice = forecast.history.slice(-maxHistoryPoints)
  const foreSlice = forecast.forecast
  if (histSlice.length === 0 && foreSlice.length === 0) return null

  const hasForecast = foreSlice.length > 0
  const points: ForecastChartPoint[] = []

  histSlice.forEach((pt, idx) => {
    const isLastHistory = idx === histSlice.length - 1
    const isBridge = isLastHistory && hasForecast
    const safeRevenue = Math.max(0, pt.revenue)

    points.push({
      date: pt.date,
      shortDate: formatShortAxisDate(pt.date),
      kind: isBridge ? 'bridge' : 'history',
      actualRevenue: safeRevenue,
      projectedRevenue: isBridge ? safeRevenue : null,
      lowerBoundRevenue: null,
      upperBoundRevenue: null,
      bandBase: isBridge ? safeRevenue : null,
      bandRange: isBridge ? 0 : null,
      units: pt.units,
      transactions: pt.transactions,
    })
  })

  foreSlice.forEach((pt) => {
    const safeProjected = Math.max(0, pt.projectedRevenue)
    const safeLower = Math.max(0, pt.lowerBoundRevenue)
    const safeUpper = Math.max(safeLower, pt.upperBoundRevenue, safeProjected)

    points.push({
      date: pt.date,
      shortDate: formatShortAxisDate(pt.date),
      kind: 'forecast',
      actualRevenue: null,
      projectedRevenue: safeProjected,
      lowerBoundRevenue: safeLower,
      upperBoundRevenue: safeUpper,
      bandBase: safeLower,
      bandRange: safeUpper - safeLower,
      units: pt.projectedUnits,
      transactions: pt.projectedTransactions,
    })
  })

  const maxCandidate = Math.max(
    0,
    ...points.map((p) =>
      Math.max(p.actualRevenue ?? 0, p.projectedRevenue ?? 0, p.upperBoundRevenue ?? 0),
    ),
  )

  const forecastTotal = foreSlice.reduce(
    (sum, pt) => sum + Math.max(0, pt.projectedRevenue),
    0,
  )

  return {
    points,
    splitDate: histSlice.length > 0 ? histSlice[histSlice.length - 1].date : null,
    lastForecastDate:
      foreSlice.length > 0 ? foreSlice[foreSlice.length - 1].date : null,
    maxY: maxCandidate > 0 ? maxCandidate : 50_000,
    historyCount: histSlice.length,
    forecastCount: foreSlice.length,
    avgProjectedDailyRevenue:
      foreSlice.length > 0 ? Math.round(forecastTotal / foreSlice.length) : 0,
  }
}

function round1(val: number): number {
  return Math.round(val * 10) / 10
}

export function buildParetoModel(
  rows: OlapCubeRow[],
  metric: OlapMetricKey,
  totalMetricValue?: number,
): ParetoChartModel {
  if (rows.length === 0) {
    return {
      points: [],
      pareto80Count: null,
      pareto80SharePct: null,
      totalDisplayedSharePct: 0,
      maxMetricValue: 1,
    }
  }

  const displayedSum = rows.reduce((sum, row) => sum + Math.max(0, row[metric]), 0)
  const denominator = Math.max(displayedSum, totalMetricValue ?? 0)

  let runningSum = 0
  let pareto80Count: number | null = null
  let pareto80SharePct: number | null = null

  const points: ParetoChartPoint[] = rows.map((row, idx) => {
    const value = Math.max(0, row[metric])
    const prevCumulativePct = denominator > 0 ? (runningSum / denominator) * 100 : 0
    runningSum += value
    const sharePct =
      denominator > 0
        ? round1((value / denominator) * 100)
        : 0
    const cumulativePct =
      denominator > 0
        ? Math.min(100, round1((runningSum / denominator) * 100))
        : 0

    const isCorePareto = denominator > 0 && prevCumulativePct < 80
    if (pareto80Count === null && cumulativePct >= 80) {
      pareto80Count = idx + 1
      pareto80SharePct = cumulativePct
    }

    return {
      rank: idx + 1,
      key: row.key,
      label: row.label,
      axisLabel: truncateAxisLabel(`${idx + 1}. ${row.label}`, 24),
      value,
      barValueLabel: `${formatCompactMetricValue(value, metric)} (${sharePct}%)`,
      sharePct,
      cumulativePct,
      isCorePareto,
      grossRevenue: row.grossRevenue,
      netRevenue: row.netRevenue,
      unitsSold: row.unitsSold,
      transactionsCount: row.transactionsCount,
      categoryId: typeof row.meta.categoryId === 'string' ? row.meta.categoryId : null,
      sawRank: typeof row.meta.latestSawRank === 'number' ? row.meta.latestSawRank : null,
    }
  })

  const maxMetricValue = Math.max(1, ...points.map((pt) => pt.value))
  const totalDisplayedSharePct = points[points.length - 1]?.cumulativePct ?? 0

  return {
    points,
    pareto80Count,
    pareto80SharePct,
    totalDisplayedSharePct,
    maxMetricValue,
  }
}

function isTopSawSlice(row: OlapCubeRow): boolean {
  const keyLower = row.key.toLowerCase()
  const labelLower = row.label.toLowerCase()
  return (
    keyLower === 'top_saw' ||
    keyLower === 'true' ||
    (labelLower.includes('top') && labelLower.includes('saw'))
  )
}

function formatRupiahInline(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`
}

export function buildOlapCompositionModel(
  rows: OlapCubeRow[],
  metric: OlapMetricKey,
  groupBy: OlapGroupBy,
  totalMetricValue?: number,
  maxSlices = 6,
): CompositionDonutModel {
  const centerLabel =
    metric === 'grossRevenue'
      ? 'Total Omzet'
      : metric === 'netRevenue'
        ? 'Total Bersih'
        : metric === 'unitsSold'
          ? 'Buku Terjual'
          : 'Total Transaksi'

  const positiveRows = rows.filter((row) => row[metric] > 0)
  const displayedSum = positiveRows.reduce((sum, row) => sum + row[metric], 0)
  const totalValue = Math.max(displayedSum, totalMetricValue ?? 0)

  if (positiveRows.length === 0 || totalValue <= 0) {
    return {
      slices: [],
      totalValue: 0,
      centerLabel,
      centerValue: formatCompactMetricValue(0, metric),
      hasPositiveData: false,
    }
  }

  const head = positiveRows.slice(0, maxSlices)
  const tail = positiveRows.slice(maxSlices)

  const slices: CompositionSlice[] = head.map((row, idx) => {
    const value = row[metric]
    const sharePct = round1((value / totalValue) * 100)
    const fill =
      groupBy === 'sawTier'
        ? isTopSawSlice(row)
          ? DONUT_LAVENDER
          : DONUT_MUTED
        : DONUT_PALETTE[idx % DONUT_PALETTE.length]

    return {
      key: row.key,
      label: row.label,
      value,
      sharePct,
      fill,
      secondaryText: `${row.unitsSold.toLocaleString('id-ID')} buku (${row.transactionsCount.toLocaleString('id-ID')} trx)`,
      tooltipRows: [
        {
          label: 'Omzet Kotor',
          value: formatRupiahInline(row.grossRevenue),
          strong: metric === 'grossRevenue',
        },
        {
          label: 'Pendapatan Bersih',
          value: formatRupiahInline(row.netRevenue),
          strong: metric === 'netRevenue',
        },
        {
          label: 'Buku Terjual',
          value: `${row.unitsSold.toLocaleString('id-ID')} buku`,
          strong: metric === 'unitsSold',
        },
        {
          label: 'Transaksi Lunas',
          value: `${row.transactionsCount.toLocaleString('id-ID')} trx`,
          strong: metric === 'transactionsCount',
        },
        {
          label: 'Porsi Total',
          value: `${sharePct}%`,
        },
      ],
    }
  })

  if (tail.length > 0) {
    const otherVal = tail.reduce((s, r) => s + r[metric], 0)
    const otherGross = tail.reduce((s, r) => s + r.grossRevenue, 0)
    const otherNet = tail.reduce((s, r) => s + r.netRevenue, 0)
    const otherUnits = tail.reduce((s, r) => s + r.unitsSold, 0)
    const otherTrx = tail.reduce((s, r) => s + r.transactionsCount, 0)
    const otherShare = round1((otherVal / totalValue) * 100)

    slices.push({
      key: '__others__',
      label: `Lainnya (${tail.length} grup)`,
      value: otherVal,
      sharePct: otherShare,
      fill: DONUT_MUTED,
      secondaryText: `${otherUnits.toLocaleString('id-ID')} buku (${otherTrx.toLocaleString('id-ID')} trx)`,
      tooltipRows: [
        { label: 'Omzet Kotor', value: formatRupiahInline(otherGross) },
        { label: 'Pendapatan Bersih', value: formatRupiahInline(otherNet) },
        { label: 'Buku Terjual', value: `${otherUnits.toLocaleString('id-ID')} buku` },
        { label: 'Transaksi Lunas', value: `${otherTrx.toLocaleString('id-ID')} trx` },
        { label: 'Porsi Total', value: `${otherShare}%` },
      ],
    })
  }

  return {
    slices,
    totalValue,
    centerLabel,
    centerValue: formatCompactMetricValue(totalValue, metric),
    hasPositiveData: true,
  }
}

export function buildSawImpactDonutModel(
  sawImpact: BiSawImpactResponse,
): CompositionDonutModel {
  const { topSaw, regular } = sawImpact.comparison
  const totalRevenue = Math.max(0, topSaw.grossRevenue) + Math.max(0, regular.grossRevenue)

  if (totalRevenue <= 0) {
    return {
      slices: [],
      totalValue: 0,
      centerLabel: 'Total Omzet',
      centerValue: 'Rp 0',
      hasPositiveData: false,
    }
  }

  const slices: CompositionSlice[] = [
    {
      key: 'top-saw',
      label: 'Top 5 SAW',
      value: Math.max(0, topSaw.grossRevenue),
      sharePct: topSaw.revenueSharePct,
      fill: DONUT_LAVENDER,
      secondaryText: `${topSaw.catalogBooksCount} judul · ${topSaw.unitsSold.toLocaleString('id-ID')} terjual · ${topSaw.avgUnitsPerBook}/judul`,
      tooltipRows: [
        { label: 'Omzet Kotor', value: formatRupiahInline(topSaw.grossRevenue), strong: true },
        { label: 'Porsi Omzet', value: `${topSaw.revenueSharePct}%` },
        { label: 'Buku Terjual', value: `${topSaw.unitsSold.toLocaleString('id-ID')} buku` },
        {
          label: 'Rata-rata/Judul',
          value: `${topSaw.avgUnitsPerBook} buku (${formatRupiahInline(topSaw.avgRevenuePerBook)})`,
        },
      ],
    },
    {
      key: 'regular',
      label: 'Buku Lainnya',
      value: Math.max(0, regular.grossRevenue),
      sharePct: regular.revenueSharePct,
      fill: DONUT_YELLOW,
      secondaryText: `${regular.catalogBooksCount} judul · ${regular.unitsSold.toLocaleString('id-ID')} terjual · ${regular.avgUnitsPerBook}/judul`,
      tooltipRows: [
        { label: 'Omzet Kotor', value: formatRupiahInline(regular.grossRevenue), strong: true },
        { label: 'Porsi Omzet', value: `${regular.revenueSharePct}%` },
        { label: 'Buku Terjual', value: `${regular.unitsSold.toLocaleString('id-ID')} buku` },
        {
          label: 'Rata-rata/Judul',
          value: `${regular.avgUnitsPerBook} buku (${formatRupiahInline(regular.avgRevenuePerBook)})`,
        },
      ],
    },
  ].filter((slice) => slice.value > 0)

  return {
    slices,
    totalValue: totalRevenue,
    centerLabel: 'Total Omzet',
    centerValue: formatCompactRupiahAxis(totalRevenue),
    hasPositiveData: slices.length > 0,
  }
}

export function buildOrderFunnelStages(
  funnel: BiFunnelResponse,
): OrderFunnelStagePoint[] {
  return funnel.stages.map((stage, idx) => {
    const previousStage = idx > 0 ? funnel.stages[idx - 1] : null
    const dropOffPct =
      stage.dropOffPct !== null
        ? stage.dropOffPct
        : previousStage && previousStage.count > 0
          ? round1(
              ((previousStage.count - stage.count) / previousStage.count) * 100,
            )
          : null

    return {
      step: idx + 1,
      id: stage.id,
      label: stage.label,
      shortLabel: truncateAxisLabel(`${idx + 1}. ${stage.label}`, 20),
      count: Math.max(0, stage.count),
      percentageOfBase: Math.max(0, stage.percentageOfBase),
      dropOffPct,
      valueLabel: `${stage.count.toLocaleString('id-ID')} (${stage.percentageOfBase}%)`,
      fill: FUNNEL_STAGE_COLORS[idx % FUNNEL_STAGE_COLORS.length],
    }
  })
}

export function buildDailyConversionSeries(
  funnel: BiFunnelResponse,
  maxDays = 30,
): DailyConversionPoint[] {
  return [...funnel.dailySeries]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-maxDays)
    .map((row) => {
      const totalOrdersCreated = Math.max(0, row.totalOrdersCreated)
      const paidOrdersCount = Math.max(0, row.paidOrdersCount)
      return {
        date: row.date,
        shortDate: formatShortAxisDate(row.date),
        totalOrdersCreated,
        paidOrdersCount,
        unpaidOrdersCount: Math.max(0, totalOrdersCreated - paidOrdersCount),
        accessesGrantedCount: Math.max(0, row.accessesGrantedCount),
        newCustomersCount: Math.max(0, row.newCustomersCount),
        conversionRatePct: Math.min(100, Math.max(0, row.conversionRatePct)),
      }
    })
}

export function summarizeDailyConversion(
  series: DailyConversionPoint[],
): DailyConversionSummary {
  if (series.length === 0) {
    return { daysCount: 0, totalOrders: 0, totalPaid: 0, avgConversionPct: 0 }
  }
  const totalOrders = series.reduce((sum, r) => sum + r.totalOrdersCreated, 0)
  const totalPaid = series.reduce((sum, r) => sum + r.paidOrdersCount, 0)
  const avgConversionPct = round1(
    series.reduce((sum, r) => sum + r.conversionRatePct, 0) / series.length,
  )
  return {
    daysCount: series.length,
    totalOrders,
    totalPaid,
    avgConversionPct,
  }
}

export function buildRfmDistributionSeries(
  rfm: BiCustomerRfmResponse,
): RfmSegmentBarPoint[] {
  return rfm.segments.map((seg) => ({
    segment: seg.segment,
    label: seg.label,
    shortLabel: truncateAxisLabel(seg.label, 16),
    customersCount: Math.max(0, seg.customersCount),
    sharePct: seg.sharePct,
    totalSpend: seg.totalSpend,
    avgSpend: seg.avgSpend,
    description: seg.description,
    actionHint: seg.actionHint,
    fill: RFM_SEGMENT_COLORS[seg.segment] ?? DONUT_MUTED,
  }))
}

export function findLargestRfmSegment(
  series: RfmSegmentBarPoint[],
): RfmSegmentBarPoint | null {
  if (series.length === 0) return null
  let largest = series[0]
  for (const item of series) {
    if (item.customersCount > largest.customersCount) {
      largest = item
    }
  }
  return largest.customersCount > 0 ? largest : null
}
