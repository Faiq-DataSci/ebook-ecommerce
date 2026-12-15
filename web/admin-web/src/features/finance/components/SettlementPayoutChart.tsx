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
import type { SettlementRecord } from '../../transactions/types/transactionFinance'
import {
  buildSettlementChartSeries,
  type SettlementChartPoint,
} from '../utils/settlementData'

interface SettlementPayoutChartProps {
  settlements: SettlementRecord[]
  isLoading?: boolean
  isLive?: boolean
}

function renderNetPayoutBarShape(props: BarShapeProps) {
  const payload = props.payload as SettlementChartPoint | undefined
  if (!payload || payload.netPayout <= 0) return null
  const fill =
    payload.status === 'PROCESSING'
      ? BI_CHART_COLORS.orange
      : payload.status === 'SCHEDULED'
        ? BI_CHART_COLORS.blue
        : BI_CHART_COLORS.green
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

export function SettlementPayoutChart({
  settlements,
  isLoading = false,
  isLive = true,
}: SettlementPayoutChartProps) {
  const series = useMemo(
    () => buildSettlementChartSeries(settlements, 14),
    [settlements],
  )

  if (isLoading) {
    return (
      <div className="tf-settlement-chart-empty" aria-busy="true">
        Memuat grafik pencairan dana...
      </div>
    )
  }

  if (!isLive) {
    return (
      <div className="tf-settlement-chart-empty">
        Grafik belum tersedia karena data keuangan dari server gagal dimuat.
      </div>
    )
  }

  if (series.length === 0) {
    return (
      <div className="tf-settlement-chart-empty">
        Belum ada batch pencairan pada periode aktif untuk ditampilkan di grafik.
      </div>
    )
  }

  const maxGross = Math.max(50_000, ...series.map((p) => p.totalGross))
  const yDomainMax = Math.ceil(maxGross * 1.18)

  const renderTooltip = (props: TooltipContentProps) => {
    if (!props.active || !props.payload || props.payload.length === 0) {
      return null
    }
    const raw = props.payload[0]?.payload as SettlementChartPoint | undefined
    if (!raw) return null

    const statusBadge =
      raw.status === 'SETTLED'
        ? { text: 'Sudah Cair', tone: 'actual' as const }
        : raw.status === 'PROCESSING'
          ? { text: 'Diproses H+1', tone: 'forecast' as const }
          : { text: 'Dijadwalkan', tone: 'neutral' as const }

    const rows: ChartTooltipRow[] = [
      {
        label: 'Dana Bersih Cair',
        value: formatRupiah(raw.netPayout),
        swatchColor:
          raw.status === 'PROCESSING'
            ? BI_CHART_COLORS.orange
            : BI_CHART_COLORS.green,
        strong: true,
      },
      {
        label: 'Potongan Layanan (0,7%)',
        value: `- ${formatRupiah(raw.mdrFee)}`,
        swatchColor: BI_CHART_COLORS.pink,
      },
      {
        label: 'Penjualan Bruto',
        value: formatRupiah(raw.totalGross),
      },
      {
        label: 'Jumlah Transaksi',
        value: `${raw.orderCount.toLocaleString('id-ID')} transaksi`,
      },
    ]

    return (
      <ChartTooltipFrame
        title={`${raw.batchReference} (${raw.readableDate})`}
        badge={statusBadge}
        rows={rows}
      />
    )
  }

  return (
    <div
      className="tf-settlement-chart-wrap"
      role="region"
      aria-label="Grafik dana bersih pencairan dan potongan biaya layanan per tanggal"
    >
      <div className="bi-svg-legend">
        <span className="bi-legend-item">
          <span
            className="bi-legend-swatch"
            style={{ backgroundColor: BI_CHART_COLORS.green }}
            aria-hidden="true"
          />
          Dana bersih (sudah cair)
        </span>
        <span className="bi-legend-item">
          <span
            className="bi-legend-swatch"
            style={{ backgroundColor: BI_CHART_COLORS.orange }}
            aria-hidden="true"
          />
          Dalam proses cair (H+1)
        </span>
        <span className="bi-legend-item">
          <span
            className="bi-legend-swatch"
            style={{ backgroundColor: BI_CHART_COLORS.pink }}
            aria-hidden="true"
          />
          Potongan MDR (0,7%)
        </span>
      </div>

      <div className="bi-plot-surface">
        <div className="tf-settlement-chart-canvas">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 580, height: 268 }}
          >
            <ComposedChart
              data={series}
              margin={{ top: 26, right: 12, left: 4, bottom: 6 }}
            >
              <CartesianGrid vertical={false} {...BI_GRID_STYLE} />
              <XAxis
                dataKey="shortDate"
                tick={BI_AXIS_TICK_STYLE}
                axisLine={BI_AXIS_LINE_STYLE}
                tickLine={{ stroke: BI_CHART_COLORS.ink }}
                minTickGap={18}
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
                dataKey="netPayout"
                stackId="settlement"
                name="Dana Bersih"
                maxBarSize={44}
                shape={renderNetPayoutBarShape}
                isAnimationActive
                animationDuration={700}
                animationBegin={80}
                animationEasing="ease-out"
              />
              <Bar
                dataKey="mdrFee"
                stackId="settlement"
                name="Potongan MDR"
                fill={BI_CHART_COLORS.pink}
                stroke={BI_CHART_COLORS.ink}
                strokeWidth={1.5}
                maxBarSize={44}
                isAnimationActive
                animationDuration={700}
                animationBegin={140}
                animationEasing="ease-out"
              />
              <Line
                type="monotone"
                dataKey="totalGross"
                stroke="none"
                dot={false}
                activeDot={false}
                tooltipType="none"
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="netPayout"
                  position="top"
                  offset={8}
                  formatter={(val) => formatCompactRupiahAxis(Number(val ?? 0))}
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
      </div>
    </div>
  )
}
