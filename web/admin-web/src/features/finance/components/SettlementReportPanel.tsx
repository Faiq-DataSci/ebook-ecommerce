import { useMemo, useState } from 'react'
import { createColumnHelper, type SortingState } from '@tanstack/react-table'
import {
  AdminDataTable,
  CatalogKpiGrid,
  StatusBadge,
  type AdminColumnMeta,
  type AdminTableFeatures,
} from '../../../shared/components/ui'
import { formatRupiah } from '../../../shared/utils/formatters'
import type { SettlementRecord } from '../../transactions/types/transactionFinance'
import { buildSettlementSummary } from '../utils/settlementData'
import { SettlementPayoutChart } from './SettlementPayoutChart'

const settlementColumnHelper = createColumnHelper<
  AdminTableFeatures,
  SettlementRecord
>()

interface SettlementReportPanelProps {
  settlements: SettlementRecord[]
  settlementFilter: 'ALL' | 'SETTLED' | 'PROCESSING'
  setSettlementFilter: (filter: 'ALL' | 'SETTLED' | 'PROCESSING') => void
  onSelectSettlement: (batch: SettlementRecord) => void
  onExportCsv?: (batches: SettlementRecord[]) => void
  isLoading?: boolean
  isLive?: boolean
}

function renderSettlementStatusBadge(status: SettlementRecord['status']) {
  switch (status) {
    case 'SETTLED':
      return (
        <StatusBadge
          status="Sudah Cair"
          fill="var(--nb-green)"
          textColor="var(--nb-black)"
        />
      )
    case 'PROCESSING':
      return (
        <StatusBadge
          status="Diproses (H+1)"
          fill="var(--nb-orange)"
          textColor="var(--nb-black)"
        />
      )
    case 'SCHEDULED':
      return (
        <StatusBadge
          status="Dijadwalkan"
          fill="var(--nb-blue)"
          textColor="var(--nb-black)"
        />
      )
  }
}

