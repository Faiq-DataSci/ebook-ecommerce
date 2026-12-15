import { fetchDashboardSummary } from '../../features/dashboard/services/dashboard.service'
import { fetchAdminTransactionsData, fetchAdminSalesReport } from '../../features/transactions/services/transactionAdmin.service'
import { fetchWarehouseStatus } from '../../features/business-intelligence/services/bi.service'
import { spkAdminService } from '../../features/spk-recommendations/services/spkAdmin.service'
import { checkSystemHealth } from '../../features/system-management/settings/services/settings.service'
import { formatRupiah } from '../../shared/utils/formatters'
import {
  getRecordedAdminActivities,
  type AdminNotificationSection,
} from './adminActivityBus'

export type AdminNotificationTone = 'alert' | 'ok' | 'info' | 'activity'

export interface LiveAdminNotificationItem {
  id: string
  section: AdminNotificationSection
  badgeLabel: string
  title: string
  description: string
  meta: string
  targetPath: string
  tone: AdminNotificationTone
  needsAttention: boolean
  isActivity?: boolean
  timestampLabel: string
}

export interface LiveAdminNotificationsResult {
  items: LiveAdminNotificationItem[]
  attentionCount: number
  fetchedAt: string
  hasLiveData: boolean
  errorMessage: string | null
}

function formatTimeShort(iso?: string | null): string {
  if (!iso) return 'Baru diperbarui'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Baru diperbarui'
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }) + ' WIB'
}

