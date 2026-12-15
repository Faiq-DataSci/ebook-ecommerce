import { useMemo, useState } from 'react'
import { formatRupiah } from '../../../shared/utils/formatters'
import { BiChartSkeleton } from './BiSkeletons'
import type {
  BiOlapCubeResponse,
  BiOverviewResponse,
  OlapGranularity,
  OlapGroupBy,
  OlapMetricKey,
  RfmSegmentCode,
} from '../types/bi.types'

interface BiOlapExplorerProps {
  cube: BiOlapCubeResponse | null
  availableFilters: BiOverviewResponse['availableFilters']
  groupBy: OlapGroupBy
  granularity: OlapGranularity
  metric: OlapMetricKey
  categoryId: string
  paymentMethod: string
  rfmSegment: RfmSegmentCode | ''
  sawFilter: 'ALL' | 'TOP_SAW' | 'REGULAR'
  drillCategoryName: string | null
  isLoading: boolean
  isExporting: boolean
  onChangeGroupBy: (next: OlapGroupBy) => void
  onChangeGranularity: (next: OlapGranularity) => void
  onChangeMetric: (next: OlapMetricKey) => void
  onChangeCategoryId: (next: string) => void
  onChangePaymentMethod: (next: string) => void
  onChangeRfmSegment: (next: RfmSegmentCode | '') => void
  onChangeSawFilter: (next: 'ALL' | 'TOP_SAW' | 'REGULAR') => void
  onDrillDownCategory: (categoryId: string, categoryName: string) => void
  onExitDrillDown: () => void
  onResetFilters: () => void
  onExport: (format: 'csv' | 'json') => void
}

const DIMENSION_OPTIONS: Array<{ key: OlapGroupBy; label: string }> = [
  { key: 'category', label: 'Kategori' },
  { key: 'ebook', label: 'Judul E-Book' },
  { key: 'date', label: 'Tren Waktu' },
  { key: 'paymentMethod', label: 'Metode Bayar' },
  { key: 'customerSegment', label: 'Segmen Pelanggan' },
  { key: 'sawTier', label: 'Rekomendasi SAW' },
]

const GRANULARITY_OPTIONS: Array<{ key: OlapGranularity; label: string }> = [
  { key: 'day', label: 'Harian' },
  { key: 'week', label: 'Mingguan' },
  { key: 'month', label: 'Bulanan' },
  { key: 'quarter', label: 'Kuartalan' },
  { key: 'year', label: 'Tahunan' },
]

const BAR_COLORS = ['#FFD23F', '#74B9FF', '#88D498', '#B8A9FA', '#FFA552', '#FF6B6B']

function getMetricValue(
  row: BiOlapCubeResponse['rows'][number],
  metric: OlapMetricKey,
): number {
  return row[metric]
}

function formatMetricShort(val: number, metric: OlapMetricKey): string {
  if (metric === 'unitsSold') return `${val} buku`
  if (metric === 'transactionsCount') return `${val} trx`
  if (val >= 1_000_000) return `Rp ${(val / 1_000_000).toFixed(1)}jt`
  if (val >= 1_000) return `Rp ${Math.round(val / 1_000)}rb`
  return formatRupiah(val)
}

function formatMetricFull(val: number, metric: OlapMetricKey): string {
  if (metric === 'unitsSold') return `${val} buku terjual`
  if (metric === 'transactionsCount') return `${val} transaksi`
  return formatRupiah(val)
}

