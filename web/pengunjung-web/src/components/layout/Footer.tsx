import { useState } from 'react';
import { Link } from 'react-router-dom';
import { APP_CONFIG } from '../../constants/app.constants';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { SimulationBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

type PolicyModalType = 'privacy' | 'terms' | 'support' | null;

export function Footer() {
  const { showSimulationUi } = useAuth();
  const [activeModal, setActiveModal] = useState<PolicyModalType>(null);

  return (
    <footer className="nb-footer-shell">
      <div className="nb-container nb-footer-grid">
        <div className="nb-footer-col nb-footer-brand-col">
          <div className="nb-footer-brand-row">
            <Link
              to={ROUTES.HOME}
              className="nb-footer-brand-badge"
              aria-label={`${APP_CONFIG.BRAND_NAME}, kembali ke beranda`}
            >
              {APP_CONFIG.BRAND_NAME}
            </Link>
            {showSimulationUi && <SimulationBadge />}
          </div>
          <p className="nb-footer-desc">
            Toko e-book digital resmi (Single-Store B2C) dengan verifikasi
            pembayaran otomatis dan akses baca PDF di Pustaka Saya.
          </p>
          <div className="nb-footer-meta-tags" aria-label="Karakteristik layanan">
            <span className="nb-mono nb-footer-meta-tag">Single-Store B2C</span>
            <span className="nb-mono nb-footer-meta-tag">Format PDF Resmi</span>
          </div>
        </div>

        <nav className="nb-footer-col nb-footer-nav-col" aria-label="Navigasi footer">
          <h2 className="nb-footer-heading">Navigasi</h2>
          <ul className="nb-footer-links">
            <li>
              <Link to={ROUTES.HOME} className="nb-footer-link">
                Beranda
              </Link>
            </li>
            <li>
              <Link to={ROUTES.LIBRARY} className="nb-footer-link">
                Pustaka Saya
              </Link>
            </li>
            <li>
              <Link to={ROUTES.CATALOG} className="nb-footer-link">
                Katalog E-Book
              </Link>
            </li>
            <li>
              <Link to={ROUTES.ORDERS} className="nb-footer-link">
                Riwayat Pesanan
              </Link>
            </li>
            <li>
              <Link to={ROUTES.RECOMMENDATIONS} className="nb-footer-link">
                Rekomendasi
              </Link>
            </li>
            <li>
              <Link to={ROUTES.ACCOUNT} className="nb-footer-link">
                Akun Saya
              </Link>
            </li>
          </ul>
        </nav>

        <div className="nb-footer-col nb-footer-policy-col">
          <h2 className="nb-footer-heading">Informasi &amp; Kebijakan</h2>
          <p className="nb-footer-desc nb-footer-policy-desc">
            {showSimulationUi
              ? 'Rincian kontak resmi belum ditetapkan pada mode simulasi ini.'
              : 'Pantau status pembayaran dan hak akses baca melalui akun pelanggan Anda.'}
          </p>
          <div className="nb-footer-policy-actions">
            <button
              type="button"
              className="nb-footer-policy-btn"
              onClick={() => setActiveModal('support')}
            >
              {showSimulationUi ? 'Info Dukungan' : 'Bantuan'}
            </button>
            <button
              type="button"
              className="nb-footer-policy-btn"
              onClick={() => setActiveModal('privacy')}
            >
              Privasi
            </button>
            <button
              type="button"
              className="nb-footer-policy-btn"
              onClick={() => setActiveModal('terms')}
            >
              Syarat &amp; Ketentuan
            </button>
          </div>
        </div>
      </div>

      <div className="nb-footer-bottom">
        <div className="nb-container nb-footer-bottom-inner">
          <p className="nb-footer-copy">
            &copy; {new Date().getFullYear()} {APP_CONFIG.BRAND_NAME}
            <span className="nb-footer-copy-system">
              <span aria-hidden="true"> &middot; </span>
              {APP_CONFIG.SYSTEM_NAME}
            </span>
          </p>
          {showSimulationUi ? (
            <p className="nb-mono nb-footer-sim-note">
              Seluruh Katalog &amp; Transaksi Contoh Berstatus {APP_CONFIG.SIMULATION_LABEL}
            </p>
          ) : (
            <p className="nb-mono nb-footer-status-note">
              Akses Baca PDF Terverifikasi
            </p>
          )}
        </div>
      </div>

      <Modal
        isOpen={activeModal !== null}
        onClose={() => setActiveModal(null)}
        title={
          activeModal === 'privacy'
            ? 'Kebijakan Privasi'
            : activeModal === 'terms'
              ? 'Syarat & Ketentuan Pembelian E-Book'
              : showSimulationUi
                ? 'Placeholder Dukungan Pelanggan'
                : 'Bantuan Pelanggan'
        }
        footer={
          <Button variant="primary" onClick={() => setActiveModal(null)}>
            Mengerti &amp; Tutup
          </Button>
        }
      >
        {activeModal === 'privacy' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {showSimulationUi && <SimulationBadge />}
            <p className="nb-body">
              Sistem hanya menyimpan atribut pelanggan yang dibutuhkan untuk proses
              transaksi dan otorisasi akses e-book: nama lengkap, alamat email, dan
              catatan kepemilikan buku digital.
            </p>
            <p className="nb-body">
              Kredensial autentikasi tidak pernah ditampilkan di antarmuka publik, dan
              setiap permintaan akses file PDF wajib melewati verifikasi token di
              backend.
            </p>
          </div>
        )}
        {activeModal === 'terms' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {showSimulationUi && <SimulationBadge />}
            <p className="nb-body">
              1. Produk yang dijual adalah buku elektronik (e-book) pada toko tunggal
              resmi (Single-Store B2C).
            </p>
            <p className="nb-body">
              2. Hak akses baca di Pustaka Saya hanya diberikan setelah status
              pembayaran diverifikasi sebagai lunas oleh sistem.
            </p>
            <p className="nb-body">
              3. Pesanan berstatus menunggu pembayaran, gagal, atau kedaluwarsa tidak
              memberikan akses ke file e-book.
            </p>
          </div>
        )}
        {activeModal === 'support' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {showSimulationUi && (
              <>
                <SimulationBadge />
                <p className="nb-body">
                  Ini adalah placeholder kanal dukungan pelanggan sesuai pedoman integritas
                  data proyek (tidak mencantumkan nomor telepon atau alamat fisik palsu).
                </p>
              </>
            )}
            <p className="nb-body">
              Untuk memeriksa status pembayaran atau hak akses baca e-book, silakan buka
              halaman Riwayat Pembelian dan Detail Transaksi pada akun pelanggan Anda.
            </p>
          </div>
        )}
      </Modal>
    </footer>
  );
}
