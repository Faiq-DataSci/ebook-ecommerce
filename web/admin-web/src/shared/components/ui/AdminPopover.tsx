import type { ReactNode } from 'react'
import * as Popover from '@radix-ui/react-popover'

export interface AdminPopoverProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trigger: ReactNode
  children: ReactNode
  contentClassName?: string
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'right' | 'bottom' | 'left'
  sideOffset?: number
  collisionPadding?: number
  ariaLabel?: string
}

export function AdminPopover({
  open,
  onOpenChange,
  trigger,
  children,
  contentClassName,
  align = 'end',
  side = 'bottom',
  sideOffset = 8,
  collisionPadding = 12,
  ariaLabel,
}: AdminPopoverProps) {
  const classes = contentClassName
    ? `nb-popover-content ${contentClassName}`
    : 'nb-popover-content'

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align={align}
          side={side}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          className={classes}
          aria-label={ariaLabel}
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
