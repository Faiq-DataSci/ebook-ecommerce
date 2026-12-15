import { AdminDialog, AdminDialogTitle } from '../../../shared/components/ui'
import type { PaymentAuditRecord } from '../types/transactionFinance'

interface RawWebhookModalProps {
  payment: PaymentAuditRecord
  onClose: () => void
  onCopyJson: () => void
}

export function RawWebhookModal({
  payment,
  onClose,
  onCopyJson,
}: RawWebhookModalProps) {
  return (
    <AdminDialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
      overlayClassName="tf-modal-overlay"
      contentClassName="tf-modal-content"
      accessibleDescription="Rincian data mentah webhook pembayaran dari penyedia layanan."
    >
      <div className="tf-modal-header">
        <AdminDialogTitle className="tf-modal-title">
          Detail Data Pembayaran: {payment.paymentCode}
        </AdminDialogTitle>
        <button
          type="button"
          className="tf-action-btn"
          style={{ height: 34, padding: '0 12px', fontSize: 12 }}
          onClick={onClose}
          aria-label="Tutup Dialog"
        >
          Tutup
        </button>
      </div>

        <div className="tf-modal-body">
          <div style={{ fontSize: 13, lineHeight: 1.5 }}>
            Rincian laporan transaksi resmi yang diterima dari penyedia pembayaran{' '}
            <strong>{payment.provider === 'xendit' ? 'Xendit' : 'Simulasi'}</strong>:
          </div>

          <pre className="tf-json-box">
            {JSON.stringify(payment.rawWebhookPayload, null, 2)}
          </pre>

          <div
            style={{
              fontSize: 12.5,
              padding: '10px 14px',
              backgroundColor: 'var(--nb-paper)',
              border: '1.5px solid var(--nb-black)',
            }}
          >
            <span>
              {payment.signatureVerified
                ? 'Keaslian laporan pembayaran ini sudah diperiksa secara otomatis oleh sistem sehingga aman dari perubahan tidak sah.'
                : 'Keaslian data akan diperiksa otomatis oleh sistem setelah pembayaran dikonfirmasi oleh penyedia pembayaran.'}
            </span>
          </div>
        </div>

        <div className="tf-modal-footer">
          <button
            type="button"
            className="tf-action-btn"
            style={{ backgroundColor: 'var(--nb-yellow)', minHeight: '38px', padding: '0 18px' }}
            onClick={onCopyJson}
          >
            <span>Salin Data</span>
          </button>
          <button
            type="button"
            className="tf-action-btn"
            style={{ minHeight: '38px', padding: '0 18px' }}
            onClick={onClose}
          >
            Tutup
          </button>
        </div>
    </AdminDialog>
  )
}
