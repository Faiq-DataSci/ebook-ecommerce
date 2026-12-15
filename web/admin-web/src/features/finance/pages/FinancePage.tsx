import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminQueryKeys } from '../../../app/query/queryClient'
import { recordAdminActivity } from '../../../app/services/adminActivityBus'
import {
  AdminExportMenu,
  AdminPageHeader,
  AdminPeriodFilter,
  AppIcon,
  ModuleNavTabs,
  type ModuleNavTabItem,
} from '../../../shared/components/ui'
import { notify } from '../../../shared/utils/notify'
import {
  downloadExcelReport,
  downloadPdfReport,
} from '../../../shared/utils/reportExport'
import {
  describePeriodRange,
  getPeriodPresetLabel,
  resolvePeriodRange,
  toIsoDate,
  type PeriodPresetKey,
} from '../../../shared/utils/periodRange'
import { useAuth } from '../../authentication/hooks/useAuth'
import {
  fetchAdminOfficialTransactions,
  fetchAdminSalesReport,
  type AdminOfficialTransactionRecord,
  type AdminSalesReportResponse,
} from '../../transactions/services/transactionAdmin.service'
import type { FinanceTab, SettlementRecord } from '../../transactions/types/transactionFinance'
import { OmzetReportPanel } from '../components/OmzetReportPanel'
import { SettlementBatchModal } from '../components/SettlementBatchModal'
import { SettlementReportPanel } from '../components/SettlementReportPanel'
import {
  buildDailySettlementBatches,
  buildSettlementHistoryCsv,
  buildSingleBatchCsv,
} from '../utils/settlementData'
import {
  buildFinanceExcelSheets,
  buildFinancePdfReport,
  buildFinanceReportFilename,
} from '../utils/financeReportExport'

interface FinancePageProps {
  currentPath?: string
  onNavigate?: (path: string) => void
}

const FINANCE_TABS: ReadonlyArray<ModuleNavTabItem<FinanceTab>> = [
  { id: 'omzet', label: 'Laporan Omzet', icon: 'bar_chart' },
  { id: 'settlement', label: 'Pencairan Kas', icon: 'account_balance' },
]

