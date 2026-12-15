import { lazy, Suspense } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AdminShellSkeleton } from '../../../shared/components/ui'
import { useAuth } from '../../../features/authentication/hooks/useAuth'
import { ADMIN_ROUTE_PATHS } from '../adminRoutePaths'

const LoginPageLazy = lazy(() =>
  import('../../../features/authentication/pages/LoginPage').then(
    (module) => ({ default: module.LoginPage }),
  ),
)

export function AdminLoginRouteView() {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  if (isAuthenticated && user?.role === 'ADMIN') {
    return <Navigate to={ADMIN_ROUTE_PATHS.dashboard} replace />
  }

  return (
    <Suspense
      fallback={
        <AdminShellSkeleton
          statusText="Menyiapkan halaman masuk administrator..."
          progressPercent={80}
        />
      }
    >
      <LoginPageLazy
        onLoginSuccess={() => navigate(ADMIN_ROUTE_PATHS.dashboard)}
      />
    </Suspense>
  )
}
