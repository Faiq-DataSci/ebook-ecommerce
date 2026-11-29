import { useEffect, useMemo, useState } from 'react'
import { formatRupiah } from '../../../shared/utils/formatters'
import {
  fetchAdminOfficialTransactions,
  fetchAdminSalesReport,
  type AdminOfficialTransactionRecord,
  type AdminSalesReportResponse,
} from '../../transactions/services/transactionAdmin.service'
import type { FinanceTab, SettlementRecord } from '../../transactions/types/transactionFinance'
import { Toast, type ToastMessage } from '../../../shared/components/ui'
import { OmzetReportPanel } from '../components/OmzetReportPanel'
import { SettlementBatchModal } from '../components/SettlementBatchModal'
import { SettlementReportPanel } from '../components/SettlementReportPanel'

interface FinancePageProps {
  currentPath?: string
  onNavigate?: (path: string) => void
}

export function FinancePage({
  currentPath = '/admin/keuangan/laporan',
  onNavigate,
}: FinancePageProps) {
  // Derive active tab directly from route path
  const activeTab: FinanceTab = currentPath.includes('/settlement')
    ? 'settlement'
    : 'omzet'

  const handleTabChange = (tab: FinanceTab) => {
    if (onNavigate) {
      if (tab === 'settlement') onNavigate('/admin/keuangan/settlement')
      else onNavigate('/admin/keuangan/laporan')
    }
  }

  // State: Settlement & Live Finance Report
  const [settlementFilter, setSettlementFilter] = useState<'ALL' | 'SETTLED' | 'PROCESSING'>('ALL')
  const [selectedSettlement, setSelectedSettlement] = useState<SettlementRecord | null>(null)
  const [salesReport, setSalesReport] = useState<AdminSalesReportResponse | null>(null)
  const [officialTransactions, setOfficialTransactions] = useState<AdminOfficialTransactionRecord[]>([])
  const [isSimulated, setIsSimulated] = useState<boolean>(false)

  const settlements: SettlementRecord[] = useMemo(() => {
    if (officialTransactions.length === 0) return []
    const totalGross = officialTransactions.reduce((sum, t) => sum + t.amount, 0)
    const mdrFee = Math.round(totalGross * 0.007)
    const netPayout = Math.max(0, totalGross - mdrFee)
    return [
      {
        id: 'stl-live-1',
        batchReference: `STL-XENDIT-${officialTransactions[0]?.transactionCode || 'LIVE'}`,
        date: officialTransactions[0]?.paidAt || '-',
        totalGross,
        totalGrossFormatted: formatRupiah(totalGross),
        gatewayMdrFee: mdrFee,
        gatewayMdrFeeFormatted: formatRupiah(mdrFee),
        netPayout,
        netPayoutFormatted: formatRupiah(netPayout),
        orderCount: officialTransactions.length,
        destinationBank: 'Xendit QRIS Settlement',
        bankAccountNumber: 'Tersinkronisasi',
        status: 'SETTLED',
      },
    ]
  }, [officialTransactions])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchAdminSalesReport({ groupBy: 'day' }),
      fetchAdminOfficialTransactions({ page: 1, limit: 20 }),
    ])
      .then(([report, transactions]) => {
        if (cancelled) return
        setSalesReport(report)
        setOfficialTransactions(transactions)
        setIsSimulated(false)
      })
      .catch(() => {
        if (!cancelled) setIsSimulated(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // State: Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const showToast = (type: ToastMessage['type'], text: string) => {
    setToasts((prev) => [
      ...prev,
      { id: 'toast-' + Date.now() + Math.random(), type, text },
    ])
  }
  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  // Action: Export Financial CSV
  const handleExportFinanceCSV = () => {
    const headers = [
      'Ref Settlement Batch',
      'Tanggal',
      'Jumlah Pesanan',
      'Gross Amount (Rp)',
      'Gateway MDR Fee (Rp)',
      'Net Payout (Rp)',
      'Bank Tujuan',
      'No. Rekening',
      'Status',
    ]
    const rows = settlements.map((s) => [
      s.batchReference,
      `"${s.date}"`,
      s.orderCount,
      s.totalGross,
      s.gatewayMdrFee,
      s.netPayout,
      `"${s.destinationBank}"`,
      `"${s.bankAccountNumber}"`,
      s.status,
    ])
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `buku-besar-keuangan-${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    showToast('success', 'Rekapitulasi keuangan & settlement CSV berhasil diunduh.')
  }

  return (
    <div className="tf-page-container">
      {/* Page Header */}
      <div className="tf-page-header">
        <div className="tf-title-group">
          {isSimulated && (
            <div className="tf-header-title-row">
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--nb-text-muted)' }}>
                DATA SIMULASI
              </span>
            </div>
          )}
          <h1 className="tf-page-title">Keuangan &amp; Pembukuan Toko E-Book</h1>
          <p className="tf-page-subtitle">
            Rekonsiliasi Omzet (GMV), Potongan MDR Payment Gateway, Laba Bersih, &amp; Riwayat Settlement ke Rekening Giro
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="tf-action-btn"
            style={{ height: '40px', padding: '0 16px', backgroundColor: 'var(--nb-yellow)' }}
            onClick={handleExportFinanceCSV}
            title="Unduh Buku Besar Keuangan CSV"
          >
            <span>Unduh Buku Kas (CSV)</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation Strip */}
      <div className="tf-nav-tabs" role="tablist" aria-label="Navigasi Submenu Keuangan">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'omzet'}
          className={`tf-tab-btn ${activeTab === 'omzet' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('omzet')}
        >
          <span>Laporan Omzet &amp; Beban Gateway</span>
          <span className="tf-tab-badge" style={{ backgroundColor: '#00B894' }}>IDR</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'settlement'}
          className={`tf-tab-btn ${activeTab === 'settlement' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('settlement')}
        >
          <span>Settlement &amp; Buku Kas</span>
          <span className="tf-tab-badge" style={{ backgroundColor: '#74B9FF' }}>
            {settlements.filter((s) => s.status === 'PROCESSING').length} Proses
          </span>
        </button>
      </div>

      {/* TAB 1: LAPORAN OMZET & BEBAN GATEWAY */}
      {activeTab === 'omzet' && (
        <OmzetReportPanel
          onNavigate={onNavigate}
          salesReport={salesReport}
          officialTransactions={officialTransactions}
          isLive={!isSimulated}
        />
      )}

      {/* TAB 2: SETTLEMENT & BUKU KAS */}
      {activeTab === 'settlement' && (
        <SettlementReportPanel
          settlements={settlements}
          settlementFilter={settlementFilter}
          setSettlementFilter={setSettlementFilter}
          onSelectSettlement={setSelectedSettlement}
        />
      )}

      {/* SETTLEMENT BATCH DETAIL MODAL */}
      {selectedSettlement && (
        <SettlementBatchModal
          settlement={selectedSettlement}
          onClose={() => setSelectedSettlement(null)}
          onDownloadProof={() => {
            showToast('success', `Bukti transfer batch ${selectedSettlement.batchReference} telah disiapkan.`)
            setSelectedSettlement(null)
          }}
        />
      )}

      {/* Toast Notification */}
      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