function buildDefaultCustomRange(): { start: string; end: string } {
  const today = new Date()
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  start.setDate(start.getDate() - 29)
  return { start: toIsoDate(start), end: toIsoDate(today) }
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

  // State: Periode & Filter
  const [period, setPeriod] = useState<PeriodPresetKey>('ALL')
  const [customStart, setCustomStart] = useState<string>(
    () => buildDefaultCustomRange().start,
  )
  const [customEnd, setCustomEnd] = useState<string>(
    () => buildDefaultCustomRange().end,
  )

  const resolvedRange = useMemo(
    () => resolvePeriodRange(period, customStart, customEnd),
    [period, customStart, customEnd],
  )
  const rangeStart = resolvedRange?.startDate
  const rangeEnd = resolvedRange?.endDate
  const periodSummary = `${getPeriodPresetLabel(period)} · ${describePeriodRange(period, resolvedRange)}`

  // State: Settlement & Live Finance Report
  const [settlementFilter, setSettlementFilter] = useState<'ALL' | 'SETTLED' | 'PROCESSING'>('ALL')
  const [selectedSettlement, setSelectedSettlement] = useState<SettlementRecord | null>(null)
  const [exportingFormat, setExportingFormat] = useState<'docx' | 'xlsx' | 'pdf' | null>(null)

  const financeQuery = useQuery<{
    salesReport: AdminSalesReportResponse
    officialTransactions: AdminOfficialTransactionRecord[]
  }>({
    queryKey: adminQueryKeys.finance.report(rangeStart, rangeEnd),
    enabled: resolvedRange !== null,
    queryFn: async () => {
      const [report, transactions] = await Promise.all([
        fetchAdminSalesReport({
          groupBy: 'day',
          startDate: rangeStart,
          endDate: rangeEnd,
        }),
        fetchAdminOfficialTransactions({
          page: 1,
          limit: 50,
          startDate: rangeStart,
          endDate: rangeEnd,
        }),
      ])
      return {
        salesReport: report,
        officialTransactions: transactions,
      }
    },
  })

  const isLoading = resolvedRange !== null && financeQuery.isLoading
  const salesReport = financeQuery.data?.salesReport ?? null
  const officialTransactions = useMemo(
    () => financeQuery.data?.officialTransactions ?? [],
    [financeQuery.data?.officialTransactions],
  )
  const errorMessage = financeQuery.isError
    ? 'Data keuangan tidak dapat dimuat dari server. Periksa koneksi backend lalu coba lagi.'
    : null
  const hasLoadError = errorMessage !== null
  const lastUpdatedAt = useMemo(
    () =>
      financeQuery.dataUpdatedAt > 0
        ? new Date(financeQuery.dataUpdatedAt)
        : null,
    [financeQuery.dataUpdatedAt],
  )

  const settlements: SettlementRecord[] = useMemo(
    () => buildDailySettlementBatches(officialTransactions),
    [officialTransactions],
  )

  const showToast = (
    type: 'success' | 'error' | 'info' | 'warning',
    text: string,
  ) => {
    notify.fromType(type, text)
  }

  // Action: Export Financial Report (Word berkop, Excel multi-sheet, atau PDF)
  const handleExportFinanceReport = async (formatId: string) => {
    const format = formatId as 'docx' | 'xlsx' | 'pdf'
    setExportingFormat(format)
    try {
      const generatedAt = new Date()
      const preparedByName = user?.fullName ?? 'Admin Keuangan'
      const preparedByEmail = user?.email ?? ''

      if (format === 'docx') {
        const { buildFinanceCashWordFilename, generateFinanceCashWordReport } =
          await import('../services/financeWordReport.service')

        const blob = await generateFinanceCashWordReport({
          salesReport,
          officialTransactions,
          settlements,
          preparedByName,
          preparedByEmail,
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
        return
      }

      const filename = buildFinanceReportFilename(format, generatedAt)
      const reportInput = {
        salesReport,
        officialTransactions,
        settlements,
        periodLabel: periodSummary,
        preparedByName,
        preparedByEmail,
        generatedAt,
      }

      if (format === 'xlsx') {
        await downloadExcelReport(
          filename,
          buildFinanceExcelSheets(reportInput),
        )
      } else {
        await downloadPdfReport(filename, buildFinancePdfReport(reportInput))
      }

      const formatLabel = format === 'xlsx' ? 'Excel' : 'PDF'
      showToast(
        'success',
        `Laporan kas & pembayaran masuk (${formatLabel}, ${filename}) berhasil diunduh.`,
      )
      recordAdminActivity({
        section: 'keuangan',
        moduleLabel: 'Keuangan',
        title: `Mengunduh laporan kas (${formatLabel})`,
        description:
          'Laporan omzet, pembayaran masuk, dan pencairan kas telah diunduh.',
        targetPath: '/admin/keuangan/laporan',
      })
    } catch {
      const formatLabel =
        format === 'docx' ? 'Word' : format === 'xlsx' ? 'Excel' : 'PDF'
      showToast('error', `Gagal membuat dokumen laporan kas (${formatLabel}).`)
    } finally {
      setExportingFormat(null)
    }
  }

  const triggerCsvDownload = (csvContent: string, filename: string) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleExportSettlementHistoryCsv = (batches: SettlementRecord[]) => {
    if (batches.length === 0) return
    const csv = buildSettlementHistoryCsv(batches)
    const filename = `riwayat-pencairan-kas-${toIsoDate(new Date())}.csv`
    triggerCsvDownload(csv, filename)
    showToast('success', `Rekap ${batches.length} batch pencairan (${filename}) berhasil diunduh.`)
    recordAdminActivity({
      section: 'keuangan',
      moduleLabel: 'Pencairan Kas',
      title: 'Mengunduh rekap riwayat pencairan kas (CSV)',
      description: `${batches.length} batch pencairan diekspor ke berkas ${filename}.`,
      targetPath: '/admin/keuangan/settlement',
    })
  }

  const handleExportSingleBatchCsv = (batch: SettlementRecord) => {
    const csv = buildSingleBatchCsv(batch)
    const filename = `rekap-pencairan-${batch.batchReference.toLowerCase()}.csv`
    triggerCsvDownload(csv, filename)
    showToast('success', `Rincian batch ${batch.batchReference} (${filename}) berhasil diunduh.`)
    recordAdminActivity({
      section: 'keuangan',
      moduleLabel: 'Pencairan Kas',
      title: `Mengunduh rincian batch ${batch.batchReference}`,
      description: `${batch.orderCount} transaksi diekspor ke berkas ${filename}.`,
      targetPath: '/admin/keuangan/settlement',
    })
  }

  const lastUpdatedLabel = isLoading
    ? 'Memuat data...'
    : lastUpdatedAt
      ? `${lastUpdatedAt.toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })}, ${lastUpdatedAt.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        })} WIB`
      : '-'

  return (
    <div className="tf-page-container aw-finance-page">
      <AdminPageHeader
        title="Keuangan Toko"
        description="Pantau total penjualan, biaya layanan pembayaran, pendapatan bersih, dan pencairan dana ke rekening."
        meta={
          <>
            <span className="aw-meta-item">
              <span className="aw-meta-label">Periode</span>
              {periodSummary}
            </span>
            <span className="aw-meta-item">
              <span className="aw-meta-label">Diperbarui</span>
              {lastUpdatedLabel}
            </span>
          </>
        }
        actions={
          <AdminExportMenu
            label="Unduh Laporan Kas"
            busyLabel="Menyiapkan Berkas..."
            menuAriaLabel="Pilih format unduhan laporan kas"
            isExporting={exportingFormat !== null}
            disabled={isLoading || hasLoadError}
            disabledReason={
              hasLoadError
                ? 'Laporan belum tersedia karena data server gagal dimuat'
                : 'Tunggu data selesai dimuat sebelum mengunduh laporan'
            }
            triggerClassName="aw-action-btn is-primary"
            items={[
              {
                id: 'docx',
                label: 'Word (.docx)',
                tag: 'Berkop',
                tagAccent: true,
                description:
                  'Laporan kas resmi berkop untuk dicetak atau disunting.',
              },
              {
                id: 'xlsx',
                label: 'Excel (.xlsx)',
                tag: 'Multi-Sheet',
                description:
                  'Lima lembar: ringkasan, tren, e-book, pembayaran, pencairan.',
              },
              {
                id: 'pdf',
                label: 'PDF (.pdf)',
                tag: 'Siap Cetak',
                description: 'Laporan ringkas siap cetak atau arsip rapat.',
              },
            ]}
            onSelect={(id) => void handleExportFinanceReport(id)}
          />
        }
      />

      <div className="aw-toolbar">
        <ModuleNavTabs
          tabs={FINANCE_TABS}
          activeTab={activeTab}
          onChange={handleTabChange}
          ariaLabel="Navigasi Submenu Keuangan"
        />
        <AdminPeriodFilter
          period={period}
          customStart={customStart}
          customEnd={customEnd}
          onPeriodChange={setPeriod}
          onCustomStartChange={setCustomStart}
          onCustomEndChange={setCustomEnd}
          idPrefix="finance-period"
          ariaLabel="Filter periode laporan keuangan"
          disabled={isLoading}
        />
      </div>

      {errorMessage && (
        <div className="aw-notice is-error" role="alert">
          <div className="aw-notice-copy">
            <strong>Gagal memuat data keuangan</strong>
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            className="aw-action-btn"
            onClick={() => void financeQuery.refetch()}
          >
            <AppIcon name="refresh" size={16} />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      <div className="aw-panel-body" aria-busy={isLoading}>
        {/* TAB 1: LAPORAN OMZET */}
        {activeTab === 'omzet' && (
          <OmzetReportPanel
            onNavigate={onNavigate}
            salesReport={salesReport}
            officialTransactions={officialTransactions}
            isLoading={isLoading}
            isLive={!hasLoadError}
          />
        )}

        {/* TAB 2: PENCAIRAN & KAS */}
        {activeTab === 'settlement' && (
          <SettlementReportPanel
            settlements={settlements}
            settlementFilter={settlementFilter}
            setSettlementFilter={setSettlementFilter}
            onSelectSettlement={setSelectedSettlement}
            onExportCsv={handleExportSettlementHistoryCsv}
            isLoading={isLoading}
            isLive={!hasLoadError}
          />
        )}
      </div>

      {/* SETTLEMENT BATCH DETAIL MODAL */}
      {selectedSettlement && (
        <SettlementBatchModal
          settlement={selectedSettlement}
          onClose={() => setSelectedSettlement(null)}
          onDownloadProof={handleExportSingleBatchCsv}
        />
      )}
    </div>
  )
}
