import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { AppIcon } from '../../../shared/components/ui'
import type { SidebarNavEntryDropdown } from '../../../shared/types/navigation'

interface SidebarDropdownProps {
  dropdown: SidebarNavEntryDropdown
  isOpen: boolean
  isSidebarCollapsed: boolean
  activePath: string
  onToggle: (dropdownId: string) => void
  onClose: (dropdownId: string) => void
  onNavigate: (path: string) => void
}

interface FlyoutPosition {
  top: number
  left: number
}

const FLYOUT_CLOSE_DELAY_MS = 160

export function SidebarDropdown({
  dropdown,
  isOpen,
  isSidebarCollapsed,
  activePath,
  onToggle,
  onClose,
  onNavigate,
}: SidebarDropdownProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const groupRef = useRef<HTMLDivElement | null>(null)
  const closeTimerRef = useRef<number | null>(null)
  const [isFlyoutOpen, setIsFlyoutOpen] = useState(false)
  const [flyoutPosition, setFlyoutPosition] = useState<FlyoutPosition | null>(
    null,
  )

  const flyoutId = `${dropdown.id}-flyout`
  const hasActiveChild = dropdown.children.some(
    (child) => child.path === activePath,
  )
  const effectiveOpen = isOpen && !isSidebarCollapsed
  const isFlyoutShown =
    isSidebarCollapsed && isFlyoutOpen && flyoutPosition !== null
  const isTriggerExpanded = isSidebarCollapsed ? isFlyoutShown : effectiveOpen

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer])

  const updateFlyoutPosition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return

    const triggerRect = trigger.getBoundingClientRect()
    const sidebarRect = document
      .getElementById('main-sidebar')
      ?.getBoundingClientRect()
    const left = (sidebarRect ? sidebarRect.right : triggerRect.right) + 8
    const estimatedHeight = 64 + dropdown.children.length * 48 + 16
    const preferredTop = triggerRect.top - 6
    const maxTop = Math.max(8, window.innerHeight - estimatedHeight - 8)
    const top = Math.min(Math.max(8, preferredTop), maxTop)

    setFlyoutPosition({ top, left })
  }, [dropdown.children.length])

  const openFlyout = useCallback(() => {
    clearCloseTimer()
    updateFlyoutPosition()
    setIsFlyoutOpen(true)
  }, [clearCloseTimer, updateFlyoutPosition])

  const closeFlyout = useCallback(() => {
    clearCloseTimer()
    setIsFlyoutOpen(false)
  }, [clearCloseTimer])

  // Flyout terlipat: reposisi saat viewport berubah, tutup saat klik luar / Escape
  useEffect(() => {
    if (!isSidebarCollapsed || !isFlyoutOpen) return

    const handleViewportChange = () => updateFlyoutPosition()
    const handleOutsidePointerDown = (event: globalThis.MouseEvent) => {
      if (groupRef.current && !groupRef.current.contains(event.target as Node)) {
        closeFlyout()
      }
    }
    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeFlyout()
        triggerRef.current?.focus()
      }
    }

    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('scroll', handleViewportChange, true)
    document.addEventListener('mousedown', handleOutsidePointerDown)
    document.addEventListener('keydown', handleDocumentKeyDown)

    return () => {
      window.removeEventListener('resize', handleViewportChange)
      window.removeEventListener('scroll', handleViewportChange, true)
      document.removeEventListener('mousedown', handleOutsidePointerDown)
      document.removeEventListener('keydown', handleDocumentKeyDown)
    }
  }, [isSidebarCollapsed, isFlyoutOpen, updateFlyoutPosition, closeFlyout])

  const handleMouseEnter = () => {
    if (!isSidebarCollapsed) return
    clearCloseTimer()
    if (!isFlyoutOpen) openFlyout()
  }

  const handleMouseLeave = () => {
    if (!isSidebarCollapsed) return
    clearCloseTimer()
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      setIsFlyoutOpen(false)
    }, FLYOUT_CLOSE_DELAY_MS)
  }

  const handleFocus = () => {
    if (!isSidebarCollapsed) return
    if (!isFlyoutOpen) openFlyout()
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!isSidebarCollapsed || !isFlyoutOpen) return
    const nextTarget = event.relatedTarget as Node | null
    if (!nextTarget || !groupRef.current?.contains(nextTarget)) {
      closeFlyout()
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return
    if (isSidebarCollapsed && isFlyoutShown) {
      event.stopPropagation()
      closeFlyout()
      triggerRef.current?.focus()
    } else if (!isSidebarCollapsed && isOpen) {
      event.stopPropagation()
      onClose(dropdown.id)
      triggerRef.current?.focus()
    }
  }

  const handleTriggerClick = () => {
    if (!isSidebarCollapsed) {
      onToggle(dropdown.id)
      return
    }
    openFlyout()
  }

  const handleSubmenuClick = (
    event: MouseEvent<HTMLAnchorElement>,
    path: string,
  ) => {
    event.preventDefault()
    if (isSidebarCollapsed) closeFlyout()
    onNavigate(path)
  }

  return (
    <div
      ref={groupRef}
      className="accordion-group"
      onKeyDown={handleKeyDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`accordion-trigger nb-btn ${isTriggerExpanded ? 'is-open' : ''} ${
          hasActiveChild && !isTriggerExpanded ? 'has-active-child' : ''
        }`}
        data-target={dropdown.id}
        title={isSidebarCollapsed ? `${dropdown.label} — buka submenu` : dropdown.label}
        aria-label={isSidebarCollapsed ? dropdown.label : undefined}
        aria-expanded={isTriggerExpanded}
        aria-controls={
          isSidebarCollapsed
            ? isFlyoutShown
              ? flyoutId
              : undefined
            : dropdown.id
        }
        onClick={handleTriggerClick}
      >
        <span className="sidebar-item-left">
          <AppIcon
            name={dropdown.icon}
            size={20}
            className="sidebar-item-icon"
          />
          <span className="sidebar-label sidebar-item-label">
            {dropdown.label}
          </span>
        </span>
        <AppIcon
          name="expand_more"
          size={18}
          className="sidebar-label menu-chevron"
        />
      </button>

      {!isSidebarCollapsed && (
        <div
          id={dropdown.id}
          role="region"
          aria-label={`Submenu ${dropdown.label}`}
          aria-hidden={!effectiveOpen}
          className={`submenu-container ${effectiveOpen ? 'open' : ''}`}
        >
          <div className="submenu-inner">
            {dropdown.children.map((child) => {
              const isChildActive = child.path === activePath
              return (
                <a
                  key={child.id}
                  href={child.path}
                  onClick={(e) => handleSubmenuClick(e, child.path)}
                  className={`submenu-link ${dropdown.hoverVariant} ${
                    isChildActive ? 'is-active' : ''
                  }`}
                  aria-current={isChildActive ? 'page' : undefined}
                  tabIndex={effectiveOpen ? 0 : -1}
                >
                  <span className="sidebar-label submenu-link-label">
                    <span className="submenu-link-text">{child.label}</span>
                  </span>
                </a>
              )
            })}
          </div>
        </div>
      )}

      {isFlyoutShown && flyoutPosition && (
        <div
          id={flyoutId}
          role="region"
          aria-label={`Submenu ${dropdown.label}`}
          className="sidebar-flyout"
          style={{ top: flyoutPosition.top, left: flyoutPosition.left }}
        >
          <div className="sidebar-flyout-header">
            <span className="sidebar-flyout-title">{dropdown.label}</span>
            <span className="sidebar-flyout-hint">Pilih halaman</span>
          </div>
          <div className="sidebar-flyout-list">
            {dropdown.children.map((child) => {
              const isChildActive = child.path === activePath
              return (
                <a
                  key={child.id}
                  href={child.path}
                  onClick={(e) => handleSubmenuClick(e, child.path)}
                  className={`submenu-link sidebar-flyout-link ${dropdown.hoverVariant} ${
                    isChildActive ? 'is-active' : ''
                  }`}
                  aria-current={isChildActive ? 'page' : undefined}
                >
                  <span className="submenu-link-label">
                    <span className="submenu-link-text">{child.label}</span>
                  </span>
                </a>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
