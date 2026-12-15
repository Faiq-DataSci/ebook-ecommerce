import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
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
import type { BiFunnelResponse } from '../../types/bi.types'
import {
  buildDailyConversionSeries,
  buildOrderFunnelStages,
  formatReadableDateId,
  summarizeDailyConversion,
  type DailyConversionPoint,
  type OrderFunnelStagePoint,
} from '../../utils/biChartData'
import { BiChartTooltipFrame, type BiTooltipRow } from './BiChartTooltip'
import {
  BI_AXIS_LINE_STYLE,
  BI_AXIS_TICK_STYLE,
  BI_CHART_COLORS,
  BI_GRID_STYLE,
} from './biChartTheme'

interface BiOrderFunnelStageChartProps {
  funnel: BiFunnelResponse
}

interface BiDailyConversionTrendChartProps {
  funnel: BiFunnelResponse
}

function renderFunnelStageBar(props: BarShapeProps) {
  const payload = props.payload as OrderFunnelStagePoint | undefined
  return (
    <Rectangle
      {...props}
      fill={payload?.fill ?? BI_CHART_COLORS.blue}
      stroke={BI_CHART_COLORS.ink}
      strokeWidth={1.75}
      radius={0}
    />
  )
}

export function BiOrderFunnelStageChart({
  funnel,
}: BiOrderFunnelStageChartProps) {
  const stages = useMemo(() => buildOrderFunnelStages(funnel), [funnel])

  if (stages.length === 0) return null

  const maxPct = Math.max(100, ...stages.map((s) => s.percentageOfBase))
  const chartHeight = Math.max(172, stages.length * 56 + 20)
  const transitions = stages.filter((stage) => stage.dropOffPct !== null)

  const renderTooltip = (props: TooltipContentProps) => {
    if (!props.active || !props.payload || props.payload.length === 0) {
      return null
    }
    const raw = props.payload[0]?.payload as OrderFunnelStagePoint | undefined
    if (!raw) return null

    const rows: BiTooltipRow[] = [
      {
        label: 'Jumlah',
        value: raw.count.toLocaleString('id-ID'),
        swatchColor: raw.fill,
        strong: true,
      },
      {
        label: 'Perbandingan Tahap Awal',
        value: `${raw.percentageOfBase}%`,
      },
    ]

    if (raw.dropOffPct !== null) {
      rows.push({
        label: 'Selisih Tahap Sebelumnya',
        value:
          raw.dropOffPct >= 0
            ? `Turun ${raw.dropOffPct}%`
            : `Naik ${Math.abs(raw.dropOffPct)}%`,
      })
    }

    return (
      <BiChartTooltipFrame
        title={`Tahap ${raw.step}: ${raw.label}`}
        badge={{ text: `${raw.percentageOfBase}%`, tone: 'neutral' }}
        rows={rows}
        footer={
          raw.dropOffPct !== null && raw.dropOffPct < 0
            ? 'Angka akses bisa lebih tinggi dari pesanan lunas karena 1 pesanan dapat berisi beberapa e-book.'
            : undefined
        }
      />
    )
  }

  return (
    <div
      className="bi-funnel-chart-shell"
      role="region"
      aria-label="Diagram alur penyelesaian pesanan"
    >
      <div className="bi-plot-surface">
        <div className="bi-funnel-canvas" style={{ height: chartHeight }}>
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 460, height: chartHeight }}
          >
            <BarChart
              layout="vertical"
              data={stages}
              margin={{ top: 6, right: 98, left: 4, bottom: 6 }}
            >
              <XAxis
                type="number"
                domain={[0, Math.ceil(maxPct * 1.15)]}
                hide
              />
              <YAxis
                type="category"
                dataKey="shortLabel"
                width={142}
                interval={0}
                tick={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 12.5,
                  fontWeight: 800,
                  fill: BI_CHART_COLORS.ink,
                }}
                axisLine={BI_AXIS_LINE_STYLE}
                tickLine={false}
              />
              <Tooltip
                content={renderTooltip}
                cursor={{ fill: 'rgba(255, 210, 63, 0.16)' }}
                isAnimationActive={false}
              />
              <Bar
                dataKey="percentageOfBase"
                name="Tahap Pesanan"
                barSize={32}
                shape={renderFunnelStageBar}
                background={{
                  fill: BI_CHART_COLORS.paper,
                  stroke: BI_CHART_COLORS.grid,
                  strokeWidth: 1,
                }}
                isAnimationActive
                animationDuration={700}
                animationBegin={80}
                animationEasing="ease-out"
              >
                <LabelList
                  dataKey="valueLabel"
                  position="right"
                  offset={10}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    fontWeight: 800,
                    fill: BI_CHART_COLORS.ink,
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {transitions.length > 0 && (
        <div
          className="bi-funnel-flow-strip"
          aria-label="Ringkasan perubahan antar tahap pesanan"
        >
          {transitions.map((stage) => {
            const delta = stage.dropOffPct ?? 0
            return (
              <div key={stage.id} className="bi-funnel-flow-pill">
                <span
                  className="bi-legend-swatch"
                  style={{ backgroundColor: stage.fill }}
                  aria-hidden="true"
                />
                <span>
                  <strong>{stage.label}:</strong>{' '}
                  {delta >= 0
                    ? `turun ${delta}% dari tahap sebelumnya`
                    : `naik ${Math.abs(delta)}% (1 pesanan bisa berisi >1 e-book)`}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function BiDailyConversionTrendChart({
  funnel,
}: BiDailyConversionTrendChartProps) {
  const [showTable, setShowTable] = useState(false)
  const series = useMemo(() => buildDailyConversionSeries(funnel, 30), [funnel])
  const summary = useMemo(() => summarizeDailyConversion(series), [series])

  if (series.length === 0) return null

  const renderTooltip = (props: TooltipContentProps) => {
    if (!props.active || !props.payload || props.payload.length === 0) {
      return null
    }
    const raw = props.payload[0]?.payload as DailyConversionPoint | undefined
    if (!raw) return null

    const rows: BiTooltipRow[] = [
      {
        label: 'Pesanan Lunas',
        value: raw.paidOrdersCount.toLocaleString('id-ID'),
        swatchColor: BI_CHART_COLORS.green,
        strong: true,
      },
      {
        label: 'Belum Lunas / Lainnya',
        value: raw.unpaidOrdersCount.toLocaleString('id-ID'),
        swatchColor: BI_CHART_COLORS.orange,
      },
      {
        label: 'Total Pesanan',
        value: raw.totalOrdersCreated.toLocaleString('id-ID'),
      },
      {
        label: 'Tingkat Lunas',
        value: `${raw.conversionRatePct}%`,
        swatchColor: BI_CHART_COLORS.focusBlue,
        strong: true,
      },
      {
        label: 'Akses E-Book Aktif',
        value: raw.accessesGrantedCount.toLocaleString('id-ID'),
      },
    ]

    return (
      <BiChartTooltipFrame
        title={formatReadableDateId(raw.date)}
        badge={{ text: `${raw.conversionRatePct}% Lunas`, tone: 'forecast' }}
        rows={rows}
        footer={`Pelanggan baru: ${raw.newCustomersCount.toLocaleString('id-ID')} orang`}
      />
    )
  }

  return (
    <div
      className="bi-conversion-trend-shell"
      role="region"
      aria-label="Grafik perkembangan pesanan dan tingkat lunas harian"
    >
      <div className="bi-chart-header-strip">
        <strong className="bi-conversion-trend-title">
          Perkembangan Pesanan &amp; Tingkat Lunas ({series.length} hari terakhir)
        </strong>

        <button
          type="button"
          className="nb-btn bi-btn is-ghost is-compact"
          aria-expanded={showTable}
          onClick={() => setShowTable((prev) => !prev)}
        >
          {showTable ? 'Sembunyikan Tabel Harian' : 'Lihat Tabel Harian'}
        </button>
      </div>

      <div className="bi-chart-takeaway">
        <span>
          Dalam <strong className="font-mono-nb">{summary.daysCount} hari</strong>{' '}
          terakhir: <strong className="font-mono-nb">{summary.totalPaid}</strong>{' '}
          dari <strong className="font-mono-nb">{summary.totalOrders}</strong>{' '}
          pesanan berhasil lunas (rata-rata{' '}
          <strong className="font-mono-nb">{summary.avgConversionPct}%</strong>{' '}
          per hari).
        </span>
      </div>

      <div className="bi-svg-legend">
        <span className="bi-legend-item">
          <span
            className="bi-legend-swatch"
            style={{ backgroundColor: BI_CHART_COLORS.green }}
            aria-hidden="true"
          />
          Pesanan lunas
        </span>
        <span className="bi-legend-item">
          <span
            className="bi-legend-swatch"
            style={{ backgroundColor: BI_CHART_COLORS.orange }}
            aria-hidden="true"
          />
          Belum lunas
        </span>
        <span className="bi-legend-item">
          <span className="bi-legend-line is-focus" aria-hidden="true" />
          Tingkat lunas (%)
        </span>
      </div>

      <div className="bi-plot-surface">
        <div className="bi-axis-caption-row" aria-hidden="true">
          <span className="bi-axis-caption is-left">Jumlah Pesanan</span>
          <span className="bi-axis-caption is-right">Tingkat Lunas (%)</span>
        </div>

        <div className="bi-conversion-canvas">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 460, height: 248 }}
          >
            <ComposedChart
              data={series}
              margin={{ top: 14, right: 6, left: 0, bottom: 4 }}
            >
              <CartesianGrid vertical={false} {...BI_GRID_STYLE} />
              <XAxis
                dataKey="shortDate"
                tick={BI_AXIS_TICK_STYLE}
                axisLine={BI_AXIS_LINE_STYLE}
                tickLine={{ stroke: BI_CHART_COLORS.ink }}
                minTickGap={22}
              />
              <YAxis
                yAxisId="orders"
                orientation="left"
                allowDecimals={false}
                tick={BI_AXIS_TICK_STYLE}
                axisLine={BI_AXIS_LINE_STYLE}
                tickLine={{ stroke: BI_CHART_COLORS.ink }}
                width={36}
              />
              <YAxis
                yAxisId="rate"
                orientation="right"
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{
                  ...BI_AXIS_TICK_STYLE,
                  fill: BI_CHART_COLORS.focusBlue,
                }}
                axisLine={{ stroke: BI_CHART_COLORS.focusBlue, strokeWidth: 1.5 }}
                tickLine={{ stroke: BI_CHART_COLORS.focusBlue }}
                width={44}
              />
              <Tooltip
                content={renderTooltip}
                cursor={{ fill: 'rgba(255, 210, 63, 0.16)' }}
                isAnimationActive={false}
              />
              <Bar
                yAxisId="orders"
                dataKey="paidOrdersCount"
                stackId="orders"
                name="Pesanan Lunas"
                fill={BI_CHART_COLORS.green}
                stroke={BI_CHART_COLORS.ink}
                strokeWidth={1.5}
                maxBarSize={36}
                isAnimationActive
                animationDuration={700}
                animationBegin={80}
                animationEasing="ease-out"
              />
              <Bar
                yAxisId="orders"
                dataKey="unpaidOrdersCount"
                stackId="orders"
                name="Belum Lunas"
                fill={BI_CHART_COLORS.orange}
                stroke={BI_CHART_COLORS.ink}
                strokeWidth={1.5}
                maxBarSize={36}
                isAnimationActive
                animationDuration={700}
                animationBegin={140}
                animationEasing="ease-out"
              />
              <Line
                yAxisId="rate"
                type="monotone"
                dataKey="conversionRatePct"
                name="Tingkat Lunas (%)"
                stroke={BI_CHART_COLORS.focusBlue}
                strokeWidth={2.75}
                dot={{
                  r: 4,
                  fill: BI_CHART_COLORS.white,
                  stroke: BI_CHART_COLORS.focusBlue,
                  strokeWidth: 2,
                }}
                activeDot={{
                  r: 6,
                  fill: BI_CHART_COLORS.focusBlue,
                  stroke: BI_CHART_COLORS.ink,
                  strokeWidth: 1.5,
                }}
                isAnimationActive
                animationDuration={900}
                animationBegin={160}
                animationEasing="ease-out"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {showTable && (
        <div className="bi-table-wrap">
          <table className="bi-table">
            <thead>
              <tr>
                <th scope="col">Tanggal</th>
                <th scope="col" className="is-num">
                  Pesanan
                </th>
                <th scope="col" className="is-num">
                  Lunas
                </th>
                <th scope="col" className="is-num">
                  Tingkat Lunas
                </th>
              </tr>
            </thead>
            <tbody>
              {[...series].reverse().map((row) => (
                <tr key={row.date}>
                  <td className="font-mono-nb">
                    {formatReadableDateId(row.date)}
                  </td>
                  <td className="is-num">
                    {row.totalOrdersCreated.toLocaleString('id-ID')}
                  </td>
                  <td className="is-num">
                    {row.paidOrdersCount.toLocaleString('id-ID')}
                  </td>
                  <td className="is-num">{row.conversionRatePct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
