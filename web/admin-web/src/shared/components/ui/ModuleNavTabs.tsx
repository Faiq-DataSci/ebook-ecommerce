import { AppIcon } from './AppIcon'

export interface ModuleNavTabItem<T extends string = string> {
  id: T
  label: string
  icon?: string
}

interface ModuleNavTabsProps<T extends string> {
  tabs: ReadonlyArray<ModuleNavTabItem<T>>
  activeTab: T
  onChange: (id: T) => void
  ariaLabel: string
}

export function ModuleNavTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  ariaLabel,
}: ModuleNavTabsProps<T>) {
  return (
    <nav className="aw-module-tabs" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab
        return (
          <button
            key={tab.id}
            type="button"
            className={`aw-module-tab ${isActive ? 'is-active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onChange(tab.id)}
          >
            {tab.icon && (
              <AppIcon
                name={tab.icon}
                size={16}
                className="aw-module-tab-icon"
              />
            )}
            <span>{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
