import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type TooltipContentProps,
} from 'recharts'
import { formatRupiah } from '../../../../shared/utils/formatters'
import type {
  BiCustomerRfmResponse,
  RfmSegmentCode,
} from '../../types/bi.types'
import {
  buildRfmDistributionSeries,
  findLargestRfmSegment,
  type RfmSegmentBarPoint,
} from '../../utils/biChartData'
import { BiChartTooltipFrame, type BiTooltipRow } from './BiChartTooltip'
import {
  BI_AXIS_LINE_STYLE,
  BI_AXIS_TICK_STYLE,
  BI_CHART_COLORS,
  BI_GRID_STYLE,
} from './biChartTheme'

interface BiRfmDistributionChartProps {
  rfm: BiCustomerRfmResponse
  selectedSegment: RfmSegmentCode | null
  onSelectSegment: (segment: RfmSegmentCode | null) => void
}

export function BiRfmDistributionChart({
  rfm,
  selectedSegment,
  onSelectSegment,
}: BiRfmDistributionChartProps) {
  const series = useMemo(() => buildRfmDistributionSeries(rfm), [rfm])
  const largest = useMemo(() => findLargestRfmSegment(series), [series])

  if (series.length === 0) return null

  const activeItem = series.find((item) => item.segment === selectedSegment)

  const renderRfmBarShape = (props: BarShapeProps) => {
    const payload = props.payload as RfmSegmentBarPoint | undefined
    const isSelected = Boolean(payload && selectedSegment === payload.segment)
    const hasFilter = selectedSegment !== null

    const fill = isSelected
      ? BI_CHART_COLORS.yellow
      : hasFilter
        ? BI_CHART_COLORS.muted
        : (payload?.fill ?? BI_CHART_COLORS.muted)

    return (
      <Rectangle
        {...props}
        fill={fill}
        fillOpacity={hasFilter && !isSelected ? 0.72 : 1}
        stroke={BI_CHART_COLORS.ink}
        strokeWidth={isSelected ? 2.5 : 1.5}
        radius={0}
      />
    )
  }

  const renderTooltip = (props: TooltipContentProps) => {
    if (!props.active || !props.payload || props.payload.length === 0) {
      return null
    }
    const raw = props.payload[0]?.payload as RfmSegmentBarPoint | undefined
    if (!raw) return null

    const rows: BiTooltipRow[] = [
      {
        label: 'Jumlah Pelanggan',
        value: `${raw.customersCount.toLocaleString('id-ID')} orang (${raw.sharePct}%)`,
        swatchColor: raw.fill,
        strong: true,
      },
      {
        label: 'Total Belanja',
        value: formatRupiah(raw.totalSpend),
      },
      {
        label: 'Rata-Rata Belanja',
        value: formatRupiah(raw.avgSpend),
      },
    ]

    return (
      <BiChartTooltipFrame
        title={raw.label}
        badge={{ text: `${raw.sharePct}%`, tone: 'neutral' }}
        rows={rows}
        footer={`Saran tindak lanjut: ${raw.actionHint}`}
      />
    )
  }

  return (
    <div
      className="bi-chart-shell"
      role="region"
      aria-label="Grafik jumlah pelanggan di setiap kelompok"
    >
      {largest && (
        <div className="bi-chart-takeaway">
          <span>
            Kelompok terbanyak saat ini: <strong>{largest.label}</strong> (
            <strong className="font-mono-nb">
              {largest.customersCount.toLocaleString('id-ID')} orang
            </strong>
            , {largest.sharePct}% dari total pelanggan).
          </span>
        </div>
      )}

      <div className="bi-chart-header-strip">
        <strong className="bi-conversion-trend-title">
          Jumlah Pelanggan per Kelompok
        </strong>

        <div className="bi-hero-actions">
          <div className="bi-chart-highlight-chip">
            {activeItem ? (
              <>
                Sedang memfilter: <strong>{activeItem.label}</strong> (
                {activeItem.customersCount.toLocaleString('id-ID')} org)
              </>
            ) : (
              'Klik salah satu batang atau kartu di bawah untuk menyaring daftar pelanggan'
            )}
          </div>
          {activeItem && (
            <button
              type="button"
              className="nb-btn bi-btn is-ghost is-compact"
              onClick={() => onSelectSegment(null)}
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>

      <div className="bi-rfm-bar-canvas">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 760, height: 256 }}
        >
          <BarChart
            data={series}
            margin={{ top: 26, right: 12, left: 0, bottom: 8 }}
          >
            <CartesianGrid vertical={false} {...BI_GRID_STYLE} />
            <XAxis
              dataKey="shortLabel"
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
            <YAxis
              allowDecimals={false}
              tick={BI_AXIS_TICK_STYLE}
              axisLine={BI_AXIS_LINE_STYLE}
              tickLine={{ stroke: BI_CHART_COLORS.ink }}
              width={40}
            />
            <Tooltip
              content={renderTooltip}
              cursor={{ fill: 'rgba(255, 210, 63, 0.16)' }}
              isAnimationActive={false}
            />
            <Bar
              dataKey="customersCount"
              name="Jumlah Pelanggan"
              maxBarSize={56}
              shape={renderRfmBarShape}
              isAnimationActive
              animationDuration={700}
              animationBegin={80}
              animationEasing="ease-out"
              cursor="pointer"
              onClick={(entry) => {
                const raw = entry?.payload as RfmSegmentBarPoint | undefined
                if (!raw) return
                onSelectSegment(
                  selectedSegment === raw.segment ? null : raw.segment,
                )
              }}
            >
              <LabelList
                dataKey="customersCount"
                position="top"
                formatter={(value) =>
                  `${Number(value ?? 0).toLocaleString('id-ID')} org`
                }
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11.5,
                  fontWeight: 800,
                  fill: BI_CHART_COLORS.ink,
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
