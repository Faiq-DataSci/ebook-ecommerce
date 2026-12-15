export function DashboardWelcomeBanner() {
  return (
    <section className="welcome-banner" aria-label="Ikhtisar Utama Dashboard">
      <div className="welcome-top-stripe" aria-hidden="true">
        <div style={{ backgroundColor: '#FFD23F' }} />
        <div style={{ backgroundColor: '#74B9FF' }} />
        <div style={{ backgroundColor: '#88D498' }} />
      </div>

      <div className="welcome-left">
        <div>
          <h1 className="welcome-title">Selamat datang kembali, Faiq!</h1>
          <p className="welcome-subtitle">
            Pantau penjualan e-book, kelola pesanan dan pembayaran, serta atur
            rekomendasi buku dari satu tempat.
          </p>
        </div>
      </div>
    </section>
  )
}
