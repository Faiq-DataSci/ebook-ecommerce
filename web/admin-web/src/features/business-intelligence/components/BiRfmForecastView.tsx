import { useMemo, useState } from 'react'
import { formatRupiah } from '../../../shared/utils/formatters'
import { BiForecastChart } from './charts/BiForecastChart'
import { BiRfmDistributionChart } from './charts/BiRfmDistributionChart'
import { BiInsightsSkeleton } from './BiSkeletons'
import type {
  BiCustomerRfmResponse,
  BiForecastResponse,
  RfmSegmentCode,
} from '../types/bi.types'

interface BiRfmForecastViewProps {
  forecast: BiForecastResponse | null
  rfm: BiCustomerRfmResponse | null
  horizonDays: number
  selectedSegment: RfmSegmentCode | null
  isLoading: boolean
  rfmPageStep: number
  onChangeHorizon: (days: number) => void
  onSelectSegment: (segment: RfmSegmentCode | null) => void
  onLoadMoreCustomers: () => void
}

const CONFIDENCE_LABELS: Record<BiForecastResponse['confidenceLevel'], string> = {
  HIGH: 'Akurasi Tinggi',
  MEDIUM: 'Akurasi Sedang',
  LOW: 'Indikasi Awal (Data Masih Sedikit)',
  INSUFFICIENT: 'Data Belum Cukup',
}

const TREND_LABELS: Record<BiForecastResponse['trendDirection'], string> = {
  UP: 'Cenderung Naik',
  DOWN: 'Cenderung Turun',
  STABLE: 'Stabil',
}

