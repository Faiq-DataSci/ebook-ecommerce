import { useConfirmableAction } from '../hooks/useConfirmableAction'

interface BiWarehouseStatusBarProps {
  lastSyncedAt: string | null
  latestSalesDateInDw: string | null
  isInSync: boolean
  pendingSyncItems: number
  factSalesCount: number
  isRunningEtl: boolean
  onRunEtl?: () => void
  onOpenWarehouse?: () => void
}

function formatTimestampId(iso: string | null): string {
  if (!iso) return 'Belum pernah diperbarui'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

const NOOP = () => {}

export function BiWarehouseStatusBar({
  lastSyncedAt,
  latestSalesDateInDw,
  isInSync,
  pendingSyncItems,
  factSalesCount,
  isRunningEtl,
  onRunEtl,
  onOpenWarehouse,
}: BiWarehouseStatusBarProps) {
  const { isConfirming: isConfirmingFull, request: requestFull, cancel: cancelFull } =
    useConfirmableAction(onRunEtl ?? NOOP)

  return (
    <div className="bi-dw-status-bar" aria-label="Status Data Laporan">
      <div className="bi-dw-status-left">
        <span className={`bi-status-chip ${isInSync ? 'is-synced' : 'is-stale'}`}>
          {isInSync
            ? 'Data Sudah Terbaru'
            : `${pendingSyncItems} penjualan baru belum masuk laporan`}
        </span>
        <span className="bi-meta-text">
          Terakhir diperbarui: <strong>{formatTimestampId(lastSyncedAt)}</strong> · Data
          penjualan terakhir:{' '}
          <strong className="font-mono-nb">{latestSalesDateInDw ?? '-'}</strong> ·{' '}
          {factSalesCount.toLocaleString('id-ID')} buku terjual tercatat
        </span>
      </div>

      {(onOpenWarehouse || onRunEtl) && (
        <div className="bi-hero-actions">
          {onOpenWarehouse && (
            <button
              type="button"
              className="nb-btn bi-btn is-ghost is-compact"
              onClick={onOpenWarehouse}
            >
              Kelola Pusat Data
            </button>
          )}
          {onRunEtl &&
            (isConfirmingFull ? (
              <>
                <button
                  type="button"
                  className="nb-btn bi-btn is-primary is-compact"
                  onClick={requestFull}
                  disabled={isRunningEtl}
                  title="Klik sekali lagi untuk menjalankan pembaruan data lengkap"
                >
                  {isRunningEtl ? 'Sedang Memperbarui...' : 'Yakin? Klik Lagi untuk Jalankan'}
                </button>
                <button
                  type="button"
                  className="nb-btn bi-btn is-ghost is-compact"
                  onClick={cancelFull}
                  disabled={isRunningEtl}
                >
                  Batal
                </button>
              </>
            ) : (
              <button
                type="button"
                className="nb-btn bi-btn is-primary is-compact"
                onClick={requestFull}
                disabled={isRunningEtl}
                title="Perbaruan lengkap memuat ulang seluruh data laporan; klik dua kali untuk konfirmasi."
              >
                {isRunningEtl ? 'Sedang Memperbarui...' : 'Perbarui Data Laporan'}
              </button>
            ))}
        </div>
      )}
    </div>
  )
}
