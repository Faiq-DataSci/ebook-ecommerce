import { lazy, Suspense } from 'react'
import { PageContentSkeleton } from '../../../shared/components/ui'
import { useAdminRouteView } from './useAdminRouteView'

const CustomersPageLazy = lazy(() =>
  import(
    '../../../features/system-management/customers/pages/CustomersPage'
  ).then((module) => ({ default: module.CustomersPage })),
)

export function CustomersRouteView() {
  const { initialSearch, searchTriggerKey } = useAdminRouteView()

  return (
    <Suspense fallback={<PageContentSkeleton variant="table" />}>
      <CustomersPageLazy
        initialSearch={initialSearch}
        searchTriggerKey={searchTriggerKey}
      />
    </Suspense>
  )
}
