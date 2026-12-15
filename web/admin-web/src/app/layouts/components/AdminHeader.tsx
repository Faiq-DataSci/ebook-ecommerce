import { useEffect, useMemo, useState } from 'react'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { AdminPopover, AppIcon } from '../../../shared/components/ui'
import { useAdminNotifications } from '../../hooks/useAdminNotifications'
import type { GlobalSearchResultItem } from '../../services/adminGlobalSearch.service'
import { AdminCommandPalette } from './AdminCommandPalette'

interface AdminHeaderProps {
  isSidebarCollapsed: boolean
  breadcrumbText: string
  parentBreadcrumbLabel?: string
  parentBreadcrumbPath?: string
  searchQuery: string
  onSearchChange: (value: string) => void
  onSelectSearchResult?: (result: GlobalSearchResultItem) => void
  onToggleMobileMenu: () => void
  onNavigate?: (path: string) => void
}

type NotificationTabFilter = 'all' | 'attention' | 'operasional' | 'sistem'

export function AdminHeader({
  isSidebarCollapsed,
  breadcrumbText,
  parentBreadcrumbLabel,
  parentBreadcrumbPath,
  onSelectSearchResult,
  onToggleMobileMenu,
  onNavigate,
}: AdminHeaderProps) {
  // Notification panel state (100% live from backend + session activities)
  const [isNotifOpen, setIsNotifOpen] = useState<boolean>(false)
  const [notifFilter, setNotifFilter] = useState<NotificationTabFilter>('all')
  const [notificationListRef] = useAutoAnimate<HTMLDivElement>({
    duration: 160,
    easing: 'ease-out',
  })
  const {
    items: notifications,
    attentionCount,
    isLoading: isLoadingNotif,
    errorMessage: notifError,
    refresh: refreshNotifications,
  } = useAdminNotifications()

  // Command Palette state (Ctrl+K / Cmd+K)
  const [isCommandOpen, setIsCommandOpen] = useState<boolean>(false)

  const operationalCount = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.section === 'pesanan' ||
          n.section === 'keuangan' ||
          n.section === 'katalog',
      ).length,
    [notifications],
  )

  const systemSectionCount = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.section === 'rekomendasi' ||
          n.section === 'laporan' ||
          n.section === 'sistem',
      ).length,
    [notifications],
  )

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (notifFilter === 'attention') return item.needsAttention
      if (notifFilter === 'operasional') {
        return (
          item.section === 'pesanan' ||
          item.section === 'keuangan' ||
          item.section === 'katalog'
        )
      }
      if (notifFilter === 'sistem') {
        return (
          item.section === 'rekomendasi' ||
          item.section === 'laporan' ||
          item.section === 'sistem'
        )
      }
      return true
    })
  }, [notifications, notifFilter])

  // Support Ctrl+K / Cmd+K shortcut to open Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsNotifOpen(false)
        setIsCommandOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handlePickSearchResult = (item: GlobalSearchResultItem) => {
    setIsCommandOpen(false)
    if (onSelectSearchResult) {
      onSelectSearchResult(item)
    } else if (onNavigate) {
      onNavigate(item.targetPath)
    }
  }

  const handleOpenCommandPalette = () => {
    setIsNotifOpen(false)
    setIsCommandOpen(true)
  }

  const handleNotifOpenChange = (nextOpen: boolean) => {
    setIsNotifOpen(nextOpen)
    if (nextOpen) {
      setIsCommandOpen(false)
      void refreshNotifications()
    }
  }

  const handleOpenNotificationTarget = (targetPath: string) => {
    setIsNotifOpen(false)
    setIsCommandOpen(false)
    onNavigate?.(targetPath)
  }

  return (
    <header
      id="top-header"
      className={`top-header ${
        isSidebarCollapsed ? 'is-sidebar-collapsed' : ''
      }`}
    >
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-trigger nb-btn"
          aria-label="Buka menu navigasi"
          onClick={() => {
            setIsCommandOpen(false)
            onToggleMobileMenu()
          }}
        >
          <AppIcon name="menu" size={20} />
        </button>

        <div className="breadcrumb-box">
          <nav className="breadcrumb-nav" aria-label="Breadcrumb">
            <button
              type="button"
              className="breadcrumb-link"
              onClick={() => onNavigate && onNavigate('/admin/dashboard')}
              title="Ke Dashboard Utama"
            >
              ADMIN
            </button>
            {parentBreadcrumbLabel && (
              <>
                <span className="breadcrumb-sep" aria-hidden="true">
                  /
                </span>
                {parentBreadcrumbPath && onNavigate ? (
                  <button
                    type="button"
                    className="breadcrumb-link"
                    onClick={() => onNavigate(parentBreadcrumbPath)}
                    title={`Ke ${parentBreadcrumbLabel}`}
                  >
                    {parentBreadcrumbLabel}
                  </button>
                ) : (
                  <span className="breadcrumb-parent">{parentBreadcrumbLabel}</span>
                )}
              </>
            )}
            <span className="breadcrumb-sep" aria-hidden="true">
              /
            </span>
            <span className="breadcrumb-current" aria-current="page">
              {breadcrumbText}
            </span>
          </nav>
        </div>
      </div>

      {/* Pemicu Command Palette Global Admin (Ctrl+K) */}
      <div
        id="header-search-region"
        className="header-search-wrap"
        role="search"
        aria-label="Pencarian global admin"
      >
        <button
          type="button"
          className="header-cmdk-trigger"
          onClick={handleOpenCommandPalette}
          aria-label="Buka pencarian cepat admin (Ctrl+K)"
          aria-haspopup="dialog"
          aria-expanded={isCommandOpen}
        >
          <span className="header-cmdk-placeholder">
            Cari menu, e-book, pesanan, penulis, pelanggan...
          </span>
          <kbd className="header-cmdk-kbd">Ctrl+K</kbd>
        </button>
      </div>

      <div className="header-right">
        <button
          type="button"
          className="mobile-search-trigger nb-btn"
          aria-label="Buka pencarian cepat (Ctrl+K)"
          aria-haspopup="dialog"
          aria-expanded={isCommandOpen}
          title="Cari menu, e-book, pesanan, penulis, pelanggan (Ctrl+K)"
          onClick={handleOpenCommandPalette}
        >
          <AppIcon name="search" size={18} />
        </button>

        <div id="notification-container" className="notification-container">
          <AdminPopover
            open={isNotifOpen}
            onOpenChange={handleNotifOpenChange}
            align="end"
            sideOffset={8}
            contentClassName="notification-dropdown"
            ariaLabel="Notifikasi dan Ringkasan Status Menu"
            trigger={
              <button
                type="button"
                aria-label="Notifikasi dan Ringkasan Aktivitas"
                aria-expanded={isNotifOpen}
                aria-haspopup="dialog"
                className="notification-btn nb-btn"
                style={{
                  width: 'auto',
                  padding: '0 12px',
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  fontFamily: 'var(--font-heading)',
                }}
                title="Ringkasan status seluruh menu dan aktivitas admin"
              >
                <AppIcon name="notifications" size={15} />
                <span className="notification-btn-label">Notifikasi</span>
                <span
                  className={`notification-badge ${attentionCount === 0 ? 'is-clear' : ''}`}
                  style={{ position: 'static' }}
                >
                  {attentionCount}
                </span>
              </button>
            }
          >
            <div className="notification-dropdown-header">
                <div className="notification-dropdown-title">
                  <span>Notifikasi</span>
                </div>
                <div className="notification-header-badges">
                  <span className="notification-new-tag">
                    {attentionCount > 0 ? `${attentionCount} PERHATIAN` : 'SEMUA AMAN'}
                  </span>
                  <button
                    type="button"
                    className="notification-refresh-btn"
                    onClick={() => void refreshNotifications()}
                    disabled={isLoadingNotif}
                    title="Muat ulang data notifikasi terbaru"
                  >
                    {isLoadingNotif ? '...' : 'Muat Ulang'}
                  </button>
                </div>
              </div>

              <div className="notification-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={notifFilter === 'all'}
                  className={`notification-tab-btn ${notifFilter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setNotifFilter('all')}
                >
                  Semua ({notifications.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={notifFilter === 'attention'}
                  className={`notification-tab-btn ${notifFilter === 'attention' ? 'is-active' : ''}`}
                  onClick={() => setNotifFilter('attention')}
                >
                  Perhatian ({attentionCount})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={notifFilter === 'operasional'}
                  className={`notification-tab-btn ${notifFilter === 'operasional' ? 'is-active' : ''}`}
                  onClick={() => setNotifFilter('operasional')}
                >
                  Toko ({operationalCount})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={notifFilter === 'sistem'}
                  className={`notification-tab-btn ${notifFilter === 'sistem' ? 'is-active' : ''}`}
                  onClick={() => setNotifFilter('sistem')}
                >
                  Sistem ({systemSectionCount})
                </button>
              </div>

              {notifError && (
                <div className="notification-error-box" role="alert">
                  <span>{notifError}</span>
                </div>
              )}

              <div ref={notificationListRef} className="notification-list">
                {isLoadingNotif && notifications.length === 0 ? (
                  <div className="notification-empty">
                    Memuat status terbaru dari seluruh menu...
                  </div>
                ) : filteredNotifications.length === 0 ? (
                  <div className="notification-empty">
                    {notifFilter === 'attention'
                      ? 'Tidak ada hal yang perlu perhatian saat ini.'
                      : 'Belum ada notifikasi pada kategori ini.'}
                  </div>
                ) : (
                  filteredNotifications.map((item) => {
                    let badgeClass = 'notification-badge-system'
                    if (item.tone === 'alert') {
                      badgeClass = 'notification-badge-alert'
                    } else if (item.tone === 'activity') {
                      badgeClass = 'notification-badge-admin'
                    } else if (item.section === 'rekomendasi') {
                      badgeClass = 'notification-badge-saw'
                    }

                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`notification-item ${item.needsAttention ? 'is-unread' : ''}`}
                        onClick={() => handleOpenNotificationTarget(item.targetPath)}
                      >
                        <div className="notification-item-top">
                          <div className="notification-item-badges">
                            <span className={badgeClass}>
                              <span>{item.badgeLabel}</span>
                            </span>
                            {item.needsAttention && (
                              <span className="notification-unread-chip">
                                PERHATIAN
                              </span>
                            )}
                            {item.isActivity && (
                              <span className="notification-activity-chip">
                                BARU
                              </span>
                            )}
                          </div>
                          <span className="notification-item-time">
                            {item.timestampLabel}
                          </span>
                        </div>
                        <span className="notification-item-title">
                          {item.title}
                        </span>
                        <p className="notification-item-desc">
                          {item.description}
                        </p>
                        <span className="notification-item-meta">{item.meta}</span>
                      </button>
                    )
                  })
                )}
              </div>
          </AdminPopover>
        </div>
      </div>

      <AdminCommandPalette
        open={isCommandOpen}
        onOpenChange={setIsCommandOpen}
        onSelectResult={handlePickSearchResult}
      />
    </header>
  )
}
