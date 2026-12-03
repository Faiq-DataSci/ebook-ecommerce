import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  Home,
  Info,
  Lock,
  LogIn,
  LogOut,
  ReceiptText,
  Search,
  ShoppingCart,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../../constants/app.constants';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../features/auth/hooks/useAuth';
import type { CustomerProfile } from '../../types/user.types';
import { SimulationBadge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface NavbarFlyoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  quickSearch: string;
  onQuickSearchChange: (value: string) => void;
  onQuickSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onChipClick: (keyword: string) => void;
  isAuthenticated: boolean;
  customer: CustomerProfile | null;
  isDemoLoggingIn: boolean;
  onDemoLogin: () => void;
  onLogout: () => void;
  onOpenGuideModal: () => void;
  isHomeActive: boolean;
  isCatalogActive: boolean;
  isRecommendationsActive: boolean;
  isCartActive: boolean;
  cartCount: number;
  selectedCartCount: number;
  isLibraryActive: boolean;
  isOrdersActive: boolean;
  isAccountActive: boolean;
}

export function NavbarFlyoutDrawer({
  isOpen,
  onClose,
  quickSearch,
  onQuickSearchChange,
  onQuickSearchSubmit,
  onChipClick,
  isAuthenticated,
  customer,
  isDemoLoggingIn,
  onDemoLogin,
  onLogout,
  onOpenGuideModal,
  isHomeActive,
  isCatalogActive,
  isRecommendationsActive,
  isCartActive,
  cartCount,
  selectedCartCount,
  isLibraryActive,
  isOrdersActive,
  isAccountActive,
}: NavbarFlyoutDrawerProps) {
  const navigate = useNavigate();
  const { showSimulationUi, showAuthSimulationUi } = useAuth();

  if (!isOpen) return null;

  const goToProtectedLogin = (targetRoute: string) => {
    onClose();
    navigate(`${ROUTES.LOGIN}?redirect=${encodeURIComponent(targetRoute)}`);
  };

  return (
    <div
      className="nb-menu-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Panel Pencarian dan Menu Toko"
    >
      <div
        className="nb-menu-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="nb-menu-panel" id="nb-menu-flyout">
        {/* Panel Header */}
        <div className="nb-menu-panel-header">
          <div>
            <h3 className="nb-h3" style={{ fontSize: '1rem', lineHeight: 1.1 }}>
              {APP_CONFIG.BRAND_NAME}
            </h3>
            <p className="nb-mono" style={{ fontSize: '0.6875rem' }}>
              Pencarian &amp; Navigasi Toko
            </p>
          </div>

          <Button
            variant="secondary"
            onClick={onClose}
            leftIcon={<X size={16} strokeWidth={2.5} />}
          >
            Tutup
          </Button>
        </div>

        {/* Panel Body */}
        <div className="nb-menu-panel-body">
          {/* 1. Pencarian Cepat */}
          <form
            role="search"
            onSubmit={onQuickSearchSubmit}
            className="nb-menu-search-box"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <label htmlFor="menu-search-input" className="nb-label">
                Cari Judul / Penulis E-Book
              </label>
              <span className="nb-mono" style={{ fontSize: '0.6875rem', color: 'var(--nb-text-muted)' }}>
                Katalog B2C
              </span>
            </div>

            <div className="nb-search-input-group">
              <Search size={18} strokeWidth={2.5} aria-hidden="true" />
              <input
                id="menu-search-input"
                type="search"
                value={quickSearch}
                onChange={(e) => onQuickSearchChange(e.target.value)}
                placeholder="Ketik judul buku, penulis, atau topik..."
                autoFocus
                style={{
                  width: '100%',
                  minHeight: '44px',
                  paddingInline: '10px',
                  border: 'none',
                  background: 'transparent',
                  fontFamily: 'var(--nb-font-body)',
                  fontSize: '0.9375rem',
                  outline: 'none',
                }}
              />
              {quickSearch && (
                <button
                  type="button"
                  onClick={() => onQuickSearchChange('')}
                  aria-label="Bersihkan pencarian"
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '10px',
                    cursor: 'pointer',
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <Button type="submit" variant="primary">
              Cari di Katalog
            </Button>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
              <span className="nb-mono" style={{ fontSize: '0.72rem', color: 'var(--nb-text-muted)' }}>
                Topik Populer:
              </span>
              {[
                'Pemrograman Web',
                'Sistem Informasi',
                'Basis Data',
                'UI/UX',
                'Arsitektur',
              ].map((keyword) => (
                <button
                  key={keyword}
                  type="button"
                  onClick={() => onChipClick(keyword)}
                  className="nb-search-chip"
                >
                  #{keyword}
                </button>
              ))}
            </div>
          </form>

          {/* 2. Status Sesi Akun */}
          <div
            style={{
              backgroundColor: isAuthenticated ? 'var(--nb-paper)' : 'var(--nb-white)',
              border: 'var(--nb-border)',
              boxShadow: 'var(--nb-shadow-sm)',
              padding: 'var(--nb-space-4)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              {showSimulationUi && <SimulationBadge />}
              {isAuthenticated ? (
                <span className="nb-nav-badge-pill nb-nav-badge-pill--green">
                  Akun Pelanggan Aktif
                </span>
              ) : (
                <span className="nb-nav-badge-pill" style={{ backgroundColor: 'var(--nb-yellow)' }}>
                  Mode Pengunjung Tamu
                </span>
              )}
            </div>

            {isAuthenticated && customer ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span className="nb-user-avatar" style={{ width: '36px', height: '36px', fontSize: '1rem', flexShrink: 0 }}>
                    {customer.fullName.charAt(0).toUpperCase()}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <p className="nb-label" style={{ fontSize: '0.9375rem' }}>
                      {customer.fullName}
                    </p>
                    <p className="nb-mono" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)', wordBreak: 'break-all' }}>
                      {customer.email}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {selectedCartCount > 0 && (
                    <Button
                      variant="primary"
                      onClick={() => {
                        onClose();
                        navigate(ROUTES.CHECKOUT);
                      }}
                      leftIcon={<ShoppingCart size={16} />}
                      rightIcon={<ArrowRight size={15} />}
                    >
                      Checkout ({selectedCartCount})
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    onClick={() => {
                      onClose();
                      navigate(ROUTES.ACCOUNT);
                    }}
                    leftIcon={<UserCheck size={16} />}
                  >
                    Akun Saya
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={onLogout}
                    leftIcon={<LogOut size={16} />}
                  >
                    Keluar
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h4 className="nb-h4" style={{ fontSize: '0.9375rem', marginBottom: '2px' }}>
                    Masuk untuk Keranjang, Checkout &amp; Pustaka
                  </h4>
                  <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
                    Pengunjung dapat menelusuri katalog dan rekomendasi e-book secara
                    bebas. Masuk ke akun pelanggan untuk memakai{' '}
                    <strong>Keranjang Belanja</strong>, <strong>Checkout QRIS</strong>,
                    dan membaca di <strong>Pustaka Saya</strong>.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <Button
                    variant="primary"
                    onClick={() => {
                      onClose();
                      navigate(ROUTES.LOGIN);
                    }}
                    leftIcon={<LogIn size={16} />}
                  >
                    Masuk Akun
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      onClose();
                      navigate(ROUTES.REGISTER);
                    }}
                    leftIcon={<UserPlus size={16} />}
                  >
                    Daftar Baru
                  </Button>
                  {showAuthSimulationUi && (
                    <Button
                      variant="blue"
                      isLoading={isDemoLoggingIn}
                      onClick={onDemoLogin}
                      leftIcon={<UserCheck size={16} />}
                    >
                      Demo Pelanggan
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* 3. Pintasan Menu Navigasi */}
          <div>
            <p
              className="nb-label"
              style={{
                marginBottom: 'var(--nb-space-3)',
                color: 'var(--nb-text-muted)',
                textTransform: 'uppercase',
                fontSize: '0.75rem',
              }}
            >
              Navigasi Toko
            </p>

            <div className="nb-menu-tile-grid">
              {/* Beranda */}
              <Link
                to={ROUTES.HOME}
                onClick={onClose}
                className={`nb-menu-tile ${isHomeActive ? 'nb-menu-tile--home-active' : ''}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Home size={18} strokeWidth={2.5} aria-hidden="true" />
                  <span className="nb-nav-badge-pill" style={{ backgroundColor: 'var(--nb-yellow)' }}>
                    {isHomeActive ? 'Aktif' : 'Publik'}
                  </span>
                </div>
                <div>
                  <h4 className="nb-h4" style={{ fontSize: '0.9rem' }}>Beranda</h4>
                  <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                    Etalase utama &amp; buku unggulan
                  </p>
                </div>
              </Link>

              {/* Katalog */}
              <Link
                to={ROUTES.CATALOG}
                onClick={onClose}
                className={`nb-menu-tile ${isCatalogActive ? 'nb-menu-tile--catalog-active' : 'nb-menu-tile--unlocked-catalog'}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <BookOpen size={18} strokeWidth={2.5} aria-hidden="true" />
                  <span className="nb-nav-badge-pill nb-nav-badge-pill--blue">
                    {isCatalogActive ? 'Aktif' : 'Katalog'}
                  </span>
                </div>
                <div>
                  <h4 className="nb-h4" style={{ fontSize: '0.9rem' }}>Katalog E-Book</h4>
                  <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                    Cari &amp; saring seluruh koleksi
                  </p>
                </div>
              </Link>

              {/* Rekomendasi E-Book */}
              <Link
                to={ROUTES.RECOMMENDATIONS}
                onClick={onClose}
                className={`nb-menu-tile ${isRecommendationsActive ? 'nb-menu-tile--account-active' : ''}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Award size={18} strokeWidth={2.5} aria-hidden="true" />
                  <span className="nb-nav-badge-pill nb-nav-badge-pill--lavender">
                    {isRecommendationsActive ? 'Aktif' : 'Pilihan'}
                  </span>
                </div>
                <div>
                  <h4 className="nb-h4" style={{ fontSize: '0.9rem' }}>Rekomendasi E-Book</h4>
                  <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                    Pilihan e-book terbaik untuk Anda
                  </p>
                </div>
              </Link>

              {/* Keranjang Belanja */}
              {isAuthenticated ? (
                <Link
                  to={ROUTES.CART}
                  onClick={onClose}
                  className={`nb-menu-tile ${isCartActive ? 'nb-menu-tile--home-active' : ''}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <ShoppingCart size={18} strokeWidth={2.5} aria-hidden="true" />
                    <span
                      className="nb-nav-badge-pill"
                      style={{
                        backgroundColor: cartCount > 0 ? 'var(--nb-yellow)' : 'var(--nb-paper)',
                      }}
                    >
                      {cartCount > 0 ? `${cartCount} Item` : 'Kosong'}
                    </span>
                  </div>
                  <div>
                    <h4 className="nb-h4" style={{ fontSize: '0.9rem' }}>Keranjang Belanja</h4>
                    <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                      Pilih e-book &amp; lanjut checkout QRIS
                    </p>
                  </div>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => goToProtectedLogin(ROUTES.CART)}
                  className="nb-menu-tile nb-menu-tile--locked"
                  style={{ textAlign: 'left' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <ShoppingCart size={17} strokeWidth={2.25} aria-hidden="true" />
                      <Lock size={14} strokeWidth={2.25} aria-hidden="true" />
                    </div>
                    <span className="nb-nav-badge-pill" style={{ backgroundColor: 'var(--nb-muted)' }}>
                      Perlu Masuk
                    </span>
                  </div>
                  <div>
                    <h4 className="nb-h4" style={{ fontSize: '0.9rem', color: 'var(--nb-disabled-text)' }}>
                      Keranjang Belanja
                    </h4>
                    <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                      Masuk akun untuk menambah &amp; checkout
                    </p>
                  </div>
                </button>
              )}

              {/* Pustaka Saya */}
              {isAuthenticated ? (
                <Link
                  to={ROUTES.LIBRARY}
                  onClick={onClose}
                  className={`nb-menu-tile ${isLibraryActive ? 'nb-menu-tile--library-active' : ''}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <BookMarked size={18} strokeWidth={2.5} aria-hidden="true" />
                    <span className="nb-nav-badge-pill nb-nav-badge-pill--green">
                      {isLibraryActive ? 'Aktif' : 'Pustaka'}
                    </span>
                  </div>
                  <div>
                    <h4 className="nb-h4" style={{ fontSize: '0.9rem' }}>Pustaka Saya</h4>
                    <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                      Baca PDF e-book yang sudah lunas
                    </p>
                  </div>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => goToProtectedLogin(ROUTES.LIBRARY)}
                  className="nb-menu-tile nb-menu-tile--locked"
                  style={{ textAlign: 'left' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <BookMarked size={17} strokeWidth={2.25} aria-hidden="true" />
                      <Lock size={14} strokeWidth={2.25} aria-hidden="true" />
                    </div>
                    <span className="nb-nav-badge-pill" style={{ backgroundColor: 'var(--nb-muted)' }}>
                      Perlu Masuk
                    </span>
                  </div>
                  <div>
                    <h4 className="nb-h4" style={{ fontSize: '0.9rem', color: 'var(--nb-disabled-text)' }}>
                      Pustaka Saya
                    </h4>
                    <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                      Masuk akun untuk membaca e-book
                    </p>
                  </div>
                </button>
              )}

              {/* Riwayat Pesanan (Authenticated) */}
              {isAuthenticated && (
                <Link
                  to={ROUTES.ORDERS}
                  onClick={onClose}
                  className={`nb-menu-tile ${isOrdersActive ? 'nb-menu-tile--home-active' : ''}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <ReceiptText size={18} strokeWidth={2.5} aria-hidden="true" />
                    <span className="nb-nav-badge-pill" style={{ backgroundColor: 'var(--nb-orange)' }}>
                      {isOrdersActive ? 'Aktif' : 'Faktur'}
                    </span>
                  </div>
                  <div>
                    <h4 className="nb-h4" style={{ fontSize: '0.9rem' }}>Riwayat Pesanan</h4>
                    <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                      Status QRIS &amp; faktur transaksi
                    </p>
                  </div>
                </Link>
              )}

              {/* Akun Pelanggan */}
              {isAuthenticated ? (
                <Link
                  to={ROUTES.ACCOUNT}
                  onClick={onClose}
                  className={`nb-menu-tile ${isAccountActive ? 'nb-menu-tile--account-active' : 'nb-menu-tile--unlocked-account'}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <UserCheck size={18} strokeWidth={2.5} aria-hidden="true" />
                    <span className="nb-nav-badge-pill nb-nav-badge-pill--lavender">
                      {isAccountActive ? 'Aktif' : 'Profil'}
                    </span>
                  </div>
                  <div>
                    <h4 className="nb-h4" style={{ fontSize: '0.9rem' }}>Akun Pelanggan</h4>
                    <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                      Profil, keamanan &amp; ringkasan akun
                    </p>
                  </div>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => goToProtectedLogin(ROUTES.ACCOUNT)}
                  className="nb-menu-tile nb-menu-tile--locked"
                  style={{ textAlign: 'left' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <UserCheck size={17} strokeWidth={2.25} aria-hidden="true" />
                      <Lock size={14} strokeWidth={2.25} aria-hidden="true" />
                    </div>
                    <span className="nb-nav-badge-pill" style={{ backgroundColor: 'var(--nb-muted)' }}>
                      Perlu Masuk
                    </span>
                  </div>
                  <div>
                    <h4 className="nb-h4" style={{ fontSize: '0.9rem', color: 'var(--nb-disabled-text)' }}>
                      Akun Pelanggan
                    </h4>
                    <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                      Masuk untuk kelola profil &amp; pesanan
                    </p>
                  </div>
                </button>
              )}

              {/* Alur & Panduan */}
              <button
                type="button"
                onClick={onOpenGuideModal}
                className="nb-menu-tile"
                style={{ textAlign: 'left', background: 'var(--nb-white)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <Info size={18} strokeWidth={2.5} aria-hidden="true" />
                  <span className="nb-nav-badge-pill">Panduan</span>
                </div>
                <div>
                  <h4 className="nb-h4" style={{ fontSize: '0.9rem' }}>Alur &amp; Panduan</h4>
                  <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                    Cara belanja &amp; lisensi PDF
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Panel Footer */}
        <div
          style={{
            padding: 'var(--nb-space-3) var(--nb-space-4)',
            borderTop: 'var(--nb-border-thin)',
            backgroundColor: 'var(--nb-paper)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span className="nb-mono" style={{ fontSize: '0.72rem', color: 'var(--nb-text-muted)' }}>
            {APP_CONFIG.SYSTEM_NAME}
          </span>

          <Button variant="secondary" onClick={onClose}>
            Tutup Menu
          </Button>
        </div>
      </div>
    </div>
  );
}
