import { Link } from 'react-router-dom';
import { APP_CONFIG } from '../../constants/app.constants';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { SimulationBadge } from '../ui/Badge';
import { Footer } from './Footer';
import { ScrollProgressRail } from './ScrollProgressRail';
import { PageTransition } from '../transition';

export function AuthLayout() {
  const { showAuthSimulationUi } = useAuth();

  return (
    <div className="nb-auth-shell">
      <a href="#auth-main-content" className="nb-skip-link">
        Lewati ke formulir autentikasi
      </a>

      <ScrollProgressRail />

      <header className="nb-header-shell">
        <div className="nb-container">
          <div className="nb-navbar-row nb-auth-header-row">
            <div className="nb-auth-brand-cluster">
              <Link to={ROUTES.HOME} className="nb-pressable nb-brand-logo">
                <span>{APP_CONFIG.BRAND_NAME}</span>
              </Link>
              {showAuthSimulationUi && <SimulationBadge />}
            </div>

            <Link
              to={ROUTES.CATALOG}
              className="nb-pressable nb-auth-back-link"
            >
              <span>Kembali ke Katalog</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="auth-main-content" className="nb-auth-main">
        {/* Pola Latar Geometris Neubrutalist Grid 32px (design.md bagian 4) */}
        <div className="nb-hero-grid-pattern" aria-hidden="true" />

        <div className="nb-container nb-auth-container">
          <PageTransition className="nb-auth-transition-view" />
        </div>
      </main>

      <Footer />
    </div>
  );
}
