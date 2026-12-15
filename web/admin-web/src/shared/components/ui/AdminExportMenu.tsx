import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { AdminPopover } from './AdminPopover'
import { AppIcon } from './AppIcon'

export interface AdminExportMenuItem {
  id: string
  label: string
  tag?: string
  tagAccent?: boolean
  description: string
}

export interface AdminExportMenuProps {
  label: string
  busyLabel?: string
  menuAriaLabel?: string
  isExporting?: boolean
  disabled?: boolean
  disabledReason?: string
  triggerClassName?: string
  triggerStyle?: CSSProperties
  items: AdminExportMenuItem[]
  onSelect: (id: string) => void
}

/**
 * Menu ekspor bersama (neo-brutalism) untuk halaman admin.
 * Item menu dipilih melalui callback `onSelect`; pemuatan library berat
 * tetap ditangani oleh pemanggil secara dinamis.
 */
export function AdminExportMenu({
  label,
  busyLabel = 'Menyiapkan Berkas...',
  menuAriaLabel = 'Pilih format unduhan laporan',
  isExporting = false,
  disabled = false,
  disabledReason,
  triggerClassName = 'nb-btn bi-btn is-compact',
  triggerStyle,
  items,
  onSelect,
}: AdminExportMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const menuId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const isDisabled = disabled || isExporting

  const handleSelect = (id: string) => {
    setIsOpen(false)
    onSelect(id)
  }

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const menuItems = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
    )
    if (menuItems.length === 0) return
    event.preventDefault()
    const activeIndex = menuItems.indexOf(document.activeElement as HTMLButtonElement)
    const delta = event.key === 'ArrowDown' ? 1 : -1
    const nextIndex = (activeIndex + delta + menuItems.length) % menuItems.length
    menuItems[nextIndex]?.focus()
  }

  return (
    <div className="aw-export-menu">
      <AdminPopover
        open={isOpen && !isDisabled}
        onOpenChange={(nextOpen) => {
          if (isDisabled) {
            setIsOpen(false)
            return
          }
          setIsOpen(nextOpen)
        }}
        align="end"
        sideOffset={6}
        contentClassName="aw-export-menu-list"
        ariaLabel={menuAriaLabel}
        trigger={
          <button
            type="button"
            className={`${triggerClassName} aw-export-trigger`}
            style={triggerStyle}
            aria-haspopup="menu"
            aria-expanded={isOpen && !isDisabled}
            aria-controls={menuId}
            aria-label={isExporting ? busyLabel : label}
            disabled={isDisabled}
            title={isDisabled ? disabledReason : label}
          >
            <span>{isExporting ? busyLabel : label}</span>
            <AppIcon
              name={isOpen && !isDisabled ? 'expand_less' : 'expand_more'}
              size={16}
            />
          </button>
        }
      >
        <div
          ref={listRef}
          id={menuId}
          role="menu"
          aria-label={menuAriaLabel}
          onKeyDown={handleMenuKeyDown}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              className="aw-export-option"
              onClick={() => handleSelect(item.id)}
            >
              <span className="aw-export-option-main">
                <strong>{item.label}</strong>
                {item.tag && (
                  <span
                    className={`aw-export-option-tag${item.tagAccent ? ' is-primary' : ''}`}
                  >
                    {item.tag}
                  </span>
                )}
              </span>
              <span className="aw-export-option-desc">{item.description}</span>
            </button>
          ))}
        </div>
      </AdminPopover>
    </div>
  )
}
