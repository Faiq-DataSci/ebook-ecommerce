import { useMemo, useState } from 'react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
  Rectangle,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type TooltipContentProps,
} from 'recharts'
import { formatRupiah } from '../../../../shared/utils/formatters'
import type { OlapCubeRow, OlapMetricKey } from '../../types/bi.types'
import {
  buildParetoModel,
  formatCompactMetricAxis,
  type ParetoChartPoint,
} from '../../utils/biChartData'
import { BiChartTooltipFrame, type BiTooltipRow } from './BiChartTooltip'
import {
  BI_AXIS_LINE_STYLE,
  BI_AXIS_TICK_STYLE,
  BI_CHART_COLORS,
  BI_GRID_STYLE,
} from './biChartTheme'

interface BiParetoChartProps {
  rows: OlapCubeRow[]
  groupBy: 'category' | 'ebook'
  metric: OlapMetricKey
  metricLabel: string
  totalMetricValue?: number
  onDrillDownCategory?: (categoryId: string, categoryName: string) => void
}

function renderParetoBarShape(props: BarShapeProps) {
  const payload = props.payload as ParetoChartPoint | undefined
  const fill = payload?.isCorePareto
    ? BI_CHART_COLORS.yellow
    : BI_CHART_COLORS.blue

  return (
    <Rectangle
      {...props}
      fill={fill}
      stroke={BI_CHART_COLORS.ink}
      strokeWidth={1.5}
      radius={0}
    />
  )
}

function formatMetricSummaryValue(value: number, metric: OlapMetricKey): string {
  if (metric === 'unitsSold') return `${value.toLocaleString('id-ID')} buku`
  if (metric === 'transactionsCount') return `${value.toLocaleString('id-ID')} transaksi`
  return formatRupiah(value)
}

