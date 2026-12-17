import { useCallback, useEffect, useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { AdminLayout } from './app/layouts/AdminLayout'
import { resolveRouteMeta } from './app/navigation/adminNavigation'
import type { GlobalSearchResultItem } from './app/services/adminGlobalSearch.service'
import { useSidebar } from './app/hooks/useSidebar'
import { DashboardPage } from './features/dashboard/pages/DashboardPage'
import { EbookCatalogPage } from './features/ebooks/pages/EbookCatalogPage'
import { CategoryCatalogPage } from './features/categories/pages/CategoryCatalogPage'
import { AuthorPublisherPage } from './features/authors-publishers/pages/AuthorPublisherPage'
import { TransactionFinancePage } from './features/transactions/pages/TransactionFinancePage'
import { FinancePage } from './features/finance/pages/FinancePage'
import { BusinessIntelligencePage } from './features/business-intelligence/pages/BusinessIntelligencePage'
import { SpkRecommendationPage } from './features/spk-recommendations/pages/SpkRecommendationPage'
import { CustomersPage } from './features/system-management/customers/pages/CustomersPage'
import { SettingsPage } from './features/system-management/settings/pages/SettingsPage'
import { LoginPage } from './features/authentication/pages/LoginPage'
import { AuthProvider } from './app/providers/AuthProvider'
import { ProtectedRoute } from './app/router/ProtectedRoute'
import { useAuth } from './features/authentication/hooks/useAuth'
import {
  AdminToaster,
  ConfirmDialog,
  PageContentSkeleton,
  resolveSkeletonVariant,
} from './shared/components/ui'
import './styles/admin-layout.css'
import './styles/admin-sidebar.css'
import './styles/dashboard.css'
import './styles/catalog.css'
import './styles/transaction-finance.css'
import './styles/analytics.css'
import './styles/business-intelligence.css'
import './styles/system-management.css'
import './styles/spk-matrix.css'
import './styles/admin-workspace.css'
import './styles/admin-primitives.css'
import './styles/motion.css'

function AdminAppContent() {
  const sidebar = useSidebar()
  const { user, isAuthenticated, logout } = useAuth()
  const [customBreadcrumb, setCustomBreadcrumb] = useState<{
    path: string
    text: string
  } | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [targetedPageSearch, setTargetedPageSearch] = useState<{
    path: string
    query: string
    nonce: number
  } | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false)

  const handleSelectGlobalSearchResult = (result: GlobalSearchResultItem) => {
    if (result.applySearchQuery) {
      setTargetedPageSearch({
        path: result.targetPath,
        query: result.applySearchQuery,
        nonce: Date.now(),
      })
    } else {
      setTargetedPageSearch(null)
    }
    setSearchQuery('')
    sidebar.navigateTo(result.targetPath)
  }

  // Callback breadcrumb stabil agar effect di halaman anak tidak terpanggil
  // ulang setiap render dan memicu loop pembaruan state tanpa henti.
  const handleBreadcrumbChange = useCallback(
    (text: string) => {
      const path = sidebar.activePath
      setCustomBreadcrumb((prev) => {
        if (prev && prev.path === path && prev.text === text) return prev
        return { path, text }
      })
    },
    [sidebar.activePath],
  )

  // Auto-redirect from /admin/login to /admin/dashboard if already authenticated as ADMIN
  useEffect(() => {
    if (sidebar.activePath === '/admin/login' && isAuthenticated && user?.role === 'ADMIN') {
      sidebar.navigateTo('/admin/dashboard')
    }
  }, [sidebar.activePath, isAuthenticated, user?.role, sidebar])

  // Explicit /admin/login route view
  if (sidebar.activePath === '/admin/login') {
    if (isAuthenticated && user?.role === 'ADMIN') {
      // Admin is already logged in, redirect handled in effect
    } else {
      return (
        <LoginPage
          onLoginSuccess={() => sidebar.navigateTo('/admin/dashboard')}
        />
      )
    }
  }

  const routeMeta = resolveRouteMeta(sidebar.activePath)
  const isCustomBreadcrumb =
    Boolean(customBreadcrumb) && customBreadcrumb?.path === sidebar.activePath
  const breadcrumbText =
    isCustomBreadcrumb && customBreadcrumb
      ? customBreadcrumb.text
      : routeMeta.breadcrumb
  const parentBreadcrumbLabel = isCustomBreadcrumb ? undefined : routeMeta.parentLabel
  const parentBreadcrumbPath = isCustomBreadcrumb ? undefined : routeMeta.parentPath

  let pageContent: React.ReactNode

  switch (sidebar.activePath) {
    case '/admin/katalog/ebook':
      pageContent = (
        <EbookCatalogPage
          initialView="LIST"
          currentPath={sidebar.activePath}
          initialSearch={
            targetedPageSearch?.path === '/admin/katalog/ebook'
              ? targetedPageSearch.query
              : undefined
          }
          searchTriggerKey={
            targetedPageSearch?.path === '/admin/katalog/ebook'
              ? targetedPageSearch.nonce
              : undefined
          }
          onBreadcrumbChange={handleBreadcrumbChange}
          onNavigate={sidebar.navigateTo}
        />
      )
      break
    case '/admin/katalog/tambah':
      pageContent = (
        <EbookCatalogPage
          initialView="FORM"
          currentPath={sidebar.activePath}
          onBreadcrumbChange={handleBreadcrumbChange}
          onNavigate={sidebar.navigateTo}
        />
      )
      break
    case '/admin/katalog/kategori':
      pageContent = (
        <CategoryCatalogPage
          initialSearch={
            targetedPageSearch?.path === '/admin/katalog/kategori'
              ? targetedPageSearch.query
              : undefined
          }
          searchTriggerKey={
            targetedPageSearch?.path === '/admin/katalog/kategori'
              ? targetedPageSearch.nonce
              : undefined
          }
        />
      )
      break
    case '/admin/katalog/penulis':
      pageContent = (
        <AuthorPublisherPage
          initialSearch={
            targetedPageSearch?.path === '/admin/katalog/penulis'
              ? targetedPageSearch.query
              : undefined
          }
          searchTriggerKey={
            targetedPageSearch?.path === '/admin/katalog/penulis'
              ? targetedPageSearch.nonce
              : undefined
          }
        />
      )
      break
    case '/admin/transaksi/pesanan':
    case '/admin/transaksi/verifikasi':
      pageContent = (
        <TransactionFinancePage
          currentPath={sidebar.activePath}
          initialSearch={
            targetedPageSearch?.path === sidebar.activePath
              ? targetedPageSearch.query
              : undefined
          }
          searchTriggerKey={
            targetedPageSearch?.path === sidebar.activePath
              ? targetedPageSearch.nonce
              : undefined
          }
          onNavigate={sidebar.navigateTo}
        />
      )
      break
    case '/admin/keuangan/laporan':
    case '/admin/keuangan/settlement':
    case '/admin/transaksi/laporan':
      pageContent = (
        <FinancePage
          currentPath={sidebar.activePath}
          onNavigate={sidebar.navigateTo}
        />
      )
      break
    case '/admin/analitik':
    case '/admin/bi':
    case '/admin/bi/overview':
    case '/admin/bi/insights':
    case '/admin/bi/warehouse':
      pageContent = (
        <BusinessIntelligencePage
          currentPath={sidebar.activePath}
          onNavigate={sidebar.navigateTo}
        />
      )
      break
    case '/admin/spk/kriteria':
    case '/admin/spk/matriks':
      pageContent = (
        <SpkRecommendationPage
          currentPath={sidebar.activePath}
          onNavigate={sidebar.navigateTo}
        />
      )
      break
    case '/admin/sistem/pelanggan':
      pageContent = (
        <CustomersPage
          initialSearch={
            targetedPageSearch?.path === '/admin/sistem/pelanggan'
              ? targetedPageSearch.query
              : undefined
          }
          searchTriggerKey={
            targetedPageSearch?.path === '/admin/sistem/pelanggan'
              ? targetedPageSearch.nonce
              : undefined
          }
        />
      )
      break
    case '/admin/sistem/pengaturan':
      pageContent = <SettingsPage onNavigate={sidebar.navigateTo} />
      break
    default:
      pageContent = (
        <DashboardPage
          searchQuery={searchQuery}
          onNavigate={sidebar.navigateTo}
          actionNotice={actionNotice}
          onClearActionNotice={() => setActionNotice(null)}
          activePath={sidebar.activePath}
        />
      )
      break
  }

  return (
    <ProtectedRoute
      onNavigateToLogin={() => sidebar.navigateTo('/admin/login')}
      onNavigateToDashboard={() => sidebar.navigateTo('/admin/dashboard')}
    >
      <AdminLayout
        isCollapsed={sidebar.isCollapsed}
        isMobileOpen={sidebar.isMobileOpen}
        expandedDropdowns={sidebar.expandedDropdowns}
        activePath={sidebar.activePath}
        breadcrumbText={breadcrumbText}
        parentBreadcrumbLabel={parentBreadcrumbLabel}
        parentBreadcrumbPath={parentBreadcrumbPath}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectSearchResult={handleSelectGlobalSearchResult}
        onToggleCollapse={sidebar.toggleSidebarCollapse}
        onToggleMobileMenu={sidebar.toggleMobileSidebar}
        onCloseMobileMenu={sidebar.closeMobileSidebar}
        onToggleDropdown={sidebar.toggleDropdown}
        onCloseDropdown={sidebar.closeDropdown}
        onNavigate={sidebar.navigateTo}
        onLogoutClick={() => setIsLogoutDialogOpen(true)}
      >
        {sidebar.isRouteTransitioning ? (
          <PageContentSkeleton
            variant={resolveSkeletonVariant(sidebar.activePath)}
          />
        ) : (
          pageContent
        )}
      </AdminLayout>

      <ConfirmDialog
        open={isLogoutDialogOpen}
        title="Konfirmasi Keluar Sesi"
        confirmLabel="Ya, Keluar"
        cancelLabel="Batal"
        confirmVariant="danger"
        onConfirm={async () => {
          setIsLogoutDialogOpen(false)
          await logout()
          sidebar.navigateTo('/admin/login')
        }}
        onCancel={() => setIsLogoutDialogOpen(false)}
      >
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
          Apakah Anda yakin ingin mengakhiri sesi administrator ini? Anda harus masuk kembali dengan akun <strong>ADMIN</strong> untuk mengakses konsol manajemen.
        </p>
      </ConfirmDialog>
    </ProtectedRoute>
  )
}

function normalizeAdminTelemetryRoute(rawPath: string): string {
  if (rawPath === '/' || rawPath === '/admin' || rawPath === '/admin/') {
    return '/admin/dashboard'
  }
  if (rawPath === '/login') {
    return '/admin/login'
  }
  return rawPath
}

function AdminVercelTelemetry() {
  const [route, setRoute] = useState<string>(() =>
    normalizeAdminTelemetryRoute(window.location.pathname),
  )

  useEffect(() => {
    const handleRouteChange = () => {
      setRoute(normalizeAdminTelemetryRoute(window.location.pathname))
    }

    window.addEventListener('popstate', handleRouteChange)
    return () => window.removeEventListener('popstate', handleRouteChange)
  }, [])

  return (
    <>
      <Analytics />
      <SpeedInsights route={route} />
    </>
  )
}

export function App() {
  return (
    <AuthProvider>
      <AdminAppContent />
      <AdminToaster />
      <AdminVercelTelemetry />
    </AuthProvider>
  )
}

export default App
