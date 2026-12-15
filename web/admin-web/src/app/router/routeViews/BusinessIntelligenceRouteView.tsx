import { lazy, Suspense } from 'react'
import { PageContentSkeleton } from '../../../shared/components/ui'
import { useAdminRouteView } from './useAdminRouteView'

const BusinessIntelligencePageLazy = lazy(() =>
  import('../../../features/business-intelligence/pages/BusinessIntelligencePage').then(
    (module) => ({ default: module.BusinessIntelligencePage }),
  ),
)

export function BusinessIntelligenceRouteView() {
  const { currentPath, onNavigate } = useAdminRouteView()

  return (
    <Suspense fallback={<PageContentSkeleton variant="analytics" />}>
      <BusinessIntelligencePageLazy
        currentPath={currentPath}
        onNavigate={onNavigate}
      />
    </Suspense>
  )
}
