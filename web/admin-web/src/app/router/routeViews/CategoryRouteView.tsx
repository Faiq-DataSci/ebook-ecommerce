import { lazy, Suspense } from 'react'
import { PageContentSkeleton } from '../../../shared/components/ui'
import { useAdminRouteView } from './useAdminRouteView'

const CategoryCatalogPageLazy = lazy(() =>
  import('../../../features/categories/pages/CategoryCatalogPage').then(
    (module) => ({ default: module.CategoryCatalogPage }),
  ),
)

export function CategoryRouteView() {
  const { initialSearch, searchTriggerKey } = useAdminRouteView()

  return (
    <Suspense fallback={<PageContentSkeleton variant="table" />}>
      <CategoryCatalogPageLazy
        initialSearch={initialSearch}
        searchTriggerKey={searchTriggerKey}
      />
    </Suspense>
  )
}
