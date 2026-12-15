import { useMemo } from 'react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type TooltipContentProps,
} from 'recharts'
import {
  ChartTooltipFrame,
  type ChartTooltipRow,
} from '../../../shared/components/charts/ChartTooltipFrame'
import { formatRupiah } from '../../../shared/utils/formatters'
import { formatCompactRupiahAxis } from '../../business-intelligence/utils/biChartData'
import {
  BI_AXIS_LINE_STYLE,
  BI_AXIS_TICK_STYLE,
  BI_CHART_COLORS,
  BI_GRID_STYLE,
} from '../../business-intelligence/components/charts/biChartTheme'
import type { DailySalesPoint } from '../types/dashboard'
import {
  buildDashboardWeeklySalesModel,
  type DashboardWeeklyBarPoint,
} from '../utils/dashboardChartData'

interface DashboardSalesChartProps {
  chartSeries: DailySalesPoint[]
  weeklyTotalFormatted: string
  yAxisLabels?: string[]
  peakPoint: DailySalesPoint
  averageDailyFormatted: string
  isSyncing: boolean
  lastSyncTime: Date | null
  onSyncData: (isManual?: boolean) => void
}

function renderPaidBarShape(props: BarShapeProps) {
  const payload = props.payload as DashboardWeeklyBarPoint | undefined
  if (!payload || payload.paidAmount <= 0) return null
  return (
    <Rectangle
      {...props}
      fill={BI_CHART_COLORS.yellow}
      stroke={BI_CHART_COLORS.ink}
      strokeWidth={payload.isPeak ? 2.25 : 1.5}
      radius={0}
    />
  )
}

function renderPendingBarShape(props: BarShapeProps) {
  const payload = props.payload as DashboardWeeklyBarPoint | undefined
  if (!payload || payload.pendingAmount <= 0) return null
  return (
    <Rectangle
      {...props}
      fill={BI_CHART_COLORS.blue}
      stroke={BI_CHART_COLORS.ink}
      strokeWidth={payload.isPeak ? 2.25 : 1.5}
      radius={0}
    />
  )
}

