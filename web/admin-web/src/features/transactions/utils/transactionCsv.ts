import { buildCsv, type CsvCell } from '../../../shared/utils/csv.ts'
import type {
  OrderRecord,
  OrderStatus,
  PaymentAuditRecord,
  PaymentStatus,
} from '../types/transactionFinance'

export type TransactionDataSource = 'LIVE' | 'SIMULATION' | 'UNAVAILABLE'

export interface OrderCsvOptions {
  dataSource: TransactionDataSource
  generatedAt?: Date
  search?: string
  statusFilter?: OrderStatus
  paymentMethodFilter?: string
  selectionOnly?: boolean
}

export interface PaymentCsvOptions {
  dataSource: TransactionDataSource
  generatedAt?: Date
  search?: string
  statusFilter?: PaymentStatus
}

const ORDER_STATUS_LABELS: Record<Exclude<OrderStatus, 'ALL'>, string> = {
  PENDING: 'Menunggu Pembayaran',
  PAID: 'Lunas',
  FAILED: 'Gagal',
  EXPIRED: 'Kedaluwarsa',
  CANCELLED: 'Dibatalkan',
}

const PAYMENT_STATUS_LABELS: Record<Exclude<PaymentStatus, 'ALL'>, string> = {
  PENDING: 'Menunggu Pembayaran',
  VERIFIED: 'Sah / Lunas',
  FAILED: 'Gagal',
  EXPIRED: 'Kedaluwarsa',
}

