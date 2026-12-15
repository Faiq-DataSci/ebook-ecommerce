import { useEffect, useMemo, useState } from 'react'
import { recordAdminActivity } from '../../../app/services/adminActivityBus'
import { formatRupiah } from '../../../shared/utils/formatters'
import { useAuth } from '../../authentication/hooks/useAuth'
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
  const { user } = useAuth()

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
        destinationBank: 'Pencairan Xendit (QRIS)',
        bankAccountNumber: 'Sudah Tersinkron',
        status: 'SETTLED',
      },
    ]
  }, [officialTransactions])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchAdminSalesReport({ groupBy: 'day' }),
      fetchAdminOfficialTransactions({ page: 1, limit: 50 }),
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

  // Action: Export Financial Report (Microsoft Word)
  const handleExportFinanceWord = async () => {
    try {
      const { buildFinanceCashWordFilename, generateFinanceCashWordReport } =
        await import('../services/financeWordReport.service')

      const blob = await generateFinanceCashWordReport({
        salesReport,
        officialTransactions,
        settlements,
        preparedByName: user?.fullName ?? 'Admin Keuangan',
        preparedByEmail: user?.email ?? '',
        isSimulated,
      })

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = buildFinanceCashWordFilename()
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      showToast(
        'success',
        'Laporan kas & pembayaran masuk (Word) berhasil diunduh.',
      )
      recordAdminActivity({
        section: 'keuangan',
        moduleLabel: 'Keuangan',
        title: 'Mengunduh laporan kas (Word)',
        description:
          'Dokumen laporan omzet, pembayaran masuk, dan pencairan kas (.docx) telah diunduh.',
        targetPath: '/admin/keuangan/laporan',
      })
    } catch {
      showToast('error', 'Gagal membuat dokumen laporan kas (Word).')
    }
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
          <h1 className="tf-page-title">Keuangan Toko</h1>
          <p className="tf-page-subtitle">
            Pantau total penjualan, biaya layanan pembayaran, pendapatan bersih, dan pencairan dana ke rekening.
          </p>
        </div>

        {activeTab === 'omzet' && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="tf-action-btn"
              style={{ height: '40px', padding: '0 16px', backgroundColor: 'var(--nb-yellow)' }}
              onClick={handleExportFinanceWord}
              title="Unduh laporan kas lengkap (omzet, pembayaran masuk, pencairan) dalam format Word"
            >
              <span>Unduh Laporan Kas</span>
            </button>
          </div>
        )}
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
          <span>Laporan Omzet</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'settlement'}
          className={`tf-tab-btn ${activeTab === 'settlement' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('settlement')}
        >
          <span>Pencairan Kas</span>
        </button>
      </div>

      {/* TAB 1: LAPORAN OMZET */}
      {activeTab === 'omzet' && (
        <OmzetReportPanel
          onNavigate={onNavigate}
          salesReport={salesReport}
          officialTransactions={officialTransactions}
          isLive={!isSimulated}
        />
      )}

      {/* TAB 2: PENCAIRAN & KAS */}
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
            showToast('success', `Bukti transfer pencairan ${selectedSettlement.batchReference} berhasil disiapkan.`)
            setSelectedSettlement(null)
          }}
        />
      )}

      {/* Toast Notification */}
      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