export function DashboardSalesChart({
  chartSeries,
  weeklyTotalFormatted,
  peakPoint,
  averageDailyFormatted,
  isSyncing,
  lastSyncTime,
  onSyncData,
}: DashboardSalesChartProps) {
  const model = useMemo(
    () => buildDashboardWeeklySalesModel(chartSeries),
    [chartSeries],
  )

  const yDomainMax = Math.ceil(model.maxTotal * 1.18)

  const renderTooltip = (props: TooltipContentProps) => {
    if (!props.active || !props.payload || props.payload.length === 0) {
      return null
    }
    const raw = props.payload[0]?.payload as DashboardWeeklyBarPoint | undefined
    if (!raw) return null

    const rows: ChartTooltipRow[] = [
      {
        label: 'Total Penjualan',
        value: formatRupiah(raw.totalAmount),
        strong: true,
      },
      {
        label: 'Transaksi Lunas',
        value: formatRupiah(raw.paidAmount),
        swatchColor: BI_CHART_COLORS.yellow,
      },
      {
        label: 'Menunggu Bayar',
        value: formatRupiah(raw.pendingAmount),
        swatchColor: BI_CHART_COLORS.blue,
      },
    ]

    const title =
      raw.dateLabel !== raw.day ? `${raw.day}, ${raw.dateLabel}` : raw.day

    return (
      <ChartTooltipFrame
        title={title}
        badge={
          raw.isPeak
            ? { text: raw.peakBadge || 'Puncak', tone: 'actual' }
            : { text: 'Harian', tone: 'neutral' }
        }
        rows={rows}
        footer={`${raw.paidTooltip} | ${raw.pendingTooltip}`}
      />
    )
  }

  return (
    <div className="chart-card">
      <div className="chart-card-header">
        <div className="chart-title-group">
          <div className="chart-title-row">
            <h2 className="chart-heading">MONITORING PENJUALAN MINGGUAN</h2>
            <div
              className="badge-live-sync"
              title="Sinkronisasi real-time dengan database PostgreSQL Supabase aktif"
            >
              <span className="live-solid-dot" aria-hidden="true" />
              <span>REAL-TIME DB</span>
            </div>
            <button
              type="button"
              className="btn-chart-sync"
              onClick={() => onSyncData(true)}
              disabled={isSyncing}
              title="Muat ulang data penjualan terkini dari database"
            >
              <span>{isSyncing ? 'SINKRON...' : 'SINKRONKAN'}</span>
            </button>
          </div>
          <p className="chart-subtitle">
            Omzet Lunas dan Menunggu Pembayaran (Senin s/d Minggu) · Database
            PostgreSQL
            {lastSyncTime && (
              <span className="chart-sync-time">
                · Terakhir sinkron:{' '}
                {lastSyncTime.toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            )}
          </p>
        </div>

        <div className="chart-legend-row">
          <div className="chart-legend-pill">
            <span
              className="legend-swatch"
              style={{ backgroundColor: BI_CHART_COLORS.yellow }}
            />
            <span>Transaksi Lunas</span>
          </div>
          <div className="chart-legend-pill">
            <span
              className="legend-swatch"
              style={{ backgroundColor: BI_CHART_COLORS.blue }}
            />
            <span>Menunggu Pembayaran</span>
          </div>
          <div className="chart-total-pill">{weeklyTotalFormatted}</div>
        </div>
      </div>

      {/* Grafik Batang Bertumpuk Recharts (Konsisten dengan Panel BI) */}
      <div className="chart-plot-box">
        <div
          className="dashboard-recharts-surface"
          role="region"
          aria-label="Grafik penjualan mingguan Senin sampai Minggu"
        >
          <div className="dashboard-recharts-canvas">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              initialDimension={{ width: 640, height: 296 }}
            >
              <ComposedChart
                data={model.points}
                margin={{ top: 28, right: 12, left: 4, bottom: 6 }}
              >
                <CartesianGrid vertical={false} {...BI_GRID_STYLE} />
                <XAxis
                  dataKey="day"
                  tick={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    fontWeight: 800,
                    fill: BI_CHART_COLORS.ink,
                  }}
                  axisLine={BI_AXIS_LINE_STYLE}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, yDomainMax]}
                  tickFormatter={formatCompactRupiahAxis}
                  tick={BI_AXIS_TICK_STYLE}
                  axisLine={BI_AXIS_LINE_STYLE}
                  tickLine={{ stroke: BI_CHART_COLORS.ink }}
                  width={74}
                />
                <Tooltip
                  content={renderTooltip}
                  cursor={{ fill: 'rgba(255, 210, 63, 0.16)' }}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="paidAmount"
                  stackId="weekly"
                  name="Transaksi Lunas"
                  maxBarSize={48}
                  shape={renderPaidBarShape}
                  isAnimationActive
                  animationDuration={700}
                  animationBegin={80}
                  animationEasing="ease-out"
                />
                <Bar
                  dataKey="pendingAmount"
                  stackId="weekly"
                  name="Menunggu Pembayaran"
                  maxBarSize={48}
                  shape={renderPendingBarShape}
                  isAnimationActive
                  animationDuration={700}
                  animationBegin={80}
                  animationEasing="ease-out"
                />
                <Line
                  type="monotone"
                  dataKey="totalAmount"
                  stroke="none"
                  dot={false}
                  activeDot={false}
                  tooltipType="none"
                  isAnimationActive={false}
                >
                  <LabelList
                    dataKey="topLabel"
                    position="top"
                    offset={8}
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11,
                      fontWeight: 800,
                      fill: BI_CHART_COLORS.ink,
                    }}
                  />
                </Line>
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {!model.hasSales && (
            <div className="dashboard-chart-empty-note">
              Belum ada transaksi penjualan pada pekan ini.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Insight Bar */}
      <div className="chart-insights-grid">
        <div className="chart-insight-box">
          <div className="insight-left">
            <span style={{ fontWeight: 700 }}>Puncak Transaksi:</span>
          </div>
          <span className="insight-badge-green">
            {peakPoint.day} ({peakPoint.totalLabel})
          </span>
        </div>

        <div className="chart-insight-box">
          <div className="insight-left">
            <span style={{ fontWeight: 700, color: '#404040' }}>
              Rata-rata:
            </span>
            <strong style={{ fontWeight: 900 }}>{averageDailyFormatted}</strong>
          </div>
          <div className="insight-left">
            <span style={{ fontWeight: 700, color: '#404040' }}>
              Status:
            </span>
            <strong className="insight-badge-yellow">Lunas Terverifikasi</strong>
          </div>
        </div>
      </div>
    </div>
  )
}
