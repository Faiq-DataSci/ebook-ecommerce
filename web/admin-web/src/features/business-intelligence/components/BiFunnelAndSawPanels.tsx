import { formatRupiah } from '../../../shared/utils/formatters'
import { BiTwoPanelSkeleton } from './BiSkeletons'
import type { BiFunnelResponse, BiSawImpactResponse } from '../types/bi.types'

interface BiFunnelAndSawPanelsProps {
  funnel: BiFunnelResponse | null
  sawImpact: BiSawImpactResponse | null
  funnelError?: string | null
  sawImpactError?: string | null
  isLoading: boolean
  onNavigate?: (path: string) => void
}

const STAGE_COLORS = ['#74B9FF', '#88D498', '#FFD23F']

export function BiFunnelAndSawPanels({
  funnel,
  sawImpact,
  funnelError,
  sawImpactError,
  isLoading,
  onNavigate,
}: BiFunnelAndSawPanelsProps) {
  if (isLoading) {
    return (
      <BiTwoPanelSkeleton ariaLabel="Memuat alur pesanan dan perbandingan rekomendasi SAW" />
    )
  }

  const recentDailySeries = funnel ? funnel.dailySeries.slice(-7) : []

  return (
    <div className="bi-two-col">
      {/* Kolom Kiri: Alur Penyelesaian Pesanan */}
      <section className="bi-panel" aria-label="Alur Penyelesaian Pesanan">
        <div className="bi-panel-header">
          <div>
            <h2 className="bi-panel-title">Alur Penyelesaian Pesanan</h2>
            <p className="bi-panel-desc">
              Seberapa banyak pesanan yang berhasil selesai dibayar hingga buku bisa dibaca.
            </p>
          </div>
          {funnel && (
            <span className="bi-status-chip is-synced">
              {funnel.summary.orderToPaidRatePct}% Lunas
            </span>
          )}
        </div>

        {funnelError ? (
          <div className="bi-notice-box is-error">
            <span>Gagal memuat alur penyelesaian pesanan: {funnelError}</span>
          </div>
        ) : !funnel || funnel.summary.totalOrdersCreated === 0 ? (
          <div className="bi-notice-box">
            <span>Belum ada data pesanan pada periode yang dipilih.</span>
          </div>
        ) : (
          <>
            <div className="bi-funnel-list">
              {funnel.stages.map((stage, idx) => {
                const previousStage = idx > 0 ? funnel.stages[idx - 1] : null
                const computedDropOffPct =
                  stage.dropOffPct !== null
                    ? stage.dropOffPct
                    : previousStage && previousStage.count > 0
                      ? Math.round(
                          ((previousStage.count - stage.count) / previousStage.count) * 1000,
                        ) / 10
                      : null
                return (
                  <div key={stage.id} className="bi-funnel-row">
                    <div className="bi-funnel-head">
                      <span>
                        {idx + 1}. {stage.label}
                      </span>
                      <span className="font-mono-nb">
                        {stage.count.toLocaleString('id-ID')} ({stage.percentageOfBase}%)
                      </span>
                    </div>
                    <div className="bi-progress-outer">
                      <div
                        className="bi-progress-inner"
                        style={{
                          width: `${Math.min(100, Math.max(4, stage.percentageOfBase))}%`,
                          backgroundColor: STAGE_COLORS[idx % STAGE_COLORS.length],
                        }}
                      />
                    </div>
                    {computedDropOffPct !== null && (
                      <div className="bi-meta-text" style={{ fontSize: 12 }}>
                        {computedDropOffPct >= 0
                          ? `Turun ${computedDropOffPct}%`
                          : `Naik ${Math.abs(computedDropOffPct)}%`}{' '}
                        dari tahap sebelumnya
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="bi-status-grid">
              {funnel.statusBreakdown.map((item) => (
                <div key={item.status} className="bi-mini-stat">
                  <span className="bi-mini-stat-label">{item.label}</span>
                  <span className="bi-mini-stat-value">
                    {item.count.toLocaleString('id-ID')}
                  </span>
                </div>
              ))}
              <div className="bi-mini-stat">
                <span className="bi-mini-stat-label">Pelanggan Baru</span>
                <span className="bi-mini-stat-value">
                  {funnel.summary.newCustomersCount.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <div className="bi-meta-text">
              Dari total nilai pesanan <strong>{formatRupiah(funnel.summary.grossOrderValue)}</strong>
              , sebesar <strong>{formatRupiah(funnel.summary.paidOrderValue)}</strong> (
              {funnel.summary.realizedValuePct}%) sudah berhasil lunas.
            </div>

            {recentDailySeries.length > 0 && (
              <div>
                <div className="bi-meta-text" style={{ marginBottom: 8 }}>
                  <strong>
                    Tren Konversi Harian ({recentDailySeries.length} hari data terakhir)
                  </strong>
                </div>
                <div className="bi-table-wrap">
                  <table className="bi-table">
                    <thead>
                      <tr>
                        <th scope="col">Tanggal</th>
                        <th scope="col" className="is-num">
                          Pesanan
                        </th>
                        <th scope="col" className="is-num">
                          Lunas
                        </th>
                        <th scope="col" className="is-num">
                          Konversi
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentDailySeries.map((row) => (
                        <tr key={row.date}>
                          <td className="font-mono-nb">{row.date}</td>
                          <td className="is-num">{row.totalOrdersCreated.toLocaleString('id-ID')}</td>
                          <td className="is-num">{row.paidOrdersCount.toLocaleString('id-ID')}</td>
                          <td className="is-num">{row.conversionRatePct}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Kolom Kanan: Perbandingan Penjualan Buku SAW */}
      <section className="bi-panel" aria-label="Perbandingan Penjualan Buku SAW">
        <div className="bi-panel-header">
          <div>
            <h2 className="bi-panel-title">Perbandingan Penjualan Buku SAW</h2>
            <p className="bi-panel-desc">
              Perbandingan penjualan 5 buku rekomendasi teratas melawan buku lainnya. Angka ini
              menunjukkan korelasi, bukan bukti sebab-akibat.
            </p>
          </div>
          {onNavigate && (
            <button
              type="button"
              className="nb-btn bi-btn is-ghost is-compact"
              onClick={() => onNavigate('/admin/spk/matriks')}
            >
              Lihat Hasil Peringkat
            </button>
          )}
        </div>

        {sawImpactError ? (
          <div className="bi-notice-box is-error">
            <span>Gagal memuat perbandingan rekomendasi SAW: {sawImpactError}</span>
          </div>
        ) : !sawImpact ? (
          <div className="bi-notice-box">
            <span>Data perbandingan rekomendasi SAW belum tersedia.</span>
          </div>
        ) : (
          <>
            <div className="bi-takeaway-box">
              {sawImpact.comparison.upliftUnitsPerBookPct !== null ? (
                <span>
                  Rata-rata penjualan per judul pada <strong>Top 5 SAW</strong> adalah{' '}
                  <strong>
                    {sawImpact.comparison.upliftUnitsPerBookPct >= 0 ? '+' : ''}
                    {sawImpact.comparison.upliftUnitsPerBookPct}%
                  </strong>{' '}
                  dibanding buku lainnya ({sawImpact.comparison.topSaw.avgUnitsPerBook} vs{' '}
                  {sawImpact.comparison.regular.avgUnitsPerBook} buku per judul).
                </span>
              ) : (
                <span>
                  Top 5 SAW menyumbang{' '}
                  <strong>{sawImpact.comparison.topSaw.revenueSharePct}%</strong> dari total omzet
                  penjualan pada periode ini.
                </span>
              )}
            </div>

            <div className="bi-saw-compare-grid">
              <div className="bi-saw-tier-box is-top">
                <span className="bi-kpi-label">
                  Top 5 Rekomendasi SAW ({sawImpact.comparison.topSaw.catalogBooksCount} buku)
                </span>
                <strong className="font-mono-nb" style={{ fontSize: 20 }}>
                  {formatRupiah(sawImpact.comparison.topSaw.grossRevenue)}
                </strong>
                <span className="bi-meta-text">
                  {sawImpact.comparison.topSaw.unitsSold} terjual ({sawImpact.comparison.topSaw.revenueSharePct}% omzet)
                </span>
              </div>

              <div className="bi-saw-tier-box is-reg">
                <span className="bi-kpi-label">
                  Buku Lainnya ({sawImpact.comparison.regular.catalogBooksCount} buku)
                </span>
                <strong className="font-mono-nb" style={{ fontSize: 20 }}>
                  {formatRupiah(sawImpact.comparison.regular.grossRevenue)}
                </strong>
                <span className="bi-meta-text">
                  {sawImpact.comparison.regular.unitsSold} terjual ({sawImpact.comparison.regular.revenueSharePct}% omzet)
                </span>
              </div>
            </div>

            {sawImpact.topSawBooks.length > 0 && (
              <div className="bi-table-wrap">
                <table className="bi-table">
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">Buku Top 5 SAW (snapshot saat ini)</th>
                      <th scope="col" className="is-num">
                        Terjual
                      </th>
                      <th scope="col" className="is-num">
                        Omzet
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sawImpact.topSawBooks.map((book) => (
                      <tr key={book.ebookId}>
                        <td className="font-mono-nb">{book.sawRank ?? '-'}</td>
                        <td>
                          <strong>{book.title}</strong>
                          <div className="bi-meta-text" style={{ fontSize: 12 }}>
                            {book.categoryName} | Skor {book.sawScore.toFixed(3)}
                          </div>
                        </td>
                        <td className="is-num">{book.unitsSoldInPeriod}</td>
                        <td className="is-num">{formatRupiah(book.grossRevenueInPeriod)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