export function BiParetoChart({
  rows,
  groupBy,
  metric,
  metricLabel,
  totalMetricValue,
  onDrillDownCategory,
}: BiParetoChartProps) {
  const [showCumulative, setShowCumulative] = useState(false)

  const model = useMemo(
    () => buildParetoModel(rows, metric, totalMetricValue),
    [rows, metric, totalMetricValue],
  )

  const entityLabel = groupBy === 'category' ? 'kategori' : 'judul e-book'
  const topItem = model.points[0] ?? null

  const drillableCategories = useMemo(
    () =>
      groupBy === 'category' && onDrillDownCategory
        ? model.points.filter((pt) => pt.categoryId !== null)
        : [],
    [groupBy, model.points, onDrillDownCategory],
  )

  const chartHeight = Math.max(248, model.points.length * 42 + (showCumulative ? 80 : 54))
  const metricDomainMax = Math.ceil(
    model.maxMetricValue * (showCumulative ? 1.12 : 1.24),
  )

  const renderTooltip = (props: TooltipContentProps) => {
    if (!props.active || !props.payload || props.payload.length === 0) {
      return null
    }
    const raw = props.payload[0]?.payload as ParetoChartPoint | undefined
    if (!raw) return null

    const barSwatch = raw.isCorePareto
      ? BI_CHART_COLORS.yellow
      : BI_CHART_COLORS.blue

    const tooltipRows: BiTooltipRow[] = [
      {
        label: 'Omzet Kotor',
        value: formatRupiah(raw.grossRevenue),
        swatchColor: metric === 'grossRevenue' ? barSwatch : undefined,
        strong: metric === 'grossRevenue',
      },
      {
        label: 'Pendapatan Bersih',
        value: formatRupiah(raw.netRevenue),
        swatchColor: metric === 'netRevenue' ? barSwatch : undefined,
        strong: metric === 'netRevenue',
      },
      {
        label: 'Buku Terjual',
        value: `${raw.unitsSold.toLocaleString('id-ID')} buku`,
        swatchColor: metric === 'unitsSold' ? barSwatch : undefined,
        strong: metric === 'unitsSold',
      },
      {
        label: 'Transaksi Lunas',
        value: `${raw.transactionsCount.toLocaleString('id-ID')} trx`,
        swatchColor: metric === 'transactionsCount' ? barSwatch : undefined,
        strong: metric === 'transactionsCount',
      },
      {
        label: 'Porsi dari Total',
        value: `${raw.sharePct}% (akumulasi ${raw.cumulativePct}%)`,
        swatchColor: showCumulative ? BI_CHART_COLORS.focusBlue : undefined,
        strong: true,
      },
    ]

    const footer =
      groupBy === 'category' && raw.categoryId && onDrillDownCategory
        ? 'Klik batang atau tombol kategori di bawah untuk melihat daftar e-book di kategori ini.'
        : groupBy === 'ebook' && raw.sawRank !== null
          ? `Termasuk rekomendasi SAW peringkat #${raw.sawRank}.`
          : undefined

    return (
      <BiChartTooltipFrame
        title={`Peringkat #${raw.rank}: ${raw.label}`}
        badge={
          raw.isCorePareto
            ? { text: 'Penyumbang Utama', tone: 'actual' }
            : { text: 'Lainnya', tone: 'neutral' }
        }
        rows={tooltipRows}
        footer={footer}
      />
    )
  }

  return (
    <div
      className="bi-chart-shell"
      role="region"
      aria-label={`Grafik peringkat ${metricLabel} per ${entityLabel}`}
    >
      {topItem && (
        <div className="bi-chart-takeaway">
          <span>
            Terlaris: <strong>{topItem.label}</strong> (
            <strong className="font-mono-nb">
              {formatMetricSummaryValue(topItem.value, metric)}
            </strong>
            , {topItem.sharePct}% dari total).{' '}
            {model.pareto80Count !== null && model.pareto80SharePct !== null ? (
              <>
                Sebanyak <strong className="font-mono-nb">{model.pareto80Count}</strong>{' '}
                {entityLabel} teratas sudah menyumbang{' '}
                <strong className="font-mono-nb">{model.pareto80SharePct}%</strong>.
              </>
            ) : (
              <>
                Sebanyak <strong className="font-mono-nb">{model.points.length}</strong>{' '}
                {entityLabel} teratas menyumbang{' '}
                <strong className="font-mono-nb">{model.totalDisplayedSharePct}%</strong>.
              </>
            )}
          </span>
        </div>
      )}

      <div className="bi-chart-header-strip">
        <div className="bi-svg-legend">
          <span className="bi-legend-item">
            <span
              className="bi-legend-swatch"
              style={{ backgroundColor: BI_CHART_COLORS.yellow }}
              aria-hidden="true"
            />
            Penyumbang utama (80% pertama)
          </span>
          <span className="bi-legend-item">
            <span
              className="bi-legend-swatch"
              style={{ backgroundColor: BI_CHART_COLORS.blue }}
              aria-hidden="true"
            />
            Penyumbang lainnya
          </span>
          {showCumulative && (
            <span className="bi-legend-item">
              <span className="bi-legend-line is-focus" aria-hidden="true" />
              Garis akumulasi (%)
            </span>
          )}
        </div>

        <button
          type="button"
          className={`nb-btn bi-btn is-compact ${showCumulative ? 'is-secondary' : 'is-ghost'}`}
          aria-pressed={showCumulative}
          onClick={() => setShowCumulative((prev) => !prev)}
        >
          {showCumulative ? 'Sembunyikan Garis 80%' : 'Tampilkan Garis 80%'}
        </button>
      </div>

      <div
        className="bi-recharts-pareto-canvas"
        style={{ height: chartHeight }}
      >
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 760, height: chartHeight }}
        >
          <ComposedChart
            layout="vertical"
            data={model.points}
            margin={{
              top: showCumulative ? 24 : 8,
              right: showCumulative ? 20 : 124,
              left: 4,
              bottom: 8,
            }}
          >
            <CartesianGrid horizontal={false} {...BI_GRID_STYLE} />
            <XAxis
              xAxisId="metric"
              type="number"
              orientation="bottom"
              domain={[0, metricDomainMax]}
              tickFormatter={(value) =>
                formatCompactMetricAxis(Number(value), metric)
              }
              tick={BI_AXIS_TICK_STYLE}
              axisLine={BI_AXIS_LINE_STYLE}
              tickLine={{ stroke: BI_CHART_COLORS.ink }}
            />
            {showCumulative && (
              <XAxis
                xAxisId="cumulative"
                type="number"
                orientation="top"
                domain={[0, 100]}
                ticks={[0, 20, 40, 60, 80, 100]}
                tickFormatter={(value) => `${value}%`}
                tick={{
                  ...BI_AXIS_TICK_STYLE,
                  fill: BI_CHART_COLORS.focusBlue,
                }}
                axisLine={{
                  stroke: BI_CHART_COLORS.focusBlue,
                  strokeWidth: 1.5,
                }}
                tickLine={{ stroke: BI_CHART_COLORS.focusBlue }}
              />
            )}
            <YAxis
              type="category"
              dataKey="axisLabel"
              width={168}
              interval={0}
              tick={{
                fontFamily: 'var(--font-heading)',
                fontSize: 12,
                fontWeight: 700,
                fill: BI_CHART_COLORS.ink,
              }}
              axisLine={BI_AXIS_LINE_STYLE}
              tickLine={false}
            />
            <Tooltip
              content={renderTooltip}
              cursor={{ fill: 'rgba(255, 210, 63, 0.18)' }}
              isAnimationActive={false}
            />
            {showCumulative && (
              <ReferenceLine
                xAxisId="cumulative"
                x={80}
                stroke={BI_CHART_COLORS.focusBlue}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                label={{
                  value: 'Batas 80%',
                  position: 'insideTopRight',
                  fill: BI_CHART_COLORS.focusBlue,
                  fontSize: 11,
                  fontWeight: 800,
                  fontFamily: 'var(--font-mono)',
                }}
              />
            )}
            <Bar
              xAxisId="metric"
              dataKey="value"
              name={metricLabel}
              maxBarSize={26}
              shape={renderParetoBarShape}
              isAnimationActive
              animationDuration={700}
              animationBegin={80}
              animationEasing="ease-out"
              cursor={drillableCategories.length > 0 ? 'pointer' : 'default'}
              onClick={(entry) => {
                const raw = entry?.payload as ParetoChartPoint | undefined
                if (
                  groupBy === 'category' &&
                  onDrillDownCategory &&
                  raw?.categoryId
                ) {
                  onDrillDownCategory(raw.categoryId, raw.label)
                }
              }}
            >
              {!showCumulative && (
                <LabelList
                  dataKey="barValueLabel"
                  position="right"
                  offset={8}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11.5,
                    fontWeight: 800,
                    fill: BI_CHART_COLORS.ink,
                  }}
                />
              )}
            </Bar>
            {showCumulative && (
              <Line
                xAxisId="cumulative"
                type="monotone"
                dataKey="cumulativePct"
                name="Akumulasi (%)"
                stroke={BI_CHART_COLORS.focusBlue}
                strokeWidth={2.5}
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
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {drillableCategories.length > 0 && onDrillDownCategory && (
        <div
          className="bi-drill-chip-strip"
          role="group"
          aria-label="Pilih kategori untuk melihat rincian e-book"
        >
          <span className="bi-drill-chip-heading">
            Klik kategori untuk melihat daftar judul e-book di dalamnya:
          </span>
          <div className="bi-drill-chip-list">
            {drillableCategories.map((item) => (
              <button
                key={item.key}
                type="button"
                className="bi-drill-chip-btn"
                onClick={() =>
                  onDrillDownCategory(String(item.categoryId), item.label)
                }
              >
                <span>
                  {item.rank}. {item.label}
                </span>
                <span className="font-mono-nb bi-drill-chip-pct">
                  {item.sharePct}%
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
