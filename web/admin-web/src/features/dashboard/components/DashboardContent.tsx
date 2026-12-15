import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { adminQueryKeys } from '../../../app/query/queryClient'
import type {
  BestsellingBookItem,
  DailySalesPoint,
  KpiStatItem,
  TransactionRecord,
  TransactionStatus,
} from '../types/dashboard'
import {
  fetchDashboardSummary,
  subscribeToRealtimeSalesUpdates,
  type DashboardSummaryData,
} from '../services/dashboard.service'
import {
  fetchAdminSalesReport,
  fetchAdminTransactionsData,
} from '../../transactions/services/transactionAdmin.service'
import { formatRupiah } from '../../../shared/utils/formatters'
import { notify } from '../../../shared/utils/notify'
import { DashboardKpiCards } from './DashboardKpiCards'
import { DashboardRecentOrders } from './DashboardRecentOrders'
import { DashboardQuickShortcuts } from './DashboardQuickShortcuts'
import { DashboardSalesChart } from './DashboardSalesChart'
import { DashboardTopEbooks } from './DashboardTopEbooks'
import { DashboardWelcomeBanner } from './DashboardWelcomeBanner'

interface DashboardContentProps {
  searchQuery: string
  onNavigate: (path: string) => void
  onActionNotice: (message: string) => void
}

const PAGE_SIZE = 5
const RANK_COLORS = ['#FFE135', '#74C0FC', '#51CF66', '#FF8787', '#B8A9FA']
const EMPTY_WEEKLY_SALES: DailySalesPoint[] = [
  'SEN',
  'SEL',
  'RAB',
  'KAM',
  'JUM',
  'SAB',
  'MIN',
].map((day) => ({
  day,
  totalLabel: '0',
  totalNumeric: 0,
  heightPercent: 0,
  regulerPercent: 0,
  bundlingPercent: 0,
  regulerTooltip: 'Rp 0',
  bundlingTooltip: 'Rp 0',
}))

function mapOrderStatusToTxStatus(
  status: 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED' | 'CANCELLED',
): TransactionStatus {
  if (status === 'PAID') return 'LUNAS'
  if (status === 'PENDING') return 'MENUNGGU'
  return 'KEDALUWARSA'
}

interface DashboardBundleData {
  summary: DashboardSummaryData | null
  transactions: TransactionRecord[]
  topBooks: BestsellingBookItem[]
}

async function fetchDashboardBundle(): Promise<DashboardBundleData> {
  const [summary, txData, salesReport] = await Promise.all([
    fetchDashboardSummary(),
    fetchAdminTransactionsData().catch(() => null),
    fetchAdminSalesReport({ groupBy: 'day' }).catch(() => null),
  ])

  const transactions: TransactionRecord[] =
    txData && Array.isArray(txData.orders)
      ? txData.orders.map((ord) => ({
          code: ord.orderNumber,
          bookTitle:
            ord.items.length > 1
              ? `${ord.items[0]?.title ?? 'E-Book'} (+${ord.items.length - 1} lainnya)`
              : ord.items[0]?.title ?? 'E-Book Digital',
          customerName: ord.customerName,
          customerEmail: ord.customerEmail,
          paymentMethod: ord.paymentMethod || 'QRIS',
          amount: ord.totalAmountFormatted,
          status: mapOrderStatusToTxStatus(ord.status),
        }))
      : []

  let topBooks: BestsellingBookItem[] = []
  if (salesReport && Array.isArray(salesReport.topEbooks)) {
    const maxUnits = Math.max(
      1,
      ...salesReport.topEbooks.map((item) => item.unitsSold),
    )
    topBooks = salesReport.topEbooks.slice(0, 5).map((book, idx) => ({
      rank: `#${idx + 1}`,
      rankBg: RANK_COLORS[idx % RANK_COLORS.length],
      soldText: `${book.unitsSold} terjual`,
      title: book.title,
      progressPercent: Math.max(
        12,
        Math.round((book.unitsSold / maxUnits) * 100),
      ),
      barBg: RANK_COLORS[idx % RANK_COLORS.length],
    }))
  }

  return { summary, transactions, topBooks }
}

