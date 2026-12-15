import { useAutoAnimate } from '@formkit/auto-animate/react'
import { formatRupiah } from '../../../shared/utils/formatters'
import { RUPIAH_NUMBER_FORMAT } from '../../../shared/utils/animatedNumber'
import { AnimatedNumber } from '../../../shared/components/ui'
import type { BiKpiDelta, BiOverviewResponse } from '../types/bi.types'

interface BiKpiGridProps {
  overview: BiOverviewResponse
}

function formatDeltaBadge(
  delta: BiKpiDelta,
  hasComparison: boolean,
  isPercentagePoint = false,
): { text: string; tone: 'is-up' | 'is-down' | 'is-flat' } | null {
  if (!hasComparison) {
    return null
  }
  if (delta.growthPct === null) {
    if (delta.previous === 0 && delta.current > 0) {
      return { text: 'Baru', tone: 'is-up' }
    }
    return null
  }
  const sign = delta.growthPct > 0 ? '+' : ''
  const suffix = isPercentagePoint ? ' poin' : '%'
  const tone =
    delta.growthPct > 0 ? 'is-up' : delta.growthPct < 0 ? 'is-down' : 'is-flat'
  return { text: `${sign}${delta.growthPct}${suffix}`, tone }
}

export function BiKpiGrid({ overview }: BiKpiGridProps) {
  const { kpis, activitySummary, period } = overview
  const hasComparison = Boolean(period.previousStartDate && period.previousEndDate)
  const [kpiGridRef] = useAutoAnimate<HTMLDivElement>({
    duration: 160,
    easing: 'ease-out',
  })
  const [detailGridRef] = useAutoAnimate<HTMLDivElement>({
    duration: 160,
    easing: 'ease-out',
  })

  const cards = [
    {
      id: 'gross-revenue',
      label: 'Total Omzet Kotor',
      value: formatRupiah(kpis.grossRevenue.current),
      numericValue: kpis.grossRevenue.current,
      numericFormat: 'currency' as const,
      numericSuffix: undefined as string | undefined,
      badge: formatDeltaBadge(kpis.grossRevenue, hasComparison),
      foot: `Pendapatan bersih ${formatRupiah(kpis.netRevenue.current)} setelah potongan biaya layanan ${formatRupiah(kpis.mdrFeeTotal.current)}`,
      highlight: true,
    },
    {
      id: 'transactions',
      label: 'Transaksi Berhasil',
      value: `${kpis.transactionsCount.current} transaksi`,
      numericValue: kpis.transactionsCount.current,
      numericFormat: 'number' as const,
      numericSuffix: ' transaksi',
      badge: formatDeltaBadge(kpis.transactionsCount, hasComparison),
      foot: `${kpis.unitsSold.current} buku terjual | rata-rata ${formatRupiah(kpis.averageOrderValue.current)} per transaksi`,
      highlight: false,
    },
    {
      id: 'conversion',
      label: 'Tingkat Konversi Pesanan',
      value: `${kpis.conversionRatePct.current}%`,
      numericValue: kpis.conversionRatePct.current,
      numericFormat: 'number' as const,
      numericSuffix: '%',
      badge: formatDeltaBadge(kpis.conversionRatePct, hasComparison, true),
      foot: `${activitySummary.paidOrders} dari ${activitySummary.ordersCreated} pesanan berhasil lunas`,
      highlight: false,
    },
    {
      id: 'top-saw',
      label: 'Porsi Omzet Top 5 SAW',
      value: `${kpis.topSawRevenueSharePct.current}%`,
      numericValue: kpis.topSawRevenueSharePct.current,
      numericFormat: 'number' as const,
      numericSuffix: '%',
      badge: formatDeltaBadge(kpis.topSawRevenueSharePct, hasComparison, true),
      foot: 'Kontribusi omzet buku rekomendasi SAW terhadap total omzet periode ini',
      highlight: false,
    },
  ]

  const { monthlyTarget } = overview
  const hasTarget =
    monthlyTarget.targetAmount !== null && monthlyTarget.targetAmount > 0 && monthlyTarget.achievementPct !== null
  const targetBarWidth = hasTarget
    ? Math.min(100, Math.max(0, monthlyTarget.achievementPct ?? 0))
    : 0
  const targetHint = hasTarget
    ? `${formatRupiah(monthlyTarget.achievedAmount)} dari ${formatRupiah(monthlyTarget.targetAmount ?? 0)} (${
        monthlyTarget.isAchieved
          ? 'target tercapai'
          : `kurang ${formatRupiah(monthlyTarget.remainingAmount ?? 0)}`
      })`
    : 'Atur target melalui konfigurasi backend.'

  const detailStats = [
    {
      label: 'Pendapatan Bersih',
      value: formatRupiah(kpis.netRevenue.current),
      numericValue: kpis.netRevenue.current,
      numericFormat: 'currency' as const,
      numericSuffix: undefined as string | undefined,
      hint: null as string | null,
      progressPct: null as number | null,
    },
    {
      label: 'Beban Layanan (MDR)',
      value: formatRupiah(kpis.mdrFeeTotal.current),
      numericValue: kpis.mdrFeeTotal.current,
      numericFormat: 'currency' as const,
      numericSuffix: undefined as string | undefined,
      hint: null as string | null,
      progressPct: null as number | null,
    },
    {
      label: 'Rata-Rata per Transaksi',
      value: formatRupiah(kpis.averageOrderValue.current),
      numericValue: kpis.averageOrderValue.current,
      numericFormat: 'currency' as const,
      numericSuffix: undefined as string | undefined,
      hint: null as string | null,
      progressPct: null as number | null,
    },
    {
      label: 'Buku Terjual',
      value: `${kpis.unitsSold.current.toLocaleString('id-ID')} buku`,
      numericValue: kpis.unitsSold.current,
      numericFormat: 'number' as const,
      numericSuffix: ' buku',
      hint: null as string | null,
      progressPct: null as number | null,
    },
    {
      label: 'Target Omzet Bulan Ini',
      value: hasTarget
        ? `${(monthlyTarget.achievementPct ?? 0).toLocaleString('id-ID')}%`
        : 'Belum diatur',
      numericValue: hasTarget
        ? (monthlyTarget.achievementPct ?? 0)
        : undefined,
      numericFormat: 'number' as const,
      numericSuffix: '%',
      hint: targetHint,
      progressPct: hasTarget ? targetBarWidth : null,
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <section
        ref={kpiGridRef}
        className="bi-kpi-grid"
        aria-label="Ringkasan Angka Utama Bisnis"
      >
        {cards.map((card) => (
          <article
            key={card.id}
            className={`bi-kpi-card ${card.highlight ? 'is-highlight' : ''}`}
          >
            <div className="bi-kpi-top">
              <span className="bi-kpi-label">{card.label}</span>
              {card.badge && (
                <span className={`bi-kpi-tag ${card.badge.tone}`}>{card.badge.text}</span>
              )}
            </div>
            <div className="bi-kpi-value">
              <AnimatedNumber
                value={card.numericValue}
                format={
                  card.numericFormat === 'currency'
                    ? RUPIAH_NUMBER_FORMAT
                    : undefined
                }
                suffix={card.numericSuffix}
                ariaLabel={`${card.label}: ${card.value}`}
              />
            </div>
            <div className="bi-kpi-foot">{card.foot}</div>
          </article>
        ))}
      </section>

      <div
        ref={detailGridRef}
        className="bi-status-grid"
        aria-label="Rincian Profitabilitas Periode Ini"
      >
        {detailStats.map((stat) => (
          <div key={stat.label} className="bi-mini-stat">
            <span className="bi-mini-stat-label">{stat.label}</span>
            {stat.numericValue !== undefined ? (
              <AnimatedNumber
                className="bi-mini-stat-value"
                value={stat.numericValue}
                format={
                  stat.numericFormat === 'currency'
                    ? RUPIAH_NUMBER_FORMAT
                    : undefined
                }
                suffix={stat.numericSuffix}
                ariaLabel={`${stat.label}: ${stat.value}`}
              />
            ) : (
              <span className="bi-mini-stat-value">{stat.value}</span>
            )}
            {stat.progressPct !== null && (
              <div
                className="bi-progress-outer"
                style={{ height: 8, marginTop: 4 }}
                role="progressbar"
                aria-label="Pencapaian target omzet bulanan"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={stat.progressPct}
              >
                <div
                  className="bi-progress-inner"
                  style={{
                    width: `${stat.progressPct}%`,
                    backgroundColor: stat.progressPct >= 100 ? '#88D498' : '#FFD23F',
                  }}
                />
              </div>
            )}
            {stat.hint && (
              <span className="bi-meta-text" style={{ fontSize: 11.5, lineHeight: 1.35 }}>
                {stat.hint}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