export function BiRfmForecastView({
  forecast,
  rfm,
  horizonDays,
  selectedSegment,
  isLoading,
  rfmPageStep,
  onChangeHorizon,
  onSelectSegment,
  onLoadMoreCustomers,
}: BiRfmForecastViewProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredCustomers = useMemo(() => {
    const customers = rfm?.customers ?? []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      (customer) =>
        customer.fullName.toLowerCase().includes(q) ||
        customer.email.toLowerCase().includes(q),
    )
  }, [rfm?.customers, searchQuery])

  if (isLoading && !forecast && !rfm) {
    return (
      <BiInsightsSkeleton ariaLabel="Memuat perkiraan penjualan dan kelompok pelanggan" />
    )
  }

  const selectedSegmentSummary = rfm?.segments.find((seg) => seg.segment === selectedSegment)
  const totalSegmentCustomers =
    selectedSegmentSummary?.customersCount ?? rfm?.summary.totalCustomers ?? 0
  const scopeLabel = selectedSegmentSummary?.label ?? 'semua segmen'
  const hasMoreRfmCustomers = rfm ? totalSegmentCustomers > rfm.customers.length : false

  const handleExportRfmCsv = () => {
    if (!rfm) return
    const headers = [
      'Nama Pelanggan',
      'Email',
      'Kelompok',
      'Jumlah Beli',
      'Total Belanja',
      'Hari Sejak Belanja Terakhir',
      'Tanggal Terdaftar',
      'Belanja Terakhir',
    ]
    const rows = filteredCustomers.map((cust) => [
      cust.fullName,
      cust.email,
      cust.rfmLabel,
      cust.totalPaidOrders,
      cust.totalLifetimeSpend,
      cust.recencyDays ?? '',
      cust.registeredDate,
      cust.lastOrderDate ?? '',
    ])
    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `pelanggan-rfm-${selectedSegment ? selectedSegment.toLowerCase() : 'semua'}-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Bagian 1: Perkiraan Penjualan */}
      <section className="bi-panel" aria-label="Perkiraan Penjualan">
        <div className="bi-panel-header">
          <div>
            <h2 className="bi-panel-title">Perkiraan Penjualan {horizonDays} Hari Ke Depan</h2>
            <p className="bi-panel-desc">
              Estimasi omzet berdasarkan pola transaksi harian sebelumnya.
            </p>
          </div>

          <div className="bi-pill-group" role="group" aria-label="Pilih jangka waktu perkiraan">
            {[7, 14, 30].map((days) => (
              <button
                key={days}
                type="button"
                className={`bi-pill-btn ${horizonDays === days ? 'is-active' : ''}`}
                onClick={() => onChangeHorizon(days)}
              >
                {days} Hari
              </button>
            ))}
          </div>
        </div>

        {!forecast || forecast.historyDaysObserved === 0 ? (
          <div className="bi-notice-box">
            <span>Belum ada riwayat transaksi untuk menghitung perkiraan penjualan.</span>
          </div>
        ) : (
          <>
            <div className="bi-kpi-grid is-three">
              <article className="bi-kpi-card is-highlight">
                <span className="bi-kpi-label">Estimasi Omzet ({forecast.horizonDays} Hari)</span>
                <div className="bi-kpi-value">{formatRupiah(forecast.projectedTotalRevenue)}</div>
                <div className="bi-kpi-foot">
                  Perkiraan sekitar {forecast.projectedTotalUnits} buku terjual (
                  {forecast.projectedTotalTransactions} transaksi)
                </div>
              </article>

              <article className="bi-kpi-card">
                <span className="bi-kpi-label">Rata-Rata Harian Terbaru</span>
                <div className="bi-kpi-value">
                  {formatRupiah(forecast.trailingAvgDailyRevenue)}
                </div>
                <div className="bi-kpi-foot">
                  Dihitung dari {forecast.activeSalesDays} hari yang memiliki penjualan
                </div>
              </article>

              <article className="bi-kpi-card">
                <span className="bi-kpi-label">Arah Tren & Status Data</span>
                <div className="bi-kpi-value" style={{ fontSize: 20 }}>
                  {TREND_LABELS[forecast.trendDirection]}
                </div>
                <div className="bi-kpi-foot">{CONFIDENCE_LABELS[forecast.confidenceLevel]}</div>
              </article>
            </div>

            <BiForecastChart forecast={forecast} />

            <div className="bi-notice-box is-info">
              <span>{forecast.disclaimer}</span>
            </div>
          </>
        )}
      </section>

      {/* Bagian 2: Kelompok Pelanggan (RFM) */}
      <section className="bi-panel" aria-label="Kelompok Pelanggan">
        <div className="bi-panel-header">
          <div>
            <h2 className="bi-panel-title">Kelompok Pelanggan (Segmentasi RFM)</h2>
            <p className="bi-panel-desc">
              Mengelompokkan pelanggan berdasarkan seberapa sering dan seberapa besar mereka
              berbelanja. Klik kartu untuk memfilter daftar di bawah (dimuat bertahap{' '}
              {rfmPageStep} pelanggan per permintaan).
            </p>
          </div>
          {selectedSegment && (
            <button
              type="button"
              className="nb-btn bi-btn is-compact"
              onClick={() => {
                onSelectSegment(null)
                setSearchQuery('')
              }}
            >
              Tampilkan Semua Pelanggan
            </button>
          )}
        </div>

        {!rfm ? (
          <div className="bi-notice-box">
            <span>Data kelompok pelanggan belum tersedia.</span>
          </div>
        ) : (
          <>
            <div className="bi-status-grid">
              <div className="bi-mini-stat">
                <span className="bi-mini-stat-label">Total Pelanggan</span>
                <span className="bi-mini-stat-value">{rfm.summary.totalCustomers}</span>
              </div>
              <div className="bi-mini-stat">
                <span className="bi-mini-stat-label">Pernah Membeli</span>
                <span className="bi-mini-stat-value">{rfm.summary.payingCustomersCount}</span>
              </div>
              <div className="bi-mini-stat">
                <span className="bi-mini-stat-label">Pembeli Berulang</span>
                <span className="bi-mini-stat-value">{rfm.summary.repeatBuyerRatePct}%</span>
              </div>
              <div className="bi-mini-stat">
                <span className="bi-mini-stat-label">Rata-Rata Belanja</span>
                <span className="bi-mini-stat-value">
                  {formatRupiah(rfm.summary.avgCustomerLtv)}
                </span>
              </div>
            </div>

            <BiRfmDistributionChart
              rfm={rfm}
              selectedSegment={selectedSegment}
              onSelectSegment={(next) => {
                onSelectSegment(next)
                setSearchQuery('')
              }}
            />

            <div className="bi-rfm-grid">
              {rfm.segments.map((seg) => {
                const isSelected = selectedSegment === seg.segment
                return (
                  <button
                    key={seg.segment}
                    type="button"
                    className={`bi-rfm-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      onSelectSegment(isSelected ? null : seg.segment)
                      setSearchQuery('')
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        width: '100%',
                        gap: 8,
                        alignItems: 'baseline',
                      }}
                    >
                      <strong style={{ fontFamily: 'var(--font-heading)', fontSize: 15 }}>
                        {seg.label}
                      </strong>
                      <span className="font-mono-nb" style={{ fontWeight: 800, fontSize: 14 }}>
                        {seg.customersCount} org ({seg.sharePct}%)
                      </span>
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--nb-black)' }}>
                      Total belanja: {formatRupiah(seg.totalSpend)}
                    </span>
                    <span style={{ fontSize: 12.5, color: 'var(--nb-text-muted)', lineHeight: 1.4 }}>
                      {seg.actionHint}
                    </span>
                  </button>
                )
              })}
            </div>

            <div
              className="bi-hero-actions"
              style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
            >
              <input
                type="search"
                className="bi-input"
                placeholder="Cari nama atau email pelanggan..."
                aria-label="Cari pelanggan berdasarkan nama atau email"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ flex: 1, minWidth: 220 }}
              />
              <button
                type="button"
                className="nb-btn bi-btn is-compact"
                onClick={handleExportRfmCsv}
                disabled={filteredCustomers.length === 0}
              >
                Unduh CSV Pelanggan
              </button>
              {hasMoreRfmCustomers && (
                <button
                  type="button"
                  className="nb-btn bi-btn is-ghost is-compact"
                  onClick={onLoadMoreCustomers}
                  disabled={isLoading}
                >
                  {isLoading ? 'Memuat...' : `Muat ${rfmPageStep} Pelanggan Berikutnya`}
                </button>
              )}
            </div>

            <div className="bi-meta-text">
              Menampilkan {filteredCustomers.length} dari {rfm.customers.length} pelanggan yang
              dimuat
              {searchQuery.trim() ? ` (pencarian: "${searchQuery.trim()}")` : ''}.
              {totalSegmentCustomers > rfm.customers.length
                ? ` Total ${scopeLabel}: ${totalSegmentCustomers} pelanggan.`
                : ''}
              {hasMoreRfmCustomers
                ? ' Klik "Muat Pelanggan Berikutnya" untuk memperpanjang daftar.'
                : ''}
            </div>

            <div className="bi-table-wrap">
              <table className="bi-table">
                <thead>
                  <tr>
                    <th scope="col">Pelanggan</th>
                    <th scope="col">Kelompok</th>
                    <th scope="col" className="is-num">
                      Jumlah Beli
                    </th>
                    <th scope="col" className="is-num">
                      Total Belanja
                    </th>
                    <th scope="col">Belanja Terakhir</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 20 }}>
                        {rfm.customers.length === 0
                          ? 'Tidak ada pelanggan pada kelompok ini.'
                          : `Tidak ada pelanggan yang cocok dengan pencarian "${searchQuery.trim()}".`}
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((cust) => (
                      <tr key={cust.userId}>
                        <td>
                          <strong>{cust.fullName}</strong>
                          <div className="bi-meta-text" style={{ fontSize: 12 }}>
                            {cust.email}
                          </div>
                        </td>
                        <td>
                          <span className="bi-status-chip is-neutral">{cust.rfmLabel}</span>
                        </td>
                        <td className="is-num">{cust.totalPaidOrders}x</td>
                        <td className="is-num">{formatRupiah(cust.totalLifetimeSpend)}</td>
                        <td className="font-mono-nb">
                          {cust.lastOrderDate ?? 'Belum pernah membeli'}
                          {cust.recencyDays !== null && (
                            <div className="bi-meta-text" style={{ fontSize: 12 }}>
                              {cust.recencyDays} hari sejak belanja terakhir
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
