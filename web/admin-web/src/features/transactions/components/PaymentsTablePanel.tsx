import { useState } from 'react'
import {
  CatalogKpiGrid,
  EmptyState,
  FilterSelect,
  SearchInput,
  StatusBadge,
} from '../../../shared/components/ui'
import type { OrderRecord, PaymentAuditRecord, PaymentStatus } from '../types/transactionFinance'
import { WebhookSimulatorCard, type WebhookSimulationOutcome } from './WebhookSimulatorCard'

interface PaymentsTablePanelProps {
  orders: OrderRecord[]
  payments: PaymentAuditRecord[]
  filteredPayments: PaymentAuditRecord[]
  dataSource: 'LIVE' | 'SIMULATION' | 'UNAVAILABLE'
  paymentSearch: string
  paymentStatusFilter: PaymentStatus
  setPaymentSearch: (val: string) => void
  setPaymentStatusFilter: (val: PaymentStatus) => void
  onSimulateWebhook: (
    orderNumber: string,
    eventType: 'settlement' | 'expire' | 'cancel',
  ) => Promise<WebhookSimulationOutcome>
  onSelectPaymentPayload: (payment: PaymentAuditRecord) => void
}

type PaymentSortField = 'paymentCode' | 'orderNumber' | 'customerName' | 'amount' | 'status'
type SortOrder = 'asc' | 'desc'

function renderPaymentStatusBadge(status: PaymentAuditRecord['status']) {
  switch (status) {
    case 'VERIFIED':
      return <StatusBadge status="SAH / LUNAS" fill="var(--nb-green)" textColor="var(--nb-white)" />
    case 'PENDING':
      return <StatusBadge status="MENUNGGU" fill="var(--nb-yellow)" textColor="var(--nb-black)" />
    case 'EXPIRED':
      return <StatusBadge status="KEDALUWARSA" fill="var(--nb-muted)" textColor="var(--nb-black)" />
    case 'FAILED':
      return <StatusBadge status="GAGAL" fill="var(--nb-pink)" textColor="var(--nb-white)" />
    default:
      return <StatusBadge status={status} fill="var(--nb-muted)" />
  }
}

function renderAuthenticityBadge(payment: PaymentAuditRecord) {
  if (payment.signatureVerified) {
    const label = payment.provider === 'xendit' ? 'Terverifikasi' : 'Terkonfirmasi'
    const tooltip =
      payment.provider === 'xendit'
        ? 'Keaslian data dikonfirmasi otomatis oleh Xendit'
        : 'Data terkonfirmasi pada mode simulasi'
    return (
      <span className="tf-auth-badge is-verified" title={tooltip}>
        {label}
      </span>
    )
  }

  if (payment.status === 'PENDING') {
    return (
      <span
        className="tf-auth-badge is-pending"
        title="Menunggu konfirmasi otomatis dari penyedia pembayaran"
      >
        Belum Dicek
      </span>
    )
  }

  return (
    <span
      className="tf-auth-badge is-unverified"
      title="Belum ada konfirmasi keaslian dari penyedia pembayaran"
    >
      Belum Sah
    </span>
  )
}

