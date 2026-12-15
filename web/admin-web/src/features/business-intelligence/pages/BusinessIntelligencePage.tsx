import { useState } from 'react'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { adminQueryKeys } from '../../../app/query/queryClient'
import { recordAdminActivity } from '../../../app/services/adminActivityBus'
import { AdminPeriodFilter } from '../../../shared/components/ui'
import { notify } from '../../../shared/utils/notify'
import {
  downloadExcelReport,
  downloadPdfReport,
} from '../../../shared/utils/reportExport'
import {
  buildBiExcelSheets,
  buildBiPdfReport,
  buildBiReportFilename,
} from '../utils/biReportExport'
import { BiFunnelAndSawPanels } from '../components/BiFunnelAndSawPanels'
import { BiKpiGrid } from '../components/BiKpiGrid'
import { BiOlapExplorer } from '../components/BiOlapExplorer'
import { BiKpiSkeleton } from '../components/BiSkeletons'
import { BiRfmForecastView } from '../components/BiRfmForecastView'
import { BiWarehouseMonitorView } from '../components/BiWarehouseMonitorView'
import { BiWarehouseStatusBar } from '../components/BiWarehouseStatusBar'
import {
  downloadBiExport,
  fetchBiCustomerRfm,
  fetchBiForecast,
  fetchBiFunnel,
  fetchBiOlapCube,
  fetchBiOverview,
  fetchBiSawImpact,
  fetchWarehouseStatus,
  runDataWarehouseEtl,
} from '../services/bi.service'
import type {
  BiFunnelResponse,
  BiOverviewResponse,
  BiPeriod,
  BiSawImpactResponse,
  BiViewTab,
  OlapGranularity,
  OlapGroupBy,
  OlapMetricKey,
  RfmSegmentCode,
} from '../types/bi.types'

interface BusinessIntelligencePageProps {
  currentPath?: string
  onNavigate?: (path: string) => void
}

function resolveTabFromPath(pathname: string): BiViewTab {
  if (pathname.includes('/bi/insights')) return 'insights'
  if (pathname.includes('/bi/warehouse')) return 'warehouse'
  return 'overview'
}

const RFM_PAGE_STEP = 50

function toIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * Rentang tanggal periode yang bisa dihitung di klien sehingga permintaan
 * ringkasan, funnel, dan dampak SAW dapat berjalan paralel. Periode "Semua
 * Waktu" mengembalikan null karena rentangnya ditentukan oleh backend
 * (mengikuti tanggal penjualan terakhir di gudang data).
 */
function computeClientPeriodRange(
  period: BiPeriod,
  customStart: string,
  customEnd: string,
): { startDate: string; endDate: string } | null {
  const today = new Date()
  const endDate = toIsoDate(today)

  if (period === 'CUSTOM') return { startDate: customStart, endDate: customEnd }

  if (period === '7D' || period === '30D' || period === '90D') {
    const days = period === '7D' ? 7 : period === '30D' ? 30 : 90
    const start = new Date(today)
    start.setDate(start.getDate() - (days - 1))
    return { startDate: toIsoDate(start), endDate }
  }

  if (period === 'YTD') {
    return { startDate: `${today.getFullYear()}-01-01`, endDate }
  }

  return null
}


interface BiOverviewBundleResult {
  overview: BiOverviewResponse
  funnel: BiFunnelResponse | null
  sawImpact: BiSawImpactResponse | null
  funnelError: string | null
  sawImpactError: string | null
}

