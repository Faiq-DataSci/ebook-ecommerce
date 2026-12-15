import type { CSSProperties, ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'

export interface AdminDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  overlayClassName?: string
  contentClassName?: string
  contentStyle?: CSSProperties
  preventDismiss?: boolean
  accessibleDescription?: string
  children: ReactNode
}

export function AdminDialog({
  open,
  onOpenChange,
  overlayClassName = 'nb-dialog-scrim',
  contentClassName = 'nb-dialog-panel',
  contentStyle,
  preventDismiss = false,
  accessibleDescription,
  children,
}: AdminDialogProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && preventDismiss) return
        onOpenChange(nextOpen)
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={overlayClassName}>
          <Dialog.Content
            className={contentClassName}
            style={contentStyle}
            aria-describedby={accessibleDescription ? undefined : undefined}
            onEscapeKeyDown={(event) => {
              if (preventDismiss) event.preventDefault()
            }}
            onPointerDownOutside={(event) => {
              if (preventDismiss) event.preventDefault()
            }}
            onInteractOutside={(event) => {
              if (preventDismiss) event.preventDefault()
            }}
          >
            {accessibleDescription && (
              <Dialog.Description className="visually-hidden">
                {accessibleDescription}
              </Dialog.Description>
            )}
            {children}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export const AdminDialogTitle = Dialog.Title
export const AdminDialogDescription = Dialog.Description