export function PaymentsTablePanel({
  orders,
  payments,
  filteredPayments,
  dataSource,
  paymentSearch,
  paymentStatusFilter,
  setPaymentSearch,
  setPaymentStatusFilter,
  onSimulateWebhook,
  onSelectPaymentPayload,
}: PaymentsTablePanelProps) {
  // Sort state
  const [sortField, setSortField] = useState<PaymentSortField>('paymentCode')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')

  const verifiedCount = payments.filter((p) => p.status === 'VERIFIED').length
  const pendingCount = payments.filter((p) => p.status === 'PENDING').length
  const expiredCount = payments.filter((p) => p.status === 'EXPIRED').length
  const failedCount = payments.filter((p) => p.status === 'FAILED').length

  // Sorting
  const sortedPayments = [...filteredPayments].sort((a, b) => {
    let comparison: number
    if (sortField === 'paymentCode') {
      comparison = a.paymentCode.localeCompare(b.paymentCode)
    } else if (sortField === 'orderNumber') {
      comparison = a.orderNumber.localeCompare(b.orderNumber)
    } else if (sortField === 'customerName') {
      comparison = a.customerName.localeCompare(b.customerName)
    } else if (sortField === 'amount') {
      comparison = a.amount - b.amount
    } else if (sortField === 'status') {
      comparison = a.status.localeCompare(b.status)
    } else {
      comparison = 0
    }
    return sortOrder === 'asc' ? comparison : -comparison
  })

  const handleToggleSort = (field: PaymentSortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Simulator Webhook Console (Interactive Control Deck) */}
      <WebhookSimulatorCard
        orders={orders}
        dataSource={dataSource}
        onFireWebhook={onSimulateWebhook}
      />

      {/* KPI Cards for Payments */}
      <CatalogKpiGrid
        ariaLabel="Ringkasan Catatan Pembayaran"
        items={[
          {
            id: 'pay-total',
            label: 'Total Catatan Bayar',
            value: payments.length,
            numericValue: payments.length,
            numericFormat: 'number',
            unit: 'transaksi',
            subtext: 'Semua pembayaran yang tercatat',
            tone: 'lavender',
          },
          {
            id: 'pay-verified',
            label: 'Pembayaran Sah',
            value: `${verifiedCount} / ${payments.length}`,
            subtext: 'Sudah dikonfirmasi penyedia bayar',
            tone: 'green',
          },
          {
            id: 'pay-pending',
            label: 'Menunggu Pembayaran',
            value: pendingCount,
            numericValue: pendingCount,
            numericFormat: 'number',
            unit: 'transaksi',
            subtext: 'Pelanggan belum menyelesaikan bayar',
            tone: 'yellow',
          },
        ]}
      />

      {/* Filter Bar: Pencarian + Dropdown Status */}
      <div className="tf-filter-bar">
        <div className="tf-filter-row">
          <div className="tf-filter-left">
            <SearchInput
              value={paymentSearch}
              onChange={setPaymentSearch}
              placeholder="Cari kode bayar, nomor pesanan, kode referensi, atau pelanggan..."
            />
            <FilterSelect
              id="payments-status-filter"
              label="Status"
              value={paymentStatusFilter}
              onChange={(val) => setPaymentStatusFilter(val as PaymentStatus)}
              options={[
                { value: 'ALL', label: `Semua (${payments.length})` },
                { value: 'VERIFIED', label: `Sah / Lunas (${verifiedCount})` },
                { value: 'PENDING', label: `Menunggu (${pendingCount})` },
                { value: 'EXPIRED', label: `Kedaluwarsa (${expiredCount})` },
                { value: 'FAILED', label: `Gagal (${failedCount})` },
              ]}
            />
          </div>
          <div className="tf-filter-right">
            <span className="tf-tab-badge" role="status" aria-live="polite">
              {sortedPayments.length} dari {payments.length} Catatan
            </span>
          </div>
        </div>
      </div>

      {/* Table of Payments */}
      <div className="tf-table-card">
        <div className="tf-table-responsive">
          <table className="tf-table tf-payments-table">
            <thead>
              <tr>
                <th
                  className="is-sortable"
                  aria-sort={sortField === 'paymentCode' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                  onClick={() => handleToggleSort('paymentCode')}
                >
                  <span>Kode Bayar</span>
                </th>
                <th
                  className="is-sortable"
                  aria-sort={sortField === 'orderNumber' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                  onClick={() => handleToggleSort('orderNumber')}
                >
                  <span>No. Pesanan</span>
                </th>
                <th
                  className="is-sortable"
                  aria-sort={sortField === 'customerName' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                  onClick={() => handleToggleSort('customerName')}
                >
                  <span>Pelanggan</span>
                </th>
                <th>Metode Bayar</th>
                <th>Kode Referensi</th>
                <th
                  style={{ textAlign: 'right' }}
                  className="is-sortable"
                  aria-sort={sortField === 'amount' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                  onClick={() => handleToggleSort('amount')}
                >
                  <span>Nominal</span>
                </th>
                <th className="tf-col-center">Keaslian Data</th>
                <th
                  className="is-sortable tf-col-center"
                  aria-sort={sortField === 'status' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                  onClick={() => handleToggleSort('status')}
                >
                  <span>Status</span>
                </th>
                <th className="tf-col-center">Rincian</th>
              </tr>
            </thead>
            <tbody>
              {sortedPayments.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: 0 }}>
                    <EmptyState
                      title="Tidak Ada Riwayat Pembayaran"
                      description="Belum ada transaksi pembayaran yang cocok dengan filter pencarian Anda."
                    />
                  </td>
                </tr>
              ) : (
                sortedPayments.map((pay) => {
                  const initialLetter = pay.customerName.charAt(0).toUpperCase() || 'P'
                  return (
                    <tr key={pay.id}>
                      <td>
                        <span className="tf-mono" style={{ color: '#6C5CE7', fontSize: '13px' }}>
                          {pay.paymentCode}
                        </span>
                        <div style={{ fontSize: '11px', color: 'var(--nb-text-muted)', marginTop: '2px' }}>
                          {pay.receivedAt}
                        </div>
                      </td>

                      <td>
                        <span className="tf-mono" style={{ color: 'var(--nb-blue)', fontSize: '13px' }}>
                          {pay.orderNumber}
                        </span>
                      </td>

                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="tf-avatar-badge" style={{ backgroundColor: 'var(--nb-blue)', color: 'var(--nb-white)' }}>
                            {initialLetter}
                          </span>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '13px' }}>{pay.customerName}</div>
                            <div className="tf-mono" style={{ fontSize: '11px', color: 'var(--nb-text-muted)' }}>
                              {pay.customerEmail}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{pay.paymentMethod}</div>
                        <div className="tf-mono" style={{ fontSize: '10.5px', color: 'var(--nb-text-muted)' }}>
                          Penyedia: {pay.provider === 'xendit' ? 'Xendit' : 'Simulasi'}
                        </div>
                      </td>

                      <td>
                        <span className="tf-mono tf-ref-code" title={pay.externalRef}>
                          {pay.externalRef}
                        </span>
                      </td>

                      <td className="tf-money">
                        <span style={{ fontSize: '13.5px' }}>{pay.amountFormatted}</span>
                      </td>

                      <td className="tf-col-center tf-col-nowrap">
                        {renderAuthenticityBadge(pay)}
                      </td>

                      <td className="tf-col-center tf-col-nowrap">
                        {renderPaymentStatusBadge(pay.status)}
                      </td>

                      <td className="tf-col-center tf-col-nowrap">
                        <button
                          type="button"
                          className="tf-action-btn"
                          onClick={() => onSelectPaymentPayload(pay)}
                          title="Lihat rincian data dari penyedia pembayaran"
                        >
                          <span>Detail Data</span>
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
