import { useMemo } from 'react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import { formatRupiah } from '../../../../shared/utils/formatters'
import type { BiForecastResponse } from '../../types/bi.types'
import {
  buildForecastChartModel,
  formatCompactRupiahAxis,
  formatReadableDateId,
  formatShortAxisDate,
  type ForecastChartPoint,
} from '../../utils/biChartData'
import { BiChartTooltipFrame, type BiTooltipRow } from './BiChartTooltip'
import {
  BI_AXIS_LINE_STYLE,
  BI_AXIS_TICK_STYLE,
  BI_CHART_COLORS,
  BI_GRID_STYLE,
} from './biChartTheme'

interface BiForecastChartProps {
  forecast: BiForecastResponse
}

interface ForecastDotProps {
  cx?: number
  cy?: number
  payload?: ForecastChartPoint
}

function renderForecastSquareDot(props: ForecastDotProps) {
  const { cx, cy, payload } = props
  if (
    typeof cx !== 'number' ||
    typeof cy !== 'number' ||
    !payload ||
    payload.kind !== 'forecast'
  ) {
    return null
  }
  return (
    <rect
      key={`fc-dot-${payload.date}`}
      x={cx - 3.5}
      y={cy - 3.5}
      width={7}
      height={7}
      fill={BI_CHART_COLORS.blue}
      stroke={BI_CHART_COLORS.ink}
      strokeWidth={1.5}
    />
  )
}

