import { AppIcon } from '../../../shared/components/ui'

interface SidebarFooterProps {
  displayName: string
  initials: string
  identityText: string
  isSimulation: boolean
  onLogoutClick: () => void
}

export function SidebarFooter({
  displayName,
  initials,
  identityText,
  isSimulation,
  onLogoutClick,
}: SidebarFooterProps) {
  return (
    <div className="sidebar-footer">
      <div
        className="sidebar-user-card"
        title={isSimulation ? `${displayName} (${identityText})` : `${displayName} · ${identityText}`}
      >
        <div className="sidebar-user-left">
          <div className="sidebar-user-avatar" aria-hidden="true">
            {initials}
          </div>
          <div className="sidebar-label sidebar-user-meta">
            <span className="sidebar-user-name">{displayName}</span>
            <span className="sidebar-user-id">
              {isSimulation ? 'DATA SIMULASI' : identityText}
            </span>
          </div>
        </div>
        <span
          className={`sidebar-label sidebar-user-status ${isSimulation ? 'is-simulation' : 'is-live'}`}
          aria-hidden="true"
        />
      </div>

      <button
        type="button"
        onClick={onLogoutClick}
        className="sidebar-logout-btn nb-btn nb-btn-logout"
        title="Keluar dari konsol admin"
      >
        <AppIcon name="logout" size={18} className="sidebar-logout-icon" />
        <span className="sidebar-label">Keluar</span>
      </button>
    </div>
  )
}
