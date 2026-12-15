import { lazy, Suspense } from 'react'
import { PageContentSkeleton } from '../../../shared/components/ui'
import { useAdminRouteView } from './useAdminRouteView'

const SettingsPageLazy = lazy(() =>
  import(
    '../../../features/system-management/settings/pages/SettingsPage'
  ).then((module) => ({ default: module.SettingsPage })),
)

export function SettingsRouteView() {
  const { onNavigate } = useAdminRouteView()

  return (
    <Suspense fallback={<PageContentSkeleton variant="settings" />}>
      <SettingsPageLazy onNavigate={onNavigate} />
    </Suspense>
  )
}
