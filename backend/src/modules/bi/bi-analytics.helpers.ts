import type { OlapGranularity, RfmSegmentValue } from './bi.schema.js'

const DAY_NAMES_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

const MONTH_SHORT_ID = [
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

export interface DimDateInput {
  dateKey: number
  fullDate: Date
  dayOfWeek: number
  dayName: string
  dayOfMonth: number
  weekOfYear: number
  month: number
  monthName: string
  quarter: number
  year: number
  isWeekend: boolean
}

export function toDateKey(date: Date): number {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth() + 1
  const day = date.getUTCDate()
  return year * 10000 + month * 100 + day
}

export function isoDateToDateKey(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number)
  return (y ?? 0) * 10000 + (m ?? 0) * 100 + (d ?? 0)
}

export function dateKeyToIsoDate(dateKey: number): string {
  const year = Math.floor(dateKey / 10000)
  const month = Math.floor((dateKey % 10000) / 100)
  const day = dateKey % 100
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function getIsoWeekNumber(date: Date): number {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const dayNum = utc.getUTCDay() || 7
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1))
  return Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
}

export function buildDimDateRow(rawDate: Date): DimDateInput {
  const year = rawDate.getUTCFullYear()
  const monthIndex = rawDate.getUTCMonth()
  const month = monthIndex + 1
  const dayOfMonth = rawDate.getUTCDate()
  const fullDate = new Date(Date.UTC(year, monthIndex, dayOfMonth))
  const dayOfWeek = fullDate.getUTCDay()
  const quarter = Math.floor(monthIndex / 3) + 1

  return {
    dateKey: toDateKey(fullDate),
    fullDate,
    dayOfWeek,
    dayName: DAY_NAMES_ID[dayOfWeek] ?? 'Senin',
    dayOfMonth,
    weekOfYear: getIsoWeekNumber(fullDate),
    month,
    monthName: MONTH_NAMES_ID[monthIndex] ?? 'Januari',
    quarter,
    year,
    isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
  }
}

export interface PaymentMethodMeta {
  provider: string
  paymentMethod: string
  displayLabel: string
  mdrRate: number
}

export function resolvePaymentMethodMeta(
  rawProvider?: string | null,
  rawMethod?: string | null,
  grossAmount = 1,
): PaymentMethodMeta {
  const normalizedMethod = (rawMethod ?? '').trim().toUpperCase()
  const normalizedProvider = (rawProvider ?? '').trim().toLowerCase()

  if (grossAmount <= 0 || normalizedMethod === 'FREE' || normalizedProvider === 'free') {
    return {
      provider: 'free',
      paymentMethod: 'FREE',
      displayLabel: 'Gratis (Rp 0)',
      mdrRate: 0,
    }
  }

  const provider = normalizedProvider || 'xendit'
  const method = normalizedMethod && normalizedMethod !== 'PENDING' ? normalizedMethod : 'QRIS'
  const providerLabel =
    provider === 'xendit'
      ? 'Xendit'
      : provider === 'simulator'
        ? 'Simulator'
        : provider.toUpperCase()

  if (method === 'QRIS') {
    return {
      provider,
      paymentMethod: method,
      displayLabel: `QRIS Dinamis (${providerLabel})`,
      mdrRate: 0.007,
    }
  }

  if (method.includes('VIRTUAL_ACCOUNT') || method === 'VA') {
    return {
      provider,
      paymentMethod: method,
      displayLabel: `Virtual Account (${providerLabel})`,
      mdrRate: 0.005,
    }
  }

  if (method.includes('CARD') || method.includes('CREDIT')) {
    return {
      provider,
      paymentMethod: method,
      displayLabel: `Kartu Kredit/Debit (${providerLabel})`,
      mdrRate: 0.029,
    }
  }

  return {
    provider,
    paymentMethod: method,
    displayLabel: `${method} (${providerLabel})`,
    mdrRate: 0.007,
  }
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function calculateMdrBreakdown(
  grossAmount: number,
  mdrRate: number,
): { grossAmount: number; mdrFeeAmount: number; netRevenueAmount: number } {
  const safeGross = Math.max(0, roundCurrency(grossAmount))
  const safeRate = Math.min(1, Math.max(0, mdrRate))
  const mdrFeeAmount = roundCurrency(safeGross * safeRate)
  const netRevenueAmount = Math.max(0, roundCurrency(safeGross - mdrFeeAmount))

  return {
    grossAmount: safeGross,
    mdrFeeAmount,
    netRevenueAmount,
  }
}

export interface RfmInput {
  totalPaidOrders: number
  totalLifetimeSpend: number
  recencyDays: number | null
  accountAgeDays: number
}

export function classifyRfmSegment(input: RfmInput): RfmSegmentValue {
  if (input.totalPaidOrders <= 0) {
    return input.accountAgeDays <= 30 ? 'NEW' : 'INACTIVE'
  }

  const recency = input.recencyDays ?? 999

  if (recency <= 30 && input.totalPaidOrders >= 3 && input.totalLifetimeSpend >= 200_000) {
    return 'CHAMPION'
  }

  if (recency <= 60 && input.totalPaidOrders >= 2) {
    return 'LOYAL'
  }

  if (recency <= 30 && input.totalPaidOrders === 1) {
    return 'POTENTIAL'
  }

  if (recency > 30 && recency <= 90) {
    return 'AT_RISK'
  }

  return 'INACTIVE'
}

export function calculateGrowthPct(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null
  }
  return Math.round(((current - previous) / previous) * 1000) / 10
}

