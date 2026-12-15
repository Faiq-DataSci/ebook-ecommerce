import type {
  ExcelSheetSpec,
  PdfReportSpec,
  ReportBlockSpec,
} from '../../../shared/utils/reportExport.ts'
import type {
  OrderRecord,
  OrderStatus,
  PaymentAuditRecord,
  PaymentStatus,
} from '../types/transactionFinance.ts'
import {
  buildOrdersCsvFilename,
  buildPaymentsCsvFilename,
  buildSelectedOrdersCsvFilename,
  formatCsvTimestamp,
  formatDataSourceLabel,
  formatOrderAccessLabel,
  formatOrderPaymentMethodFilterLabel,
  formatOrderStatusFilterLabel,
  formatOrderStatusLabel,
  formatPaymentAuthenticity,
  formatPaymentStatusFilterLabel,
  formatPaymentStatusLabel,
  formatProvider,
  type TransactionDataSource,
} from './transactionCsv.ts'

export interface OrdersReportInput {
  orders: OrderRecord[]
  dataSource: TransactionDataSource
  generatedAt?: Date
  search?: string
  statusFilter?: OrderStatus
  paymentMethodFilter?: string
  selectionOnly?: boolean
}

export interface PaymentsReportInput {
  payments: PaymentAuditRecord[]
  dataSource: TransactionDataSource
  generatedAt?: Date
  search?: string
  statusFilter?: PaymentStatus
}

const ORDER_STATUSES: Array<Exclude<OrderStatus, 'ALL'>> = [
  'PENDING',
  'PAID',
  'FAILED',
  'EXPIRED',
  'CANCELLED',
]

const PAYMENT_STATUSES: Array<Exclude<PaymentStatus, 'ALL'>> = [
  'PENDING',
  'VERIFIED',
  'FAILED',
  'EXPIRED',
]

function buildOrdersMetadata(input: OrdersReportInput, generatedAt: Date): Array<[string, string]> {
  const metadata: Array<[string, string]> = [
    ['Dibuat Pada', formatCsvTimestamp(generatedAt)],
    ['Sumber Data', formatDataSourceLabel(input.dataSource)],
    ['Jumlah Pesanan', String(input.orders.length)],
  ]

  if (input.selectionOnly) {
    metadata.push(['Cakupan Data', 'Pesanan terpilih'])
  } else {
    metadata.push(
      ['Filter Pencarian', input.search?.trim() || 'Semua'],
      ['Filter Status', formatOrderStatusFilterLabel(input.statusFilter)],
      [
        'Filter Metode Bayar',
        formatOrderPaymentMethodFilterLabel(input.paymentMethodFilter),
      ],
    )
  }

  return metadata
}

function buildPaymentsMetadata(
  input: PaymentsReportInput,
  generatedAt: Date,
): Array<[string, string]> {
  return [
    ['Dibuat Pada', formatCsvTimestamp(generatedAt)],
    ['Sumber Data', formatDataSourceLabel(input.dataSource)],
    ['Jumlah Baris', String(input.payments.length)],
    ['Filter Pencarian', input.search?.trim() || 'Semua'],
    ['Filter Status', formatPaymentStatusFilterLabel(input.statusFilter)],
  ]
}

function buildOrderStatusSummaryBlock(orders: OrderRecord[]): ReportBlockSpec {
  return {
    title: 'Ringkasan Status Pesanan',
    columns: ['Status Pesanan', 'Jumlah Pesanan', 'Total Nominal (Rp)'],
    columnFormats: ['text', 'number', 'currency'],
    rows: ORDER_STATUSES.map((status) => {
      const matching = orders.filter((order) => order.status === status)
      const total = matching.reduce((sum, order) => sum + order.totalAmount, 0)
      return [formatOrderStatusLabel(status), matching.length, total]
    }),
    emptyMessage: 'Belum ada data pesanan.',
  }
}

