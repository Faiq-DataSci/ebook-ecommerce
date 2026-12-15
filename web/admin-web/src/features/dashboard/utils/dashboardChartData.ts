import {
  formatCompactRupiahAxis,
  formatReadableDateId,
} from '../../business-intelligence/utils/biChartData.ts'
import type { DailySalesPoint } from '../types/dashboard'

export interface DashboardWeeklyBarPoint {
  day: string
  dateLabel: string
  totalAmount: number
  paidAmount: number
  pendingAmount: number
  topLabel: string
  totalLabel: string
  paidTooltip: string
  pendingTooltip: string
  isPeak: boolean
  peakBadge?: string
}

export interface DashboardWeeklySalesModel {
  points: DashboardWeeklyBarPoint[]
  maxTotal: number
  hasSales: boolean
}

export function buildDashboardWeeklySalesModel(
  chartSeries: DailySalesPoint[],
): DashboardWeeklySalesModel {
  const points: DashboardWeeklyBarPoint[] = chartSeries.map((pt) => {
    const totalAmount = Math.max(0, pt.totalNumeric ?? 0)
    const regulerPct = Math.max(0, pt.regulerPercent)
    const bundlingPct = Math.max(0, pt.bundlingPercent)
    const pctSum = regulerPct + bundlingPct

    const paidAmount =
      totalAmount === 0
        ? 0
        : pctSum > 0
          ? Math.round((totalAmount * regulerPct) / pctSum)
          : totalAmount
    const pendingAmount = Math.max(0, totalAmount - paidAmount)

    return {
      day: pt.day,
      dateLabel: pt.date ? formatReadableDateId(pt.date) : pt.day,
      totalAmount,
      paidAmount,
      pendingAmount,
      topLabel: totalAmount > 0 ? formatCompactRupiahAxis(totalAmount) : '',
      totalLabel: pt.totalLabel,
      paidTooltip: pt.regulerTooltip,
      pendingTooltip: pt.bundlingTooltip,
      isPeak: Boolean(pt.isPeak),
      peakBadge: pt.peakBadge,
    }
  })

  const maxTotal = Math.max(0, ...points.map((p) => p.totalAmount))

  return {
    points,
    maxTotal: maxTotal > 0 ? maxTotal : 100_000,
    hasSales: maxTotal > 0,
  }
}