export function SettlementReportPanel({
  settlements,
  settlementFilter,
  setSettlementFilter,
  onSelectSettlement,
  onExportCsv,
  isLoading = false,
  isLive = true,
}: SettlementReportPanelProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'dateKey', desc: true },
  ])

  const settlementColumns = useMemo(
    () =>
      settlementColumnHelper.columns([
        settlementColumnHelper.accessor('batchReference', {
          id: 'batchReference',
          header: 'Kode Batch & Kanal',
          cell: ({ row }) => {
            const batch = row.original
            return (
              <div className="tf-cell-stack">
                <span className="tf-cell-primary tf-mono">
                  {batch.batchReference}
                </span>
                <span className="tf-cell-sub">
                  {(batch.paymentChannels ?? ['QRIS (Xendit)']).join(', ')}
                </span>
              </div>
            )
          },
        }),
        settlementColumnHelper.accessor((row) => row.dateKey ?? row.date, {
          id: 'dateKey',
          header: 'Tanggal & Est. Cair',
          cell: ({ row }) => {
            const batch = row.original
            return (
              <div className="tf-cell-stack">
                <span className="tf-cell-primary">{batch.date}</span>
                <span className="tf-cell-sub">
                  Est. cair: {batch.estimatedPayoutDate ?? 'H+1 hari kerja'}
                </span>
              </div>
            )
          },
        }),
        settlementColumnHelper.accessor('orderCount', {
          id: 'orderCount',
          header: 'Volume',
          meta: {
            headerClassName: 'is-right',
            cellClassName: 'tf-money',
            align: 'right',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => {
            const batch = row.original
            return (
              <div
                className="tf-cell-stack"
                style={{ alignItems: 'flex-end' }}
              >
                <span className="tf-cell-primary">
                  {batch.orderCount} transaksi
                </span>
                <span className="tf-cell-sub">
                  {batch.itemsCount ?? batch.orderCount} e-book
                </span>
              </div>
            )
          },
        }),
        settlementColumnHelper.accessor('totalGross', {
          id: 'totalGross',
          header: 'Dana Bruto',
          meta: {
            headerClassName: 'is-right',
            cellClassName: 'tf-money tf-mono',
            align: 'right',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => row.original.totalGrossFormatted,
        }),
        settlementColumnHelper.accessor('gatewayMdrFee', {
          id: 'gatewayMdrFee',
          header: 'Biaya MDR',
          meta: {
            headerClassName: 'is-right',
            cellClassName: 'tf-money tf-mono',
            align: 'right',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => `- ${row.original.gatewayMdrFeeFormatted}`,
        }),
        settlementColumnHelper.accessor('netPayout', {
          id: 'netPayout',
          header: 'Dana Bersih',
          meta: {
            headerClassName: 'is-right',
            cellClassName: 'tf-money tf-mono',
            cellStyle: { fontWeight: 800 },
            align: 'right',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => row.original.netPayoutFormatted,
        }),
        settlementColumnHelper.accessor('status', {
          id: 'status',
          header: 'Status',
          cell: ({ row }) => renderSettlementStatusBadge(row.original.status),
        }),
        settlementColumnHelper.display({
          id: 'actions',
          header: 'Aksi',
          enableSorting: false,
          meta: {
            headerClassName: 'is-center',
            cellClassName: 'tf-td-center',
            align: 'center',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => {
            const batch = row.original
            return (
              <button
                type="button"
                className="nb-btn tf-action-btn"
                onClick={() => onSelectSettlement(batch)}
                title={`Lihat rincian batch ${batch.batchReference}`}
              >
                Lihat Rincian
              </button>
            )
          },
        }),
      ]),
    [onSelectSettlement],
  )

  const summary = useMemo(
    () => buildSettlementSummary(settlements),
    [settlements],
  )

  const filteredSettlements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return settlements.filter((batch) => {
      if (settlementFilter !== 'ALL' && batch.status !== settlementFilter) {
        return false
      }
      if (!q) return true
      return (
        batch.batchReference.toLowerCase().includes(q) ||
        batch.date.toLowerCase().includes(q) ||
        (batch.estimatedPayoutDate ?? '').toLowerCase().includes(q) ||
        (batch.paymentChannels ?? []).some((ch) =>
          ch.toLowerCase().includes(q),
        )
      )
    })
  }, [settlements, settlementFilter, searchQuery])

  const unavailableText = isLive
    ? 'Belum ada transaksi lunas'
    : 'Data belum tersedia'

  const mdrPct =
    summary.totalGross > 0
      ? Math.round((summary.totalMdrFee / summary.totalGross) * 1000) / 10
      : 0

  return (
    <div className="tf-settlement-layout">
      {/* 1. Ringkasan 4 KPI Utama Pencairan Kas (Seragam dengan Laporan Omzet) */}
      <CatalogKpiGrid
        ariaLabel="Ringkasan Dana Pencairan Kas"
        isLoading={isLoading}
        items={[
          {
            id: 'stl-settled',
            label: 'Dana Bersih Sudah Cair',
            value: isLive ? formatRupiah(summary.settledAmount) : '-',
            numericValue: isLive ? summary.settledAmount : undefined,
            numericFormat: 'currency',
            subtext:
              isLive && summary.settledCount > 0
                ? `${summary.settledCount} batch cair (${summary.netRatioPct}% dari bruto)`
                : unavailableText,
            tone: 'green',
            isSelected: settlementFilter === 'SETTLED',
            onClick: () =>
              setSettlementFilter(
                settlementFilter === 'SETTLED' ? 'ALL' : 'SETTLED',
              ),
          },
          {
            id: 'stl-processing',
            label: 'Dalam Proses Cair (H+1)',
            value: isLive ? formatRupiah(summary.processingAmount) : '-',
            numericValue: isLive ? summary.processingAmount : undefined,
            numericFormat: 'currency',
            subtext:
              isLive && summary.processingCount > 0
                ? `${summary.processingCount} batch hari ini menunggu transfer H+1`
                : isLive
                  ? 'Semua batch periode ini sudah cair'
                  : 'Data belum tersedia',
            tone: 'orange',
            isSelected: settlementFilter === 'PROCESSING',
            onClick: () =>
              setSettlementFilter(
                settlementFilter === 'PROCESSING' ? 'ALL' : 'PROCESSING',
              ),
          },
          {
            id: 'stl-mdr',
            label: 'Potongan Biaya Layanan',
            value: isLive ? formatRupiah(summary.totalMdrFee) : '-',
            numericValue: isLive ? summary.totalMdrFee : undefined,
            numericFormat: 'currency',
            subtext:
              isLive && summary.totalGross > 0
                ? `Estimasi MDR 0,7% dari bruto ${formatRupiah(summary.totalGross)}`
                : 'Tarif standar QRIS 0,7% Bank Indonesia',
            tone: 'pink',
          },
          {
            id: 'stl-volume',
            label: 'Batch & Volume Transaksi',
            value: isLive ? `${settlements.length}` : '-',
            numericValue: isLive ? settlements.length : undefined,
            numericFormat: 'number',
            unit: isLive ? 'batch' : undefined,
            subtext:
              isLive && summary.totalOrders > 0
                ? `${summary.totalOrders} transaksi (${summary.totalItems} e-book) · rata-rata ${formatRupiah(summary.avgBatchNet)}/batch`
                : unavailableText,
            tone: 'yellow',
            isSelected: settlementFilter === 'ALL',
            onClick: () => setSettlementFilter('ALL'),
          },
        ]}
      />

      {/* 2. Grid Visual: Grafik Pencairan per Batch + Alur Dana & Kanal Pembayaran */}
      <div className="tf-settlement-insights-grid">
        <section
          className="aw-panel tf-settlement-chart-panel"
          aria-label="Grafik Riwayat Pencairan per Batch"
        >
          <div className="aw-panel-header">
            <div>
              <h2 className="aw-panel-title">Dana Bersih Pencairan per Tanggal</h2>
              <p className="aw-panel-description">
                Rekap estimasi pencairan harian dari transaksi lunas (jadwal otomatis H+1 setelah potongan layanan 0,7%).
              </p>
            </div>
            <span className="aw-panel-tag">
              {settlements.length > 0
                ? `${settlements.length} batch`
                : isLive
                  ? '0 batch'
                  : 'Offline'}
            </span>
          </div>

          <div className="tf-settlement-panel-body">
            {isLive && summary.totalGross > 0 && (
              <div className="bi-chart-takeaway">
                <span>
                  Total dana bersih:{' '}
                  <strong className="font-mono-nb">
                    {formatRupiah(summary.totalNetPayout)}
                  </strong>{' '}
                  dari penjualan bruto{' '}
                  <strong className="font-mono-nb">
                    {formatRupiah(summary.totalGross)}
                  </strong>{' '}
                  (potongan layanan{' '}
                  <strong className="font-mono-nb">
                    {formatRupiah(summary.totalMdrFee)}
                  </strong>
                  ).
                </span>
              </div>
            )}

            <SettlementPayoutChart
              settlements={settlements}
              isLoading={isLoading}
              isLive={isLive}
            />
          </div>
        </section>

        <section
          className="aw-panel tf-settlement-account-panel"
          aria-label="Rincian Alur Dana dan Kanal Pembayaran"
        >
          <div className="aw-panel-header">
            <div>
              <h2 className="aw-panel-title">Alur Dana &amp; Kanal Pembayaran</h2>
              <p className="aw-panel-description">
                Perhitungan potongan biaya layanan dan kanal pembayaran dari transaksi lunas.
              </p>
            </div>
          </div>

          <div className="tf-settlement-panel-body">
            {/* Alur Bruto -> Potongan -> Bersih */}
            <div className="tf-settlement-flow-box">
              <div className="tf-settlement-flow-row">
                <div className="tf-settlement-flow-head">
                  <span>1. Penjualan Masuk (Bruto)</span>
                  <strong className="font-mono-nb">
                    {isLive ? formatRupiah(summary.totalGross) : '-'}
                  </strong>
                </div>
                <div className="tf-progress-track">
                  <div
                    className="tf-progress-fill"
                    style={{
                      width: summary.totalGross > 0 ? '100%' : '0%',
                      backgroundColor: 'var(--nb-blue)',
                    }}
                  />
                </div>
              </div>

              <div className="tf-settlement-flow-row">
                <div className="tf-settlement-flow-head">
                  <span>2. Potongan Layanan ({mdrPct || 0.7}%)</span>
                  <strong className="font-mono-nb">
                    {isLive ? `- ${formatRupiah(summary.totalMdrFee)}` : '-'}
                  </strong>
                </div>
                <div className="tf-progress-track">
                  <div
                    className="tf-progress-fill"
                    style={{
                      width:
                        summary.totalMdrFee > 0
                          ? `${Math.max(4, Math.min(100, mdrPct))}%`
                          : '0%',
                      backgroundColor: 'var(--nb-pink)',
                    }}
                  />
                </div>
              </div>

              <div className="tf-settlement-flow-row is-net">
                <div className="tf-settlement-flow-head">
                  <span>3. Dana Bersih ke Rekening ({summary.netRatioPct || 99.3}%)</span>
                  <strong className="font-mono-nb">
                    {isLive ? formatRupiah(summary.totalNetPayout) : '-'}
                  </strong>
                </div>
                <div className="tf-progress-track">
                  <div
                    className="tf-progress-fill"
                    style={{
                      width:
                        summary.totalNetPayout > 0
                          ? `${Math.min(100, summary.netRatioPct)}%`
                          : '0%',
                      backgroundColor: 'var(--nb-green)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Rincian per Kanal Pembayaran */}
            {summary.channels.length > 0 && (
              <div className="tf-settlement-channels">
                <span className="tf-settlement-section-label">
                  Rincian per Kanal Pembayaran
                </span>
                <ul className="tf-settlement-channel-list">
                  {summary.channels.map((ch) => (
                    <li key={ch.channel} className="tf-settlement-channel-item">
                      <div className="tf-settlement-channel-top">
                        <strong>{ch.channel}</strong>
                        <span className="font-mono-nb tf-settlement-channel-pct">
                          {ch.sharePct}%
                        </span>
                      </div>
                      <div className="tf-settlement-channel-meta">
                        <span>{ch.transactionsCount} transaksi</span>
                        <span className="font-mono-nb">
                          Bersih {formatRupiah(ch.netAmount)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Dasar Perhitungan */}
            <div className="tf-settlement-account-card">
              <span className="tf-escrow-label">Dasar Perhitungan</span>
              <div className="tf-settlement-bank-name">
                Rekap dari transaksi lunas
              </div>
              <div className="tf-settlement-bank-meta">
                <span>Estimasi layanan QRIS 0,7% · jadwal cair H+1 hari kerja</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 3. Tabel Riwayat Batch Pencairan Kas */}
      <section
        className="aw-panel tf-settlement-panel"
        aria-label="Riwayat Batch Pencairan Kas"
      >
        <div className="aw-panel-header">
          <div>
            <h2 className="aw-panel-title">Riwayat Batch Pencairan Kas</h2>
            <p className="aw-panel-description">
              Menampilkan {filteredSettlements.length} dari {settlements.length}{' '}
              batch harian. Klik &ldquo;Lihat Rincian&rdquo; untuk memeriksa daftar pesanan di dalam tiap batch.
            </p>
          </div>

          <div className="tf-settlement-table-actions">
            {onExportCsv && (
              <button
                type="button"
                className="nb-btn tf-action-btn"
                onClick={() => onExportCsv(filteredSettlements)}
                disabled={filteredSettlements.length === 0 || isLoading}
              >
                Unduh CSV Rekap
              </button>
            )}
          </div>
        </div>

        <div className="tf-settlement-filter-bar">
          <input
            type="search"
            className="tf-settlement-search"
            placeholder="Cari kode batch, tanggal, atau kanal bayar..."
            aria-label="Cari riwayat batch pencairan kas"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <div
            className="tf-settlement-filter-pills"
            role="group"
            aria-label="Filter status batch pencairan"
          >
            {(
              [
                {
                  key: 'ALL',
                  label: 'Semua',
                  count: settlements.length,
                },
                {
                  key: 'SETTLED',
                  label: 'Sudah Cair',
                  count: summary.settledCount,
                },
                {
                  key: 'PROCESSING',
                  label: 'Diproses H+1',
                  count: summary.processingCount,
                },
              ] as const
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                className={`tf-settlement-pill ${
                  settlementFilter === pill.key ? 'is-active' : ''
                }`}
                aria-pressed={settlementFilter === pill.key}
                onClick={() => setSettlementFilter(pill.key)}
              >
                <span>{pill.label}</span>
                <span className="font-mono-nb tf-settlement-pill-count">
                  {pill.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div
          className="aw-table-scroll"
          role="region"
          aria-label="Tabel riwayat pencairan kas"
          tabIndex={0}
        >
          <AdminDataTable
            data={filteredSettlements}
            columns={settlementColumns}
            getRowId={(row) => row.id}
            tableClassName="tf-data-table tf-settlement-table"
            caption="Riwayat batch pencairan kas"
            sorting={sorting}
            onSortingChange={setSorting}
            emptyCellClassName="tf-empty-cell"
            emptyRowContent={
              isLoading
                ? 'Memuat data pencairan...'
                : !isLive
                  ? 'Data pencairan tidak tersedia karena server gagal dimuat.'
                  : searchQuery.trim()
                    ? `Tidak ada batch yang cocok dengan "${searchQuery.trim()}".`
                    : 'Belum ada riwayat pencairan dana untuk status ini.'
            }
          />
        </div>
      </section>
    </div>
  )
}