function buildPaymentStatusSummaryBlock(payments: PaymentAuditRecord[]): ReportBlockSpec {
  return {
    title: 'Ringkasan Status Pembayaran',
    columns: ['Status Pembayaran', 'Jumlah Catatan', 'Total Nominal (Rp)'],
    columnFormats: ['text', 'number', 'currency'],
    rows: PAYMENT_STATUSES.map((status) => {
      const matching = payments.filter((payment) => payment.status === status)
      const total = matching.reduce((sum, payment) => sum + payment.amount, 0)
      return [formatPaymentStatusLabel(status), matching.length, total]
    }),
    emptyMessage: 'Belum ada catatan pembayaran.',
  }
}

function buildPaymentProviderSummaryBlock(payments: PaymentAuditRecord[]): ReportBlockSpec {
  const providers = Array.from(new Set(payments.map((payment) => payment.provider)))
  return {
    title: 'Ringkasan Penyedia Pembayaran',
    columns: ['Penyedia', 'Jumlah Catatan', 'Total Nominal (Rp)'],
    columnFormats: ['text', 'number', 'currency'],
    rows: providers.map((provider) => {
      const matching = payments.filter((payment) => payment.provider === provider)
      return [
        formatProvider(provider),
        matching.length,
        matching.reduce((sum, payment) => sum + payment.amount, 0),
      ]
    }),
    emptyMessage: 'Belum ada catatan pembayaran.',
  }
}

const ORDER_TABLE_COLUMNS = [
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
]

const ORDER_TABLE_FORMATS: ReportBlockSpec['columnFormats'] = [
  'text',
  'text',
  'text',
  'text',
  'text',
  'number',
  'currency',
  'text',
  'text',
  'text',
  'text',
  'text',
]

function mapOrderTableRow(order: OrderRecord) {
  return [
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
  ]
}

const ORDER_ITEM_COLUMNS = [
  'No. Pesanan',
  'Judul E-Book',
  'Penulis',
  'Harga Satuan (Rp)',
  'Pelanggan',
  'Status Pesanan',
]

const ORDER_ITEM_FORMATS: ReportBlockSpec['columnFormats'] = [
  'text',
  'text',
  'text',
  'currency',
  'text',
  'text',
]

function mapOrderItemRows(orders: OrderRecord[]) {
  return orders.flatMap((order) =>
    order.items.map((item) => [
      order.orderNumber,
      item.title,
      item.author,
      item.price,
      order.customerName,
      formatOrderStatusLabel(order.status),
    ]),
  )
}

const PAYMENT_TABLE_COLUMNS = [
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
]

const PAYMENT_TABLE_FORMATS: ReportBlockSpec['columnFormats'] = [
  'text',
  'text',
  'text',
  'text',
  'text',
  'text',
  'currency',
  'text',
  'text',
  'text',
  'text',
]

function mapPaymentTableRow(payment: PaymentAuditRecord) {
  return [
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
  ]
}

export function buildOrdersReportFilename(
  extension: 'xlsx' | 'pdf',
  dataSource: TransactionDataSource,
  generatedAt = new Date(),
  selectionOnly = false,
): string {
  const csvName = selectionOnly
    ? buildSelectedOrdersCsvFilename(dataSource, generatedAt)
    : buildOrdersCsvFilename(dataSource, generatedAt)
  return csvName.replace(/\.csv$/i, `.${extension}`)
}

export function buildPaymentsReportFilename(
  extension: 'xlsx' | 'pdf',
  dataSource: TransactionDataSource,
  generatedAt = new Date(),
): string {
  return buildPaymentsCsvFilename(dataSource, generatedAt).replace(
    /\.csv$/i,
    `.${extension}`,
  )
}

export function buildOrdersExcelSheets(input: OrdersReportInput): ExcelSheetSpec[] {
  const generatedAt = input.generatedAt ?? new Date()
  const metadata = buildOrdersMetadata(input, generatedAt)

  return [
    {
      name: 'Ringkasan',
      title: input.selectionOnly
        ? 'Ringkasan Pesanan Terpilih'
        : 'Ringkasan Daftar Pesanan',
      metadata,
      blocks: [buildOrderStatusSummaryBlock(input.orders)],
    },
    {
      name: 'Daftar Pesanan',
      title: 'Daftar Pesanan',
      metadata,
      blocks: [
        {
          columns: ORDER_TABLE_COLUMNS,
          columnFormats: ORDER_TABLE_FORMATS,
          rows: input.orders.map(mapOrderTableRow),
          emptyMessage: 'Belum ada pesanan yang sesuai filter.',
        },
      ],
    },
    {
      name: 'Item Pesanan',
      title: 'Rincian Item per Pesanan',
      metadata,
      blocks: [
        {
          columns: ORDER_ITEM_COLUMNS,
          columnFormats: ORDER_ITEM_FORMATS,
          rows: mapOrderItemRows(input.orders),
          emptyMessage: 'Belum ada item pesanan.',
        },
      ],
    },
  ]
}