export function resolveTimeBucket(
  dimDate: {
    dateKey: number
    dayOfMonth: number
    weekOfYear: number
    month: number
    monthName: string
    quarter: number
    year: number
  },
  granularity: OlapGranularity,
): { key: string; label: string; sortKey: string } {
  switch (granularity) {
    case 'year':
      return {
        key: String(dimDate.year),
        label: `Tahun ${dimDate.year}`,
        sortKey: String(dimDate.year),
      }
    case 'quarter':
      return {
        key: `${dimDate.year}-Q${dimDate.quarter}`,
        label: `Q${dimDate.quarter} ${dimDate.year}`,
        sortKey: `${dimDate.year}-${dimDate.quarter}`,
      }
    case 'month': {
      const m = String(dimDate.month).padStart(2, '0')
      return {
        key: `${dimDate.year}-${m}`,
        label: `${dimDate.monthName} ${dimDate.year}`,
        sortKey: `${dimDate.year}-${m}`,
      }
    }
    case 'week': {
      const w = String(dimDate.weekOfYear).padStart(2, '0')
      return {
        key: `${dimDate.year}-W${w}`,
        label: `Minggu ${dimDate.weekOfYear}, ${dimDate.year}`,
        sortKey: `${dimDate.year}-W${w}`,
      }
    }
    case 'day':
    default: {
      const iso = dateKeyToIsoDate(dimDate.dateKey)
      const shortMonth = MONTH_SHORT_ID[dimDate.month - 1] ?? 'Jan'
      return {
        key: iso,
        label: `${String(dimDate.dayOfMonth).padStart(2, '0')} ${shortMonth} ${dimDate.year}`,
        sortKey: iso,
      }
    }
  }
}

export interface DailySeriesPoint {
  date: string
  revenue: number
  units: number
  transactions: number
}

export interface ForecastPoint {
  date: string
  projectedRevenue: number
  projectedUnits: number
  projectedTransactions: number
  lowerBoundRevenue: number
  upperBoundRevenue: number
}

export interface SalesForecastResult {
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
  history: DailySeriesPoint[]
  forecast: ForecastPoint[]
}

function fitLinearRegression(values: number[]): { slope: number; intercept: number; stdErr: number } {
  const n = values.length
  if (n < 2) {
    return { slope: 0, intercept: values[0] ?? 0, stdErr: 0 }
  }

  let sumX = 0
  let sumY = 0
  let sumXY = 0
  let sumXX = 0

  for (let i = 0; i < n; i += 1) {
    const y = values[i] ?? 0
    sumX += i
    sumY += y
    sumXY += i * y
    sumXX += i * i
  }

  const denominator = n * sumXX - sumX * sumX
  const slope = denominator === 0 ? 0 : (n * sumXY - sumX * sumY) / denominator
  const intercept = (sumY - slope * sumX) / n

  let residualSqSum = 0
  for (let i = 0; i < n; i += 1) {
    const predicted = intercept + slope * i
    const diff = (values[i] ?? 0) - predicted
    residualSqSum += diff * diff
  }

  const stdErr = n > 2 ? Math.sqrt(residualSqSum / (n - 2)) : 0
  return { slope, intercept, stdErr }
}

