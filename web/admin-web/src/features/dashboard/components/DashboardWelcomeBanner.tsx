import { useAuth } from '../../../features/authentication/hooks/useAuth'

function stripSimulationMarker(rawName?: string): string {
  if (!rawName) return ''
  return rawName.replace(/^DATA SIMULASI\s*[-—:]*\s*/i, '').trim()
}

function fallbackDisplayName(email?: string): string {
  const localPart = email?.split('@')[0]?.trim()
  if (!localPart) return 'Admin'
  return localPart
    .split(/[._\-+]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function DashboardWelcomeBanner() {
  const { user } = useAuth()
  const displayName =
    stripSimulationMarker(user?.fullName) || fallbackDisplayName(user?.email)

  return (
    <section className="welcome-banner" aria-label="Ikhtisar Utama Dashboard">
      <div className="welcome-top-stripe" aria-hidden="true">
        <div style={{ backgroundColor: '#FFD23F' }} />
        <div style={{ backgroundColor: '#74B9FF' }} />
        <div style={{ backgroundColor: '#88D498' }} />
      </div>

      <div className="welcome-left">
        <div>
          <h1 className="welcome-title">
            Selamat datang kembali, {displayName}
            {user?.isSimulation ? ' (Pratinjau Simulasi)' : ''}!
          </h1>
          <p className="welcome-subtitle">
            {user?.email
              ? `Sesi aktif untuk akun ${user.email}. Pantau penjualan e-book, kelola pesanan dan pembayaran, serta atur rekomendasi buku dari satu tempat.`
              : 'Pantau penjualan e-book, kelola pesanan dan pembayaran, serta atur rekomendasi buku dari satu tempat.'}
          </p>
        </div>
      </div>
    </section>
  )
}
