import { useState } from 'react'
import type { OrderRecord } from '../types/transactionFinance'

export interface WebhookSimulationOutcome {
  ok: boolean
  message: string
  status?: string
  xenditSimulated?: boolean
  xenditPaymentId?: string | null
  durationMs: number
  mode: 'LIVE_TEST_MODE' | 'LOCAL_SIMULATION'
}

interface WebhookSimulatorCardProps {
  orders: OrderRecord[]
  dataSource: 'LIVE' | 'SIMULATION' | 'UNAVAILABLE'
  onFireWebhook: (
    orderNumber: string,
    eventType: 'settlement' | 'expire' | 'cancel',
  ) => Promise<WebhookSimulationOutcome>
}

function formatOrderStatusLabel(status: OrderRecord['status']): string {
  switch (status) {
    case 'PAID':
      return 'Lunas'
    case 'PENDING':
      return 'Menunggu Bayar'
    case 'EXPIRED':
      return 'Kedaluwarsa'
    case 'CANCELLED':
      return 'Dibatalkan'
    case 'FAILED':
      return 'Gagal'
    default:
      return status
  }
}

export function WebhookSimulatorCard({
  orders,
  dataSource,
  onFireWebhook,
}: WebhookSimulatorCardProps) {
  const pendingOrders = orders.filter((o) => o.status === 'PENDING')
  const availableOrders = pendingOrders.length > 0 ? pendingOrders : orders

  const [selectedOrderNo, setSelectedOrderNo] = useState<string>('')
  const [eventType, setEventType] = useState<'settlement' | 'expire' | 'cancel'>('settlement')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [logs, setLogs] = useState<string[]>([
    `[${new Date().toLocaleTimeString('id-ID')}] Siap digunakan. Pilih pesanan yang masih menunggu bayar untuk mencoba alur pembayaran demo.`,
  ])

  const effectiveSelectedOrderNo = orders.some((o) => o.orderNumber === selectedOrderNo)
    ? selectedOrderNo
    : (availableOrders[0]?.orderNumber ?? '')

  const targetOrder =
    orders.find((o) => o.orderNumber === effectiveSelectedOrderNo) || availableOrders[0]
  const isTargetPending = targetOrder?.status === 'PENDING'

  const handleTrigger = async () => {
    if (!targetOrder || isSubmitting) return

    setIsSubmitting(true)
    const timeStr = new Date().toLocaleTimeString('id-ID')
    const actionLabel =
      eventType === 'settlement'
        ? 'Tandai Lunas'
        : eventType === 'expire'
          ? 'Batas Waktu Habis'
          : 'Batalkan Pesanan'

    setLogs((prev) =>
      [
        `[${timeStr}] Memproses uji coba "${actionLabel}" untuk pesanan ${targetOrder.orderNumber}...`,
        ...prev,
      ].slice(0, 14),
    )

    try {
      const outcome = await onFireWebhook(targetOrder.orderNumber, eventType)
      const doneTime = new Date().toLocaleTimeString('id-ID')

      if (outcome.ok) {
        const modeLine = outcome.xenditSimulated
          ? `[${doneTime}] Konfirmasi demo Xendit berhasil${outcome.xenditPaymentId ? ` (Kode: ${outcome.xenditPaymentId})` : ''}.`
          : `[${doneTime}] Mode: ${outcome.mode === 'LIVE_TEST_MODE' ? 'Uji Coba Langsung' : 'DATA SIMULASI Lokal'}.`
        const resultLine = `[${doneTime}] Selesai (${outcome.durationMs} md): ${outcome.message}`
        setLogs((prev) => [resultLine, modeLine, ...prev].slice(0, 14))
      } else {
        const errLine = `[${doneTime}] Gagal (${outcome.durationMs} md): ${outcome.message}`
        setLogs((prev) => [errLine, ...prev].slice(0, 14))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="tf-simulator-card">
      <div className="tf-simulator-top">
        <div className="tf-simulator-info">
          <div className="tf-simulator-title">
            <span>Uji Coba Pembayaran (Mode Demo)</span>
          </div>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--nb-text-muted)', lineHeight: 1.45 }}>
            {dataSource === 'LIVE'
              ? 'Gunakan fitur ini untuk mencoba alur pembayaran tanpa uang sungguhan. Jika dipilih "Tandai Lunas", pesanan berubah lunas, omzet langsung masuk laporan, dan buku bisa dibaca pelanggan.'
              : 'Sedang dalam mode DATA SIMULASI lokal. Perubahan hanya tampil di layar ini untuk pratinjau.'}
          </p>
        </div>
      </div>

      {/* Interactive Controls & Dispatcher */}
      <div className="tf-sim-controls">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label htmlFor="sim-order-select" className="tf-spec-label">
            Pilih Pesanan ({pendingOrders.length} Menunggu Bayar):
          </label>
          <select
            id="sim-order-select"
            value={effectiveSelectedOrderNo}
            onChange={(e) => setSelectedOrderNo(e.target.value)}
            disabled={orders.length === 0 || isSubmitting}
            style={{
              height: '40px',
              paddingInline: '10px',
              backgroundColor: 'var(--nb-white)',
              border: '2px solid var(--nb-black)',
              fontFamily: 'var(--font-heading)',
              fontSize: '13px',
              fontWeight: 700,
              cursor: orders.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            {orders.length === 0 ? (
              <option value="">Belum ada pesanan tersedia</option>
            ) : (
              orders.map((o) => (
                <option key={o.id} value={o.orderNumber}>
                  {o.orderNumber}: {o.customerName} ({formatOrderStatusLabel(o.status)} · {o.totalAmountFormatted})
                </option>
              ))
            )}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label htmlFor="sim-event-select" className="tf-spec-label">
            Hasil Uji Coba:
          </label>
          <select
            id="sim-event-select"
            value={eventType}
            onChange={(e) => setEventType(e.target.value as 'settlement' | 'expire' | 'cancel')}
            disabled={isSubmitting}
            style={{
              height: '40px',
              paddingInline: '10px',
              backgroundColor: 'var(--nb-white)',
              border: '2px solid var(--nb-black)',
              fontFamily: 'var(--font-heading)',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <option value="settlement">Tandai Lunas (Pesanan selesai &amp; buku bisa dibaca)</option>
            <option value="expire">Batas Waktu Habis (Kedaluwarsa)</option>
            <option value="cancel">Batalkan Pesanan</option>
          </select>
        </div>

        <button
          type="button"
          className="tf-action-btn"
          disabled={!targetOrder || !isTargetPending || isSubmitting}
          title={
            !targetOrder
              ? 'Belum ada pesanan untuk diuji coba'
              : !isTargetPending
                ? `Pesanan ${targetOrder.orderNumber} sudah berstatus ${formatOrderStatusLabel(targetOrder.status)}`
                : 'Jalankan uji coba pembayaran demo'
          }
          style={{
            backgroundColor:
              !targetOrder || !isTargetPending
                ? 'var(--nb-muted)'
                : eventType === 'settlement'
                  ? 'var(--nb-green)'
                  : eventType === 'expire'
                    ? 'var(--nb-yellow)'
                    : 'var(--nb-pink)',
            color: 'var(--nb-black)',
            minHeight: '40px',
            padding: '0 20px',
            fontSize: '13px',
          }}
          onClick={() => void handleTrigger()}
        >
          <span>
            {isSubmitting
              ? 'Sedang Memproses...'
              : !targetOrder
                ? 'Tidak Ada Pesanan'
                : !isTargetPending
                  ? `Sudah ${formatOrderStatusLabel(targetOrder.status)}`
                  : 'Jalankan Uji Coba'}
          </span>
        </button>
      </div>

      {/* Live Simulation Log */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span className="tf-spec-label">Catatan Hasil Uji Coba:</span>
          <span className="tf-mono" style={{ fontSize: '10.5px', color: 'var(--nb-text-muted)' }}>
            {dataSource === 'LIVE' ? 'Mode Demo Aktif' : 'DATA SIMULASI Lokal'}
          </span>
        </div>
        <div className="tf-sim-log-terminal">
          {logs.map((log, index) => (
            <div key={index}>{log}</div>
          ))}
        </div>
      </div>
    </div>
  )
}
