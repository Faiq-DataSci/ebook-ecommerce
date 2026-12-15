interface DashboardQuickShortcutsProps {
  onNavigate: (path: string) => void
  activeEbooksCount?: number
  activeCustomersCount?: number
}

export function DashboardQuickShortcuts({
  onNavigate,
  activeEbooksCount = 0,
  activeCustomersCount = 0,
}: DashboardQuickShortcutsProps) {
  const shortcuts = [
    {
      id: 'qa-ebooks',
      label: 'Daftar E-Book',
      description: `${activeEbooksCount} buku aktif · atur harga & file PDF`,
      targetPath: '/admin/katalog/ebook',
    },
    {
      id: 'qa-webhook',
      label: 'Cek Pembayaran',
      description: 'Pantau pembayaran masuk & izin baca buku',
      targetPath: '/admin/transaksi/verifikasi',
    },
    {
      id: 'qa-finance',
      label: 'Keuangan',
      description: 'Laporan omzet, biaya layanan, & pencairan dana',
      targetPath: '/admin/keuangan/laporan',
    },
    {
      id: 'qa-saw',
      label: 'Rekomendasi',
      description: 'Atur bobot penilaian & lihat peringkat buku',
      targetPath: '/admin/spk/matriks',
    },
    {
      id: 'qa-categories',
      label: 'Kategori & Penulis',
      description: 'Kelola kategori buku dan daftar penulis',
      targetPath: '/admin/katalog/kategori',
    },
    {
      id: 'qa-customers',
      label: 'Pelanggan',
      description: `${activeCustomersCount} akun aktif · pantau status pelanggan`,
      targetPath: '/admin/sistem/pelanggan',
    },
  ]

  return (
    <div className="quick-actions-card" role="region" aria-label="Pintasan Cepat Admin">
      <div className="widget-header">
        <div className="widget-title-row">
          <h2 className="widget-heading">Pintasan Cepat Admin</h2>
        </div>
      </div>

      <div className="quick-shortcuts-grid">
        {shortcuts.map((action) => (
          <button
            key={action.id}
            type="button"
            className="quick-shortcut-card nb-btn"
            onClick={() => onNavigate(action.targetPath)}
            title={`Buka modul ${action.label}`}
          >
            <div className="quick-shortcut-top">
              <span className="quick-shortcut-title">{action.label}</span>
            </div>

            <div className="quick-shortcut-body">
              <span className="quick-shortcut-text">{action.description}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
