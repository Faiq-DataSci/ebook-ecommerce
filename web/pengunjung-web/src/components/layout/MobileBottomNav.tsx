import { NavLink } from 'react-router-dom';
import {
  Award,
  BookMarked,
  BookOpen,
  Home,
  LogIn,
  UserCheck,
} from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../features/auth/hooks/useAuth';

export function MobileBottomNav() {
  const { isAuthenticated } = useAuth();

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
          <Home size={18} strokeWidth={2.35} aria-hidden="true" />
          <span className="nb-bottom-nav-label">Beranda</span>
        </NavLink>

        <NavLink
          to={ROUTES.CATALOG}
          className={({ isActive }) =>
            `nb-bottom-nav-item ${isActive ? 'nb-bottom-nav-item--active nb-bottom-nav-item--blue' : ''}`.trim()
          }
        >
          <BookOpen size={18} strokeWidth={2.35} aria-hidden="true" />
          <span className="nb-bottom-nav-label">Katalog</span>
        </NavLink>

        <NavLink
          to={ROUTES.RECOMMENDATIONS}
          className={({ isActive }) =>
            `nb-bottom-nav-item ${isActive ? 'nb-bottom-nav-item--active nb-bottom-nav-item--lavender' : ''}`.trim()
          }
        >
          <Award size={18} strokeWidth={2.35} aria-hidden="true" />
          <span className="nb-bottom-nav-label">Rekomendasi</span>
        </NavLink>

        {isAuthenticated ? (
          <>
            <NavLink
              to={ROUTES.LIBRARY}
              className={({ isActive }) =>
                `nb-bottom-nav-item ${isActive ? 'nb-bottom-nav-item--active nb-bottom-nav-item--green' : ''}`.trim()
              }
            >
              <BookMarked size={18} strokeWidth={2.35} aria-hidden="true" />
              <span className="nb-bottom-nav-label">Pustaka</span>
            </NavLink>

            <NavLink
              to={ROUTES.ACCOUNT}
              className={({ isActive }) =>
                `nb-bottom-nav-item ${isActive ? 'nb-bottom-nav-item--active nb-bottom-nav-item--orange' : ''}`.trim()
              }
            >
              <UserCheck size={18} strokeWidth={2.35} aria-hidden="true" />
              <span className="nb-bottom-nav-label">Akun</span>
            </NavLink>
          </>
        ) : (
          <NavLink
            to={ROUTES.LOGIN}
            className={({ isActive }) =>
              `nb-bottom-nav-item ${isActive ? 'nb-bottom-nav-item--active nb-bottom-nav-item--yellow' : ''}`.trim()
            }
          >
            <LogIn size={18} strokeWidth={2.35} aria-hidden="true" />
            <span className="nb-bottom-nav-label">Masuk</span>
          </NavLink>
        )}
      </div>
    </nav>
  );
}
