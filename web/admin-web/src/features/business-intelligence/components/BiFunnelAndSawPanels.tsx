import { useMemo } from 'react'
import { formatRupiah } from '../../../shared/utils/formatters'
import { buildSawImpactDonutModel } from '../utils/biChartData'
import { BiCompositionDonutChart } from './charts/BiCompositionDonutChart'
import {
  BiDailyConversionTrendChart,
  BiOrderFunnelStageChart,
} from './charts/BiOrderFunnelCharts'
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

export function BiFunnelAndSawPanels({
  funnel,
  sawImpact,
  funnelError,
  sawImpactError,
  isLoading,
  onNavigate,
}: BiFunnelAndSawPanelsProps) {
  const sawDonutModel = useMemo(
    () => (sawImpact ? buildSawImpactDonutModel(sawImpact) : null),
    [sawImpact],
  )

  if (isLoading) {
    return (
      <BiTwoPanelSkeleton ariaLabel="Memuat alur pesanan dan perbandingan rekomendasi SAW" />
    )
  }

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
            <BiOrderFunnelStageChart funnel={funnel} />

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

            <BiDailyConversionTrendChart funnel={funnel} />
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

            {sawDonutModel && (
              <BiCompositionDonutChart
                model={sawDonutModel}
                ariaLabel="Porsi omzet Top 5 Rekomendasi SAW dibanding buku lainnya"
                valueFormatter={formatRupiah}
                compact
                emptyMessage="Belum ada omzet tercatat pada periode ini untuk diagram porsi rekomendasi SAW."
              />
            )}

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
