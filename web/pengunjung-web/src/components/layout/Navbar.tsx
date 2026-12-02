import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BookMarked,
  BookOpen,
  Home,
  Info,
  LogIn,
  LogOut,
  Menu,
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
import { useCart } from '../../features/cart/hooks/useCart';
import { NavbarFlyoutDrawer } from './NavbarFlyoutDrawer';
import { NavbarGuideModal } from './NavbarGuideModal';
import { NavbarMarquee } from './NavbarMarquee';

export function Navbar() {
  const { customer, isAuthenticated, logout, loginWithDemoAccount } = useAuth();
  const { totalItemsCount, selectedCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [isDemoLoggingIn, setIsDemoLoggingIn] = useState(false);

  const isHomeActive = location.pathname === ROUTES.HOME;
  const isCatalogActive =
    location.pathname === ROUTES.CATALOG ||
    location.pathname.startsWith(`${ROUTES.CATALOG}/`);
  const isRecommendationsActive = location.pathname.startsWith(
    ROUTES.RECOMMENDATIONS,
  );
  const isCartActive =
    location.pathname === ROUTES.CART || location.pathname === ROUTES.CHECKOUT;
  const isLibraryActive = location.pathname.startsWith(ROUTES.LIBRARY);
  const isOrdersActive = location.pathname.startsWith(ROUTES.ORDERS);
  const isAccountActive = location.pathname.startsWith(ROUTES.ACCOUNT);

  // Tutup drawer dengan tombol Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  // Kunci scroll latar saat drawer terbuka
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleQuickSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = quickSearch.trim();
    setMobileMenuOpen(false);
    if (trimmed) {
      navigate(`${ROUTES.CATALOG}?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate(ROUTES.CATALOG);
    }
  };

  const handleChipClick = (keyword: string) => {
    setMobileMenuOpen(false);
    navigate(`${ROUTES.CATALOG}?q=${encodeURIComponent(keyword)}`);
  };

  const handleDemoLogin = async () => {
    setIsDemoLoggingIn(true);
    try {
      await loginWithDemoAccount();
    } finally {
      setIsDemoLoggingIn(false);
    }
  };

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate(ROUTES.HOME);
  };

  const handleOpenGuideModal = () => {
    setMobileMenuOpen(false);
    setGuideModalOpen(true);
  };

  const handleJumpToGuideSection = () => {
    setGuideModalOpen(false);
    setMobileMenuOpen(false);
    if (location.pathname !== ROUTES.HOME) {
      navigate(`${ROUTES.HOME}#tentang-toko`);
    }
    window.setTimeout(() => {
      const target = document.getElementById('tentang-toko');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
  };

  return (
    <header className="nb-header-shell">
      {/* Running Status Strip (tampil di tablet & desktop, ringkas di HP) */}
      <NavbarMarquee />

      {/* Main Navigation Row */}
      <div className="nb-container">
        <div className="nb-navbar-row">
          {/* Brand Logo */}
          <Link to={ROUTES.HOME} className="nb-pressable nb-brand-logo">
            <span>{APP_CONFIG.BRAND_NAME}</span>
          </Link>

          {/* Desktop Center Navigation */}
          <nav aria-label="Navigasi utama toko" className="nb-nav-desktop">
            <NavLink
              to={ROUTES.HOME}
              end
              className={({ isActive }) =>
                `nb-nav-item nb-nav-item--home ${isActive ? 'nb-nav-item--home-active' : ''}`.trim()
              }
            >
              <Home size={16} strokeWidth={2.25} aria-hidden="true" />
              <span>Beranda</span>
            </NavLink>

            <NavLink
              to={ROUTES.CATALOG}
              className={({ isActive }) =>
                `nb-nav-item nb-nav-item--catalog ${isActive ? 'nb-nav-item--catalog-active' : ''}`.trim()
              }
            >
              <BookOpen size={16} strokeWidth={2.25} aria-hidden="true" />
              <span>Katalog</span>
            </NavLink>

            <NavLink
              to={ROUTES.RECOMMENDATIONS}
              className={({ isActive }) =>
                `nb-nav-item nb-nav-item--account ${isActive ? 'nb-nav-item--account-active' : ''}`.trim()
              }
            >
              <Award size={16} strokeWidth={2.25} aria-hidden="true" />
              <span>Rekomendasi</span>
            </NavLink>

            {isAuthenticated ? (
              <>
                <NavLink
                  to={ROUTES.LIBRARY}
                  className={({ isActive }) =>
                    `nb-nav-item nb-nav-item--library ${isActive ? 'nb-nav-item--library-active' : ''}`.trim()
                  }
                >
                  <BookMarked size={16} strokeWidth={2.25} aria-hidden="true" />
                  <span>Pustaka</span>
                </NavLink>

                <NavLink
                  to={ROUTES.ORDERS}
                  className={({ isActive }) =>
                    `nb-nav-item ${isActive ? 'nb-nav-item--orders-active' : ''}`.trim()
                  }
                >
                  <ReceiptText size={16} strokeWidth={2.25} aria-hidden="true" />
                  <span>Pesanan</span>
                </NavLink>
              </>
            ) : (
              <button
                type="button"
                onClick={handleOpenGuideModal}
                className="nb-nav-item nb-nav-item--app"
              >
                <Info size={16} strokeWidth={2.25} aria-hidden="true" />
                <span>Panduan</span>
              </button>
            )}
          </nav>

          {/* Right Action Cluster */}
          <div className="nb-nav-right-cluster">
            {/* Tombol Keranjang (Hanya untuk Pelanggan yang Sudah Masuk Akun) */}
            {isAuthenticated && (
              <Link
                to={ROUTES.CART}
                className={`nb-cart-nav-btn ${isCartActive ? 'is-active' : ''}`.trim()}
                title={`Keranjang Belanja (${totalItemsCount} e-book)`}
                aria-label={`Keranjang Belanja, ${totalItemsCount} e-book`}
              >
                <ShoppingCart size={18} strokeWidth={2.5} aria-hidden="true" />
                <span className="nb-cart-nav-label">Keranjang</span>
                {totalItemsCount > 0 && (
                  <span className="nb-cart-count-inline" aria-hidden="true">
                    {totalItemsCount > 99 ? '99+' : totalItemsCount}
                  </span>
                )}
              </Link>
            )}

            {/* Tombol Cari & Menu */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className={`nb-search-menu-btn ${mobileMenuOpen ? 'is-active' : ''}`}
              aria-expanded={mobileMenuOpen}
              aria-controls="nb-menu-flyout"
              aria-label="Buka pencarian dan menu navigasi"
            >
              {mobileMenuOpen ? (
                <>
                  <X size={16} strokeWidth={2.5} aria-hidden="true" />
                  <span className="nb-search-menu-btn-text">Tutup</span>
                </>
              ) : (
                <>
                  <Search size={16} strokeWidth={2.5} aria-hidden="true" />
                  <Menu size={16} strokeWidth={2.5} aria-hidden="true" />
                  <span className="nb-search-menu-btn-text">Cari &amp; Menu</span>
                </>
              )}
            </button>

            {/* Kontrol Akun: Berbeda Jelas antara Ada Akun vs Tanpa Akun */}
            {isAuthenticated && customer ? (
              <div className="nb-auth-btn-group">
                <Link
                  to={ROUTES.ACCOUNT}
                  className={`nb-icon-btn nb-icon-btn--account ${isAccountActive ? 'is-active' : ''}`.trim()}
                  title={`Akun Saya: ${customer.fullName} (${customer.email})`}
                  aria-label={`Akun Saya: ${customer.fullName}`}
                >
                  <UserCheck size={18} strokeWidth={2.5} aria-hidden="true" />
                  <span className="nb-icon-dot-badge" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="nb-icon-btn nb-icon-btn--logout"
                  title="Keluar Akun"
                  aria-label="Keluar Akun"
                >
                  <LogOut size={17} strokeWidth={2.25} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="nb-guest-auth-group">
                <Link
                  to={ROUTES.LOGIN}
                  className="nb-guest-nav-link"
                  title="Masuk ke Akun Pelanggan"
                  aria-label="Masuk ke Akun Pelanggan"
                >
                  <LogIn size={16} strokeWidth={2.25} aria-hidden="true" />
                  <span className="nb-guest-nav-text">Masuk</span>
                </Link>
                <Link
                  to={ROUTES.REGISTER}
                  className="nb-guest-nav-link nb-guest-nav-link--register"
                  title="Daftar Pelanggan Baru"
                  aria-label="Daftar Pelanggan Baru"
                >
                  <UserPlus size={16} strokeWidth={2.25} aria-hidden="true" />
                  <span className="nb-guest-nav-text">Daftar</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Flyout Search & Menu Drawer */}
      <NavbarFlyoutDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        quickSearch={quickSearch}
        onQuickSearchChange={setQuickSearch}
        onQuickSearchSubmit={handleQuickSearch}
        onChipClick={handleChipClick}
        isAuthenticated={isAuthenticated}
        customer={customer}
        isDemoLoggingIn={isDemoLoggingIn}
        onDemoLogin={handleDemoLogin}
        onLogout={handleLogout}
        onOpenGuideModal={handleOpenGuideModal}
        isHomeActive={isHomeActive}
        isCatalogActive={isCatalogActive}
        isRecommendationsActive={isRecommendationsActive}
        isCartActive={isCartActive}
        cartCount={totalItemsCount}
        selectedCartCount={selectedCount}
        isLibraryActive={isLibraryActive}
        isOrdersActive={isOrdersActive}
        isAccountActive={isAccountActive}
      />

      {/* Modal Alur & Panduan Pembelian E-Book Digital */}
      <NavbarGuideModal
        isOpen={guideModalOpen}
        onClose={() => setGuideModalOpen(false)}
        onJumpToGuideSection={handleJumpToGuideSection}
        onGoToCatalog={() => {
          setGuideModalOpen(false);
          navigate(ROUTES.CATALOG);
        }}
      />
    </header>
  );
}
