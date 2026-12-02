import { NavLink, useLocation } from 'react-router-dom';
import {
  Award,
  BookMarked,
  BookOpen,
  Home,
  LogIn,
  ShoppingCart,
  UserCheck,
} from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { useCart } from '../../features/cart/hooks/useCart';

export function MobileBottomNav() {
  const { isAuthenticated } = useAuth();
  const { totalItemsCount } = useCart();
  const location = useLocation();

  const isCartOrCheckout =
    location.pathname === ROUTES.CART || location.pathname === ROUTES.CHECKOUT;

  return (
    <nav
      className="nb-bottom-nav"
      aria-label="Navigasi cepat perangkat seluler dan tablet"
    >
      <div
        className={`nb-bottom-nav-inner ${isAuthenticated ? 'nb-bottom-nav-inner--auth' : 'nb-bottom-nav-inner--guest'}`}
      >
        <NavLink
          to={ROUTES.HOME}
          end
          className={({ isActive }) =>
            `nb-bottom-nav-item ${isActive ? 'nb-bottom-nav-item--active nb-bottom-nav-item--yellow' : ''}`.trim()
          }
        >
          <Home size={19} strokeWidth={2.35} aria-hidden="true" />
          <span>Beranda</span>
        </NavLink>

        <NavLink
          to={ROUTES.CATALOG}
          className={({ isActive }) =>
            `nb-bottom-nav-item ${isActive ? 'nb-bottom-nav-item--active nb-bottom-nav-item--blue' : ''}`.trim()
          }
        >
          <BookOpen size={19} strokeWidth={2.35} aria-hidden="true" />
          <span>Katalog</span>
        </NavLink>

        {isAuthenticated ? (
          <>
            <NavLink
              to={ROUTES.CART}
              className={`nb-bottom-nav-item ${isCartOrCheckout ? 'nb-bottom-nav-item--active nb-bottom-nav-item--yellow' : ''}`.trim()}
              aria-label={`Keranjang Belanja, ${totalItemsCount} e-book`}
            >
              <span className="nb-bottom-nav-icon-wrap">
                <ShoppingCart size={19} strokeWidth={2.35} aria-hidden="true" />
                {totalItemsCount > 0 && (
                  <span className="nb-bottom-nav-badge" aria-hidden="true">
                    {totalItemsCount > 99 ? '99+' : totalItemsCount}
                  </span>
                )}
              </span>
              <span>Keranjang</span>
            </NavLink>

            <NavLink
              to={ROUTES.LIBRARY}
              className={({ isActive }) =>
                `nb-bottom-nav-item ${isActive ? 'nb-bottom-nav-item--active nb-bottom-nav-item--green' : ''}`.trim()
              }
            >
              <BookMarked size={19} strokeWidth={2.35} aria-hidden="true" />
              <span>Pustaka</span>
            </NavLink>

            <NavLink
              to={ROUTES.ACCOUNT}
              className={({ isActive }) =>
                `nb-bottom-nav-item ${isActive ? 'nb-bottom-nav-item--active nb-bottom-nav-item--lavender' : ''}`.trim()
              }
            >
              <UserCheck size={19} strokeWidth={2.35} aria-hidden="true" />
              <span>Akun</span>
            </NavLink>
          </>
        ) : (
          <>
            <NavLink
              to={ROUTES.RECOMMENDATIONS}
              className={({ isActive }) =>
                `nb-bottom-nav-item ${isActive ? 'nb-bottom-nav-item--active nb-bottom-nav-item--lavender' : ''}`.trim()
              }
            >
              <Award size={19} strokeWidth={2.35} aria-hidden="true" />
              <span>Pilihan</span>
            </NavLink>

            <NavLink
              to={ROUTES.LOGIN}
              className={({ isActive }) =>
                `nb-bottom-nav-item ${isActive ? 'nb-bottom-nav-item--active nb-bottom-nav-item--yellow' : ''}`.trim()
              }
            >
              <LogIn size={19} strokeWidth={2.35} aria-hidden="true" />
              <span>Masuk</span>
            </NavLink>
          </>
        )}
      </div>
    </nav>
  );
}
