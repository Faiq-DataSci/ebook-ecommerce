import { fetchAdminAuthors } from '../../features/authors-publishers/services/author.service'
import { fetchAdminCategories } from '../../features/categories/services/category.service'
import { fetchAdminEbooks } from '../../features/ebooks/services/catalog.service'
import { fetchAdminCustomers } from '../../features/system-management/customers/services/customers.service'
import { fetchAdminTransactionsData } from '../../features/transactions/services/transactionAdmin.service'

export type GlobalSearchGroup =
  | 'menu'
  | 'ebook'
  | 'pesanan'
  | 'kategori'
  | 'penulis'
  | 'pelanggan'

export interface GlobalSearchResultItem {
  id: string
  group: GlobalSearchGroup
  groupLabel: string
  title: string
  subtitle: string
  badge?: string
  targetPath: string
  applySearchQuery?: string
}

export interface GlobalSearchResponse {
  results: GlobalSearchResultItem[]
  backendUnavailable: boolean
}

interface NavShortcutEntry {
  id: string
  title: string
  subtitle: string
  targetPath: string
  keywords: string[]
  badge?: string
}

const ADMIN_MENU_SHORTCUTS: NavShortcutEntry[] = [
  {
    id: 'nav-dashboard',
    title: 'Dashboard',
    subtitle: 'Ringkasan utama penjualan, pesanan terbaru, dan buku terlaris',
    targetPath: '/admin/dashboard',
    keywords: ['dashboard', 'beranda', 'utama', 'ringkasan'],
  },
  {
    id: 'nav-ebook-add',
    title: 'Tambah E-Book Baru',
    subtitle: 'Buka formulir untuk menambahkan e-book baru ke katalog',
    targetPath: '/admin/katalog/tambah',
    keywords: ['tambah', 'buat', 'unggah', 'upload', 'ebook', 'e-book', 'buku', 'pdf'],
    badge: 'Aksi Cepat',
  },
  {
    id: 'nav-ebook-list',
    title: 'Daftar E-Book',
    subtitle: 'Kelola daftar e-book, harga jual, sampul, dan file PDF',
    targetPath: '/admin/katalog/ebook',
    keywords: ['katalog', 'ebook', 'e-book', 'buku', 'produk', 'harga', 'pdf'],
  },
  {
    id: 'nav-categories',
    title: 'Kategori',
    subtitle: 'Atur pengelompokan topik e-book di toko',
    targetPath: '/admin/katalog/kategori',
    keywords: ['kategori', 'topik', 'genre', 'katalog'],
  },
  {
    id: 'nav-authors',
    title: 'Penulis',
    subtitle: 'Kelola daftar profil penulis e-book',
    targetPath: '/admin/katalog/penulis',
    keywords: ['penulis', 'pengarang', 'author', 'katalog'],
  },
  {
    id: 'nav-orders',
    title: 'Daftar Pesanan',
    subtitle: 'Pantau pesanan masuk, status bayar, dan izin baca pelanggan',
    targetPath: '/admin/transaksi/pesanan',
    keywords: ['pesanan', 'order', 'transaksi', 'lunas', 'menunggu', 'izin baca'],
  },
  {
    id: 'nav-payments',
    title: 'Cek Pembayaran',
    subtitle: 'Periksa catatan pembayaran masuk dan uji coba pembayaran',
    targetPath: '/admin/transaksi/verifikasi',
    keywords: ['cek pembayaran', 'pembayaran', 'bayar', 'qris', 'xendit', 'verifikasi', 'uji coba'],
  },
  {
    id: 'nav-omzet',
    title: 'Laporan Omzet',
    subtitle: 'Lihat total penjualan, biaya layanan, dan pendapatan bersih',
    targetPath: '/admin/keuangan/laporan',
    keywords: ['keuangan', 'omzet', 'pendapatan', 'laporan', 'penjualan'],
  },
  {
    id: 'nav-payout',
    title: 'Pencairan Kas',
    subtitle: 'Riwayat pencairan dana dan rekening tujuan toko',
    targetPath: '/admin/keuangan/settlement',
    keywords: ['pencairan', 'kas', 'rekening', 'transfer', 'keuangan', 'cair'],
  },
  {
    id: 'nav-bi-sales',
    title: 'Business Intelligence: Ringkasan Penjualan',
    subtitle: 'Perbandingan penjualan per kategori, buku, dan tren waktu',
    targetPath: '/admin/bi/overview',
    keywords: ['bi', 'business intelligence', 'penjualan', 'analitik', 'grafik', 'ringkasan penjualan'],
  },
  {
    id: 'nav-bi-forecast',
    title: 'Business Intelligence: Pelanggan & Proyeksi',
    subtitle: 'Perkiraan penjualan ke depan dan kelompok pelanggan',
    targetPath: '/admin/bi/insights',
    keywords: ['proyeksi', 'perkiraan', 'rfm', 'kelompok pelanggan', 'prediksi', 'pelanggan'],
  },
  {
    id: 'nav-bi-warehouse',
    title: 'Kualitas Data',
    subtitle: 'Kelola dan sinkronkan data laporan penjualan toko',
    targetPath: '/admin/bi/warehouse',
    keywords: ['kualitas data', 'pusat data', 'laporan', 'sinkron', 'perbarui data'],
  },
  {
    id: 'nav-spk-criteria',
    title: 'Atur Penilaian Rekomendasi',
    subtitle: 'Kelola kriteria dan bobot penilaian buku rekomendasi',
    targetPath: '/admin/spk/kriteria',
    keywords: ['rekomendasi', 'penilaian', 'kriteria', 'bobot', 'spk', 'saw'],
  },
  {
    id: 'nav-spk-ranking',
    title: 'Hasil Peringkat Rekomendasi',
    subtitle: 'Lihat urutan buku terbaik beserta rincian perhitungannya',
    targetPath: '/admin/spk/matriks',
    keywords: ['peringkat', 'ranking', 'skor', 'rekomendasi', 'saw', 'hasil'],
  },
  {
    id: 'nav-customers',
    title: 'Pelanggan',
    subtitle: 'Kelola akun pelanggan dan lihat riwayat belanjanya',
    targetPath: '/admin/sistem/pelanggan',
    keywords: ['pelanggan', 'pembeli', 'akun', 'user', 'sistem'],
  },
  {
    id: 'nav-settings',
    title: 'Pengaturan',
    subtitle: 'Kelola profil admin, status layanan, dan keamanan akun',
    targetPath: '/admin/sistem/pengaturan',
    keywords: ['pengaturan', 'profil', 'kata sandi', 'password', 'keamanan', 'sistem'],
  },
]

