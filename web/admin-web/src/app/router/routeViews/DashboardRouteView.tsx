import { lazy, Suspense } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageContentSkeleton } from '../../../shared/components/ui'
import { useAdminRouteView } from './useAdminRouteView'

const DashboardPageLazy = lazy(() =>
  import('../../../features/dashboard/pages/DashboardPage').then(
    (module) => ({ default: module.DashboardPage }),
  ),
)

export function DashboardRouteView() {
  const { currentPath, onNavigate } = useAdminRouteView()
  const [searchParams] = useSearchParams()
  const searchQuery = searchParams.get('q') ?? ''

  return (
    <Suspense fallback={<PageContentSkeleton variant="dashboard" />}>
      <DashboardPageLazy
        searchQuery={searchQuery}
        onNavigate={onNavigate}
        activePath={currentPath}
      />
    </Suspense>
  )
}
