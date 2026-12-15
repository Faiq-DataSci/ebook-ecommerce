import { CatalogKpiGrid } from '../../../shared/components/ui'
import { formatRupiah } from '../../../shared/utils/formatters'
import type {
  AdminOfficialTransactionRecord,
  AdminSalesReportResponse,
} from '../../transactions/services/transactionAdmin.service'
import { OmzetTrendChart } from './OmzetTrendChart'

interface OmzetReportPanelProps {
  onNavigate?: (path: string) => void
  salesReport?: AdminSalesReportResponse | null
  officialTransactions?: AdminOfficialTransactionRecord[]
  isLoading?: boolean
  isLive?: boolean
}

const CHANNEL_COLORS = ['#74B9FF', '#88D498', '#FFD23F', '#FFA552', '#B8A9FA']

export function OmzetReportPanel({
  onNavigate,
  salesReport,
  officialTransactions = [],
  isLoading = false,
  isLive = true,
}: OmzetReportPanelProps) {
  const totalRevenueNumeric = salesReport?.summary.totalRevenue ?? 0
  const grossRevenue = formatRupiah(totalRevenueNumeric)
  const mdrAmount = Math.round(totalRevenueNumeric * 0.007)
  const netRevenueNumeric = Math.max(0, totalRevenueNumeric - mdrAmount)
  const netRevenue = formatRupiah(netRevenueNumeric)
  const trxCount = salesReport?.summary.totalTransactions ?? 0
  const avgPerTransaction =
    trxCount > 0 ? Math.round(totalRevenueNumeric / trxCount) : 0
  const series = salesReport?.series ?? []
  const unavailableSubtext = isLive ? 'Belum ada transaksi lunas' : 'Data belum tersedia'

  const liveChannels = (() => {
    if (officialTransactions.length === 0) return []

    const grouped = new Map<string, { count: number; amount: number }>()
    let grandTotal = 0
    for (const trx of officialTransactions) {
      const label =
        trx.paymentMethod?.toUpperCase() === 'QRIS'
          ? 'QRIS (Xendit)'
          : trx.paymentMethod || 'QRIS (Xendit)'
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

  const emptyText = isLoading
    ? 'Memuat data transaksi...'
    : isLive
      ? 'Belum ada transaksi lunas yang tercatat.'
      : 'Data transaksi tidak tersedia karena server gagal dimuat.'

  return (
    <div className="tf-omzet-layout">
      <CatalogKpiGrid
        ariaLabel="Ringkasan Keuangan dan Omzet"
        isLoading={isLoading}
        items={[
          {
            id: 'fin-gmv',
            label: 'Total Penjualan',
            value: isLive ? grossRevenue : '—',
            numericValue: isLive ? totalRevenueNumeric : undefined,
            numericFormat: 'currency',
            subtext:
              isLive && trxCount > 0
                ? `${trxCount} transaksi lunas`
                : unavailableSubtext,
            tone: 'green',
          },
          {
            id: 'fin-mdr',
            label: 'Biaya Layanan',
            value: isLive ? formatRupiah(mdrAmount) : '—',
            numericValue: isLive ? mdrAmount : undefined,
            numericFormat: 'currency',
            subtext: isLive
              ? 'Perkiraan potongan QRIS 0,7%'
              : 'Data belum tersedia',
            tone: 'pink',
          },
          {
            id: 'fin-net',
            label: 'Pendapatan Bersih',
            value: isLive ? netRevenue : '—',
            numericValue: isLive ? netRevenueNumeric : undefined,
            numericFormat: 'currency',
            subtext: isLive
              ? 'Setelah dikurangi biaya layanan'
              : 'Data belum tersedia',
            tone: 'yellow',
          },
          {
            id: 'fin-avg-trx',
            label: 'Rata-Rata per Transaksi',
            value: isLive && trxCount > 0 ? formatRupiah(avgPerTransaction) : '—',
            numericValue:
              isLive && trxCount > 0 ? avgPerTransaction : undefined,
            numericFormat: 'currency',
            subtext:
              isLive && trxCount > 0
                ? `Dari ${trxCount} transaksi lunas`
                : unavailableSubtext,
            tone: 'blue',
          },
        ]}
      />

      <div className="tf-omzet-main-grid">
        <section className="aw-panel tf-trend-panel" aria-label="Tren Omzet">
          <div className="aw-panel-header">
            <div>
              <h2 className="aw-panel-title">Tren Omzet</h2>
              <p className="aw-panel-description">
                Pendapatan kotor dari transaksi lunas pada periode aktif.
              </p>
            </div>
            <span className="aw-panel-tag">
              {trxCount > 0
                ? `${trxCount} transaksi`
                : isLive
                  ? 'Belum ada transaksi'
                  : 'Data belum tersedia'}
            </span>
          </div>
          <OmzetTrendChart
            series={series}
            isLoading={isLoading}
            hasError={!isLive}
          />
        </section>

        <section
          className="aw-panel tf-method-panel"
          aria-label="Metode Bayar dan Biaya Layanan"
        >
          <div className="aw-panel-header">
            <div>
              <h2 className="aw-panel-title">Metode Bayar &amp; Biaya Layanan</h2>
              <p className="aw-panel-description">
                Komposisi transaksi lunas menurut kanal pembayaran.
              </p>
            </div>
          </div>

          <div className="tf-method-body">
            <div className="tf-share-list">
              {liveChannels.length === 0 ? (
                <div className="tf-share-empty">{emptyText}</div>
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
              <strong className="tf-tariff-note-title">
                Informasi Biaya Layanan (Xendit)
              </strong>
              <ul className="tf-tariff-note-list">
                <li>
                  Pembayaran QRIS: potongan biaya layanan 0,7% sesuai ketentuan
                  Bank Indonesia.
                </li>
                <li>Setiap pembayaran masuk dikonfirmasi otomatis oleh Xendit.</li>
              </ul>
            </div>
          </div>
        </section>
      </div>

      <section className="aw-panel" aria-label="Pembayaran Masuk Terbaru">
        <div className="aw-panel-header">
          <div>
            <h2 className="aw-panel-title">Pembayaran Masuk Terbaru</h2>
            <p className="aw-panel-description">
              Lima transaksi lunas terakhir pada periode aktif.
            </p>
          </div>
          <button
            type="button"
            className="aw-link-btn"
            onClick={() => onNavigate?.('/admin/transaksi/pesanan')}
          >
            Lihat Semua
          </button>
        </div>

        <div
          className="aw-table-scroll"
          role="region"
          aria-label="Tabel pembayaran masuk terbaru"
          tabIndex={0}
        >
          <table className="tf-data-table is-compact">
            <thead>
              <tr>
                <th scope="col">No. Pesanan</th>
                <th scope="col">Pelanggan</th>
                <th scope="col" className="is-right">Nominal</th>
                <th scope="col">Waktu Lunas</th>
              </tr>
            </thead>
            <tbody>
              {recentRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="tf-empty-cell">
                    {emptyText}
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
  )
}