export async function fetchLiveAdminNotifications(
  accessToken?: string,
): Promise<LiveAdminNotificationsResult> {
  const nowIso = new Date().toISOString()
  const nowLabel = formatTimeShort(nowIso)

  const [
    dashboardRes,
    trxRes,
    salesReportRes,
    warehouseRes,
    sawWeightsRes,
    healthRes,
  ] = await Promise.allSettled([
    fetchDashboardSummary(),
    fetchAdminTransactionsData(),
    fetchAdminSalesReport({ groupBy: 'day' }),
    fetchWarehouseStatus(),
    spkAdminService.getActiveSawWeights(accessToken),
    checkSystemHealth(),
  ])

  const items: LiveAdminNotificationItem[] = []
  let liveSourceHits = 0

  // 1. Aktivitas terbaru yang baru saja dilakukan admin pada sesi ini
  const recentActivities = getRecordedAdminActivities()
  for (const act of recentActivities.slice(0, 6)) {
    items.push({
      id: act.id,
      section: act.section,
      badgeLabel: act.moduleLabel,
      title: act.title,
      description: act.description,
      meta: 'Aktivitas admin',
      targetPath: act.targetPath,
      tone: 'activity',
      needsAttention: false,
      isActivity: true,
      timestampLabel: formatTimeShort(act.createdAt),
    })
  }

  // 2. Daftar Pesanan & Cek Pembayaran (langsung dari data pesanan dan pembayaran)
  if (trxRes.status === 'fulfilled') {
    liveSourceHits += 1
    const { orders, payments } = trxRes.value
    const pendingOrders = orders.filter((o) => o.status === 'PENDING').length
    const paidOrders = orders.filter((o) => o.status === 'PAID').length

    items.push({
      id: 'live-orders-summary',
      section: 'pesanan',
      badgeLabel: 'Daftar Pesanan',
      title:
        pendingOrders > 0
          ? `${orders.length} Pesanan · ${pendingOrders} Menunggu Bayar`
          : `${orders.length} Pesanan · Semua Terproses`,
      description:
        pendingOrders > 0
          ? `${paidOrders} pesanan sudah lunas dan ${pendingOrders} pesanan masih menunggu pembayaran pelanggan.`
          : orders.length > 0
            ? `${paidOrders} pesanan sudah lunas. Tidak ada pesanan yang menunggu pembayaran.`
            : 'Belum ada pesanan masuk saat ini.',
      meta: 'Klik untuk buka Daftar Pesanan',
      targetPath: '/admin/transaksi/pesanan',
      tone: pendingOrders > 0 ? 'alert' : 'ok',
      needsAttention: pendingOrders > 0,
      timestampLabel: nowLabel,
    })

    const pendingPayments = payments.filter((p) => p.status === 'PENDING').length
    const verifiedPayments = payments.filter((p) => p.status === 'VERIFIED').length

    items.push({
      id: 'live-payments-summary',
      section: 'pesanan',
      badgeLabel: 'Cek Pembayaran',
      title:
        pendingPayments > 0
          ? `${payments.length} Catatan Bayar · ${pendingPayments} Menunggu`
          : `${payments.length} Catatan Bayar · Semua Sah`,
      description:
        pendingPayments > 0
          ? `${verifiedPayments} pembayaran sudah sah, ${pendingPayments} menunggu konfirmasi pembayaran.`
          : payments.length > 0
            ? `Sebanyak ${verifiedPayments} catatan pembayaran telah terkonfirmasi sah.`
            : 'Belum ada catatan pembayaran yang masuk.',
      meta: 'Klik untuk buka Cek Pembayaran',
      targetPath: '/admin/transaksi/verifikasi',
      tone: pendingPayments > 0 ? 'alert' : 'ok',
      needsAttention: pendingPayments > 0,
      timestampLabel: nowLabel,
    })
  } else if (dashboardRes.status === 'fulfilled' && dashboardRes.value?.ordersCount) {
    liveSourceHits += 1
    const oc = dashboardRes.value.ordersCount
    const pendingCount = oc.PENDING ?? 0
    const paidCount = oc.PAID ?? 0
    const totalCount = oc.total ?? 0
    items.push({
      id: 'live-orders-dashboard-fallback',
      section: 'pesanan',
      badgeLabel: 'Daftar Pesanan',
      title:
        pendingCount > 0
          ? `${totalCount} Pesanan · ${pendingCount} Menunggu Bayar`
          : `${totalCount} Pesanan · Semua Terproses`,
      description: `${paidCount} pesanan lunas dan ${pendingCount} menunggu pembayaran.`,
      meta: 'Klik untuk buka Daftar Pesanan',
      targetPath: '/admin/transaksi/pesanan',
      tone: pendingCount > 0 ? 'alert' : 'ok',
      needsAttention: pendingCount > 0,
      timestampLabel: nowLabel,
    })
  }

  // 3. Laporan Omzet & Pencairan Kas
  if (salesReportRes.status === 'fulfilled' && salesReportRes.value?.summary) {
    liveSourceHits += 1
    const totalRevenue = salesReportRes.value.summary.totalRevenue ?? 0
    const trxCount = salesReportRes.value.summary.totalTransactions ?? 0
    const mdrFee = Math.round(totalRevenue * 0.007)
    const netPayout = Math.max(0, totalRevenue - mdrFee)

    items.push({
      id: 'live-finance-omzet',
      section: 'keuangan',
      badgeLabel: 'Laporan Omzet',
      title: `Omzet ${formatRupiah(totalRevenue)} (${trxCount} Transaksi)`,
      description: `Pendapatan bersih setelah perkiraan biaya layanan QRIS sebesar ${formatRupiah(netPayout)}.`,
      meta: 'Klik untuk buka Laporan Omzet',
      targetPath: '/admin/keuangan/laporan',
      tone: 'info',
      needsAttention: false,
      timestampLabel: nowLabel,
    })

    items.push({
      id: 'live-finance-payout',
      section: 'keuangan',
      badgeLabel: 'Pencairan Kas',
      title:
        trxCount > 0
          ? `Perkiraan Dana Cair ${formatRupiah(netPayout)}`
          : 'Belum Ada Dana Pencairan',
      description:
        trxCount > 0
          ? `Tersinkron dari ${trxCount} pesanan lunas ke rekening pencairan toko.`
          : 'Dana pencairan akan muncul setelah ada pesanan yang dibayar lunas.',
      meta: 'Klik untuk buka Pencairan Kas',
      targetPath: '/admin/keuangan/settlement',
      tone: 'info',
      needsAttention: false,
      timestampLabel: nowLabel,
    })
  }

  // 4. Katalog & Pelanggan dari ringkasan dashboard nyata
  if (dashboardRes.status === 'fulfilled' && dashboardRes.value) {
    liveSourceHits += 1
    const dash = dashboardRes.value

    items.push({
      id: 'live-catalog-summary',
      section: 'katalog',
      badgeLabel: 'Katalog',
      title: `${dash.activeEbooksCount} E-Book Aktif di Toko`,
      description:
        dash.activeEbooksCount > 0
          ? 'Daftar buku aktif sudah tampil di toko dan siap dibeli pelanggan.'
          : 'Belum ada e-book aktif. Tambahkan atau aktifkan e-book di menu Katalog.',
      meta: 'Klik untuk buka Daftar E-Book',
      targetPath: '/admin/katalog/ebook',
      tone: dash.activeEbooksCount === 0 ? 'alert' : 'ok',
      needsAttention: dash.activeEbooksCount === 0,
      timestampLabel: formatTimeShort(dash.lastSyncAt ?? nowIso),
    })

    items.push({
      id: 'live-customers-summary',
      section: 'sistem',
      badgeLabel: 'Pelanggan',
      title: `${dash.activeCustomersCount} Pelanggan Aktif`,
      description: 'Jumlah akun pelanggan yang sedang aktif dan dapat berbelanja di toko.',
      meta: 'Klik untuk buka Pelanggan',
      targetPath: '/admin/sistem/pelanggan',
      tone: 'info',
      needsAttention: false,
      timestampLabel: formatTimeShort(dash.lastSyncAt ?? nowIso),
    })
  }

  // 5. Business Intelligence / Pusat Data Laporan
  if (warehouseRes.status === 'fulfilled' && warehouseRes.value?.oltpParity) {
    liveSourceHits += 1
    const dw = warehouseRes.value
    const pendingItems = dw.oltpParity.pendingSyncItems ?? 0
    const isInSync = Boolean(dw.oltpParity.isInSync)
    const factSalesCount = dw.tables?.factSales ?? 0

    items.push({
      id: 'live-bi-warehouse',
      section: 'laporan',
      badgeLabel: 'Pusat Data Laporan',
      title: isInSync
        ? 'Data Laporan Sudah Terbaru'
        : `${pendingItems} Penjualan Baru Belum Masuk Laporan`,
      description: isInSync
        ? `${factSalesCount.toLocaleString('id-ID')} buku terjual sudah tercatat rapi di pusat data laporan.`
        : 'Perbarui data laporan agar grafik penjualan dan proyeksi menampilkan angka terbaru.',
      meta: 'Klik untuk buka Pusat Data Laporan',
      targetPath: '/admin/bi/warehouse',
      tone: isInSync ? 'ok' : 'alert',
      needsAttention: !isInSync,
      timestampLabel: formatTimeShort(dw.lastSuccessfulRun?.finishedAt ?? nowIso),
    })
  }

  // 6. Rekomendasi (Atur Penilaian & Hasil Peringkat)
  if (sawWeightsRes.status === 'fulfilled' && !sawWeightsRes.value.isSimulation) {
    liveSourceHits += 1
    const activeCriteria = sawWeightsRes.value.criteria.filter((c) => c.isActive)
    const totalWeight = activeCriteria.reduce((sum, c) => sum + c.weight, 0)
    const isValid = activeCriteria.length > 0 && Math.abs(totalWeight - 1) <= 1e-4

    items.push({
      id: 'live-saw-criteria',
      section: 'rekomendasi',
      badgeLabel: 'Atur Penilaian',
      title: `${activeCriteria.length} Kriteria Aktif · Bobot ${Math.round(totalWeight * 100)}%`,
      description: isValid
        ? 'Pengaturan bobot penilaian sudah pas 100% dan dipakai untuk menyusun rekomendasi.'
        : 'Total bobot kriteria belum pas 100%. Sesuaikan bobot agar peringkat tetap akurat.',
      meta: 'Klik untuk buka Atur Penilaian',
      targetPath: '/admin/spk/kriteria',
      tone: isValid ? 'ok' : 'alert',
      needsAttention: !isValid,
      timestampLabel: formatTimeShort(sawWeightsRes.value.updatedAt),
    })

    // Cek peringkat nyata jika tersedia
    try {
      const matrix = await spkAdminService.getLiveMatrixAuditData(
        sawWeightsRes.value.criteria,
        accessToken,
      )
      if (matrix.dataSource === 'BACKEND_LIVE' && matrix.candidates.length > 0) {
        const top = matrix.candidates[0]
        items.push({
          id: 'live-saw-ranking',
          section: 'rekomendasi',
          badgeLabel: 'Hasil Peringkat',
          title: `Peringkat #1: ${top.title}`,
          description: `Skor tertinggi ${top.displayScore} dari ${matrix.totalAlternatives} e-book yang dinilai otomatis.`,
          meta: 'Klik untuk buka Hasil Peringkat',
          targetPath: '/admin/spk/matriks',
          tone: 'info',
          needsAttention: false,
          timestampLabel: matrix.calculatedAt,
        })
      }
    } catch {
      // Abaikan jika perhitungan peringkat gagal dimuat
    }
  }

  // 7. Pengaturan & Status Layanan
  if (healthRes.status === 'fulfilled') {
    const health = healthRes.value
    if (health.backendReachable) liveSourceHits += 1
    const healthy = health.backendReachable && health.adminAuthorized

    items.push({
      id: 'live-settings-health',
      section: 'sistem',
      badgeLabel: 'Pengaturan',
      title: healthy
        ? 'Layanan Toko Aktif & Normal'
        : !health.backendReachable
          ? 'Koneksi Server Terputus'
          : 'Perlu Cek Akses Admin',
      description: healthy
        ? 'Koneksi server dan sesi akun admin dalam keadaan aktif.'
        : !health.backendReachable
          ? 'Server belum merespons. Periksa layanan di halaman Pengaturan.'
          : 'Sesi admin perlu diperiksa kembali di halaman Pengaturan.',
      meta: 'Klik untuk buka Pengaturan',
      targetPath: '/admin/sistem/pengaturan',
      tone: healthy ? 'ok' : 'alert',
      needsAttention: !healthy,
      timestampLabel: formatTimeShort(health.checkedAt),
    })
  }

  // Urutkan: aktivitas terbaru & yang perlu perhatian tampil paling atas
  const sortedItems = [...items].sort((a, b) => {
    if (a.isActivity && !b.isActivity) return -1
    if (!a.isActivity && b.isActivity) return 1
    if (a.needsAttention && !b.needsAttention) return -1
    if (!a.needsAttention && b.needsAttention) return 1
    return 0
  })

  const attentionCount = sortedItems.filter((item) => item.needsAttention).length

  return {
    items: sortedItems,
    attentionCount,
    fetchedAt: nowIso,
    hasLiveData: liveSourceHits > 0,
    errorMessage:
      liveSourceHits === 0
        ? 'Belum dapat terhubung ke server untuk memuat ringkasan notifikasi terbaru.'
        : null,
  }
}