export function BiOlapExplorer({
  cube,
  availableFilters,
  groupBy,
  granularity,
  metric,
  categoryId,
  paymentMethod,
  rfmSegment,
  sawFilter,
  drillCategoryName,
  isLoading,
  isExporting,
  onChangeGroupBy,
  onChangeGranularity,
  onChangeMetric,
  onChangeCategoryId,
  onChangePaymentMethod,
  onChangeRfmSegment,
  onChangeSawFilter,
  onDrillDownCategory,
  onExitDrillDown,
  onResetFilters,
  onExport,
}: BiOlapExplorerProps) {
  const [showFilters, setShowFilters] = useState(false)
  const [showTable, setShowTable] = useState(false)

  const rows = useMemo(() => {
    const rawRows = cube?.rows ?? []
    if (groupBy === 'date') {
      return [...rawRows].sort((a, b) => a.key.localeCompare(b.key))
    }
    return rawRows
  }, [cube?.rows, groupBy])
  const chartRows = useMemo(
    () => (groupBy === 'date' ? rows.slice(-12) : rows.slice(0, 12)),
    [groupBy, rows],
  )
  const totalGroups = cube?.totalGroups ?? rows.length
  const truncatedGroups = totalGroups > chartRows.length
  const truncatedRows = totalGroups > rows.length

  const maxVal = useMemo(() => {
    if (chartRows.length === 0) return 1
    return Math.max(1, ...chartRows.map((row) => getMetricValue(row, metric)))
  }, [chartRows, metric])

  const activeFilterCount =
    (categoryId ? 1 : 0) +
    (paymentMethod ? 1 : 0) +
    (rfmSegment ? 1 : 0) +
    (sawFilter !== 'ALL' ? 1 : 0)

  const metricLabel =
    metric === 'grossRevenue'
      ? 'Omzet Kotor'
      : metric === 'netRevenue'
        ? 'Pendapatan Bersih'
        : metric === 'unitsSold'
          ? 'Buku Terjual'
          : 'Jumlah Transaksi'

  const dimLabel =
    DIMENSION_OPTIONS.find((d) => d.key === groupBy)?.label ?? 'Kategori'

  return (
    <section className="bi-panel" aria-label="Eksplorasi Penjualan">
      <div className="bi-panel-header">
        <div>
          <h2 className="bi-panel-title">
            Perbandingan {metricLabel} per {dimLabel}
          </h2>
          <p className="bi-panel-desc">
            {groupBy === 'category'
              ? 'Klik salah satu kategori di bawah untuk melihat rincian judul e-book di dalamnya.'
              : 'Pilih cara pengelompokan dan metrik untuk membaca performa penjualan secara cepat.'}
          </p>
        </div>

        <div className="bi-hero-actions">
          <button
            type="button"
            className="nb-btn bi-btn is-ghost is-compact"
            onClick={() => setShowTable((prev) => !prev)}
          >
            {showTable ? 'Sembunyikan Tabel Rinci' : 'Lihat Tabel Rinci'}
          </button>
          <button
            type="button"
            className="nb-btn bi-btn is-compact"
            onClick={() => onExport('csv')}
            disabled={isExporting || isLoading}
          >
            {isExporting ? 'Mengunduh...' : 'Unduh CSV'}
          </button>
          <button
            type="button"
            className="nb-btn bi-btn is-compact"
            onClick={() => onExport('json')}
            disabled={isExporting || isLoading}
          >
            Unduh JSON
          </button>
        </div>
      </div>

      {/* Baris Kontrol Utama yang Sederhana */}
      <div className="bi-simple-controls">
        <div className="bi-field">
          <span className="bi-field-label">Kelompokkan Berdasarkan</span>
          <div className="bi-pill-group" role="tablist" aria-label="Kelompokkan data berdasarkan">
            {DIMENSION_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={groupBy === opt.key}
                className={`bi-pill-btn ${groupBy === opt.key ? 'is-active' : ''}`}
                onClick={() => onChangeGroupBy(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bi-control-inline">
          <div className="bi-field">
            <label htmlFor="bi-olap-metric" className="bi-field-label">
              Metrik
            </label>
            <select
              id="bi-olap-metric"
              className="bi-select"
              value={metric}
              onChange={(e) => onChangeMetric(e.target.value as OlapMetricKey)}
            >
              <option value="grossRevenue">Omzet Kotor (Rp)</option>
              <option value="netRevenue">Pendapatan Bersih (Rp)</option>
              <option value="unitsSold">Buku Terjual</option>
              <option value="transactionsCount">Jumlah Transaksi</option>
            </select>
          </div>

          {groupBy === 'date' && (
            <div className="bi-field">
              <label htmlFor="bi-olap-granularity" className="bi-field-label">
                Skala Waktu
              </label>
              <select
                id="bi-olap-granularity"
                className="bi-select"
                value={granularity}
                onChange={(e) => onChangeGranularity(e.target.value as OlapGranularity)}
              >
                {GRANULARITY_OPTIONS.map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            className={`nb-btn bi-btn is-compact ${showFilters || activeFilterCount > 0 ? 'is-secondary' : 'is-ghost'}`}
            onClick={() => setShowFilters((prev) => !prev)}
            aria-expanded={showFilters}
          >
            {activeFilterCount > 0
              ? `Filter Lanjutan (${activeFilterCount})`
              : 'Filter Lanjutan'}
          </button>
        </div>
      </div>

      {/* Filter Lanjutan (Disembunyikan default agar layar tetap bersih) */}
      {showFilters && (
        <div className="bi-advanced-filters">
          <div className="bi-field">
            <label htmlFor="bi-slice-category" className="bi-field-label">
              Kategori E-Book
            </label>
            <select
              id="bi-slice-category"
              className="bi-select"
              value={categoryId}
              onChange={(e) => onChangeCategoryId(e.target.value)}
            >
              <option value="">Semua Kategori</option>
              {availableFilters.categories.map((cat) => (
                <option key={cat.categoryId} value={cat.categoryId}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bi-field">
            <label htmlFor="bi-slice-payment" className="bi-field-label">
              Metode Pembayaran
            </label>
            <select
              id="bi-slice-payment"
              className="bi-select"
              value={paymentMethod}
              onChange={(e) => onChangePaymentMethod(e.target.value)}
            >
              <option value="">Semua Metode</option>
              {availableFilters.paymentMethods.map((pm) => (
                <option key={`${pm.provider}:${pm.paymentMethod}`} value={pm.paymentMethod}>
                  {pm.displayLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="bi-field">
            <label htmlFor="bi-slice-rfm" className="bi-field-label">
              Segmen Pelanggan
            </label>
            <select
              id="bi-slice-rfm"
              className="bi-select"
              value={rfmSegment}
              onChange={(e) => onChangeRfmSegment(e.target.value as RfmSegmentCode | '')}
            >
              <option value="">Semua Segmen</option>
              {availableFilters.rfmSegments.map((seg) => (
                <option key={seg.value} value={seg.value}>
                  {seg.label}
                </option>
              ))}
            </select>
          </div>

          <div className="bi-field">
            <label htmlFor="bi-slice-saw" className="bi-field-label">
              Status Rekomendasi SAW
            </label>
            <select
              id="bi-slice-saw"
              className="bi-select"
              value={sawFilter}
              onChange={(e) =>
                onChangeSawFilter(e.target.value as 'ALL' | 'TOP_SAW' | 'REGULAR')
              }
            >
              <option value="ALL">Semua Katalog</option>
              <option value="TOP_SAW">Hanya Top 5 SAW</option>
              <option value="REGULAR">Hanya Non-Top SAW</option>
            </select>
          </div>

          {activeFilterCount > 0 && (
            <div className="bi-field" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="nb-btn bi-btn is-ghost is-compact"
                onClick={onResetFilters}
              >
                Reset Semua Filter
              </button>
            </div>
          )}
        </div>
      )}

      {/* Indikator Drill-Down aktif */}
      {drillCategoryName && (
        <div className="bi-drill-banner">
          <span>
            Menampilkan rincian e-book pada kategori <strong>{drillCategoryName}</strong>.
          </span>
          <button
            type="button"
            className="nb-btn bi-btn is-compact"
            onClick={onExitDrillDown}
          >
            Kembali ke Semua Kategori
          </button>
        </div>
      )}

      {/* Visualisasi yang Mudah Dibaca */}
      {isLoading ? (
        <BiChartSkeleton ariaLabel="Memuat data penjualan" />
      ) : chartRows.length === 0 ? (
        <div className="bi-notice-box">
          <span>
            Belum ada data penjualan yang cocok dengan filter ini. Coba ubah periode waktu atau
            reset filter.
          </span>
          {activeFilterCount > 0 && (
            <button
              type="button"
              className="nb-btn bi-btn is-compact"
              onClick={onResetFilters}
            >
              Reset Filter
            </button>
          )}
        </div>
      ) : groupBy === 'date' ? (
        /* Grafik Vertikal khusus untuk Tren Waktu (label tanggal singkat & rapi) */
        <div className="bi-chart-shell">
          <div className="bi-bar-chart-scroll">
            <div className="bi-bar-chart-grid" role="list" aria-label="Grafik tren penjualan">
              {chartRows.map((row, idx) => {
                const val = getMetricValue(row, metric)
                const heightPct = Math.max(10, Math.round((val / maxVal) * 100))
                return (
                  <div
                    key={row.key}
                    role="listitem"
                    className="bi-bar-col"
                    title={`${row.label}: ${formatMetricFull(val, metric)}`}
                  >
                    <span className="bi-bar-val">{formatMetricShort(val, metric)}</span>
                    <div className="bi-bar-track">
                      <div
                        className="bi-bar-fill"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                        }}
                      />
                    </div>
                    <span className="bi-bar-label">{row.label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Grafik Batang Horizontal untuk Kategori, E-Book, Metode Bayar, RFM, SAW (label panjang 100% terbaca) */
        <div className="bi-hbar-list" role="list" aria-label={`Daftar ${dimLabel}`}>
          {chartRows.map((row, idx) => {
            const val = getMetricValue(row, metric)
            const widthPct = Math.max(4, Math.round((val / maxVal) * 100))
            const isCategoryDrillable =
              groupBy === 'category' && typeof row.meta.categoryId === 'string'

            return (
              <div
                key={row.key}
                role="listitem"
                tabIndex={isCategoryDrillable ? 0 : undefined}
                className={`bi-hbar-item ${isCategoryDrillable ? 'is-clickable' : ''}`}
                onClick={() => {
                  if (isCategoryDrillable) {
                    onDrillDownCategory(String(row.meta.categoryId), row.label)
                  }
                }}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && isCategoryDrillable) {
                    e.preventDefault()
                    onDrillDownCategory(String(row.meta.categoryId), row.label)
                  }
                }}
              >
                <div className="bi-hbar-head">
                  <span className="bi-hbar-name">
                    {idx + 1}. {row.label}
                  </span>
                  <span className="bi-hbar-val">{formatMetricFull(val, metric)}</span>
                </div>

                <div className="bi-hbar-track">
                  <div
                    className="bi-hbar-fill"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                    }}
                  />
                </div>

                <div className="bi-hbar-sub">
                  <span>
                    Porsi omzet: <strong>{row.shareOfRevenuePct}%</strong> |{' '}
                    {row.unitsSold} buku terjual ({row.transactionsCount} transaksi)
                  </span>
                  {isCategoryDrillable ? (
                    <span style={{ fontWeight: 700, color: 'var(--nb-black)' }}>
                      Klik untuk lihat rincian e-book
                    </span>
                  ) : (
                    <span>Bersih: {formatRupiah(row.netRevenue)}</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {!isLoading && chartRows.length > 0 && (truncatedGroups || truncatedRows) && (
        <div className="bi-meta-text">
          Grafik menampilkan{' '}
          {groupBy === 'date'
            ? `${chartRows.length} titik waktu terbaru`
            : `${chartRows.length} grup teratas`}
          {truncatedGroups ? ` dari ${totalGroups} total` : ''}.
          {showTable && truncatedRows
            ? groupBy === 'date'
              ? ` Tabel memuat ${rows.length} titik waktu terbaru dari ${totalGroups} total.`
              : ` Tabel memuat ${rows.length} dari ${totalGroups} grup teratas.`
            : ''}
        </div>
      )}

      {/* Tabel Rinci (Opsional, klik "Lihat Tabel Rinci" untuk membuka) */}
      {showTable && rows.length > 0 && (
        <div className="bi-table-wrap">
          <table className="bi-table">
            <thead>
              <tr>
                <th scope="col">{dimLabel}</th>
                <th scope="col" className="is-num">
                  Omzet Kotor
                </th>
                <th scope="col" className="is-num">
                  Bersih
                </th>
                <th scope="col" className="is-num">
                  Terjual
                </th>
                <th scope="col" className="is-num">
                  Transaksi
                </th>
                <th scope="col" className="is-num">
                  Porsi
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  <td>
                    <strong>{row.label}</strong>
                    {groupBy === 'ebook' && typeof row.meta.latestSawRank === 'number' && (
                      <div className="bi-meta-mono">
                        Peringkat SAW #{row.meta.latestSawRank}
                      </div>
                    )}
                  </td>
                  <td className="is-num">{formatRupiah(row.grossRevenue)}</td>
                  <td className="is-num">{formatRupiah(row.netRevenue)}</td>
                  <td className="is-num">{row.unitsSold} buku</td>
                  <td className="is-num">{row.transactionsCount}</td>
                  <td className="is-num">{row.shareOfRevenuePct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
