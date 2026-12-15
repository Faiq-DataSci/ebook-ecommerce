import {
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  Tooltip,
  type PieSectorShapeProps,
  type TooltipContentProps,
} from 'recharts'
import type {
  CompositionDonutModel,
  CompositionSlice,
} from '../../utils/biChartData'
import { BiChartTooltipFrame } from './BiChartTooltip'
import { BI_CHART_COLORS } from './biChartTheme'

interface BiCompositionDonutChartProps {
  model: CompositionDonutModel
  ariaLabel: string
  valueFormatter: (value: number) => string
  compact?: boolean
  showTakeaway?: boolean
  emptyMessage?: string
}

function renderDonutSector(props: PieSectorShapeProps) {
  const payload = props.payload as CompositionSlice | undefined
  return (
    <Sector
      {...props}
      fill={payload?.fill ?? BI_CHART_COLORS.muted}
      stroke={BI_CHART_COLORS.ink}
      strokeWidth={2}
    />
  )
}

export function BiCompositionDonutChart({
  model,
  ariaLabel,
  valueFormatter,
  compact = false,
  showTakeaway = !compact,
  emptyMessage = 'Belum ada nilai positif untuk ditampilkan pada diagram porsi.',
}: BiCompositionDonutChartProps) {
  if (!model.hasPositiveData || model.slices.length === 0) {
    return (
      <div className="bi-notice-box">
        <span>{emptyMessage}</span>
      </div>
    )
  }

  const largestSlice = model.slices.reduce((best, item) =>
    item.value > best.value ? item : best,
  )

  const renderTooltip = (props: TooltipContentProps) => {
    if (!props.active || !props.payload || props.payload.length === 0) {
      return null
    }
    const raw = props.payload[0]?.payload as CompositionSlice | undefined
    if (!raw) return null

    return (
      <BiChartTooltipFrame
        title={raw.label}
        badge={{ text: `${raw.sharePct}%`, tone: 'neutral' }}
        rows={raw.tooltipRows.map((row, idx) => ({
          ...row,
          swatchColor: idx === 0 ? raw.fill : undefined,
        }))}
      />
    )
  }

  return (
    <div
      className={`bi-donut-outer ${compact ? 'is-compact' : ''}`}
      role="region"
      aria-label={ariaLabel}
    >
      {showTakeaway && (
        <div className="bi-chart-takeaway">
          <span>
            Porsi terbesar: <strong>{largestSlice.label}</strong> (
            <strong className="font-mono-nb">
              {valueFormatter(largestSlice.value)}
            </strong>
            , {largestSlice.sharePct}% dari total).
          </span>
        </div>
      )}

      <div className={`bi-donut-shell ${compact ? 'is-compact' : ''}`}>
        <div className="bi-donut-ring-wrap">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{
              width: compact ? 216 : 248,
              height: compact ? 216 : 248,
            }}
          >
            <PieChart>
              <Pie
                data={model.slices}
                dataKey="value"
                nameKey="label"
                cx="50%"
                cy="50%"
                innerRadius="62%"
                outerRadius="90%"
                paddingAngle={model.slices.length > 1 ? 2 : 0}
                shape={renderDonutSector}
                isAnimationActive={false}
              />
              <Tooltip content={renderTooltip} isAnimationActive={false} />
            </PieChart>
          </ResponsiveContainer>

          <div className="bi-donut-center" aria-hidden="true">
            <span className="bi-donut-center-label">{model.centerLabel}</span>
            <strong className="bi-donut-center-value">{model.centerValue}</strong>
          </div>
        </div>

        <ul className="bi-donut-legend" aria-label={`Rincian ${ariaLabel}`}>
          {model.slices.map((slice) => (
            <li key={slice.key} className="bi-donut-legend-item">
              <div className="bi-donut-legend-top">
                <span className="bi-donut-legend-name">
                  <span
                    className="bi-legend-swatch"
                    style={{ backgroundColor: slice.fill }}
                    aria-hidden="true"
                  />
                  <strong>{slice.label}</strong>
                </span>
                <span
                  className="font-mono-nb bi-donut-legend-pct"
                  style={{ backgroundColor: slice.fill }}
                >
                  {slice.sharePct}%
                </span>
              </div>
              <div className="bi-donut-legend-bottom">
                <span className="font-mono-nb bi-donut-legend-val">
                  {valueFormatter(slice.value)}
                </span>
                <span className="bi-donut-legend-sub">{slice.secondaryText}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