export function buildPaymentsExcelSheets(input: PaymentsReportInput): ExcelSheetSpec[] {
  const generatedAt = input.generatedAt ?? new Date()
  const metadata = buildPaymentsMetadata(input, generatedAt)

  return [
    {
      name: 'Ringkasan',
      title: 'Ringkasan Cek Pembayaran',
      metadata,
      blocks: [
        buildPaymentStatusSummaryBlock(input.payments),
        buildPaymentProviderSummaryBlock(input.payments),
      ],
    },
    {
      name: 'Cek Pembayaran',
      title: 'Catatan Cek Pembayaran',
      metadata,
      blocks: [
        {
          columns: PAYMENT_TABLE_COLUMNS,
          columnFormats: PAYMENT_TABLE_FORMATS,
          rows: input.payments.map(mapPaymentTableRow),
          emptyMessage: 'Belum ada catatan pembayaran yang sesuai filter.',
        },
      ],
    },
  ]
}

export function buildOrdersPdfReport(input: OrdersReportInput): PdfReportSpec {
  const generatedAt = input.generatedAt ?? new Date()
  const metadata = buildOrdersMetadata(input, generatedAt)

  return {
    title: input.selectionOnly
      ? 'Laporan Pesanan Terpilih'
      : 'Laporan Daftar Pesanan',
    subtitle: `Sumber data: ${formatDataSourceLabel(input.dataSource)}`,
    metadata,
    orientation: 'landscape',
    blocks: [
      buildOrderStatusSummaryBlock(input.orders),
      {
        title: 'Daftar Pesanan',
        columns: ORDER_TABLE_COLUMNS,
        columnFormats: ORDER_TABLE_FORMATS,
        rows: input.orders.map(mapOrderTableRow),
        emptyMessage: 'Belum ada pesanan yang sesuai filter.',
      },
      {
        title: 'Rincian Item per Pesanan',
        columns: ORDER_ITEM_COLUMNS,
        columnFormats: ORDER_ITEM_FORMATS,
        rows: mapOrderItemRows(input.orders),
        emptyMessage: 'Belum ada item pesanan.',
      },
    ],
    footnotes: [
      'Dokumen ini dibuat otomatis dari data yang sedang ditampilkan pada halaman admin.',
      'Data simulasi ditandai secara eksplisit pada kolom Sumber Data.',
    ],
  }
}

export function buildPaymentsPdfReport(input: PaymentsReportInput): PdfReportSpec {
  const generatedAt = input.generatedAt ?? new Date()
  const metadata = buildPaymentsMetadata(input, generatedAt)

  return {
    title: 'Laporan Cek Pembayaran',
    subtitle: `Sumber data: ${formatDataSourceLabel(input.dataSource)}`,
    metadata,
    orientation: 'landscape',
    blocks: [
      buildPaymentStatusSummaryBlock(input.payments),
      buildPaymentProviderSummaryBlock(input.payments),
      {
        title: 'Catatan Cek Pembayaran',
        columns: PAYMENT_TABLE_COLUMNS,
        columnFormats: PAYMENT_TABLE_FORMATS,
        rows: input.payments.map(mapPaymentTableRow),
        emptyMessage: 'Belum ada catatan pembayaran yang sesuai filter.',
      },
    ],
    footnotes: [
      'Dokumen ini dibuat otomatis dari data yang sedang ditampilkan pada halaman admin.',
      'Data simulasi ditandai secara eksplisit pada kolom Sumber Data.',
    ],
  }
}
