import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useAdminNotifications } from '../../hooks/useAdminNotifications'
import {
  getQuickSearchMenus,
  searchAdminGlobally,
  searchMenusOnly,
  type GlobalSearchResultItem,
} from '../../services/adminGlobalSearch.service'

interface AdminHeaderProps {
  isSidebarCollapsed: boolean
  breadcrumbText: string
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
  searchQuery,
  onSearchChange,
  onSelectSearchResult,
  onToggleMobileMenu,
  onNavigate,
}: AdminHeaderProps) {
  // Notification panel state (100% live from backend + session activities)
  const [isNotifOpen, setIsNotifOpen] = useState<boolean>(false)
  const [notifFilter, setNotifFilter] = useState<NotificationTabFilter>('all')
  const notifContainerRef = useRef<HTMLDivElement | null>(null)
  const {
    items: notifications,
    attentionCount,
    isLoading: isLoadingNotif,
    errorMessage: notifError,
    refresh: refreshNotifications,
  } = useAdminNotifications()

  // Global search state (derived instant menus + async live server search)
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false)
  const [remoteSearch, setRemoteSearch] = useState<{
    query: string
    results: GlobalSearchResultItem[]
    backendUnavailable: boolean
    isSearching: boolean
  }>({
    query: '',
    results: [],
    backendUnavailable: false,
    isSearching: false,
  })
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0)
  const searchContainerRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  const trimmedQuery = searchQuery.trim()
  const instantMenuResults = useMemo(
    () => (trimmedQuery ? searchMenusOnly(trimmedQuery) : getQuickSearchMenus()),
    [trimmedQuery],
  )
  const searchResults = useMemo(() => {
    if (trimmedQuery.length < 2) return instantMenuResults
    return remoteSearch.query === trimmedQuery
      ? remoteSearch.results
      : instantMenuResults
  }, [trimmedQuery, instantMenuResults, remoteSearch])

  const isSearching =
    isSearchOpen &&
    trimmedQuery.length >= 2 &&
    (remoteSearch.query !== trimmedQuery || remoteSearch.isSearching)

  const searchBackendOffline =
    trimmedQuery.length >= 2 &&
    remoteSearch.query === trimmedQuery &&
    remoteSearch.backendUnavailable

  const safeHighlightedIndex =
    searchResults.length > 0
      ? Math.min(highlightedIndex, searchResults.length - 1)
      : 0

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

  // Debounced live global search across menu, e-book, pesanan, kategori, penulis, pelanggan
  useEffect(() => {
    if (!isSearchOpen || trimmedQuery.length < 2) return

    let cancelled = false
    const timer = window.setTimeout(() => {
      setRemoteSearch((prev) => ({
        ...prev,
        query: trimmedQuery,
        isSearching: true,
      }))

      void searchAdminGlobally(trimmedQuery)
        .then((res) => {
          if (cancelled) return
          setRemoteSearch({
            query: trimmedQuery,
            results: res.results,
            backendUnavailable: res.backendUnavailable,
            isSearching: false,
          })
        })
        .catch(() => {
          if (cancelled) return
          setRemoteSearch({
            query: trimmedQuery,
            results: searchMenusOnly(trimmedQuery),
            backendUnavailable: true,
            isSearching: false,
          })
        })
    }, 240)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [trimmedQuery, isSearchOpen])

  // Support Ctrl+K / Cmd+K shortcut to focus search bar & Escape to close overlays
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsNotifOpen(false)
        setIsSearchOpen(true)
        searchInputRef.current?.focus()
        searchInputRef.current?.select()
      } else if (e.key === 'Escape') {
        if (isNotifOpen) setIsNotifOpen(false)
        if (isSearchOpen) {
          setIsSearchOpen(false)
          searchInputRef.current?.blur()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isNotifOpen, isSearchOpen])

  // Close dropdown panels on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target as Node)
      ) {
        setIsNotifOpen(false)
      }
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handlePickSearchResult = (item: GlobalSearchResultItem) => {
    setIsSearchOpen(false)
    if (onSelectSearchResult) {
      onSelectSearchResult(item)
    } else if (onNavigate) {
      onNavigate(item.targetPath)
    }
  }

  const handleSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (!isSearchOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsSearchOpen(true)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex((prev) =>
        searchResults.length > 0 ? (prev + 1) % searchResults.length : 0,
      )
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex((prev) =>
        searchResults.length > 0
          ? (prev - 1 + searchResults.length) % searchResults.length
          : 0,
      )
    } else if (e.key === 'Enter' && searchResults.length > 0) {
      e.preventDefault()
      const chosen = searchResults[safeHighlightedIndex] ?? searchResults[0]
      if (chosen) handlePickSearchResult(chosen)
    }
  }

  const handleToggleNotif = () => {
    const next = !isNotifOpen
    setIsNotifOpen(next)
    if (next) {
      setIsSearchOpen(false)
      void refreshNotifications()
    }
  }

  const handleOpenNotificationTarget = (targetPath: string) => {
    setIsNotifOpen(false)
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
          onClick={onToggleMobileMenu}
        >
          <span className="material-symbols-outlined">menu</span>
        </button>

        <div className="breadcrumb-box" aria-label="Breadcrumb">
          <button
            type="button"
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              cursor: onNavigate ? 'pointer' : 'default',
              font: 'inherit',
              color: 'inherit',
            }}
            onClick={() => onNavigate && onNavigate('/admin/dashboard')}
            title="Ke Dashboard Utama"
          >
            <span>ADMIN</span>
          </button>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-current">{breadcrumbText}</span>
        </div>
      </div>

      {/* Pencarian Global Admin (Menu, E-Book, Pesanan, Kategori, Penulis, Pelanggan) */}
      <div ref={searchContainerRef} className="header-search-wrap">
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onFocus={() => {
            setIsNotifOpen(false)
            setIsSearchOpen(true)
          }}
          onChange={(e) => {
            onSearchChange(e.target.value)
            setHighlightedIndex(0)
            if (!isSearchOpen) setIsSearchOpen(true)
          }}
          onKeyDown={handleSearchKeyDown}
          className="header-search-input"
          placeholder="Cari menu, e-book, pesanan, penulis, pelanggan..."
          aria-label="Cari menu, e-book, pesanan, penulis, atau pelanggan"
          aria-expanded={isSearchOpen}
          aria-controls="global-search-results"
          aria-autocomplete="list"
          role="combobox"
        />

        {searchQuery ? (
          <button
            type="button"
            className="header-search-clear-btn"
            aria-label="Hapus kata pencarian"
            onClick={() => {
              onSearchChange('')
              searchInputRef.current?.focus()
            }}
          >
            ×
          </button>
        ) : (
          <span className="header-search-kbd" aria-hidden="true">
            Ctrl+K
          </span>
        )}

        {isSearchOpen && (
          <div
            id="global-search-results"
            className="global-search-dropdown"
            role="listbox"
            aria-label="Hasil pencarian admin"
          >
            <div className="global-search-header">
              <span>
                {searchQuery.trim()
                  ? isSearching
                    ? `Mencari "${searchQuery.trim()}"...`
                    : `${searchResults.length} hasil untuk "${searchQuery.trim()}"`
                  : 'Akses Cepat Menu Admin'}
              </span>
              <span className="global-search-hint">Enter pilih · Esc tutup</span>
            </div>

            {searchBackendOffline && searchQuery.trim().length >= 2 && (
              <div className="global-search-notice">
                Pencarian data server belum tersedia saat ini. Hasil menu tetap bisa digunakan.
              </div>
            )}

            <div className="global-search-list">
              {searchResults.length === 0 ? (
                <div className="global-search-empty">
                  {isSearching
                    ? 'Sedang mencari di katalog, pesanan, dan pelanggan...'
                    : `Tidak ditemukan hasil untuk "${searchQuery.trim()}". Coba kata kunci lain.`}
                </div>
              ) : (
                searchResults.map((item, index) => {
                  const isHighlighted = index === safeHighlightedIndex
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      className={`global-search-item ${isHighlighted ? 'is-highlighted' : ''}`}
                      onMouseEnter={() => setHighlightedIndex(index)}
                      onClick={() => handlePickSearchResult(item)}
                    >
                      <div className="global-search-item-top">
                        <span className={`global-search-group-tag is-${item.group}`}>
                          {item.groupLabel}
                        </span>
                        {item.badge && (
                          <span className="global-search-status-tag">{item.badge}</span>
                        )}
                      </div>
                      <span className="global-search-item-title">{item.title}</span>
                      <span className="global-search-item-sub">{item.subtitle}</span>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        )}
      </div>

      <div className="header-right">
        <div
          id="notification-container"
          ref={notifContainerRef}
          className="notification-container"
        >
          <button
            type="button"
            aria-label="Notifikasi dan Ringkasan Aktivitas"
            aria-expanded={isNotifOpen}
            aria-haspopup="true"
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
            onClick={handleToggleNotif}
          >
            <span>Notifikasi</span>
            <span
              className={`notification-badge ${attentionCount === 0 ? 'is-clear' : ''}`}
              style={{ position: 'static' }}
            >
              {attentionCount}
            </span>
          </button>

          {isNotifOpen && (
            <div
              className="notification-dropdown"
              role="region"
              aria-label="Notifikasi dan Ringkasan Status Menu"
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

              <div className="notification-list">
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
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
