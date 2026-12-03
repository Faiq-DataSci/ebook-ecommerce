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
    `[${new Date().toLocaleTimeString('id-ID')}] Simulator Gateway Xendit Test Mode siap. Pilih pesanan PENDING untuk memproses pembayaran demo nyata ke database.`,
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
    const endpointLabel =
      dataSource === 'LIVE'
        ? `POST /api/v1/admin/orders/${targetOrder.id}/simulate-payment`
        : 'LOCAL SIMULATION (DATA SIMULASI)'

    setLogs((prev) =>
      [
        `[${timeStr}] [REQ] ${endpointLabel} | Event: ${eventType.toUpperCase()} | Order: ${targetOrder.orderNumber}`,
        ...prev,
      ].slice(0, 14),
    )

    try {
      const outcome = await onFireWebhook(targetOrder.orderNumber, eventType)
      const doneTime = new Date().toLocaleTimeString('id-ID')

      if (outcome.ok) {
        const xenditLine = outcome.xenditSimulated
          ? `[${doneTime}] [XENDIT] Test Mode Simulate API SUCCEEDED${outcome.xenditPaymentId ? ` (ID: ${outcome.xenditPaymentId})` : ''}`
          : `[${doneTime}] [MODE] ${outcome.mode === 'LIVE_TEST_MODE' ? 'Backend DB Test Mode' : 'DATA SIMULASI Lokal'}`
        const resultLine = `[${doneTime}] [OK ${outcome.durationMs}ms] ${outcome.message}`
        setLogs((prev) => [resultLine, xenditLine, ...prev].slice(0, 14))
      } else {
        const errLine = `[${doneTime}] [ERR ${outcome.durationMs}ms] ${outcome.message}`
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
            <span>
              Simulator Pembayaran Xendit Test Mode (Uang Demo -&gt; Database &amp; Omzet Admin)
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--nb-text-muted)', lineHeight: 1.45 }}>
            {dataSource === 'LIVE'
              ? 'Terhubung ke backend nyata (Xendit Test Mode). Event settlement memanggil Xendit Simulate API, mengubah Order ke PAID, mencatat Transaction (omzet langsung masuk Dashboard & Keuangan), dan membuka hak baca EbookAccess.'
              : 'Mode DATA SIMULASI lokal aktif (backend tidak terhubung). Perubahan hanya berlaku di sesi browser ini.'}
          </p>
        </div>
      </div>

      {/* Interactive Controls & Dispatcher */}
      <div className="tf-sim-controls">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label htmlFor="sim-order-select" className="tf-spec-label">
            Pilih Pesanan Sasaran ({pendingOrders.length} PENDING):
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
                  {o.orderNumber}: {o.customerName} ({o.status} • {o.totalAmountFormatted})
                </option>
              ))
            )}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label htmlFor="sim-event-select" className="tf-spec-label">
            Tipe Callback Event Webhook:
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
            <option value="settlement">settlement (Bayar Uang Demo -&gt; Lunas &amp; Hak Baca Aktif)</option>
            <option value="expire">expire (Batas Waktu Bayar Habis)</option>
            <option value="cancel">cancel (Pembatalan Pesanan / Void)</option>
          </select>
        </div>

        <button
          type="button"
          className="tf-action-btn"
          disabled={!targetOrder || !isTargetPending || isSubmitting}
          title={
            !targetOrder
              ? 'Belum ada pesanan untuk disimulasikan'
              : !isTargetPending
                ? `Pesanan ${targetOrder.orderNumber} sudah berstatus ${targetOrder.status}`
                : 'Jalankan simulasi pembayaran Xendit Test Mode ke backend'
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
              ? 'Memproses ke Backend...'
              : !targetOrder
                ? 'Tidak Ada Pesanan'
                : !isTargetPending
                  ? `Sudah ${targetOrder.status}`
                  : 'Kirim Simulasi Pembayaran'}
          </span>
        </button>
      </div>

      {/* Terminal Live Simulation Log */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span className="tf-spec-label">Live Gateway Console Output:</span>
          <span className="tf-mono" style={{ fontSize: '10.5px', color: 'var(--nb-text-muted)' }}>
            {dataSource === 'LIVE' ? 'Xendit Test Mode API + DB Sync' : 'DATA SIMULASI Lokal'}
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