const PAYMENT_METHOD_FILTER_LABELS: Record<string, string> = {
  qris: 'QRIS',
  bca: 'BCA Virtual Account',
  mandiri: 'Mandiri Virtual Account',
  gopay: 'GoPay',
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function formatDataSourceLabel(dataSource: TransactionDataSource): string {
  if (dataSource === 'SIMULATION') return 'DATA SIMULASI'
  if (dataSource === 'UNAVAILABLE') return 'Data Tidak Tersedia'
  return 'Data Live Backend'
}

export function formatOrderStatusLabel(status: OrderRecord['status']): string {
  return ORDER_STATUS_LABELS[status]
}

export function formatOrderStatusFilterLabel(status?: OrderStatus): string {
  if (!status || status === 'ALL') return 'Semua Status'
  return ORDER_STATUS_LABELS[status]
}

export function formatPaymentStatusLabel(status: PaymentAuditRecord['status']): string {
  return PAYMENT_STATUS_LABELS[status]
}

export function formatPaymentStatusFilterLabel(status?: PaymentStatus): string {
  if (!status || status === 'ALL') return 'Semua Status'
  return PAYMENT_STATUS_LABELS[status]
}

export function formatOrderPaymentMethodFilterLabel(value?: string): string {
  if (!value || value === 'ALL') return 'Semua Metode Bayar'
  const key = value.toLowerCase()
  return PAYMENT_METHOD_FILTER_LABELS[key] ?? value
}

export function filterOrdersByPaymentMethod(
  orders: OrderRecord[],
  paymentMethodFilter?: string,
): OrderRecord[] {
  if (!paymentMethodFilter || paymentMethodFilter === 'ALL') return orders
  const needle = paymentMethodFilter.toLowerCase()
  return orders.filter((order) =>
    order.paymentMethod.toLowerCase().includes(needle),
  )
}

export function formatOrderAccessLabel(order: OrderRecord): string {
  if (order.status !== 'PAID') return 'Belum Aktif'
  return order.ebookAccessRevoked ? 'Dinonaktifkan' : 'Bisa Dibaca'
}

export function formatProvider(provider: PaymentAuditRecord['provider']): string {
  return provider === 'xendit' ? 'Xendit' : 'Simulasi'
}

export function formatPaymentAuthenticity(payment: PaymentAuditRecord): string {
  if (!payment.signatureVerified) return 'Belum Sah'
  return payment.provider === 'xendit'
    ? 'Data Sah (Xendit)'
    : 'Data Terkonfirmasi'
}

export function formatCsvTimestamp(date: Date): string {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()} ${pad2(date.getHours())}.${pad2(date.getMinutes())}`
}

export function formatCsvDateStamp(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function simulationFilenamePart(dataSource: TransactionDataSource): string {
  return dataSource === 'SIMULATION' ? '-data-simulasi' : ''
}

export function buildOrdersCsvFilename(
  dataSource: TransactionDataSource,
  generatedAt = new Date(),
): string {
  return `laporan-pesanan${simulationFilenamePart(dataSource)}-${formatCsvDateStamp(generatedAt)}.csv`
}

export function buildSelectedOrdersCsvFilename(
  dataSource: TransactionDataSource,
  generatedAt = new Date(),
): string {
  return `pesanan-terpilih${simulationFilenamePart(dataSource)}-${formatCsvDateStamp(generatedAt)}.csv`
}

export function buildPaymentsCsvFilename(
  dataSource: TransactionDataSource,
  generatedAt = new Date(),
): string {
  return `laporan-pembayaran${simulationFilenamePart(dataSource)}-${formatCsvDateStamp(generatedAt)}.csv`
}

export function buildOrdersCsvRows(
  orders: OrderRecord[],
  options: OrderCsvOptions,
): CsvCell[][] {
  const generatedAt = options.generatedAt ?? new Date()
  const rows: CsvCell[][] = [
    ['Laporan Daftar Pesanan'],
    ['Dibuat Pada', formatCsvTimestamp(generatedAt)],
    ['Sumber Data', formatDataSourceLabel(options.dataSource)],
    ['Jumlah Baris', orders.length],
  ]

  if (options.selectionOnly) {
    rows.push(['Cakupan Data', 'Pesanan terpilih'])
  } else {
    rows.push(
      ['Filter Pencarian', options.search?.trim() || 'Semua'],
      ['Filter Status', formatOrderStatusFilterLabel(options.statusFilter)],
      [
        'Filter Metode Bayar',
        formatOrderPaymentMethodFilterLabel(options.paymentMethodFilter),
      ],
    )
  }

  rows.push(
    [],
    [
      'No. Pesanan',
      'Tanggal Pesanan',
      'Pelanggan',
      'Email',
      'Buku Dipesan',
      'Jumlah Item',
      'Total Bayar (Rp)',
      'Metode Bayar',
      'Referensi Gateway',
      'Status',
      'Izin Baca',
      'Lunas Pada',
    ],
    ...orders.map((order) => [
      order.orderNumber,
      order.createdAt,
      order.customerName,
      order.customerEmail,
      order.items.map((item) => item.title).join('; '),
      order.items.length,
      order.totalAmount,
      order.paymentMethod,
      order.paymentGatewayRef ?? '',
      formatOrderStatusLabel(order.status),
      formatOrderAccessLabel(order),
      order.paidAt ?? '',
    ]),
  )

  return rows
}

export function buildPaymentsCsvRows(
  payments: PaymentAuditRecord[],
  options: PaymentCsvOptions,
): CsvCell[][] {
  const generatedAt = options.generatedAt ?? new Date()
  return [
    ['Laporan Cek Pembayaran'],
    ['Dibuat Pada', formatCsvTimestamp(generatedAt)],
    ['Sumber Data', formatDataSourceLabel(options.dataSource)],
    ['Jumlah Baris', payments.length],
    ['Filter Pencarian', options.search?.trim() || 'Semua'],
    ['Filter Status', formatPaymentStatusFilterLabel(options.statusFilter)],
    [],
    [
      'Kode Bayar',
      'No. Pesanan',
      'Pelanggan',
      'Email',
      'Penyedia',
      'Metode Bayar',
      'Nominal (Rp)',
      'Kode Referensi',
      'Keaslian Data',
      'Status',
      'Waktu Diterima',
    ],
    ...payments.map((payment) => [
      payment.paymentCode,
      payment.orderNumber,
      payment.customerName,
      payment.customerEmail,
      formatProvider(payment.provider),
      payment.paymentMethod,
      payment.amount,
      payment.externalRef,
      formatPaymentAuthenticity(payment),
      formatPaymentStatusLabel(payment.status),
      payment.receivedAt,
    ]),
  ]
}

export function buildOrdersCsv(
  orders: OrderRecord[],
  options: OrderCsvOptions,
): string {
  return buildCsv(buildOrdersCsvRows(orders, options))
}

export function buildPaymentsCsv(
  payments: PaymentAuditRecord[],
  options: PaymentCsvOptions,
): string {
  return buildCsv(buildPaymentsCsvRows(payments, options))
}
