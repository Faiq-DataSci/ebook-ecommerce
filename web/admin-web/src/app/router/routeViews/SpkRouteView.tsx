import { lazy, Suspense } from 'react'
import { PageContentSkeleton } from '../../../shared/components/ui'
import { useAdminRouteView } from './useAdminRouteView'

const SpkRecommendationPageLazy = lazy(() =>
  import('../../../features/spk-recommendations/pages/SpkRecommendationPage').then(
    (module) => ({ default: module.SpkRecommendationPage }),
  ),
)

export function SpkRouteView() {
  const { currentPath, onNavigate } = useAdminRouteView()

  return (
    <Suspense fallback={<PageContentSkeleton variant="spk" />}>
      <SpkRecommendationPageLazy
        currentPath={currentPath}
        onNavigate={onNavigate}
      />
    </Suspense>
  )
}
