import { useCallback, useEffect, useState } from 'react'
import { recordAdminActivity } from '../../../app/services/adminActivityBus'
import { Toast, type ToastMessage } from '../../../shared/components/ui'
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
  BiCustomerRfmResponse,
  BiForecastResponse,
  BiFunnelResponse,
  BiOlapCubeResponse,
  BiOverviewResponse,
  BiPeriod,
  BiSawImpactResponse,
  BiViewTab,
  BiWarehouseStatusResponse,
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

const PERIOD_PILLS: Array<{ key: BiPeriod; label: string }> = [
  { key: 'ALL', label: 'Semua Waktu' },
  { key: '7D', label: '7 Hari' },
  { key: '30D', label: '30 Hari' },
  { key: '90D', label: '90 Hari' },
  { key: 'YTD', label: 'Tahun Ini' },
  { key: 'CUSTOM', label: 'Pilih Tanggal' },
]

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


export function BusinessIntelligencePage({
  currentPath = '/admin/bi/overview',
  onNavigate,
}: BusinessIntelligencePageProps) {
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

  const [overview, setOverview] = useState<BiOverviewResponse | null>(null)
  const [cube, setCube] = useState<BiOlapCubeResponse | null>(null)
  const [funnel, setFunnel] = useState<BiFunnelResponse | null>(null)
  const [sawImpact, setSawImpact] = useState<BiSawImpactResponse | null>(null)
  const [rfmData, setRfmData] = useState<BiCustomerRfmResponse | null>(null)
  const [forecastData, setForecastData] = useState<BiForecastResponse | null>(null)
  const [warehouseStatus, setWarehouseStatus] = useState<BiWarehouseStatusResponse | null>(null)

  const [loadedWarehouseTick, setLoadedWarehouseTick] = useState<number>(-1)
  const [loadedOverviewKey, setLoadedOverviewKey] = useState<string>('')
  const [loadedCubeKey, setLoadedCubeKey] = useState<string>('')
  const [loadedInsightsKey, setLoadedInsightsKey] = useState<string>('')
  const [funnelError, setFunnelError] = useState<string | null>(null)
  const [sawImpactError, setSawImpactError] = useState<string | null>(null)
  const [isRunningEtl, setIsRunningEtl] = useState<boolean>(false)
  const [isExporting, setIsExporting] = useState<boolean>(false)
  const [fetchErrorMsg, setFetchErrorMsg] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState<number>(0)

  const customRangeError =
    period === 'CUSTOM' && customStart && customEnd && customStart > customEnd
      ? 'Tanggal mulai tidak boleh lebih besar dari tanggal akhir.'
      : null

  const overviewRequestKey = `${period}|${customStart}|${customEnd}|${refreshTick}`
  const cubeRequestKey = `${overview?.period.startDate ?? ''}|${overview?.period.endDate ?? ''}|${groupBy}|${granularity}|${metric}|${categoryId}|${paymentMethod}|${rfmFilter}|${sawFilter}|${refreshTick}`
  const insightsRequestKey = `${horizonDays}|${selectedRfmSegment ?? ''}|${rfmLimit}|${refreshTick}`

  const isLoadingWarehouse = loadedWarehouseTick !== refreshTick
  const isLoadingOverview =
    activeTab === 'overview' && !customRangeError && loadedOverviewKey !== overviewRequestKey
  const isLoadingCube =
    activeTab === 'overview' && Boolean(overview) && loadedCubeKey !== cubeRequestKey
  const isLoadingInsights = activeTab === 'insights' && loadedInsightsKey !== insightsRequestKey
  const isRefreshing =
    isLoadingOverview || isLoadingCube || isLoadingInsights || isLoadingWarehouse || isRunningEtl
  const errorMsg = customRangeError ?? fetchErrorMsg

  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const pushToast = useCallback(
    (type: ToastMessage['type'], text: string) => {
      setToasts((prev) => [
        ...prev,
        { id: `bi-toast-${Date.now()}-${Math.random()}`, type, text },
      ])
    },
    [],
  )
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const handleNavigateTab = (tab: BiViewTab) => {
    if (!onNavigate) return
    if (tab === 'insights') onNavigate('/admin/bi/insights')
    else if (tab === 'warehouse') onNavigate('/admin/bi/warehouse')
    else onNavigate('/admin/bi/overview')
  }

  useEffect(() => {
    let cancelled = false
    fetchWarehouseStatus()
      .then((res) => {
        if (!cancelled) {
          setWarehouseStatus(res)
          setFetchErrorMsg(null)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Gagal memuat status Data Warehouse'
          setFetchErrorMsg(message)
        }
      })
      .finally(() => {
        if (!cancelled) setLoadedWarehouseTick(refreshTick)
      })
    return () => {
      cancelled = true
    }
  }, [refreshTick])

  useEffect(() => {
    if (activeTab !== 'overview' || customRangeError) return
    let cancelled = false

    const overviewParams = { period, startDate: customStart, endDate: customEnd }
    const candidateRange = computeClientPeriodRange(period, customStart, customEnd)

    const settleFunnel = (result: PromiseSettledResult<BiFunnelResponse>) => {
      if (result.status === 'fulfilled') {
        setFunnel(result.value)
        setFunnelError(null)
      } else {
        setFunnelError(
          result.reason instanceof Error
            ? result.reason.message
            : 'Gagal memuat alur penyelesaian pesanan',
        )
      }
    }

    const settleSawImpact = (result: PromiseSettledResult<BiSawImpactResponse>) => {
      if (result.status === 'fulfilled') {
        setSawImpact(result.value)
        setSawImpactError(null)
      } else {
        setSawImpactError(
          result.reason instanceof Error
            ? result.reason.message
            : 'Gagal memuat perbandingan rekomendasi SAW',
        )
      }
    }

    const fetchPanelsForOverview = async (overview: BiOverviewResponse) => {
      const [funnelResult, sawResult] = await Promise.allSettled([
        fetchBiFunnel({
          startDate: overview.period.startDate,
          endDate: overview.period.endDate,
        }),
        fetchBiSawImpact({
          startDate: overview.period.startDate,
          endDate: overview.period.endDate,
        }),
      ])
      if (cancelled) return
      settleFunnel(funnelResult)
      settleSawImpact(sawResult)
    }

    const runFetch = async () => {
      if (candidateRange) {
        // Rentang periode sudah diketahui di klien: ketiga permintaan berjalan paralel.
        const [overviewResult, funnelResult, sawResult] = await Promise.allSettled([
          fetchBiOverview(overviewParams),
          fetchBiFunnel(candidateRange),
          fetchBiSawImpact(candidateRange),
        ])
        if (cancelled) return

        if (overviewResult.status === 'fulfilled') {
          const overviewData = overviewResult.value
          setOverview(overviewData)
          setFetchErrorMsg(null)
          settleFunnel(funnelResult)
          settleSawImpact(sawResult)

          // Bila rentang backend sedikit berbeda dari perkiraan klien,
          // muat ulang kedua panel dengan tanggal kanonik agar angkanya konsisten.
          const matchesBackendRange =
            overviewData.period.startDate === candidateRange.startDate &&
            overviewData.period.endDate === candidateRange.endDate
          if (!matchesBackendRange) await fetchPanelsForOverview(overviewData)
        } else {
          setFetchErrorMsg(
            overviewResult.reason instanceof Error
              ? overviewResult.reason.message
              : 'Gagal memuat ringkasan Business Intelligence',
          )
          settleFunnel(funnelResult)
          settleSawImpact(sawResult)
        }
      } else {
        // Periode "Semua Waktu": rentangnya ditentukan backend, funnel & SAW
        // menyusul secara paralel setelah ringkasan tersedia.
        try {
          const overviewData = await fetchBiOverview(overviewParams)
          if (cancelled) return
          setOverview(overviewData)
          setFetchErrorMsg(null)
          await fetchPanelsForOverview(overviewData)
        } catch (err: unknown) {
          if (cancelled) return
          setFetchErrorMsg(
            err instanceof Error
              ? err.message
              : 'Gagal memuat ringkasan Business Intelligence',
          )
        }
      }
    }

    void runFetch().finally(() => {
      if (!cancelled) setLoadedOverviewKey(overviewRequestKey)
    })

    return () => {
      cancelled = true
    }
  }, [activeTab, period, customStart, customEnd, customRangeError, overviewRequestKey])


  useEffect(() => {
    if (activeTab !== 'overview' || !overview) return
    let cancelled = false

    fetchBiOlapCube({
      groupBy,
      granularity,
      startDate: overview.period.startDate,
      endDate: overview.period.endDate,
      categoryId: categoryId || undefined,
      paymentMethod: paymentMethod || undefined,
      rfmSegment: rfmFilter || undefined,
      isTopSaw: sawFilter === 'TOP_SAW' ? true : sawFilter === 'REGULAR' ? false : undefined,
      sortBy: groupBy === 'date' ? 'label' : metric,
      sortOrder: 'desc',
      limit: 100,
    })
      .then((res) => {
        if (!cancelled) {
          setCube(res)
          setFetchErrorMsg(null)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Gagal memuat data perbandingan'
          setFetchErrorMsg(message)
        }
      })
      .finally(() => {
        if (!cancelled) setLoadedCubeKey(cubeRequestKey)
      })

    return () => {
      cancelled = true
    }
  }, [
    activeTab,
    overview,
    groupBy,
    granularity,
    metric,
    categoryId,
    paymentMethod,
    rfmFilter,
    sawFilter,
    cubeRequestKey,
  ])

  useEffect(() => {
    if (activeTab !== 'insights') return
    let cancelled = false

    Promise.all([
      fetchBiForecast({ horizonDays, lookbackDays: 60 }),
      fetchBiCustomerRfm({ segment: selectedRfmSegment, limit: rfmLimit }),
    ])
      .then(([fc, rfm]) => {
        if (!cancelled) {
          setForecastData(fc)
          setRfmData(rfm)
          setFetchErrorMsg(null)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : 'Gagal memuat perkiraan penjualan dan kelompok pelanggan'
          setFetchErrorMsg(message)
        }
      })
      .finally(() => {
        if (!cancelled) setLoadedInsightsKey(insightsRequestKey)
      })

    return () => {
      cancelled = true
    }
  }, [activeTab, horizonDays, selectedRfmSegment, rfmLimit, insightsRequestKey])

  const handleRunEtl = async (runType: 'FULL' | 'INCREMENTAL' = 'FULL') => {
    setIsRunningEtl(true)
    setFetchErrorMsg(null)
    try {
      const result = await runDataWarehouseEtl(runType)
      pushToast(
        'success',
        `Pembaruan data laporan selesai dalam ${(result.durationMs / 1000).toFixed(1)} detik. Sebanyak ${result.rowsLoaded} catatan diperbarui.`,
      )
      recordAdminActivity({
        section: 'laporan',
        moduleLabel: 'Pusat Data Laporan',
        title: 'Memperbarui data laporan penjualan',
        description: `${result.rowsLoaded} catatan berhasil diperbarui dalam ${(result.durationMs / 1000).toFixed(1)} detik.`,
        targetPath: '/admin/bi/warehouse',
      })
      setRefreshTick((prev) => prev + 1)
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gagal menyinkronkan Data Warehouse'
      setFetchErrorMsg(message)
      pushToast('error', message)
    } finally {
      setIsRunningEtl(false)
    }
  }

  const handleExport = async (format: 'csv' | 'json') => {
    setIsExporting(true)
    try {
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
      pushToast('success', `Laporan ${filename} berhasil diunduh.`)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal mengunduh laporan'
      pushToast('error', message)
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
      <Toast toasts={toasts} onDismiss={dismissToast} />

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
              onClick={() => setRefreshTick((prev) => prev + 1)}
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
          onRunEtl={() => void handleRunEtl('FULL')}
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
            Penjualan
          </button>
          <button
            type="button"
            className={`nb-btn bi-nav-tab ${activeTab === 'insights' ? 'is-active' : ''}`}
            aria-current={activeTab === 'insights' ? 'page' : undefined}
            onClick={() => handleNavigateTab('insights')}
          >
            Proyeksi
          </button>
          <button
            type="button"
            className={`nb-btn bi-nav-tab ${activeTab === 'warehouse' ? 'is-active' : ''}`}
            aria-current={activeTab === 'warehouse' ? 'page' : undefined}
            onClick={() => handleNavigateTab('warehouse')}
          >
            Pusat Data Laporan
          </button>
        </nav>

        {activeTab === 'overview' && (
          <div className="bi-pill-group" role="tablist" aria-label="Pilih periode waktu">
            {PERIOD_PILLS.map((pill) => (
              <button
                key={pill.key}
                type="button"
                role="tab"
                aria-selected={period === pill.key}
                className={`bi-pill-btn ${period === pill.key ? 'is-active' : ''}`}
                onClick={() => setPeriod(pill.key)}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Pilihan Tanggal Kustom (Hanya muncul saat admin memilih "Pilih Tanggal") */}
      {activeTab === 'overview' && period === 'CUSTOM' && (
        <div className="bi-filter-bar">
          <div className="bi-custom-dates">
            <label htmlFor="bi-start-date">Dari tanggal</label>
            <input
              id="bi-start-date"
              type="date"
              className="bi-input font-mono-nb"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
            />
            <label htmlFor="bi-end-date">sampai</label>
            <input
              id="bi-end-date"
              type="date"
              className="bi-input font-mono-nb"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
            />
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="bi-notice-box is-error" role="alert">
          <span>Gagal memuat data: {errorMsg}</span>
          <button
            type="button"
            className="nb-btn bi-btn is-compact"
            onClick={() => setRefreshTick((prev) => prev + 1)}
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
          onRunEtl={(mode) => void handleRunEtl(mode)}
          onRefresh={() => setRefreshTick((prev) => prev + 1)}
        />
      )}
    </div>
  )
}
