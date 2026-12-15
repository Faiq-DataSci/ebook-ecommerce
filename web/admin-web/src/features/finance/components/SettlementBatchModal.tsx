import {
  AdminDialog,
  AdminDialogTitle,
  StatusBadge,
} from '../../../shared/components/ui'
import type { SettlementRecord } from '../../transactions/types/transactionFinance'

interface SettlementBatchModalProps {
  settlement: SettlementRecord
  onClose: () => void
  onDownloadProof: (batch: SettlementRecord) => void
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

export function SettlementBatchModal({
  settlement,
  onClose,
  onDownloadProof,
}: SettlementBatchModalProps) {
  const batchTransactions = settlement.transactions ?? []
  const netRatioPct =
    settlement.totalGross > 0
      ? Math.round((settlement.netPayout / settlement.totalGross) * 1000) / 10
      : 0

  return (
    <AdminDialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
      overlayClassName="tf-modal-overlay"
      contentClassName="tf-modal-content"
      accessibleDescription="Rincian nilai pencairan, potongan layanan, dan daftar transaksi dalam batch."
    >
      <div className="tf-modal-header">
        <AdminDialogTitle className="tf-modal-title">
          Rincian Pencairan {settlement.batchReference}
        </AdminDialogTitle>
        <button
          type="button"
          className="nb-btn tf-action-btn"
          style={{ minHeight: 36, padding: '0 12px', fontSize: 12 }}
          onClick={onClose}
          aria-label="Tutup dialog rincian pencairan"
        >
          Tutup
        </button>
      </div>

        <div className="tf-modal-body">
          {/* Ringkasan Metadata 4 Kolom */}
          <div className="tf-batch-meta-grid">
            <div className="tf-batch-meta-item">
              <span className="tf-batch-meta-label">Status Pencairan</span>
              <div style={{ marginTop: 4 }}>
                {renderSettlementStatusBadge(settlement.status)}
              </div>
            </div>
            <div className="tf-batch-meta-item">
              <span className="tf-batch-meta-label">Tanggal Transaksi</span>
              <strong className="tf-batch-meta-value">{settlement.date}</strong>
            </div>
            <div className="tf-batch-meta-item">
              <span className="tf-batch-meta-label">Estimasi Masuk Rekening</span>
              <strong className="tf-batch-meta-value">
                {settlement.estimatedPayoutDate ?? 'H+1 hari kerja'}
              </strong>
            </div>
            <div className="tf-batch-meta-item">
              <span className="tf-batch-meta-label">Volume Batch</span>
              <strong className="tf-batch-meta-value font-mono-nb">
                {settlement.orderCount} trx ·{' '}
                {settlement.itemsCount ?? settlement.orderCount} e-book
              </strong>
            </div>
          </div>

          {/* Perhitungan Keuangan Kontras Tinggi */}
          <div className="tf-batch-calc-box">
            <div className="tf-batch-calc-row">
              <span>Total Penjualan Masuk (Bruto)</span>
              <span className="tf-mono" style={{ fontWeight: 700 }}>
                {settlement.totalGrossFormatted}
              </span>
            </div>
            <div className="tf-batch-calc-row">
              <span>Potongan Biaya Layanan QRIS (0,7%)</span>
              <span className="tf-mono" style={{ fontWeight: 700 }}>
                - {settlement.gatewayMdrFeeFormatted}
              </span>
            </div>
            <div className="tf-batch-calc-row is-total">
              <span>Dana Bersih Diterima ({netRatioPct}%)</span>
              <span className="tf-mono">{settlement.netPayoutFormatted}</span>
            </div>
          </div>

          {/* Kanal Pembayaran Batch */}
          <div className="tf-batch-bank-box">
            <span className="tf-batch-meta-label">Kanal Pembayaran Batch</span>
            <div className="tf-settlement-bank-meta" style={{ marginTop: 6 }}>
              <strong>
                {settlement.paymentChannels && settlement.paymentChannels.length > 0
                  ? settlement.paymentChannels.join(', ')
                  : 'Belum tercatat'}
              </strong>
            </div>
            <div className="tf-cell-sub" style={{ marginTop: 4 }}>
              Dihitung dari transaksi lunas pada periode ini.
            </div>
          </div>

          {/* Daftar Transaksi dalam Batch */}
          <div className="tf-batch-trx-section">
            <div className="tf-batch-trx-head">
              <strong>
                Daftar Transaksi dalam Batch ({batchTransactions.length})
              </strong>
            </div>

            {batchTransactions.length === 0 ? (
              <div className="tf-empty-cell" style={{ border: '1.5px solid var(--nb-black)' }}>
                Rincian per transaksi belum tersedia untuk batch ini.
              </div>
            ) : (
              <div className="aw-table-scroll tf-batch-trx-scroll">
                <table className="tf-data-table is-compact">
                  <thead>
                    <tr>
                      <th scope="col">No. Pesanan</th>
                      <th scope="col">Pelanggan</th>
                      <th scope="col">Kanal</th>
                      <th scope="col" className="is-right">
                        E-Book
                      </th>
                      <th scope="col" className="is-right">
                        Nominal
                      </th>
                      <th scope="col">Waktu Lunas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchTransactions.map((trx) => (
                      <tr key={trx.id}>
                        <td className="tf-mono">{trx.orderNumber}</td>
                        <td>
                          <div className="tf-cell-stack">
                            <span className="tf-cell-primary">
                              {trx.customerName}
                            </span>
                            <span className="tf-cell-sub">
                              {trx.customerEmail}
                            </span>
                          </div>
                        </td>
                        <td>{trx.paymentMethod}</td>
                        <td className="tf-money">{trx.itemCount} buku</td>
                        <td className="tf-money tf-mono">
                          {trx.amountFormatted}
                        </td>
                        <td className="tf-td-muted">{trx.paidAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="tf-modal-footer">
          <button
            type="button"
            className="nb-btn tf-action-btn"
            style={{ backgroundColor: 'var(--nb-yellow)' }}
            onClick={() => onDownloadProof(settlement)}
          >
            <span>Unduh Rekap Batch (CSV)</span>
          </button>
          <button
            type="button"
            className="nb-btn tf-action-btn"
            onClick={onClose}
          >
            Tutup
          </button>
        </div>
    </AdminDialog>
  )
}