export function DashboardContent({
  searchQuery,
  onNavigate,
}: DashboardContentProps) {
  const queryClient = useQueryClient()
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [isManualSyncing, setIsManualSyncing] = useState<boolean>(false)

  const dashboardQuery = useQuery({
    queryKey: adminQueryKeys.dashboard.bundle(),
    queryFn: fetchDashboardBundle,
    staleTime: 30_000,
    refetchInterval: 30_000,
  })

  const liveSummary = dashboardQuery.data?.summary ?? null
  const liveTransactions = useMemo(
    () => dashboardQuery.data?.transactions ?? [],
    [dashboardQuery.data?.transactions],
  )
  const liveTopBooks = useMemo(
    () => dashboardQuery.data?.topBooks ?? [],
    [dashboardQuery.data?.topBooks],
  )
  const isSyncing = isManualSyncing || dashboardQuery.isRefetching
  const lastSyncTime = useMemo(
    () =>
      dashboardQuery.dataUpdatedAt > 0 && liveSummary
        ? new Date(dashboardQuery.dataUpdatedAt)
        : null,
    [dashboardQuery.dataUpdatedAt, liveSummary],
  )

  const handleSyncData = useCallback(
    async (isManual = false) => {
      if (isManual) {
        setIsManualSyncing(true)
      }
      try {
        const result = await dashboardQuery.refetch()
        if (result.data?.summary && isManual) {
          notify.success(
            'Dashboard berhasil disinkronkan dengan data database terkini.',
          )
        } else if (isManual && result.isError) {
          notify.error('Gagal menyinkronkan data dashboard dari server.')
        }
      } finally {
        if (isManual) {
          setIsManualSyncing(false)
        }
      }
    },
    [dashboardQuery],
  )

  useEffect(() => {
    const unsubscribe = subscribeToRealtimeSalesUpdates(() => {
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.dashboard.bundle(),
      })
    })
    return () => {
      unsubscribe()
    }
  }, [queryClient])

  const kpiCards: KpiStatItem[] = useMemo(() => {
    const totalRevenue = liveSummary?.totalRevenue ?? 0
    const totalOrders = liveSummary?.ordersCount?.total ?? 0
    const paidOrders = liveSummary?.ordersCount?.PAID ?? 0
    const pendingOrders = liveSummary?.ordersCount?.PENDING ?? 0
    const activeEbooks = liveSummary?.activeEbooksCount ?? 0
    const activeCustomers = liveSummary?.activeCustomersCount ?? 0
    const paidRatio =
      totalOrders > 0 ? Math.round((paidOrders / totalOrders) * 100) : 0

    return [
      {
        id: 'kpi-revenue',
        title: 'Total Pendapatan',
        headerBg: '#51CF66',
        value: formatRupiah(totalRevenue),
        numericValue: totalRevenue,
        numericFormat: 'currency',
        deltaBadgeText: 'LIVE DB',
        deltaBadgeBg: '#000000',
        deltaBadgeColor: '#FFFFFF',
        deltaLabel: `${paidOrders} pesanan lunas`,
        footerLeftText: `Lunas: ${paidOrders}`,
        footerRightText: `Pending: ${pendingOrders}`,
        segments: [{ widthPercent: 100, bgColor: '#51CF66' }],
      },
      {
        id: 'kpi-orders',
        title: 'Total Pesanan',
        headerBg: '#FFE135',
        value: String(totalOrders),
        numericValue: totalOrders,
        deltaBadgeText: `${paidRatio}% LUNAS`,
        deltaBadgeBg: '#000000',
        deltaBadgeColor: '#FFFFFF',
        deltaLabel: `${paidOrders} lunas · ${pendingOrders} menunggu`,
        footerLeftText: `Berhasil: ${paidOrders}`,
        footerRightText: `Menunggu: ${pendingOrders}`,
        segments: [{ widthPercent: 100, bgColor: '#FFE135' }],
      },
      {
        id: 'kpi-ebooks',
        title: 'E-Book Aktif',
        headerBg: '#74C0FC',
        value: String(activeEbooks),
        numericValue: activeEbooks,
        deltaBadgeText: 'KATALOG',
        deltaBadgeBg: '#000000',
        deltaBadgeColor: '#FFFFFF',
        deltaLabel: 'Tersedia di katalog digital',
        footerLeftText: 'Storage PDF Privat',
        footerRightText: 'Signed URL Aktif',
        segments: [{ widthPercent: 100, bgColor: '#74C0FC' }],
      },
      {
        id: 'kpi-customers',
        title: 'Pelanggan Aktif',
        headerBg: '#B8A9FA',
        value: String(activeCustomers),
        numericValue: activeCustomers,
        deltaBadgeText: 'AKTIF',
        deltaBadgeBg: '#000000',
        deltaBadgeColor: '#FFFFFF',
        deltaLabel: 'Akun pelanggan terdaftar',
        footerLeftText: 'Supabase Auth',
        footerRightText: 'RBAC Aktif',
        segments: [{ widthPercent: 100, bgColor: '#B8A9FA' }],
      },
    ]
  }, [liveSummary])

  const chartSeries: DailySalesPoint[] = useMemo(() => {
    if (liveSummary?.weeklySales && liveSummary.weeklySales.length === 7) {
      return liveSummary.weeklySales.map((d) => ({
        day: d.day,
        date: d.date,
        totalLabel: d.totalLabel,
        totalNumeric: d.totalAmount,
        heightPercent: d.heightPercent,
        regulerPercent: d.regulerPercent,
        bundlingPercent: d.bundlingPercent,
        regulerTooltip: d.regulerTooltip,
        bundlingTooltip: d.bundlingTooltip,
        isPeak: d.isPeak,
        peakBadge: d.peakBadge,
      }))
    }
    return EMPTY_WEEKLY_SALES
  }, [liveSummary])

  const weeklyTotalFormatted = useMemo(() => {
    const sum = chartSeries.reduce(
      (acc, curr) => acc + (curr.totalNumeric || 0),
      0,
    )
    if (sum >= 1_000_000) {
      return `Total: Rp ${(sum / 1_000_000).toFixed(2)}M`
    }
    return `Total: ${formatRupiah(sum)}`
  }, [chartSeries])

  const yAxisLabels = useMemo(() => {
    if (liveSummary?.yAxisTicks && liveSummary.yAxisTicks.length === 5) {
      return liveSummary.yAxisTicks
    }
    return ['100k', '75k', '50k', '25k', '0']
  }, [liveSummary])

  const peakPoint = useMemo(() => {
    return (
      chartSeries.find((p) => p.isPeak) ||
      chartSeries[0] || {
        day: 'SEN',
        totalLabel: '0',
      }
    )
  }, [chartSeries])

  const averageDailyFormatted = useMemo(() => {
    const sum = chartSeries.reduce(
      (acc, curr) => acc + (curr.totalNumeric || 0),
      0,
    )
    const avg = Math.round(sum / Math.max(1, chartSeries.length))
    if (avg >= 1_000_000) {
      return `Rp ${(avg / 1_000_000).toFixed(2)}M / hari`
    }
    return `${formatRupiah(avg)} / hari`
  }, [chartSeries])

  const totalRecordCount = liveTransactions.length

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return liveTransactions
    return liveTransactions.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.bookTitle.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.customerEmail.toLowerCase().includes(q) ||
        item.paymentMethod.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q),
    )
  }, [searchQuery, liveTransactions])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / PAGE_SIZE),
  )
  const safePage = Math.min(currentPage, totalPages)

  const visibleTransactions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredTransactions.slice(start, start + PAGE_SIZE)
  }, [filteredTransactions, safePage])

  return (
    <>
      <DashboardWelcomeBanner />

      <DashboardKpiCards cards={kpiCards} />

      <section className="dashboard-main-grid">
        <div className="dashboard-col-left">
          <DashboardSalesChart
            chartSeries={chartSeries}
            weeklyTotalFormatted={weeklyTotalFormatted}
            yAxisLabels={yAxisLabels}
            peakPoint={peakPoint}
            averageDailyFormatted={averageDailyFormatted}
            isSyncing={isSyncing}
            lastSyncTime={lastSyncTime}
            onSyncData={handleSyncData}
          />

          <DashboardRecentOrders
            visibleTransactions={visibleTransactions}
            searchQuery={searchQuery}
            filteredTransactionsCount={filteredTransactions.length}
            totalRecordCount={totalRecordCount}
            safePage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>

        <div className="dashboard-col-right">
          <DashboardQuickShortcuts
            onNavigate={onNavigate}
            activeEbooksCount={liveSummary?.activeEbooksCount ?? 0}
            activeCustomersCount={liveSummary?.activeCustomersCount ?? 0}
          />
          <DashboardTopEbooks books={liveTopBooks} isLive />
        </div>
      </section>
    </>
  )
}
