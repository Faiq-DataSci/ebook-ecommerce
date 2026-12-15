import { lazy, Suspense } from 'react'
import { PageContentSkeleton } from '../../../shared/components/ui'
import { useAdminRouteView } from './useAdminRouteView'

const AuthorPublisherPageLazy = lazy(() =>
  import('../../../features/authors-publishers/pages/AuthorPublisherPage').then(
    (module) => ({ default: module.AuthorPublisherPage }),
  ),
)

export function AuthorPublisherRouteView() {
  const { initialSearch, searchTriggerKey } = useAdminRouteView()

  return (
    <Suspense fallback={<PageContentSkeleton variant="table" />}>
      <AuthorPublisherPageLazy
        initialSearch={initialSearch}
        searchTriggerKey={searchTriggerKey}
      />
    </Suspense>
  )
}
