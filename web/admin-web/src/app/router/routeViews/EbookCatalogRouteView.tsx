import { lazy, Suspense } from 'react'
import { PageContentSkeleton } from '../../../shared/components/ui'
import { ADMIN_ROUTE_PATHS } from '../adminRoutePaths'
import { useAdminRouteView } from './useAdminRouteView'

const EbookCatalogPageLazy = lazy(() =>
  import('../../../features/ebooks/pages/EbookCatalogPage').then(
    (module) => ({ default: module.EbookCatalogPage }),
  ),
)

export function EbookCatalogRouteView() {
  const { currentPath, initialSearch, searchTriggerKey, onNavigate, onBreadcrumbChange } =
    useAdminRouteView()
  const isCreateRoute = currentPath === ADMIN_ROUTE_PATHS.ebookCreate

  return (
    <Suspense
      fallback={
        <PageContentSkeleton variant={isCreateRoute ? 'form' : 'table'} />
      }
    >
      <EbookCatalogPageLazy
        initialView={isCreateRoute ? 'FORM' : 'LIST'}
        currentPath={currentPath}
        initialSearch={isCreateRoute ? undefined : initialSearch}
        searchTriggerKey={isCreateRoute ? undefined : searchTriggerKey}
        onBreadcrumbChange={onBreadcrumbChange}
        onNavigate={onNavigate}
      />
    </Suspense>
  )
}
