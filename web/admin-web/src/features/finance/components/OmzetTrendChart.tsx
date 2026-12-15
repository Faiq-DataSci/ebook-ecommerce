import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  Brush,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import { AppIcon } from '../../../shared/components/ui'
import {
  formatCompactRupiah,
  formatRupiah,
} from '../../../shared/utils/formatters'
import type { AdminSalesReportResponse } from '../../transactions/services/transactionAdmin.service'

type SalesSeriesPoint = AdminSalesReportResponse['series'][number]

interface OmzetTrendPoint {
  period: string
  label: string
  revenue: number
  transactionsCount: number
  averagePerTransaction: number
}

interface OmzetTrendChartProps {
  series: SalesSeriesPoint[]
  isLoading?: boolean
  hasError?: boolean
}

const ISO_DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const ISO_MONTH_RE = /^(\d{4})-(\d{2})$/

function formatPeriodAxisLabel(period: string): string {
  const day = ISO_DAY_RE.exec(period)
  if (day) {
    const date = new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]))
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
      })
    }
  }

  const month = ISO_MONTH_RE.exec(period)
  if (month) {
    const date = new Date(Number(month[1]), Number(month[2]) - 1, 1)
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString('id-ID', {
        month: 'short',
        year: '2-digit',
      })
    }
  }

  return period
}

export function OmzetTrendChart({
  series,
  isLoading = false,
  hasError = false,
}: OmzetTrendChartProps) {
  const points = useMemo<OmzetTrendPoint[]>(() => {
    return [...series]
      .sort((a, b) => a.period.localeCompare(b.period))
      .map((row) => {
        const revenue = Number(row.revenue ?? 0)
        const transactionsCount = Number(row.transactionsCount ?? 0)
        return {
          period: row.period,
          label: formatPeriodAxisLabel(row.period),
          revenue,
          transactionsCount,
          averagePerTransaction:
            transactionsCount > 0
              ? Math.round(revenue / transactionsCount)
              : 0,
        }
      })
  }, [series])

  const total = useMemo(
    () => points.reduce((sum, point) => sum + point.revenue, 0),
    [points],
  )

  const peak = useMemo(
    () =>
      points.reduce<OmzetTrendPoint | null>(
        (best, point) => (!best || point.revenue > best.revenue ? point : best),
        null,
      ),
    [points],
  )

  if (points.length === 0) {
    return (
      <div className="aw-chart-empty" role="status">
        <AppIcon name="show_chart" size={28} />
        <strong>
          {isLoading
            ? 'Memuat grafik omzet...'
            : hasError
              ? 'Grafik omzet tidak tersedia.'
              : 'Belum ada data omzet untuk periode ini.'}
        </strong>
        {!isLoading && (
          <span>
            {hasError
              ? 'Muat ulang setelah koneksi backend tersedia.'
              : 'Ubah periode atau pastikan sudah ada transaksi lunas yang tercatat.'}
          </span>
        )}
      </div>
    )
  }

  const showBrush = points.length > 30
  const summaryLabel = `Grafik tren omzet. Total ${formatRupiah(total)}${
    peak
      ? `, puncak ${formatRupiah(peak.revenue)} pada ${peak.period}`
      : ''
  }.`

  const renderTooltip = (props: TooltipContentProps) => {
    if (!props.active || !props.payload || props.payload.length === 0) {
      return null
    }
    const raw = props.payload[0]?.payload as OmzetTrendPoint | undefined
    if (!raw) return null

    return (
      <div className="aw-chart-tooltip">
        <div className="aw-chart-tooltip-title">{raw.period}</div>
        <div className="aw-chart-tooltip-row">
          <span>Omzet</span>
          <strong>{formatRupiah(raw.revenue)}</strong>
        </div>
        <div className="aw-chart-tooltip-row">
          <span>Transaksi lunas</span>
          <strong>{raw.transactionsCount.toLocaleString('id-ID')}</strong>
        </div>
        <div className="aw-chart-tooltip-row">
          <span>Rata-rata/transaksi</span>
          <strong>{formatRupiah(raw.averagePerTransaction)}</strong>
        </div>
      </div>
    )
  }

  return (
    <div className="aw-chart-shell">
      <div className="aw-chart-meta">
        <span className="aw-chart-meta-item">
          Total periode: <strong>{formatRupiah(total)}</strong>
        </span>
        {peak && (
          <span className="aw-chart-meta-item">
            Puncak: <strong>{peak.label}</strong> ({formatRupiah(peak.revenue)})
          </span>
        )}
      </div>

      <div
        className="aw-chart-canvas"
        role="region"
        aria-label={summaryLabel}
      >
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 640, height: 280 }}
        >
          <AreaChart
            data={points}
            margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
          >
            <CartesianGrid
              vertical={false}
              stroke="#DCD8CC"
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="label"
              tick={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fill: '#3D3D3D',
              }}
              axisLine={{ stroke: '#000000', strokeWidth: 1.5 }}
              tickLine={{ stroke: '#000000' }}
              minTickGap={22}
            />
            <YAxis
              width={74}
              tickFormatter={(value: number) => formatCompactRupiah(value)}
              tick={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fill: '#3D3D3D',
              }}
              axisLine={{ stroke: '#000000', strokeWidth: 1.5 }}
              tickLine={{ stroke: '#000000' }}
            />
            <Tooltip
              content={renderTooltip}
              cursor={{ stroke: '#000000', strokeDasharray: '3 3' }}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              name="Omzet"
              stroke="#000000"
              strokeWidth={2.5}
              fill="#FFD23F"
              fillOpacity={0.35}
              dot={
                points.length <= 24
                  ? {
                      r: 3.5,
                      fill: '#FFD23F',
                      stroke: '#000000',
                      strokeWidth: 1.5,
                    }
                  : false
              }
              activeDot={{
                r: 5.5,
                fill: '#FFD23F',
                stroke: '#000000',
                strokeWidth: 2,
              }}
              isAnimationActive
              animationDuration={900}
              animationBegin={120}
              animationEasing="ease-out"
            />
            {showBrush && (
              <Brush
                dataKey="label"
                height={26}
                stroke="#000000"
                fill="#FFFFFF"
                travellerWidth={10}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {showBrush && (
        <p className="aw-chart-hint">
          Menampilkan {points.length} titik waktu. Geser penggeser di bawah
          grafik untuk memperbesar rentang tanggal tertentu.
        </p>
      )}
    </div>
  )
}