const QUICK_MENU_IDS = [
  'nav-ebook-add',
  'nav-orders',
  'nav-payments',
  'nav-omzet',
  'nav-spk-criteria',
  'nav-spk-ranking',
  'nav-customers',
  'nav-settings',
]

export function getQuickSearchMenus(): GlobalSearchResultItem[] {
  return QUICK_MENU_IDS.map((id) =>
    ADMIN_MENU_SHORTCUTS.find((item) => item.id === id),
  )
    .filter((item): item is NavShortcutEntry => Boolean(item))
    .map((item) => ({
      id: item.id,
      group: 'menu',
      groupLabel: 'Akses Cepat',
      title: item.title,
      subtitle: item.subtitle,
      badge: item.badge,
      targetPath: item.targetPath,
    }))
}

export function searchMenusOnly(rawQuery: string): GlobalSearchResultItem[] {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return getQuickSearchMenus()

  return ADMIN_MENU_SHORTCUTS.filter(
    (entry) =>
      entry.title.toLowerCase().includes(q) ||
      entry.subtitle.toLowerCase().includes(q) ||
      entry.keywords.some((kw) => kw.includes(q)),
  )
    .slice(0, 5)
    .map((entry) => ({
      id: entry.id,
      group: 'menu',
      groupLabel: 'Menu',
      title: entry.title,
      subtitle: entry.subtitle,
      badge: entry.badge,
      targetPath: entry.targetPath,
    }))
}

function formatOrderStatusShort(status: string): string {
  switch (status) {
    case 'PAID':
      return 'Lunas'
    case 'PENDING':
      return 'Menunggu'
    case 'EXPIRED':
      return 'Kedaluwarsa'
    case 'CANCELLED':
      return 'Dibatalkan'
    case 'FAILED':
      return 'Gagal'
    default:
      return status
  }
}

