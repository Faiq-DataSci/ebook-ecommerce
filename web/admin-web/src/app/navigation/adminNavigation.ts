import type {
  SidebarNavGroup,
  SidebarSubmenuItem,
  ResolvedRouteMeta,
} from '../../shared/types/navigation'

export const ADMIN_NAVIGATION_GROUPS: SidebarNavGroup[] = [
  {
    id: 'group-utama',
    heading: 'Utama',
    entries: [
      {
        type: 'single',
        id: 'dashboard',
        label: 'Dashboard',
        path: '/admin/dashboard',
        icon: 'grid_view',
        breadcrumb: 'DASHBOARD',
        implemented: true,
      },
    ],
  },
  {
    id: 'group-operasional',
    heading: 'Operasional Toko',
    entries: [
      {
        type: 'dropdown',
        id: 'submenu-katalog',
        label: 'Katalog',
        icon: 'menu_book',
        hoverVariant: 'hover-amber',
        children: [
          {
            id: 'koleksi-ebook',
            label: 'Daftar E-Book',
            path: '/admin/katalog/ebook',
            breadcrumb: 'DAFTAR E-BOOK',
            implemented: true,
          },
          {
            id: 'kategori-tag',
            label: 'Kategori',
            path: '/admin/katalog/kategori',
            breadcrumb: 'KATEGORI',
            implemented: true,
          },
          {
            id: 'penulis-penerbit',
            label: 'Penulis',
            path: '/admin/katalog/penulis',
            breadcrumb: 'PENULIS',
            implemented: true,
          },
        ],
      },
      {
        type: 'dropdown',
        id: 'submenu-transaksi',
        label: 'Pesanan',
        icon: 'receipt_long',
        hoverVariant: 'hover-sky',
        children: [
          {
            id: 'semua-pesanan',
            label: 'Daftar Pesanan',
            path: '/admin/transaksi/pesanan',
            breadcrumb: 'DAFTAR PESANAN',
            implemented: true,
          },
          {
            id: 'verifikasi-bayar',
            label: 'Cek Pembayaran',
            path: '/admin/transaksi/verifikasi',
            breadcrumb: 'CEK PEMBAYARAN',
            implemented: true,
          },
        ],
      },
    ],
  },
  {
    id: 'group-keuangan-analitik',
    heading: 'Keuangan & Analitik',
    entries: [
      {
        type: 'dropdown',
        id: 'submenu-keuangan',
        label: 'Keuangan',
        icon: 'payments',
        hoverVariant: 'hover-amber',
        children: [
          {
            id: 'laporan-omzet',
            label: 'Laporan Omzet',
            path: '/admin/keuangan/laporan',
            breadcrumb: 'LAPORAN OMZET',
            implemented: true,
          },
          {
            id: 'settlement-kas',
            label: 'Pencairan Kas',
            path: '/admin/keuangan/settlement',
            breadcrumb: 'PENCAIRAN KAS',
            implemented: true,
          },
        ],
      },
      {
        type: 'dropdown',
        id: 'submenu-bi',
        label: 'Business Intelligence',
        icon: 'analytics',
        hoverVariant: 'hover-sky',
        children: [
          {
            id: 'bi-overview-olap',
            label: 'Ringkasan Penjualan',
            path: '/admin/bi/overview',
            breadcrumb: 'RINGKASAN PENJUALAN',
            implemented: true,
          },
          {
            id: 'bi-rfm-forecast',
            label: 'Pelanggan & Proyeksi',
            path: '/admin/bi/insights',
            breadcrumb: 'PELANGGAN & PROYEKSI',
            implemented: true,
          },
          {
            id: 'bi-warehouse-etl',
            label: 'Kualitas Data',
            path: '/admin/bi/warehouse',
            breadcrumb: 'KUALITAS DATA',
            implemented: true,
          },
        ],
      },
    ],
  },
  {
    id: 'group-rekomendasi-sistem',
    heading: 'Rekomendasi & Sistem',
    entries: [
      {
        type: 'dropdown',
        id: 'submenu-spk',
        label: 'Rekomendasi',
        icon: 'stars',
        hoverVariant: 'hover-purple',
        children: [
          {
            id: 'kriteria-bobot',
            label: 'Atur Penilaian',
            path: '/admin/spk/kriteria',
            breadcrumb: 'ATUR PENILAIAN',
            implemented: true,
          },
          {
            id: 'matriks-saw',
            label: 'Hasil Peringkat',
            path: '/admin/spk/matriks',
            breadcrumb: 'HASIL PERINGKAT',
            implemented: true,
          },
        ],
      },
      {
        type: 'dropdown',
        id: 'submenu-sistem',
        label: 'Sistem',
        icon: 'tune',
        hoverVariant: 'hover-emerald',
        children: [
          {
            id: 'pelanggan-user',
            label: 'Pelanggan',
            path: '/admin/sistem/pelanggan',
            breadcrumb: 'PELANGGAN',
            implemented: true,
          },
          {
            id: 'pengaturan',
            label: 'Pengaturan',
            path: '/admin/sistem/pengaturan',
            breadcrumb: 'PENGATURAN',
            implemented: true,
          },
        ],
      },
    ],
  },
]

export type { ResolvedRouteMeta }

export function resolveRouteMeta(pathname: string): ResolvedRouteMeta {
  const normalized =
    pathname === '/' || pathname === '/admin'
      ? '/admin/dashboard'
      : pathname === '/admin/transaksi/laporan'
      ? '/admin/keuangan/laporan'
      : pathname === '/admin/analitik' || pathname === '/admin/bi'
      ? '/admin/bi/overview'
      : pathname

  for (const group of ADMIN_NAVIGATION_GROUPS) {
    for (const entry of group.entries) {
      if (entry.type === 'single' && entry.path === normalized) {
        return {
          id: entry.id,
          label: entry.label,
          path: entry.path,
          breadcrumb: entry.breadcrumb,
          implemented: entry.implemented,
        }
      }
      if (entry.type === 'dropdown') {
        const match: SidebarSubmenuItem | undefined = entry.children.find(
          (child) => child.path === normalized,
        )
        if (match) {
          return {
            id: match.id,
            label: match.label,
            path: match.path,
            breadcrumb: match.breadcrumb,
            parentDropdownId: entry.id,
            parentLabel: entry.label,
            parentPath: entry.children[0]?.path,
            implemented: match.implemented,
          }
        }
      }
    }
  }

  return {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/admin/dashboard',
    breadcrumb: 'DASHBOARD',
    implemented: true,
  }
}
