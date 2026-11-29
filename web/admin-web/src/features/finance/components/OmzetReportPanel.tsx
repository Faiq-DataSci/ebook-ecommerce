import { CatalogKpiGrid } from '../../../shared/components/ui'
import { formatRupiah } from '../../../shared/utils/formatters'
import type {
  AdminOfficialTransactionRecord,
  AdminSalesReportResponse,
} from '../../transactions/services/transactionAdmin.service'

interface OmzetReportPanelProps {
  onNavigate?: (path: string) => void
  salesReport?: AdminSalesReportResponse | null
  officialTransactions?: AdminOfficialTransactionRecord[]
  isLive?: boolean
}

const CHANNEL_COLORS = ['#00B894', '#74B9FF', '#FFE135', '#FF7675', '#B8A9FA']

export function OmzetReportPanel({
  onNavigate,
  salesReport,
  officialTransactions = [],
}: OmzetReportPanelProps) {
  const totalRevenueNumeric = salesReport?.summary.totalRevenue ?? 0
  const grossRevenue = formatRupiah(totalRevenueNumeric)
  const mdrAmount = Math.round(totalRevenueNumeric * 0.007)
  const netRevenueNumeric = Math.max(0, totalRevenueNumeric - mdrAmount)
  const netRevenue = formatRupiah(netRevenueNumeric)
  const trxCount = salesReport?.summary.totalTransactions ?? 0

  const liveChannels = (() => {
    if (officialTransactions.length === 0) return []

    const grouped = new Map<string, { count: number; amount: number }>()
    let grandTotal = 0
    for (const trx of officialTransactions) {
      const label =
        trx.paymentMethod?.toUpperCase() === 'QRIS'
          ? 'QRIS Dinamis (Xendit)'
          : trx.paymentMethod || 'QRIS Dinamis (Xendit)'
      const cur = grouped.get(label) ?? { count: 0, amount: 0 }
      cur.count += 1
      cur.amount += trx.amount
      grandTotal += trx.amount
      grouped.set(label, cur)
    }

    return Array.from(grouped.entries()).map(([name, val], idx) => ({
      name,
      sharePercent:
        grandTotal > 0 ? Math.round((val.amount / grandTotal) * 100) : 100,
      orderCount: val.count,
      totalAmount: formatRupiah(val.amount),
      color: CHANNEL_COLORS[idx % CHANNEL_COLORS.length],
    }))
  })()

  const recentRows = officialTransactions.slice(0, 5).map((trx) => ({
    id: trx.id,
    orderNumber: trx.orderNumber,
    customerName: trx.customerName,
    totalAmountFormatted: trx.amountFormatted,
    paidAt: trx.paidAt,
  }))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <CatalogKpiGrid
        ariaLabel="Ringkasan Keuangan dan Omzet"
        items={[
          {
            id: 'fin-gmv',
            label: 'Omzet Kotor (GMV)',
            value: grossRevenue,
            subtext: `${trxCount} transaksi terverifikasi`,
            tone: 'green',
          },
          {
            id: 'fin-mdr',
            label: 'Beban MDR Gateway',
            value: formatRupiah(mdrAmount),
            subtext: 'Estimasi MDR QRIS 0.7% (Xendit)',
            tone: 'pink',
          },
          {
            id: 'fin-net',
            label: 'Pendapatan Bersih',
            value: netRevenue,
            subtext: 'Setelah potongan fee gateway',
            tone: 'yellow',
          },
          {
            id: 'fin-settlement',
            label: 'Estimasi Cair',
            value: netRevenue,
            subtext: 'Sinkron dari transaksi lunas',
            tone: 'blue',
          },
        ]}
      />

      <div className="tf-breakdown-grid">
        <section className="tf-breakdown-card" aria-label="Distribusi Saluran dan Tarif MDR">
          <div className="tf-card-header">
            <h3 className="tf-card-title">Distribusi Saluran &amp; Tarif MDR</h3>
          </div>

          <div className="tf-share-list">
            {liveChannels.length === 0 ? (
              <div style={{ padding: '12px 0', fontSize: 13, color: 'var(--nb-text-muted)' }}>
                Belum ada transaksi terverifikasi di database.
              </div>
            ) : (
              liveChannels.map((method, idx) => (
                <div key={idx} className="tf-share-row">
                  <div className="tf-share-header">
                    <span>{method.name}</span>
                    <span className="tf-mono">{method.sharePercent}%</span>
                  </div>

                  <div className="tf-progress-track">
                    <div
                      className="tf-progress-fill"
                      style={{
                        width: `${method.sharePercent}%`,
                        backgroundColor: method.color,
                      }}
                    />
                  </div>

                  <div className="tf-share-meta">
                    <span>{method.orderCount} transaksi</span>
                    <span className="tf-mono">{method.totalAmount}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="tf-tariff-note">
            <strong className="tf-tariff-note-title">Catatan Tarif Gateway (Xendit)</strong>
            <ul className="tf-tariff-note-list">
              <li>QRIS Dinamis: MDR 0.7% (regulasi Bank Indonesia)</li>
              <li>Verifikasi otomatis via webhook Xendit (`x-callback-token`)</li>
            </ul>
          </div>
        </section>

        <section className="tf-breakdown-card" aria-label="Transaksi Masuk Terbaru">
          <div className="tf-card-header">
            <h3 className="tf-card-title">Transaksi Masuk Terbaru</h3>
            <button
              type="button"
              className="tf-ghost-link-btn"
              onClick={() => onNavigate?.('/admin/transaksi/pesanan')}
            >
              Lihat Semua
            </button>
          </div>

          <div className="tf-table-responsive">
            <table className="tf-data-table is-compact">
              <thead>
                <tr>
                  <th scope="col">No. Pesanan</th>
                  <th scope="col">Pelanggan</th>
                  <th scope="col" className="is-right">Total Bruto</th>
                  <th scope="col">Waktu Pelunasan</th>
                </tr>
              </thead>
              <tbody>
                {recentRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '16px', color: 'var(--nb-text-muted)' }}>
                      Belum ada transaksi terverifikasi di database.
                    </td>
                  </tr>
                ) : (
                  recentRows.map((o) => (
                    <tr key={o.id}>
                      <td className="tf-mono">{o.orderNumber}</td>
                      <td>{o.customerName}</td>
                      <td className="tf-money">{o.totalAmountFormatted}</td>
                      <td className="tf-td-muted">{o.paidAt}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}
