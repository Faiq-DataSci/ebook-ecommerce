import { lazy, Suspense } from 'react'
import { PageContentSkeleton } from '../../../shared/components/ui'
import { useAdminRouteView } from './useAdminRouteView'

const TransactionFinancePageLazy = lazy(() =>
  import('../../../features/transactions/pages/TransactionFinancePage').then(
    (module) => ({ default: module.TransactionFinancePage }),
  ),
)

export function TransactionRouteView() {
  const { currentPath, initialSearch, searchTriggerKey, onNavigate } =
    useAdminRouteView()

  return (
    <Suspense fallback={<PageContentSkeleton variant="tabs-table" />}>
      <TransactionFinancePageLazy
        currentPath={currentPath}
        initialSearch={initialSearch}
        searchTriggerKey={searchTriggerKey}
        onNavigate={onNavigate}
      />
    </Suspense>
  )
}