export function BiForecastChart({ forecast }: BiForecastChartProps) {
  const model = useMemo(() => buildForecastChartModel(forecast, 30), [forecast])

  if (!model) return null

  const yDomainMax = Math.ceil(model.maxY * 1.15)

  const renderTooltip = (props: TooltipContentProps) => {
    if (!props.active || !props.payload || props.payload.length === 0) {
      return null
    }
    const raw = props.payload[0]?.payload as ForecastChartPoint | undefined
    if (!raw) return null

    const readableDate = formatReadableDateId(raw.date)

    if (raw.kind === 'history' || raw.kind === 'bridge') {
      const rows: BiTooltipRow[] = [
        {
          label: 'Omzet Tercatat',
          value: formatRupiah(raw.actualRevenue ?? 0),
          swatchColor: BI_CHART_COLORS.yellow,
          strong: true,
        },
        {
          label: 'Buku Terjual',
          value: `${raw.units.toLocaleString('id-ID')} buku`,
        },
        {
          label: 'Transaksi Lunas',
          value: `${raw.transactions.toLocaleString('id-ID')} trx`,
        },
      ]

      return (
        <BiChartTooltipFrame
          title={readableDate}
          badge={{ text: 'Aktual', tone: 'actual' }}
          rows={rows}
          footer={
            raw.kind === 'bridge'
              ? 'Titik akhir data nyata sebelum periode perkiraan dimulai.'
              : undefined
          }
        />
      )
    }

    const rows: BiTooltipRow[] = [
      {
        label: 'Perkiraan Omzet',
        value: formatRupiah(raw.projectedRevenue ?? 0),
        swatchColor: BI_CHART_COLORS.focusBlue,
        dashed: true,
        strong: true,
      },
      {
        label: 'Kisaran Tertinggi',
        value: formatRupiah(raw.upperBoundRevenue ?? 0),
        swatchColor: BI_CHART_COLORS.confidenceBandFill,
      },
      {
        label: 'Kisaran Terendah',
        value: formatRupiah(raw.lowerBoundRevenue ?? 0),
        swatchColor: BI_CHART_COLORS.confidenceBandFill,
      },
      {
        label: 'Perkiraan Terjual',
        value: `${raw.units.toLocaleString('id-ID')} buku (${raw.transactions.toLocaleString('id-ID')} trx)`,
      },
    ]

    return (
      <BiChartTooltipFrame
        title={readableDate}
        badge={{ text: 'Perkiraan', tone: 'forecast' }}
        rows={rows}
      />
    )
  }

  return (
    <div
      className="bi-svg-wrap"
      role="region"
      aria-label="Grafik omzet tercatat dan perkiraan penjualan harian beserta kisaran terendah hingga tertinggi"
    >
      <div className="bi-chart-takeaway">
        <span>
          <strong>Cara membaca:</strong> Area kiri (kuning) adalah penjualan
          nyata
          {model.splitDate
            ? ` hingga ${formatReadableDateId(model.splitDate)}`
            : ''}
          . Area kanan (biru) adalah perkiraan{' '}
          <strong className="font-mono-nb">{forecast.horizonDays} hari</strong>{' '}
          ke depan dengan rata-rata sekitar{' '}
          <strong className="font-mono-nb">
            {formatRupiah(model.avgProjectedDailyRevenue)}/hari
          </strong>
          .
        </span>
      </div>

      <div className="bi-chart-header-strip">
        <div className="bi-svg-legend">
          <span className="bi-legend-item">
            <span
              className="bi-legend-swatch"
              style={{ backgroundColor: BI_CHART_COLORS.yellow }}
              aria-hidden="true"
            />
            Penjualan tercatat ({model.historyCount} hari)
          </span>
          <span className="bi-legend-item">
            <span className="bi-legend-line is-dashed" aria-hidden="true" />
            Garis perkiraan ({model.forecastCount} hari)
          </span>
          <span className="bi-legend-item">
            <span
              className="bi-legend-swatch"
              style={{ backgroundColor: 'rgba(116, 185, 255, 0.4)' }}
              aria-hidden="true"
            />
            Kisaran terendah hingga tertinggi
          </span>
        </div>
      </div>

      <div className="bi-plot-surface">
        <div className="bi-forecast-zone-bar" aria-hidden="true">
          <span className="bi-zone-pill is-actual">
            Sudah Terjadi ({model.historyCount} hari)
          </span>
          <span className="bi-zone-pill is-forecast">
            Perkiraan {forecast.horizonDays} Hari Ke Depan
          </span>
        </div>

        <div className="bi-recharts-canvas is-forecast">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 760, height: 332 }}
          >
            <ComposedChart
              data={model.points}
              margin={{ top: 26, right: 16, left: 4, bottom: 8 }}
            >
              {model.splitDate && model.lastForecastDate && (
                <ReferenceArea
                  x1={model.splitDate}
                  x2={model.lastForecastDate}
                  fill="#EFF6FF"
                  fillOpacity={0.9}
                  ifOverflow="extendDomain"
                />
              )}

              <CartesianGrid vertical={false} {...BI_GRID_STYLE} />
              <XAxis
                dataKey="date"
                tickFormatter={formatShortAxisDate}
                tick={BI_AXIS_TICK_STYLE}
                axisLine={BI_AXIS_LINE_STYLE}
                tickLine={{ stroke: BI_CHART_COLORS.ink }}
                minTickGap={34}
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
                cursor={{
                  stroke: BI_CHART_COLORS.ink,
                  strokeDasharray: '3 3',
                  strokeWidth: 1.5,
                }}
                isAnimationActive={false}
              />

              {/* Pita kisaran perkiraan: dua Area bertumpuk (batas bawah + selisih) */}
              <Area
                type="monotone"
                dataKey="bandBase"
                stackId="confidenceBand"
                stroke="none"
                fill="transparent"
                activeDot={false}
                isAnimationActive={false}
                connectNulls={false}
              />              <Area
                type="monotone"
                dataKey="bandRange"
                stackId="confidenceBand"
                stroke={BI_CHART_COLORS.focusBlue}
                strokeOpacity={0.35}
                strokeWidth={1}
                fill={BI_CHART_COLORS.confidenceBandFill}
                fillOpacity={0.32}
                activeDot={false}
                isAnimationActive
                animationDuration={900}
                animationBegin={120}
                animationEasing="ease-out"
                connectNulls={false}
              />

              {/* Area kuning hangat untuk penjualan nyata agar kontras jelas dengan zona perkiraan */}
              <Area
                type="monotone"
                dataKey="actualRevenue"
                name="Penjualan Tercatat"
                stroke={BI_CHART_COLORS.ink}
                strokeWidth={2.75}
                fill={BI_CHART_COLORS.yellow}
                fillOpacity={0.28}
                dot={
                  model.historyCount <= 18
                    ? {
                        r: 3.5,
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
                animationBegin={80}
                animationEasing="ease-out"
                connectNulls={false}
              />

              {model.splitDate && (
                <ReferenceLine
                  x={model.splitDate}
                  stroke={BI_CHART_COLORS.ink}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  label={{
                    value: 'Mulai Perkiraan',
                    position: 'top',
                    fill: BI_CHART_COLORS.ink,
                    fontSize: 11,
                    fontWeight: 800,
                    fontFamily: 'var(--font-heading)',
                  }}
                />
              )}

              <Line
                type="monotone"
                dataKey="projectedRevenue"
                name="Perkiraan Penjualan"
                stroke={BI_CHART_COLORS.focusBlue}
                strokeWidth={2.75}
                strokeDasharray="6 4"
                dot={model.forecastCount <= 14 ? renderForecastSquareDot : false}
                activeDot={{
                  r: 6,
                  fill: BI_CHART_COLORS.blue,
                  stroke: BI_CHART_COLORS.ink,
                  strokeWidth: 2,
                }}
                isAnimationActive
                animationDuration={900}
                animationBegin={200}
                animationEasing="ease-out"
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
