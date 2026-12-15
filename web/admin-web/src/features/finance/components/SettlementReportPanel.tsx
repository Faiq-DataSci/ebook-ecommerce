import { StatusBadge } from '../../../shared/components/ui'
import type { SettlementRecord } from '../../transactions/types/transactionFinance'

interface SettlementReportPanelProps {
  settlements: SettlementRecord[]
  settlementFilter: 'ALL' | 'SETTLED' | 'PROCESSING'
  setSettlementFilter: (filter: 'ALL' | 'SETTLED' | 'PROCESSING') => void
  onSelectSettlement: (batch: SettlementRecord) => void
}

function renderSettlementStatusBadge(status: SettlementRecord['status']) {
  switch (status) {
    case 'SETTLED':
      return <StatusBadge status="Sudah Cair" fill="var(--nb-green)" textColor="var(--nb-black)" />
    case 'PROCESSING':
      return <StatusBadge status="Sedang Diproses" fill="var(--nb-orange)" textColor="var(--nb-black)" />
    case 'SCHEDULED':
      return <StatusBadge status="Dijadwalkan" fill="var(--nb-blue)" textColor="var(--nb-black)" />
  }
}

export function SettlementReportPanel({
  settlements,
  settlementFilter,
  setSettlementFilter,
  onSelectSettlement,
}: SettlementReportPanelProps) {
  const filteredSettlements = settlements.filter((s) => {
    if (settlementFilter === 'ALL') return true
    return s.status === settlementFilter
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Rekening Tujuan Pencairan Banner */}
      <section className="tf-escrow-banner" aria-label="Rekening Tujuan Pencairan">
        <div className="tf-escrow-info">
          <span className="tf-escrow-label">Rekening Tujuan Pencairan</span>
          <div className="tf-escrow-account">
            Bank Central Asia (BCA)
            <span className="tf-escrow-account-no">8820-192-331</span>
            <span>(PT Buku Kita Digital)</span>
          </div>
        </div>

        <span className="tf-escrow-status-badge">
          Transfer Otomatis Xendit (H+1)
        </span>
      </section>

      {/* Table Card */}
      <section className="tf-table-card" aria-label="Riwayat Pencairan Kas">
        <div className="tf-table-header">
          <div className="tf-table-title-row">
            <h3 className="tf-table-title">Riwayat Pencairan Kas</h3>
          </div>

          {/* Status Filter */}
          <div className="tf-table-filter-group">
            <label htmlFor="settlement-status-filter" className="tf-table-filter-label">
              Status:
            </label>
            <select
              id="settlement-status-filter"
              value={settlementFilter}
              onChange={(e) => setSettlementFilter(e.target.value as 'ALL' | 'SETTLED' | 'PROCESSING')}
              className="tf-filter-select"
            >
              <option value="ALL">Semua Pencairan</option>
              <option value="SETTLED">Sudah Cair</option>
              <option value="PROCESSING">Sedang Diproses</option>
            </select>
          </div>
        </div>

        <div className="tf-table-responsive">
          <table className="tf-data-table">
            <thead>
              <tr>
                <th scope="col">Kode Pencairan</th>
                <th scope="col">Tanggal Cair</th>
                <th scope="col" className="is-right">Pesanan</th>
                <th scope="col" className="is-right">Total Masuk</th>
                <th scope="col" className="is-right">Biaya Layanan</th>
                <th scope="col" className="is-right">Dana Diterima</th>
                <th scope="col">Rekening Tujuan</th>
                <th scope="col">Status</th>
                <th scope="col" className="is-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredSettlements.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '20px', color: 'var(--nb-text-muted)' }}>
                    Belum ada riwayat pencairan dana untuk status ini.
                  </td>
                </tr>
              ) : (
                filteredSettlements.map((batch) => (
                  <tr key={batch.id}>
                    <td className="tf-mono">{batch.batchReference}</td>
                    <td className="tf-td-muted">{batch.date}</td>
                    <td className="tf-money">{batch.orderCount} pesanan</td>
                    <td className="tf-money">{batch.totalGrossFormatted}</td>
                    <td className="tf-money">- {batch.gatewayMdrFeeFormatted}</td>
                    <td className="tf-money">{batch.netPayoutFormatted}</td>
                    <td>{batch.destinationBank}</td>
                    <td>{renderSettlementStatusBadge(batch.status)}</td>
                    <td className="tf-td-center">
                      <button
                        type="button"
                        className="tf-action-btn"
                        onClick={() => onSelectSettlement(batch)}
                        title="Lihat rincian pencairan dana"
                      >
                        Rincian
                      </button>
                    </td>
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
