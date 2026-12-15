import { StatusBadge } from '../../../shared/components/ui'
import type { OrderRecord } from '../types/transactionFinance'

interface EbookAccessControlPanelProps {
  order: OrderRecord
  onToggleAccess: (order: OrderRecord) => void
}

export function EbookAccessControlPanel({
  order,
  onToggleAccess,
}: EbookAccessControlPanelProps) {
  return (
    <div className="tf-access-panel">
      <div className="tf-access-header">
        <span className="tf-access-title">
          <span>Izin Baca E-Book Pelanggan</span>
        </span>
        {order.ebookAccessGranted ? (
          order.ebookAccessRevoked ? (
            <StatusBadge status="DINONAKTIFKAN" fill="var(--nb-pink)" textColor="var(--nb-white)" />
          ) : (
            <StatusBadge status="AKTIF" fill="var(--nb-green)" textColor="var(--nb-white)" />
          )
        ) : (
          <StatusBadge status="BELUM AKTIF" fill="var(--nb-muted)" textColor="var(--nb-black)" />
        )}
      </div>

      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
        {order.ebookAccessGranted
          ? order.ebookAccessRevoked
            ? 'Izin baca e-book sedang dinonaktifkan oleh admin. Pelanggan sementara tidak bisa membuka file PDF buku ini.'
            : 'Pelanggan sudah bisa membaca e-book ini secara penuh di aplikasi maupun web.'
          : 'Izin baca belum aktif karena pesanan ini belum dibayar lunas.'}
      </p>

      {order.ebookAccessGranted && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
          <button
            type="button"
            className="tf-action-btn"
            style={{
              backgroundColor: order.ebookAccessRevoked ? 'var(--nb-green)' : 'var(--nb-pink)',
              color: 'var(--nb-white)',
              minHeight: '36px',
              padding: '0 16px',
            }}
            onClick={() => onToggleAccess(order)}
          >
            <span>{order.ebookAccessRevoked ? 'Aktifkan Izin Baca' : 'Nonaktifkan Izin Baca'}</span>
          </button>
        </div>
      )}
    </div>
  )
}
