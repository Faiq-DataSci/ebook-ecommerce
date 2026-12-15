import { CatalogKpiGrid, type CatalogKpiTone } from '../../../shared/components/ui'
import type { KpiStatItem } from '../types/dashboard'

interface DashboardKpiCardsProps {
  cards: KpiStatItem[]
}

const TONE_BY_INDEX: CatalogKpiTone[] = ['green', 'yellow', 'blue', 'muted']

export function DashboardKpiCards({ cards }: DashboardKpiCardsProps) {
  return (
    <CatalogKpiGrid
      ariaLabel="Ringkasan Statistik Utama"
      items={cards.map((card, index) => ({
        id: card.id,
        label: card.title,
        value: card.value,
        numericValue: card.numericValue,
        numericFormat: card.numericFormat,
        unit: card.unit,
        subtext: card.deltaLabel,
        tone: TONE_BY_INDEX[index % TONE_BY_INDEX.length],
      }))}
    />
  )
}
