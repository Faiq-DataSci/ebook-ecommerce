import { ADMIN_NAVIGATION_GROUPS } from '../../navigation/adminNavigation'
import { useAuth } from '../../../features/authentication/hooks/useAuth'
import { SidebarBrandHeader } from './SidebarBrandHeader'
import { SidebarDropdown } from './SidebarDropdown'
import { SidebarFooter } from './SidebarFooter'
import { SidebarMenuItem } from './SidebarMenuItem'

interface AdminSidebarProps {
  isCollapsed: boolean
  isMobileOpen: boolean
  expandedDropdowns: Record<string, boolean>
  activePath: string
  onToggleCollapse: () => void
  onToggleDropdown: (dropdownId: string) => void
  onCloseDropdown: (dropdownId: string) => void
  onNavigate: (path: string) => void
  onLogoutClick: () => void
}

function stripSimulationMarker(rawName?: string): string {
  if (!rawName) return ''
  return rawName.replace(/^DATA SIMULASI\s*[-—:]*\s*/i, '').trim()
}

function fallbackDisplayName(email?: string): string {
  const localPart = email?.split('@')[0]?.trim()
  if (!localPart) return 'Administrator Toko'
  return localPart
    .split(/[._\-+]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function getInitials(displayName?: string): string {
  if (!displayName) return 'AD'
  return displayName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export function AdminSidebar({
  isCollapsed,
  isMobileOpen,
  expandedDropdowns,
  activePath,
  onToggleCollapse,
  onToggleDropdown,
  onCloseDropdown,
  onNavigate,
  onLogoutClick,
}: AdminSidebarProps) {
  const { user } = useAuth()
  const displayName =
    stripSimulationMarker(user?.fullName) || fallbackDisplayName(user?.email)
  const initials = getInitials(displayName)
  const identityText = user?.email || 'Administrator'

  return (
    <aside
      id="main-sidebar"
      aria-label="Navigasi Utama Admin"
      className={`admin-sidebar ${isCollapsed ? 'is-collapsed' : ''} ${
        isMobileOpen ? 'is-mobile-open' : ''
      }`}
    >
      <div className="sidebar-scroll-area">
        <SidebarBrandHeader
          isCollapsed={isCollapsed}
          onNavigateDashboard={() => onNavigate('/admin/dashboard')}
          onToggleCollapse={onToggleCollapse}
        />

        <div className="sidebar-nav-wrapper">
          <nav className="sidebar-nav" aria-label="Menu Konsol Admin">
            {ADMIN_NAVIGATION_GROUPS.map((group, groupIndex) => {
              const headingId = `sidebar-group-heading-${group.id}`
              return (
                <div
                  key={group.id}
                  role="group"
                  aria-labelledby={headingId}
                  className="sidebar-nav-group"
                >
                  <p
                    id={headingId}
                    className={`sidebar-label sidebar-group-heading ${
                      groupIndex > 0 ? 'mt-group' : ''
                    }`}
                  >
                    {group.heading}
                  </p>

                  {group.entries.map((entry) => {
                    if (entry.type === 'single') {
                      return (
                        <SidebarMenuItem
                          key={entry.id}
                          item={entry}
                          isActive={activePath === entry.path}
                          onNavigate={onNavigate}
                        />
                      )
                    }

                    return (
                      <SidebarDropdown
                        key={`${entry.id}-${isCollapsed ? 'flyout' : 'inline'}`}
                        dropdown={entry}
                        isOpen={Boolean(expandedDropdowns[entry.id])}
                        isSidebarCollapsed={isCollapsed}
                        activePath={activePath}
                        onToggle={onToggleDropdown}
                        onClose={onCloseDropdown}
                        onNavigate={onNavigate}
                      />
                    )
                  })}
                </div>
              )
            })}
          </nav>
        </div>
      </div>

      <SidebarFooter
        displayName={displayName}
        initials={initials}
        identityText={identityText}
        isSimulation={Boolean(user?.isSimulation)}
        onLogoutClick={onLogoutClick}
      />
    </aside>
  )
}
