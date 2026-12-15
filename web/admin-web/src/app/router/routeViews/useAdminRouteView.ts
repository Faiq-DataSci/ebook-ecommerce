import { useCallback } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAdminBreadcrumb } from '../adminBreadcrumb'

export interface AdminRouteViewParams {
  currentPath: string
  initialSearch?: string
  searchTriggerKey?: number
  onNavigate: (path: string) => void
  onBreadcrumbChange: (text: string) => void
}

/**
 * Menerjemahkan state React Router (pathname, query string `?q=` + `nonce`)
 * menjadi kontrak props yang sama seperti switch rute lama di `App.tsx`,
 * sehingga halaman fitur tidak perlu mengubah signature-nya.
 */
export function useAdminRouteView(): AdminRouteViewParams {
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const setCustomBreadcrumb = useAdminBreadcrumb()

  const currentPath = location.pathname
  const rawQuery = searchParams.get('q')
  const rawNonce = searchParams.get('nonce')
  const initialSearch = rawQuery ?? undefined
  const searchTriggerKey = rawNonce ? Number(rawNonce) : undefined

  const onNavigate = useCallback(
    (path: string) => {
      navigate(path)
    },
    [navigate],
  )

  const onBreadcrumbChange = useCallback(
    (text: string) => {
      setCustomBreadcrumb({ path: currentPath, text })
    },
    [currentPath, setCustomBreadcrumb],
  )

  return {
    currentPath,
    initialSearch,
    searchTriggerKey,
    onNavigate,
    onBreadcrumbChange,
  }
}
