import { AppIcon } from '../../../shared/components/ui'

interface SidebarBrandHeaderProps {
  isCollapsed: boolean
  onNavigateDashboard: () => void
  onToggleCollapse: () => void
}

export function SidebarBrandHeader({
  isCollapsed,
  onNavigateDashboard,
  onToggleCollapse,
}: SidebarBrandHeaderProps) {
  return (
    <div className="sidebar-brand-header">
      <div className="sidebar-brand-top">
        <button
          type="button"
          className="sidebar-brand-identity"
          onClick={onNavigateDashboard}
          title="Kembali ke Dashboard Utama"
          aria-label="Buku Kita Admin Console — Kembali ke Dashboard"
        >
          <span className="sidebar-logo-box" aria-hidden="true">
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt=""
              className="sidebar-logo-img"
            />
          </span>
          <span className="sidebar-brand-text sidebar-label">
            <span className="sidebar-brand-title">Buku Kita</span>
            <span className="sidebar-brand-subtitle">Admin Console</span>
          </span>
        </button>

        <button
          id="sidebar-toggle-btn"
          type="button"
          className="sidebar-toggle-btn nb-btn"
          title={isCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
          aria-label={isCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
          aria-expanded={!isCollapsed}
          onClick={onToggleCollapse}
        >
          <AppIcon
            id="sidebar-toggle-icon"
            name={
              isCollapsed
                ? 'keyboard_double_arrow_right'
                : 'keyboard_double_arrow_left'
            }
            size={18}
            className="sidebar-toggle-icon"
          />
        </button>
      </div>
    </div>
  )
}
