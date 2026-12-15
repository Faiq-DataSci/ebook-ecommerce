import { useMemo } from 'react'
import {
  Bar,
  Brush,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import { formatRupiah } from '../../../../shared/utils/formatters'
import type {
  OlapCubeRow,
  OlapGranularity,
  OlapMetricKey,
} from '../../types/bi.types'
import {
  buildSalesTrendSeries,
  formatCompactRupiahAxis,
  formatReadableDateId,
  resolveSalesTrendAxes,
  summarizeSalesTrend,
  type SalesTrendPoint,
} from '../../utils/biChartData'
import { BiChartTooltipFrame, type BiTooltipRow } from './BiChartTooltip'
import {
  BI_AXIS_LINE_STYLE,
  BI_AXIS_TICK_STYLE,
  BI_CHART_COLORS,
  BI_GRID_STYLE,
} from './biChartTheme'

interface BiSalesTrendChartProps {
  rows: OlapCubeRow[]
  metric: OlapMetricKey
  granularity: OlapGranularity
}

const GRANULARITY_LABELS: Record<OlapGranularity, string> = {
  day: 'Harian',
  week: 'Mingguan',
  month: 'Bulanan',
  quarter: 'Kuartalan',
  year: 'Tahunan',
}

const GRANULARITY_UNITS: Record<OlapGranularity, string> = {
  day: 'hari',
  week: 'minggu',
  month: 'bulan',
  quarter: 'kuartal',
  year: 'tahun',
}

export function BiSalesTrendChart({
  rows,
  metric,
  granularity,
}: BiSalesTrendChartProps) {
  const points = useMemo(() => buildSalesTrendSeries(rows), [rows])
  const axes = useMemo(() => resolveSalesTrendAxes(metric), [metric])
  const summary = useMemo(
    () => summarizeSalesTrend(points, axes),
    [points, axes],
  )

  const barFill =
    axes.primarySeries === 'volume'
      ? BI_CHART_COLORS.yellow
      : BI_CHART_COLORS.blue

  const renderTooltip = (props: TooltipContentProps) => {
    if (!props.active || !props.payload || props.payload.length === 0) {
      return null
    }
    const raw = props.payload[0]?.payload as SalesTrendPoint | undefined
    if (!raw) return null

    const tooltipRows: BiTooltipRow[] = [
      {
        label: 'Omzet Kotor',
        value: formatRupiah(raw.grossRevenue),
        swatchColor: BI_CHART_COLORS.ink,
        strong: axes.revenueKey === 'grossRevenue',
      },
      {
        label: 'Pendapatan Bersih',
        value: formatRupiah(raw.netRevenue),
        strong: axes.revenueKey === 'netRevenue',
      },
      {
        label: 'Buku Terjual',
        value: `${raw.unitsSold.toLocaleString('id-ID')} buku`,
        swatchColor: barFill,
        strong: axes.volumeKey === 'unitsSold',
      },
      {
        label: 'Transaksi Lunas',
        value: `${raw.transactionsCount.toLocaleString('id-ID')} trx`,
        strong: axes.volumeKey === 'transactionsCount',
      },
    ]

    const sawNote =
      raw.topSawUnitsSold > 0
        ? ` | Dari rekomendasi SAW: ${raw.topSawUnitsSold.toLocaleString('id-ID')} buku`
        : ''

    return (
      <BiChartTooltipFrame
        title={formatReadableDateId(raw.label)}
        badge={{ text: GRANULARITY_LABELS[granularity], tone: 'neutral' }}
        rows={tooltipRows}
        footer={`Rata-rata per transaksi: ${formatRupiah(raw.averageOrderValue)}${sawNote}`}
      />
    )
  }

  return (
    <div
      className="bi-chart-shell"
      role="region"
      aria-label={`Grafik perkembangan ${axes.revenueLabel} dan ${axes.volumeLabel} (${GRANULARITY_LABELS[granularity]})`}
    >
      {summary.peakRevenuePoint && (
        <div className="bi-chart-takeaway">
          <span>
            Total periode ini:{' '}
            <strong className="font-mono-nb">
              {formatRupiah(summary.totalRevenue)}
            </strong>{' '}
            ({summary.totalVolume.toLocaleString('id-ID')} {axes.volumeUnit}).
            Rata-rata{' '}
            <strong className="font-mono-nb">
              {formatRupiah(summary.avgRevenuePerPoint)}
            </strong>
            /{GRANULARITY_UNITS[granularity]}. Tertinggi pada{' '}
            <strong>{formatReadableDateId(summary.peakRevenuePoint.label)}</strong> (
            <strong className="font-mono-nb">
              {formatRupiah(summary.peakRevenuePoint[axes.revenueKey])}
            </strong>
            ).
          </span>
        </div>
      )}

      <div className="bi-chart-header-strip">
        <div className="bi-svg-legend">
          <span className="bi-legend-item">
            <span className="bi-legend-line is-solid" aria-hidden="true" />
            Garis hitam: {axes.revenueLabel} (Rp)
          </span>
          <span className="bi-legend-item">
            <span
              className="bi-legend-swatch"
              style={{ backgroundColor: barFill }}
              aria-hidden="true"
            />
            Batang: {axes.volumeLabel}
          </span>
        </div>

        <span className="bi-meta-text" style={{ fontSize: 12 }}>
          Arahkan kursor ke grafik untuk melihat rincian tiap tanggal.
        </span>
      </div>

      <div className="bi-axis-caption-row" aria-hidden="true">
        <span className="bi-axis-caption is-left">{axes.revenueLabel} (Rp)</span>
        <span className="bi-axis-caption is-right">{axes.volumeLabel}</span>
      </div>

      <div
        className={`bi-recharts-canvas ${summary.showBrush ? 'has-brush' : ''}`}
      >
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 720, height: summary.showBrush ? 348 : 300 }}
        >
          <ComposedChart
            data={points}
            margin={{
              top: 8,
              right: 8,
              left: 4,
              bottom: summary.showBrush ? 8 : 4,
            }}
          >
            <CartesianGrid vertical={false} {...BI_GRID_STYLE} />
            <XAxis
              dataKey="axisLabel"
              tick={BI_AXIS_TICK_STYLE}
              axisLine={BI_AXIS_LINE_STYLE}
              tickLine={{ stroke: BI_CHART_COLORS.ink }}
              minTickGap={22}
            />
            <YAxis
              yAxisId="revenue"
              orientation="left"
              tickFormatter={formatCompactRupiahAxis}
              tick={BI_AXIS_TICK_STYLE}
              axisLine={BI_AXIS_LINE_STYLE}
              tickLine={{ stroke: BI_CHART_COLORS.ink }}
              width={74}
            />
            <YAxis
              yAxisId="volume"
              orientation="right"
              allowDecimals={false}
              tick={{
                ...BI_AXIS_TICK_STYLE,
                fill: BI_CHART_COLORS.focusBlue,
              }}
              axisLine={{ stroke: BI_CHART_COLORS.focusBlue, strokeWidth: 1.5 }}
              tickLine={{ stroke: BI_CHART_COLORS.focusBlue }}
              width={40}
            />
            <Tooltip
              content={renderTooltip}
              cursor={{ fill: 'rgba(255, 210, 63, 0.2)' }}
              isAnimationActive={false}
            />
            <Bar
              yAxisId="volume"
              dataKey={axes.volumeKey}
              name={axes.volumeLabel}
              fill={barFill}
              fillOpacity={axes.primarySeries === 'volume' ? 0.92 : 0.62}
              stroke={BI_CHART_COLORS.ink}
              strokeWidth={1.5}
              maxBarSize={32}
              isAnimationActive
              animationDuration={700}
              animationBegin={80}
              animationEasing="ease-out"
            />
            <Line
              yAxisId="revenue"
              type="monotone"
              dataKey={axes.revenueKey}
              name={axes.revenueLabel}
              stroke={BI_CHART_COLORS.ink}
              strokeWidth={axes.primarySeries === 'revenue' ? 2.75 : 2.25}
              dot={
                points.length <= 24
                  ? {
                      r: 4,
                      fill: BI_CHART_COLORS.yellow,
                      stroke: BI_CHART_COLORS.ink,
                      strokeWidth: 1.5,
                    }
                  : false
              }
              activeDot={{
                r: 6,
                fill: BI_CHART_COLORS.yellow,
                stroke: BI_CHART_COLORS.ink,
                strokeWidth: 2,
              }}
              isAnimationActive
              animationDuration={900}
              animationBegin={120}
              animationEasing="ease-out"
            />
            {summary.showBrush && (
              <Brush
                dataKey="axisLabel"
                height={28}
                stroke={BI_CHART_COLORS.ink}
                fill={BI_CHART_COLORS.white}
                travellerWidth={10}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {summary.showBrush && (
        <div className="bi-meta-text" style={{ fontSize: 12 }}>
          Menampilkan {summary.totalPoints} titik waktu. Geser penggeser di bawah grafik untuk
          memperbesar rentang tanggal tertentu.
        </div>
      )}
    </div>
  )
}
