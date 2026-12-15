import { CatalogKpiGrid, type CatalogKpiTone } from '../../../shared/components/ui'
import type { AnalyticsKpi } from '../types/analytics'

interface AnalyticsKpiCardsProps {
  kpis: AnalyticsKpi[]
}

const ANALYTICS_TONES: CatalogKpiTone[] = ['green', 'yellow', 'blue', 'muted']

export function AnalyticsKpiCards({ kpis }: AnalyticsKpiCardsProps) {
  return (
    <CatalogKpiGrid
      ariaLabel="Ringkasan KPI Analitik Bisnis"
      items={kpis.map((kpi, idx) => ({
        id: kpi.id,
        label: kpi.title,
        value: kpi.value,
        numericValue: kpi.numericValue,
        numericFormat: kpi.numericFormat,
        numericPrefix: kpi.numericPrefix,
        unit: kpi.unit,
        subtext: kpi.comparisonText,
        title: kpi.helpTooltip,
        tone: ANALYTICS_TONES[idx % ANALYTICS_TONES.length],
      }))}
    />
  )
}
