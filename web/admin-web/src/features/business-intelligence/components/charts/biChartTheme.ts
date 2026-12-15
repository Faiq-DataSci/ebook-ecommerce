export const BI_CHART_COLORS = {
  ink: '#000000',
  mutedText: '#3D3D3D',
  grid: '#DCD8CC',
  paper: '#FFFDF5',
  white: '#FFFFFF',
  muted: '#E8E4D8',
  yellow: '#FFD23F',
  blue: '#74B9FF',
  focusBlue: '#1D4ED8',
  green: '#88D498',
  lavender: '#B8A9FA',
  orange: '#FFA552',
  pink: '#FF6B6B',
  confidenceBandFill: '#74B9FF',
} as const

export const BI_CATEGORICAL_PALETTE = [
  BI_CHART_COLORS.yellow,
  BI_CHART_COLORS.blue,
  BI_CHART_COLORS.green,
  BI_CHART_COLORS.orange,
  BI_CHART_COLORS.lavender,
  BI_CHART_COLORS.pink,
] as const

export const BI_AXIS_TICK_STYLE = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  fill: BI_CHART_COLORS.mutedText,
} as const

export const BI_AXIS_LINE_STYLE = {
  stroke: BI_CHART_COLORS.ink,
  strokeWidth: 1.5,
} as const

export const BI_GRID_STYLE = {
  stroke: BI_CHART_COLORS.grid,
  strokeDasharray: '3 3',
} as const
