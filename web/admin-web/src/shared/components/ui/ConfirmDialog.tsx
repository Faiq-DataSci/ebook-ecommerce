import { AdminDialog, AdminDialogTitle } from './AdminDialog'

interface ConfirmDialogProps {
  open: boolean
  title: string
  children: React.ReactNode
  confirmLabel: string
  cancelLabel?: string
  confirmVariant?: 'danger' | 'primary'
  isConfirmDisabled?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Batal',
  confirmVariant = 'primary',
  isConfirmDisabled = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AdminDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel()
      }}
      overlayClassName="nb-dialog-scrim"
      contentClassName="nb-dialog-panel"
      accessibleDescription="Konfirmasi tindakan administrator sebelum perubahan diterapkan."
    >
      <div className="nb-dialog-header">
        <AdminDialogTitle className="nb-dialog-title">{title}</AdminDialogTitle>
        <button
          type="button"
          className="nb-icon-btn nb-btn"
          onClick={onCancel}
          aria-label="Tutup dialog konfirmasi"
        >
          Tutup
        </button>
      </div>

      <div className="nb-dialog-body">{children}</div>

      <div className="nb-dialog-footer">
        <button
          type="button"
          className="nb-btn nb-dialog-btn-secondary"
          onClick={onCancel}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`nb-btn nb-dialog-btn-${confirmVariant}`}
          disabled={isConfirmDisabled}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </AdminDialog>
  )
}
