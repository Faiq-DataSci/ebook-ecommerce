import { lazy, Suspense } from 'react'
import { PageContentSkeleton } from '../../../shared/components/ui'
import { useAdminRouteView } from './useAdminRouteView'

const FinancePageLazy = lazy(() =>
  import('../../../features/finance/pages/FinancePage').then((module) => ({
    default: module.FinancePage,
  })),
)

export function FinanceRouteView() {
  const { currentPath, onNavigate } = useAdminRouteView()

  return (
    <Suspense fallback={<PageContentSkeleton variant="tabs-table" />}>
      <FinancePageLazy currentPath={currentPath} onNavigate={onNavigate} />
    </Suspense>
  )
}