export function computeSalesForecast(
  rawDailyPoints: DailySeriesPoint[],
  horizonDays: number,
  lookbackDays: number,
): SalesForecastResult {
  const sorted = [...rawDailyPoints].sort((a, b) => a.date.localeCompare(b.date))
  const activeSalesDays = sorted.filter((pt) => pt.revenue > 0 || pt.units > 0).length

  if (sorted.length === 0) {
    return {
      method: 'Hybrid Linear Trend (60%) + 7-Day Moving Average (40%)',
      horizonDays,
      historyDaysObserved: 0,
      activeSalesDays: 0,
      confidenceLevel: 'INSUFFICIENT',
      trendDirection: 'STABLE',
      dailySlopeRevenue: 0,
      trailingAvgDailyRevenue: 0,
      projectedTotalRevenue: 0,
      projectedTotalUnits: 0,
      projectedTotalTransactions: 0,
      disclaimer:
        'Belum ada data penjualan di Data Warehouse. Jalankan ETL setelah terdapat transaksi lunas untuk menghasilkan proyeksi.',
      history: [],
      forecast: [],
    }
  }

  // Fill calendar gaps between first and last observed date (capped to lookbackDays)
  const pointByDate = new Map(sorted.map((p) => [p.date, p]))
  const lastDate = new Date(`${sorted[sorted.length - 1]!.date}T00:00:00Z`)
  const firstObserved = new Date(`${sorted[0]!.date}T00:00:00Z`)
  const minWindowDate = new Date(lastDate)
  minWindowDate.setUTCDate(minWindowDate.getUTCDate() - (lookbackDays - 1))
  const startDate = firstObserved > minWindowDate ? firstObserved : minWindowDate

  const history: DailySeriesPoint[] = []
  const cursor = new Date(startDate)
  while (cursor <= lastDate) {
    const iso = cursor.toISOString().slice(0, 10)
    const found = pointByDate.get(iso)
    history.push(
      found ?? {
        date: iso,
        revenue: 0,
        units: 0,
        transactions: 0,
      },
    )
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }

  const revenues = history.map((p) => p.revenue)
  const units = history.map((p) => p.units)
  const transactions = history.map((p) => p.transactions)

  const revModel = fitLinearRegression(revenues)
  const unitModel = fitLinearRegression(units)
  const txModel = fitLinearRegression(transactions)

  const maWindow = Math.min(7, history.length)
  const trailingSlice = history.slice(-maWindow)
  const trailingAvgRev =
    trailingSlice.reduce((sum, p) => sum + p.revenue, 0) / Math.max(1, maWindow)
  const trailingAvgUnits =
    trailingSlice.reduce((sum, p) => sum + p.units, 0) / Math.max(1, maWindow)
  const trailingAvgTx =
    trailingSlice.reduce((sum, p) => sum + p.transactions, 0) / Math.max(1, maWindow)

  const n = history.length
  const forecast: ForecastPoint[] = []

  for (let step = 1; step <= horizonDays; step += 1) {
    const nextDate = new Date(lastDate)
    nextDate.setUTCDate(nextDate.getUTCDate() + step)
    const idx = n - 1 + step

    const trendRev = revModel.intercept + revModel.slope * idx
    const blendedRev =
      n >= 3 ? Math.max(0, 0.6 * trendRev + 0.4 * trailingAvgRev) : Math.max(0, trailingAvgRev)

    const trendUnits = unitModel.intercept + unitModel.slope * idx
    const blendedUnits =
      n >= 3 ? Math.max(0, 0.6 * trendUnits + 0.4 * trailingAvgUnits) : Math.max(0, trailingAvgUnits)

    const trendTx = txModel.intercept + txModel.slope * idx
    const blendedTx =
      n >= 3 ? Math.max(0, 0.6 * trendTx + 0.4 * trailingAvgTx) : Math.max(0, trailingAvgTx)

    const margin = Math.max(revModel.stdErr * 0.85, blendedRev * 0.15)

    forecast.push({
      date: nextDate.toISOString().slice(0, 10),
      projectedRevenue: Math.round(blendedRev),
      projectedUnits: Math.round(blendedUnits * 10) / 10,
      projectedTransactions: Math.round(blendedTx * 10) / 10,
      lowerBoundRevenue: Math.max(0, Math.round(blendedRev - margin)),
      upperBoundRevenue: Math.round(blendedRev + margin),
    })
  }

  const confidenceLevel: SalesForecastResult['confidenceLevel'] =
    activeSalesDays >= 14
      ? 'HIGH'
      : activeSalesDays >= 7
        ? 'MEDIUM'
        : activeSalesDays >= 2
          ? 'LOW'
          : 'INSUFFICIENT'

  const slopeThreshold = Math.max(5_000, trailingAvgRev * 0.02)
  const trendDirection: SalesForecastResult['trendDirection'] =
    revModel.slope > slopeThreshold
      ? 'UP'
      : revModel.slope < -slopeThreshold
        ? 'DOWN'
        : 'STABLE'

  const disclaimer =
    confidenceLevel === 'HIGH'
      ? `Proyeksi dihitung dari ${activeSalesDays} hari transaksi aktif menggunakan regresi linear terkombinasi moving average 7 hari.`
      : confidenceLevel === 'MEDIUM'
        ? `Proyeksi menggunakan ${activeSalesDays} hari transaksi aktif. Akurasi akan meningkat seiring bertambahnya riwayat transaksi harian.`
        : `Data historis masih terbatas (${activeSalesDays} hari transaksi aktif). Gunakan proyeksi ini sebagai indikasi awal, bukan target pasti.`

  return {
    method: 'Hybrid Linear Trend (60%) + 7-Day Moving Average (40%)',
    horizonDays,
    historyDaysObserved: history.length,
    activeSalesDays,
    confidenceLevel,
    trendDirection,
    dailySlopeRevenue: Math.round(revModel.slope),
    trailingAvgDailyRevenue: Math.round(trailingAvgRev),
    projectedTotalRevenue: forecast.reduce((sum, p) => sum + p.projectedRevenue, 0),
    projectedTotalUnits: Math.round(forecast.reduce((sum, p) => sum + p.projectedUnits, 0)),
    projectedTotalTransactions: Math.round(
      forecast.reduce((sum, p) => sum + p.projectedTransactions, 0),
    ),
    disclaimer,
    history,
    forecast,
  }
}

export function escapeCsvCell(val: string | number | boolean | null | undefined): string {
  const str = val === null || val === undefined ? '' : String(val)
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return `"${str}"`
}