async function fetchBiOverviewBundle(
  period: BiPeriod,
  customStart: string,
  customEnd: string,
): Promise<BiOverviewBundleResult> {
  const overviewParams = { period, startDate: customStart, endDate: customEnd }
  const candidateRange = computeClientPeriodRange(period, customStart, customEnd)

  const resolveFunnel = (
    result: PromiseSettledResult<BiFunnelResponse>,
  ): { funnel: BiFunnelResponse | null; funnelError: string | null } => {
    if (result.status === 'fulfilled') {
      return { funnel: result.value, funnelError: null }
    }
    return {
      funnel: null,
      funnelError:
        result.reason instanceof Error
          ? result.reason.message
          : 'Gagal memuat alur penyelesaian pesanan',
    }
  }

  const resolveSawImpact = (
    result: PromiseSettledResult<BiSawImpactResponse>,
  ): { sawImpact: BiSawImpactResponse | null; sawImpactError: string | null } => {
    if (result.status === 'fulfilled') {
      return { sawImpact: result.value, sawImpactError: null }
    }
    return {
      sawImpact: null,
      sawImpactError:
        result.reason instanceof Error
          ? result.reason.message
          : 'Gagal memuat perbandingan rekomendasi SAW',
    }
  }

  const fetchPanelsForOverview = async (overviewData: BiOverviewResponse) => {
    const [funnelResult, sawResult] = await Promise.allSettled([
      fetchBiFunnel({
        startDate: overviewData.period.startDate,
        endDate: overviewData.period.endDate,
      }),
      fetchBiSawImpact({
        startDate: overviewData.period.startDate,
        endDate: overviewData.period.endDate,
      }),
    ])
    return {
      ...resolveFunnel(funnelResult),
      ...resolveSawImpact(sawResult),
    }
  }

  if (candidateRange) {
    // Rentang periode sudah diketahui di klien: ketiga permintaan berjalan paralel.
    const [overviewResult, funnelResult, sawResult] = await Promise.allSettled([
      fetchBiOverview(overviewParams),
      fetchBiFunnel(candidateRange),
      fetchBiSawImpact(candidateRange),
    ])

    if (overviewResult.status === 'rejected') {
      throw overviewResult.reason instanceof Error
        ? overviewResult.reason
        : new Error('Gagal memuat ringkasan Business Intelligence')
    }

    const overviewData = overviewResult.value
    const matchesBackendRange =
      overviewData.period.startDate === candidateRange.startDate &&
      overviewData.period.endDate === candidateRange.endDate

    if (!matchesBackendRange) {
      const panels = await fetchPanelsForOverview(overviewData)
      return { overview: overviewData, ...panels }
    }

    return {
      overview: overviewData,
      ...resolveFunnel(funnelResult),
      ...resolveSawImpact(sawResult),
    }
  }

  // Periode "Semua Waktu": rentangnya ditentukan backend, funnel & SAW
  // menyusul secara paralel setelah ringkasan tersedia.
  const overviewData = await fetchBiOverview(overviewParams)
  const panels = await fetchPanelsForOverview(overviewData)
  return { overview: overviewData, ...panels }
}

function toErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback
}

