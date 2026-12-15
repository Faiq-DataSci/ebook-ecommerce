export const ADMIN_ROUTE_PATHS = {
  login: '/admin/login',
  dashboard: '/admin/dashboard',
  ebookList: '/admin/katalog/ebook',
  ebookCreate: '/admin/katalog/tambah',
  categories: '/admin/katalog/kategori',
  authors: '/admin/katalog/penulis',
  orders: '/admin/transaksi/pesanan',
  paymentVerification: '/admin/transaksi/verifikasi',
  financeReport: '/admin/keuangan/laporan',
  financeSettlement: '/admin/keuangan/settlement',
  biOverview: '/admin/bi/overview',
  biInsights: '/admin/bi/insights',
  biWarehouse: '/admin/bi/warehouse',
  spkCriteria: '/admin/spk/kriteria',
  spkMatrix: '/admin/spk/matriks',
  customers: '/admin/sistem/pelanggan',
  settings: '/admin/sistem/pengaturan',
} as const

export const ADMIN_ROUTE_ALIASES = {
  root: '/',
  rootLogin: '/login',
  adminRoot: '/admin',
  legacyAnalytics: '/admin/analitik',
  legacyBi: '/admin/bi',
  legacyFinanceReport: '/admin/transaksi/laporan',
} as const