export async function searchAdminGlobally(
  rawQuery: string,
): Promise<GlobalSearchResponse> {
  const trimmed = rawQuery.trim()
  const menuResults = searchMenusOnly(trimmed)

  if (trimmed.length < 2) {
    return {
      results: menuResults,
      backendUnavailable: false,
    }
  }

  const q = trimmed.toLowerCase()

  const [ebooksRes, trxRes, categoriesRes, authorsRes, customersRes] =
    await Promise.allSettled([
      fetchAdminEbooks({
        search: trimmed,
        categoryId: '',
        status: 'ALL',
        sortBy: 'createdAt',
        sortOrder: 'desc',
        page: 1,
        limit: 5,
      }),
      fetchAdminTransactionsData(),
      fetchAdminCategories(),
      fetchAdminAuthors({ status: 'ALL', limit: 100 }),
      fetchAdminCustomers({
        search: trimmed,
        status: 'ALL',
        role: 'ALL',
        sortBy: 'createdAt',
        sortOrder: 'desc',
        page: 1,
        limit: 5,
      }),
    ])

  const dataResults: GlobalSearchResultItem[] = []
  let liveSourcesSucceeded = 0

  if (ebooksRes.status === 'fulfilled') {
    liveSourcesSucceeded += 1
    for (const book of ebooksRes.value.ebooks.slice(0, 4)) {
      dataResults.push({
        id: `ebook-${book.id}`,
        group: 'ebook',
        groupLabel: 'E-Book',
        title: book.title,
        subtitle: `${book.author} · ${book.categoryName} · ${book.price}`,
        badge: book.isActive ? 'Aktif' : 'Arsip',
        targetPath: '/admin/katalog/ebook',
        applySearchQuery: book.title,
      })
    }
  }

  if (trxRes.status === 'fulfilled') {
    liveSourcesSucceeded += 1
    const matchedOrders = trxRes.value.orders
      .filter(
        (order) =>
          order.orderNumber.toLowerCase().includes(q) ||
          order.customerName.toLowerCase().includes(q) ||
          order.customerEmail.toLowerCase().includes(q) ||
          order.items.some((item) => item.title.toLowerCase().includes(q)),
      )
      .slice(0, 4)

    for (const order of matchedOrders) {
      dataResults.push({
        id: `order-${order.id}`,
        group: 'pesanan',
        groupLabel: 'Pesanan',
        title: `${order.orderNumber} (${order.customerName})`,
        subtitle: `${order.totalAmountFormatted} · ${order.items[0]?.title ?? 'Pesanan e-book'}`,
        badge: formatOrderStatusShort(order.status),
        targetPath: '/admin/transaksi/pesanan',
        applySearchQuery: order.orderNumber,
      })
    }
  }

  if (categoriesRes.status === 'fulfilled') {
    liveSourcesSucceeded += 1
    const matchedCats = categoriesRes.value
      .filter(
        (cat) =>
          cat.name.toLowerCase().includes(q) ||
          Boolean(cat.description?.toLowerCase().includes(q)),
      )
      .slice(0, 3)

    for (const cat of matchedCats) {
      dataResults.push({
        id: `cat-${cat.id}`,
        group: 'kategori',
        groupLabel: 'Kategori',
        title: cat.name,
        subtitle: `${cat.ebookCount} e-book terdaftar`,
        badge: cat.isActive ? 'Aktif' : 'Nonaktif',
        targetPath: '/admin/katalog/kategori',
        applySearchQuery: cat.name,
      })
    }
  }

  if (authorsRes.status === 'fulfilled') {
    liveSourcesSucceeded += 1
    const matchedAuthors = authorsRes.value
      .filter(
        (author) =>
          author.name.toLowerCase().includes(q) ||
          author.affiliation.toLowerCase().includes(q) ||
          Boolean(author.email?.toLowerCase().includes(q)),
      )
      .slice(0, 3)

    for (const author of matchedAuthors) {
      dataResults.push({
        id: `author-${author.id}`,
        group: 'penulis',
        groupLabel: 'Penulis',
        title: author.name,
        subtitle: `${author.affiliation} · ${author.ebookCount} e-book`,
        badge: author.isActive ? 'Aktif' : 'Nonaktif',
        targetPath: '/admin/katalog/penulis',
        applySearchQuery: author.name,
      })
    }
  }

  if (customersRes.status === 'fulfilled' && customersRes.value.source === 'LIVE') {
    liveSourcesSucceeded += 1
    for (const cust of customersRes.value.items.slice(0, 4)) {
      dataResults.push({
        id: `customer-${cust.id}`,
        group: 'pelanggan',
        groupLabel: 'Pelanggan',
        title: cust.fullName,
        subtitle: `${cust.email} · ${cust.ordersCount} pesanan`,
        badge: cust.isActive ? 'Aktif' : 'Nonaktif',
        targetPath: '/admin/sistem/pelanggan',
        applySearchQuery: cust.email,
      })
    }
  }

  return {
    results: [...menuResults, ...dataResults],
    backendUnavailable: liveSourcesSucceeded === 0,
  }
}