export function BusinessIntelligencePage({
  currentPath = '/admin/bi/overview',
  onNavigate,
}: BusinessIntelligencePageProps) {
  const queryClient = useQueryClient()
  const activeTab = resolveTabFromPath(currentPath)

  const [period, setPeriod] = useState<BiPeriod>('ALL')
  const [customStart, setCustomStart] = useState<string>(() => {
    const d = new Date()
    d.setDate(d.getDate() - 30)
    return d.toISOString().slice(0, 10)
  })
  const [customEnd, setCustomEnd] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  )

  const [groupBy, setGroupBy] = useState<OlapGroupBy>('category')
  const [granularity, setGranularity] = useState<OlapGranularity>('day')
  const [metric, setMetric] = useState<OlapMetricKey>('grossRevenue')
  const [categoryId, setCategoryId] = useState<string>('')
  const [paymentMethod, setPaymentMethod] = useState<string>('')
  const [rfmFilter, setRfmFilter] = useState<RfmSegmentCode | ''>('')
  const [sawFilter, setSawFilter] = useState<'ALL' | 'TOP_SAW' | 'REGULAR'>('ALL')
  const [drillCategoryName, setDrillCategoryName] = useState<string | null>(null)

  const [horizonDays, setHorizonDays] = useState<number>(14)
  const [selectedRfmSegment, setSelectedRfmSegment] = useState<RfmSegmentCode | null>(null)
  const [rfmLimit, setRfmLimit] = useState<number>(RFM_PAGE_STEP)
  const [isExporting, setIsExporting] = useState<boolean>(false)

  const customRangeError =
    period === 'CUSTOM' && customStart && customEnd && customStart > customEnd
      ? 'Tanggal mulai tidak boleh lebih besar dari tanggal akhir.'
      : null

  const warehouseQuery = useQuery({
    queryKey: adminQueryKeys.bi.warehouseStatus(),
    queryFn: fetchWarehouseStatus,
  })

  const overviewBundleQuery = useQuery({
    queryKey: adminQueryKeys.bi.overviewBundle(period, customStart, customEnd),
    enabled: activeTab === 'overview' && !customRangeError,
    queryFn: () => fetchBiOverviewBundle(period, customStart, customEnd),
  })

  const overview = overviewBundleQuery.data?.overview ?? null
  const funnel = overviewBundleQuery.data?.funnel ?? null
  const sawImpact = overviewBundleQuery.data?.sawImpact ?? null
  const funnelError = overviewBundleQuery.data?.funnelError ?? null
  const sawImpactError = overviewBundleQuery.data?.sawImpactError ?? null

  const cubeQuery = useQuery({
    queryKey: adminQueryKeys.bi.olapCube({
      startDate: overview?.period.startDate ?? null,
      endDate: overview?.period.endDate ?? null,
      groupBy,
      granularity,
      metric,
      categoryId,
      paymentMethod,
      rfmFilter,
      sawFilter,
    }),
    enabled: activeTab === 'overview' && Boolean(overview),
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchBiOlapCube({
        groupBy,
        granularity,
        startDate: overview?.period.startDate,
        endDate: overview?.period.endDate,
        categoryId: categoryId || undefined,
        paymentMethod: paymentMethod || undefined,
        rfmSegment: rfmFilter || undefined,
        isTopSaw:
          sawFilter === 'TOP_SAW'
            ? true
            : sawFilter === 'REGULAR'
              ? false
              : undefined,
        sortBy: groupBy === 'date' ? 'label' : metric,
        sortOrder: 'desc',
        limit: 100,
      }),
  })

  const insightsQuery = useQuery({
    queryKey: adminQueryKeys.bi.insights(
      horizonDays,
      selectedRfmSegment,
      rfmLimit,
    ),
    enabled: activeTab === 'insights',
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const [forecast, rfm] = await Promise.all([
        fetchBiForecast({ horizonDays, lookbackDays: 60 }),
        fetchBiCustomerRfm({ segment: selectedRfmSegment, limit: rfmLimit }),
      ])
      return { forecast, rfm }
    },
  })

  const etlMutation = useMutation({
    mutationFn: (runType: 'FULL' | 'INCREMENTAL') => runDataWarehouseEtl(runType),
    onSuccess: async (result) => {
      notify.success(
        `Pembaruan data laporan selesai dalam ${(result.durationMs / 1000).toFixed(1)} detik. Sebanyak ${result.rowsLoaded} catatan diperbarui.`,
      )
      recordAdminActivity({
        section: 'laporan',
        moduleLabel: 'Kualitas Data',
        title: 'Memperbarui data laporan penjualan',
        description: `${result.rowsLoaded} catatan berhasil diperbarui dalam ${(result.durationMs / 1000).toFixed(1)} detik.`,
        targetPath: '/admin/bi/warehouse',
      })
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.bi.all })
    },
    onError: (err: unknown) => {
      notify.error(toErrorMessage(err, 'Gagal menyinkronkan Data Warehouse'))
    },
  })

  const warehouseStatus = warehouseQuery.data ?? null
  const cube = cubeQuery.data ?? null
  const forecastData = insightsQuery.data?.forecast ?? null
  const rfmData = insightsQuery.data?.rfm ?? null

  const isRunningEtl = etlMutation.isPending
  const isLoadingWarehouse = warehouseQuery.isFetching
  const isLoadingOverview = activeTab === 'overview' && overviewBundleQuery.isFetching
  const isLoadingCube = activeTab === 'overview' && cubeQuery.isFetching
  const isLoadingInsights = activeTab === 'insights' && insightsQuery.isFetching
  const isRefreshing =
    isLoadingOverview || isLoadingCube || isLoadingInsights || isLoadingWarehouse || isRunningEtl

  const activeQueryError =
    activeTab === 'overview'
      ? overviewBundleQuery.error ?? cubeQuery.error ?? warehouseQuery.error
      : activeTab === 'insights'
        ? insightsQuery.error ?? warehouseQuery.error
        : warehouseQuery.error

  const errorMsg =
    customRangeError ??
    (etlMutation.error
      ? toErrorMessage(etlMutation.error, 'Gagal menyinkronkan Data Warehouse')
      : activeQueryError
        ? toErrorMessage(activeQueryError, 'Gagal memuat data Business Intelligence')
        : null)

  const handleRefreshAll = () => {
    etlMutation.reset()
    void queryClient.invalidateQueries({ queryKey: adminQueryKeys.bi.all })
  }

  const handleNavigateTab = (tab: BiViewTab) => {
    if (!onNavigate) return
    if (tab === 'insights') onNavigate('/admin/bi/insights')
    else if (tab === 'warehouse') onNavigate('/admin/bi/warehouse')
    else onNavigate('/admin/bi/overview')
  }

  const handleRunEtl = (runType: 'FULL' | 'INCREMENTAL' = 'FULL') => {
    etlMutation.mutate(runType)
  }

  const handleExport = async (format: 'csv' | 'json' | 'xlsx' | 'pdf') => {
    setIsExporting(true)
    try {
      if (format === 'xlsx' || format === 'pdf') {
        const generatedAt = new Date()
        const filename = buildBiReportFilename(format, groupBy, generatedAt)
        const reportInput = {
          overview,
          cube,
          funnel,
          sawImpact,
          groupBy,
          metric,
          generatedAt,
        }
        if (format === 'xlsx') {
          await downloadExcelReport(
            filename,
            buildBiExcelSheets(reportInput),
          )
        } else {
          await downloadPdfReport(filename, buildBiPdfReport(reportInput))
        }
        notify.success(`Laporan ${filename} berhasil diunduh.`)
        return
      }

      const filename = await downloadBiExport({
        groupBy,
        granularity,
        startDate: overview?.period.startDate,
        endDate: overview?.period.endDate,
        categoryId: categoryId || undefined,
        paymentMethod: paymentMethod || undefined,
        rfmSegment: rfmFilter || undefined,
        isTopSaw: sawFilter === 'TOP_SAW' ? true : sawFilter === 'REGULAR' ? false : undefined,
        sortBy: groupBy === 'date' ? 'label' : metric,
        sortOrder: 'desc',
        limit: 100,
        format,
      })
      notify.success(`Laporan ${filename} berhasil diunduh.`)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal mengunduh laporan'
      notify.error(message)
    } finally {
      setIsExporting(false)
    }
  }

  const handleDrillDownCategory = (targetCategoryId: string, targetName: string) => {
    setCategoryId(targetCategoryId)
    setDrillCategoryName(targetName)
    setGroupBy('ebook')
  }

  const handleExitDrillDown = () => {
    setCategoryId('')
    setDrillCategoryName(null)
    setGroupBy('category')
  }

  const handleResetFilters = () => {
    setCategoryId('')
    setPaymentMethod('')
    setRfmFilter('')
    setSawFilter('ALL')
    setDrillCategoryName(null)
  }

  const handleChangeRfmSegment = (next: RfmSegmentCode | null) => {
    setSelectedRfmSegment(next)
    setRfmLimit(RFM_PAGE_STEP)
  }

  const handleLoadMoreRfmCustomers = () => {
    setRfmLimit((prev) => prev + RFM_PAGE_STEP)
  }

  const dwMeta = warehouseStatus
    ? {
        lastSyncedAt: warehouseStatus.lastSuccessfulRun?.finishedAt ?? null,
        latestSalesDateInDw: warehouseStatus.latestSalesDateInDw,
        isInSync: warehouseStatus.oltpParity.isInSync,
        pendingSyncItems: warehouseStatus.oltpParity.pendingSyncItems,
        factSalesCount: warehouseStatus.tables.factSales,
      }
    : overview
      ? {
          lastSyncedAt: overview.warehouse.lastSyncedAt,
          latestSalesDateInDw: overview.period.latestSalesDateInDw,
          isInSync: overview.warehouse.isInSync,
          pendingSyncItems: overview.warehouse.pendingSyncItems,
          factSalesCount: overview.warehouse.factSalesCount,
        }
      : {
          lastSyncedAt: null,
          latestSalesDateInDw: null,
          isInSync: false,
          pendingSyncItems: 0,
          factSalesCount: 0,
        }

  return (
    <div className="bi-page">
      {/* Header Ringkas + Status Data Warehouse Terpadu */}
      <header className="bi-hero">
        <div className="bi-hero-top">
          <div className="bi-hero-copy">
            <h1 className="bi-hero-title">Business Intelligence</h1>
            <p className="bi-hero-subtitle">
              Ringkasan kinerja penjualan, konversi pesanan, pelanggan terbaik, dan perkiraan omzet
              toko e-book Anda.
            </p>
          </div>

          <div className="bi-hero-actions">
            {isRefreshing && (
              <span className="bi-status-chip is-stale" role="status" aria-live="polite">
                Memperbarui data...
              </span>
            )}
            <button
              type="button"
              className="nb-btn bi-btn is-ghost is-compact"
              onClick={handleRefreshAll}
              disabled={isLoadingOverview || isLoadingInsights || isLoadingWarehouse}
            >
              Muat Ulang
            </button>
          </div>
        </div>

        <BiWarehouseStatusBar
          lastSyncedAt={dwMeta.lastSyncedAt}
          latestSalesDateInDw={dwMeta.latestSalesDateInDw}
          isInSync={dwMeta.isInSync}
          pendingSyncItems={dwMeta.pendingSyncItems}
          factSalesCount={dwMeta.factSalesCount}
          isRunningEtl={isRunningEtl}
          onRunEtl={
            activeTab !== 'warehouse' ? () => handleRunEtl('FULL') : undefined
          }
          onOpenWarehouse={
            activeTab !== 'warehouse' ? () => handleNavigateTab('warehouse') : undefined
          }
        />
      </header>

      {/* Baris Tab Navigasi + Filter Periode (Ringkas dalam 1 area) */}
      <div className="bi-toolbar-row">
        <nav className="bi-nav-tabs" aria-label="Pilih tampilan Business Intelligence">
          <button
            type="button"
            className={`nb-btn bi-nav-tab ${activeTab === 'overview' ? 'is-active' : ''}`}
            aria-current={activeTab === 'overview' ? 'page' : undefined}
            onClick={() => handleNavigateTab('overview')}
          >
            Ringkasan Penjualan
          </button>
          <button
            type="button"
            className={`nb-btn bi-nav-tab ${activeTab === 'insights' ? 'is-active' : ''}`}
            aria-current={activeTab === 'insights' ? 'page' : undefined}
            onClick={() => handleNavigateTab('insights')}
          >
            Pelanggan &amp; Proyeksi
          </button>
          <button
            type="button"
            className={`nb-btn bi-nav-tab ${activeTab === 'warehouse' ? 'is-active' : ''}`}
            aria-current={activeTab === 'warehouse' ? 'page' : undefined}
            onClick={() => handleNavigateTab('warehouse')}
          >
            Kualitas Data
          </button>
        </nav>

        {activeTab === 'overview' && (
          <AdminPeriodFilter
            period={period}
            customStart={customStart}
            customEnd={customEnd}
            onPeriodChange={setPeriod}
            onCustomStartChange={setCustomStart}
            onCustomEndChange={setCustomEnd}
            idPrefix="bi-period"
            label="Periode"
            ariaLabel="Filter periode Business Intelligence"
          />
        )}
      </div>

      {errorMsg && (
        <div className="bi-notice-box is-error" role="alert">
          <span>Gagal memuat data: {errorMsg}</span>
          <button
            type="button"
            className="nb-btn bi-btn is-compact"
            onClick={handleRefreshAll}
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* TAB 1: RINGKASAN & PENJUALAN */}
      {activeTab === 'overview' && (
        <>
          {overview &&
            overview.kpis.transactionsCount.current === 0 &&
            period !== 'ALL' &&
            overview.period.latestSalesDateInDw && (
              <div className="bi-notice-box is-info">
                <span>
                  Belum ada transaksi lunas pada periode <strong>{overview.period.label}</strong>.
                  Transaksi terakhir tercatat pada{' '}
                  <strong className="font-mono-nb">{overview.period.latestSalesDateInDw}</strong>.
                </span>
                <button
                  type="button"
                  className="nb-btn bi-btn is-primary is-compact"
                  onClick={() => setPeriod('ALL')}
                >
                  Lihat Semua Waktu
                </button>
              </div>
            )}

          {overview && (
            <div className="bi-meta-text">
              Periode aktif: <strong>{overview.period.label}</strong>
              {overview.period.startDate && overview.period.endDate
                ? ` (${overview.period.startDate} s/d ${overview.period.endDate})`
                : ''}
              {overview.period.previousStartDate && overview.period.previousEndDate
                ? ` · Pembanding: ${overview.period.previousStartDate} s/d ${overview.period.previousEndDate}`
                : ''}
            </div>
          )}

          {/* Skeleton KPI saja: placeholder panel eksplorasi dan grafik sudah
              disediakan oleh BiOlapExplorer agar tidak tampil ganda. */}
          {isLoadingOverview && !overview ? (
            <BiKpiSkeleton ariaLabel="Memuat ringkasan penjualan" />
          ) : (
            overview && <BiKpiGrid overview={overview} />
          )}

          <BiOlapExplorer
            cube={cube}
            availableFilters={
              overview?.availableFilters ?? {
                categories: [],
                paymentMethods: [],
                rfmSegments: [],
              }
            }
            groupBy={groupBy}
            granularity={granularity}
            metric={metric}
            categoryId={categoryId}
            paymentMethod={paymentMethod}
            rfmSegment={rfmFilter}
            sawFilter={sawFilter}
            drillCategoryName={drillCategoryName}
            isLoading={isLoadingCube || (isLoadingOverview && !overview)}
            isExporting={isExporting}
            onChangeGroupBy={(next) => {
              setGroupBy(next)
              if (next !== 'ebook') setDrillCategoryName(null)
            }}
            onChangeGranularity={setGranularity}
            onChangeMetric={setMetric}
            onChangeCategoryId={(val) => {
              setCategoryId(val)
              if (!val) setDrillCategoryName(null)
            }}
            onChangePaymentMethod={setPaymentMethod}
            onChangeRfmSegment={setRfmFilter}
            onChangeSawFilter={setSawFilter}
            onDrillDownCategory={handleDrillDownCategory}
            onExitDrillDown={handleExitDrillDown}
            onResetFilters={handleResetFilters}
            onExport={(fmt) => void handleExport(fmt)}
          />

          <BiFunnelAndSawPanels
            funnel={funnel}
            sawImpact={sawImpact}
            funnelError={funnelError}
            sawImpactError={sawImpactError}
            isLoading={isLoadingOverview}
            onNavigate={onNavigate}
          />
        </>
      )}

      {/* TAB 2: PELANGGAN & PROYEKSI */}
      {activeTab === 'insights' && (
        <>
          <div className="bi-notice-box is-info">
            <span>
              Proyeksi memakai 60 hari terakhir data laporan. Segmentasi RFM dihitung dari
              seluruh riwayat pelanggan dan tidak mengikuti filter periode di tab Penjualan.
            </span>
          </div>
          <BiRfmForecastView
            forecast={forecastData}
            rfm={rfmData}
            horizonDays={horizonDays}
            selectedSegment={selectedRfmSegment}
            isLoading={isLoadingInsights}
            rfmPageStep={RFM_PAGE_STEP}
            onChangeHorizon={setHorizonDays}
            onSelectSegment={handleChangeRfmSegment}
            onLoadMoreCustomers={handleLoadMoreRfmCustomers}
          />
        </>
      )}

      {/* TAB 3: DATA WAREHOUSE & ETL */}
      {activeTab === 'warehouse' && (
        <BiWarehouseMonitorView
          status={warehouseStatus}
          isLoading={isLoadingWarehouse}
          isRunningEtl={isRunningEtl}
          onRunEtl={(mode) => handleRunEtl(mode)}
          onRefresh={handleRefreshAll}
        />
      )}
    </div>
  )
}
