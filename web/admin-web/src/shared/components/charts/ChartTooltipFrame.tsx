import type { ReactNode } from 'react'

export interface ChartTooltipRow {
  label: string
  value: string
  swatchColor?: string
  dashed?: boolean
  strong?: boolean
}

interface ChartTooltipFrameProps {
  title: string
  badge?: {
    text: string
    tone: 'actual' | 'forecast' | 'neutral'
  }
  rows: ChartTooltipRow[]
  footer?: ReactNode
}

export function ChartTooltipFrame({
  title,
  badge,
  rows,
  footer,
}: ChartTooltipFrameProps) {
  return (
    <div className="bi-recharts-tooltip" role="status">
      <div className="bi-recharts-tooltip-head">
        <strong className="bi-recharts-tooltip-title">{title}</strong>
        {badge && (
          <span className={`bi-recharts-tooltip-badge is-${badge.tone}`}>
            {badge.text}
          </span>
        )}
      </div>

      <dl className="bi-recharts-tooltip-list">
        {rows.map((row) => (
          <div key={row.label} className="bi-recharts-tooltip-row">
            <dt className="bi-recharts-tooltip-label">
              {row.swatchColor && (
                <span
                  className={`bi-recharts-tooltip-swatch ${row.dashed ? 'is-dashed' : ''}`}
                  style={{ backgroundColor: row.swatchColor }}
                  aria-hidden="true"
                />
              )}
              <span>{row.label}</span>
            </dt>
            <dd
              className={`bi-recharts-tooltip-val ${row.strong ? 'is-strong' : ''}`}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      {footer && <div className="bi-recharts-tooltip-foot">{footer}</div>}
    </div>
  )
}
