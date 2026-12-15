import { useEffect } from 'react'
import { BiWarehouseSkeleton } from './BiSkeletons'
import { useConfirmableAction } from '../hooks/useConfirmableAction'
import type { BiWarehouseStatusResponse } from '../types/bi.types'

interface BiWarehouseMonitorViewProps {
  status: BiWarehouseStatusResponse | null
  isLoading: boolean
  isRunningEtl: boolean
  onRunEtl: (runType: 'FULL' | 'INCREMENTAL') => void
  onRefresh: () => void
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d)
}

export function BiWarehouseMonitorView({
  status,
  isLoading,
  isRunningEtl,
  onRunEtl,
  onRefresh,
}: BiWarehouseMonitorViewProps) {
  const { isConfirming: isConfirmingFull, request: requestFull, cancel: cancelFull } =
    useConfirmableAction(() => onRunEtl('FULL'))

  useEffect(() => {
    cancelFull()
  }, [cancelFull, status?.oltpParity.pendingSyncItems])

  if (isLoading && !status) {
    return <BiWarehouseSkeleton ariaLabel="Memuat kondisi pusat data laporan" />
  }

  if (!status) {
    return (
      <div className="bi-notice-box is-error">
        <span>Data laporan belum berhasil dimuat saat ini.</span>
        <button type="button" className="nb-btn bi-btn is-compact" onClick={onRefresh}>
          Coba Lagi
        </button>
      </div>
    )
  }

  const mainRecords = [
    {
      name: 'Catatan Penjualan',
      count: status.tables.factSales,
      unit: 'buku terjual',
      desc: 'Menyimpan setiap buku digital yang sudah lunas dibayar pelanggan.',
    },
    {
      name: 'Rekap Pesanan Harian',
      count: status.tables.factOrderFunnel,
      unit: 'hari tercatat',
      desc: 'Merangkum jumlah pesanan masuk, pesanan lunas, dan pesanan batal tiap hari.',
    },
  ]

  const referenceRecords = [
    { name: 'Tanggal Tercatat', count: status.tables.dimDate },
    { name: 'Kategori Buku', count: status.tables.dimCategory },
    { name: 'Koleksi Buku', count: status.tables.dimEbook },
    { name: 'Daftar Pelanggan', count: status.tables.dimCustomer },
    { name: 'Cara Pembayaran', count: status.tables.dimPaymentMethod },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Bagian 1: Kondisi Data & Tombol Perbarui */}
      <section className="bi-panel" aria-label="Pusat Data Laporan">
        <div className="bi-panel-header">
          <div>
            <h2 className="bi-panel-title">Pusat Data Laporan</h2>
            <p className="bi-panel-desc">
              Semua angka penjualan dirangkum terpisah di sini agar laporan cepat dibuka tanpa
              membuat toko melambat saat pelanggan berbelanja.
            </p>
          </div>

          <div className="bi-hero-actions">
            {isConfirmingFull ? (
              <>
                <button
                  type="button"
                  className="nb-btn bi-btn is-primary"
                  onClick={requestFull}
                  disabled={isRunningEtl}
                  title="Klik sekali lagi untuk menjalankan pembaruan data lengkap"
                >
                  {isRunningEtl ? 'Sedang Memperbarui...' : 'Yakin? Klik Lagi untuk Jalankan'}
                </button>
                <button
                  type="button"
                  className="nb-btn bi-btn is-ghost"
                  onClick={cancelFull}
                  disabled={isRunningEtl}
                >
                  Batal
                </button>
              </>
            ) : (
              <button
                type="button"
                className="nb-btn bi-btn is-primary"
                onClick={requestFull}
                disabled={isRunningEtl}
                title="Perbarui seluruh data laporan dari awal. Operasi ini bisa memakan waktu; klik dua kali untuk konfirmasi."
              >
                {isRunningEtl ? 'Sedang Memperbarui...' : 'Perbarui Semua Data'}
              </button>
            )}
            <button
              type="button"
              className="nb-btn bi-btn is-ghost"
              onClick={() => onRunEtl('INCREMENTAL')}
              disabled={isRunningEtl || status.oltpParity.isInSync}
              title={
                status.oltpParity.isInSync
                  ? 'Data laporan sudah sinkron dengan toko; tidak ada penjualan baru yang perlu diambil.'
                  : 'Hanya mengambil penjualan baru sejak pembaruan terakhir.'
              }
            >
              Ambil Data Terbaru Saja
            </button>
          </div>
        </div>

        {/* 3 Angka Status Utama */}
        <div className="bi-status-grid">
          <div className="bi-mini-stat">
            <span className="bi-mini-stat-label">Penjualan di Toko</span>
            <span className="bi-mini-stat-value">
              {status.oltpParity.oltpOrderItemsPaidCount}
            </span>
          </div>
          <div className="bi-mini-stat">
            <span className="bi-mini-stat-label">Tercatat di Laporan</span>
            <span className="bi-mini-stat-value">{status.oltpParity.dwFactSalesCount}</span>
          </div>
          <div className="bi-mini-stat">
            <span className="bi-mini-stat-label">Status Data</span>
            <span className="bi-mini-stat-value" style={{ fontSize: 16 }}>
              {status.oltpParity.isInSync
                ? 'Sudah Sesuai'
                : `${status.oltpParity.pendingSyncItems} data baru`}
            </span>
          </div>
          <div className="bi-mini-stat">
            <span className="bi-mini-stat-label">Data Penjualan Terakhir</span>
            <span className="bi-mini-stat-value font-mono-nb" style={{ fontSize: 16 }}>
              {status.latestSalesDateInDw ?? '-'}
            </span>
          </div>
        </div>

        {/* 2 Data Catatan Utama */}
        <div className="bi-two-col">
          {mainRecords.map((item) => (
            <article key={item.name} className="bi-schema-card is-fact">
              <span className="bi-kpi-label">Data Utama</span>
              <strong style={{ fontSize: 15 }}>{item.name}</strong>
              <span className="font-mono-nb" style={{ fontSize: 24, fontWeight: 800 }}>
                {item.count.toLocaleString('id-ID')} {item.unit}
              </span>
              <span className="bi-meta-text">{item.desc}</span>
            </article>
          ))}
        </div>

        {/* 5 Data Pendukung */}
        <div className="bi-schema-grid">
          {referenceRecords.map((refItem) => (
            <article key={refItem.name} className="bi-schema-card is-dim">
              <span className="bi-kpi-label">{refItem.name}</span>
              <span className="font-mono-nb" style={{ fontSize: 22, fontWeight: 800 }}>
                {refItem.count.toLocaleString('id-ID')}
              </span>
            </article>
          ))}
        </div>
      </section>

      {/* Bagian 2: Riwayat Pembaruan */}
      <section className="bi-panel" aria-label="Riwayat Pembaruan Data">
        <div className="bi-panel-header">
          <div>
            <h2 className="bi-panel-title">Riwayat Pembaruan Data</h2>
            <p className="bi-panel-desc">Daftar 10 kali pembaruan data laporan terakhir.</p>
          </div>
          <button
            type="button"
            className="nb-btn bi-btn is-ghost is-compact"
            onClick={onRefresh}
            disabled={isLoading}
          >
            Muat Ulang
          </button>
        </div>

        <div className="bi-table-wrap">
          <table className="bi-table">
            <thead>
              <tr>
                <th scope="col">Waktu</th>
                <th scope="col">Jenis Pembaruan</th>
                <th scope="col">Hasil</th>
                <th scope="col" className="is-num">
                  Lama Proses
                </th>
                <th scope="col" className="is-num">
                  Jumlah Data
                </th>
              </tr>
            </thead>
            <tbody>
              {status.recentRuns.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 20 }}>
                    Belum ada riwayat pembaruan. Klik tombol Perbarui Semua Data di atas untuk
                    mulai merangkum data toko.
                  </td>
                </tr>
              ) : (
                status.recentRuns.map((run) => (
                  <tr key={run.id}>
                    <td className="font-mono-nb">{formatDateTime(run.startedAt)}</td>
                    <td>{run.runType === 'FULL' ? 'Semua Data' : 'Data Terbaru'}</td>
                    <td>
                      <span
                        className={`bi-status-chip ${
                          run.status === 'SUCCESS'
                            ? 'is-synced'
                            : run.status === 'FAILED'
                              ? 'is-failed'
                              : 'is-stale'
                        }`}
                      >
                        {run.status === 'SUCCESS'
                          ? 'Berhasil'
                          : run.status === 'FAILED'
                            ? 'Gagal'
                            : 'Sedang Proses'}
                      </span>
                      {run.errorMessage && (
                        <div className="bi-meta-text" style={{ color: '#991B1B', marginTop: 4 }}>
                          {run.errorMessage}
                        </div>
                      )}
                    </td>
                    <td className="is-num">
                      {run.durationMs !== null
                        ? `${(run.durationMs / 1000).toFixed(1)} detik`
                        : '-'}
                    </td>
                    <td className="is-num">{run.rowsLoaded} catatan</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
