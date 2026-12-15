import { formatRupiah } from '../../../shared/utils/formatters.ts'
import type {
  ExcelSheetSpec,
  PdfReportSpec,
  ReportBlockSpec,
} from '../../../shared/utils/reportExport.ts'
import type {
  AdminOfficialTransactionRecord,
  AdminSalesReportResponse,
} from '../../transactions/services/transactionAdmin.service.ts'
import type { SettlementRecord } from '../../transactions/types/transactionFinance.ts'
import {
  QRIS_MDR_RATE,
  buildSettlementSummary,
} from './settlementData.ts'

export interface FinanceReportInput {
  salesReport: AdminSalesReportResponse | null
  officialTransactions: AdminOfficialTransactionRecord[]
  settlements: SettlementRecord[]
  periodLabel: string
  preparedByName: string
  preparedByEmail: string
  generatedAt?: Date
}

const MDR_RATE_PCT = `${(QRIS_MDR_RATE * 100).toLocaleString('id-ID', {
  maximumFractionDigits: 1,
})}%`

function formatTimestampId(value: Date): string {
  return (
    value.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }) +
    ', ' +
    value.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    }) +
    ' WIB'
  )
}

function getSettlementStatusLabel(status: SettlementRecord['status']): string {
  if (status === 'SETTLED') return 'Sudah Cair'
  if (status === 'PROCESSING') return 'Sedang Diproses (H+1)'
  return 'Dijadwalkan'
}

export function buildFinanceReportFilename(
  extension: 'xlsx' | 'pdf',
  date = new Date(),
): string {
  const iso = date.toISOString().slice(0, 10)
  return `laporan-kas-pembayaran-masuk-${iso}.${extension}`
}

function buildMetadata(
  input: FinanceReportInput,
  generatedAt: Date,
): Array<[string, string]> {
  const preparedBy = input.preparedByEmail
    ? `${input.preparedByName} (${input.preparedByEmail})`
    : input.preparedByName
  const hasData =
    input.salesReport !== null || input.officialTransactions.length > 0

  return [
    ['Periode Laporan', input.periodLabel],
    ['Dibuat Pada', formatTimestampId(generatedAt)],
    ['Sumber Data', hasData ? 'Data Live Backend' : 'Belum ada data transaksi'],
    ['Disusun Oleh', preparedBy || 'Admin Keuangan'],
  ]
}

function buildSummaryBlock(input: FinanceReportInput): ReportBlockSpec {
  const totalRevenue = input.salesReport?.summary.totalRevenue ?? 0
  const totalTransactions = input.salesReport?.summary.totalTransactions ?? 0
  const mdrFee = Math.round(totalRevenue * QRIS_MDR_RATE)
  const netRevenue = Math.max(0, totalRevenue - mdrFee)
  const averageOrderValue =
    input.salesReport?.summary.averageOrderValue ??
    (totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0)
  const settlementSummary = buildSettlementSummary(input.settlements)

  return {
    title: 'Ringkasan Omzet & Kas',
    columns: ['Indikator', 'Nilai', 'Keterangan'],
    rows: [
      [
        'Total Penjualan (Bruto)',
        formatRupiah(totalRevenue),
        `${totalTransactions} transaksi lunas`,
      ],
      [
        `Biaya Layanan QRIS (${MDR_RATE_PCT})`,
        formatRupiah(mdrFee),
        'Estimasi potongan kanal pembayaran',
      ],
      [
        'Pendapatan Bersih',
        formatRupiah(netRevenue),
        'Total penjualan setelah biaya layanan',
      ],
      [
        'Rata-Rata per Transaksi',
        formatRupiah(averageOrderValue),
        totalTransactions > 0
          ? `Dari ${totalTransactions} transaksi lunas`
          : 'Belum ada transaksi lunas',
      ],
      [
        'Total Dana Pencairan Bruto',
        formatRupiah(settlementSummary.totalGross),
        `${settlementSummary.totalOrders} transaksi dalam batch`,
      ],
      [
        'Total Potongan Layanan Pencairan',
        formatRupiah(settlementSummary.totalMdrFee),
        `Estimasi MDR ${MDR_RATE_PCT}`,
      ],
      [
        'Total Dana Bersih Pencairan',
        formatRupiah(settlementSummary.totalNetPayout),
        `${input.settlements.length} batch pencairan`,
      ],
    ],
  }
}

function buildSettlementTableBlock(settlements: SettlementRecord[]): ReportBlockSpec {
  return {
    title: 'Rekap Pencairan Kas',
    columns: [
      'Kode Batch',
      'Tanggal Transaksi',
      'Estimasi Masuk Rekening',
      'Jumlah Transaksi',
      'E-Book Terjual',
      'Kanal Pembayaran',
      'Dana Bruto (Rp)',
      'Biaya MDR (Rp)',
      'Dana Bersih (Rp)',
      'Status',
    ],
    columnFormats: [
      'text',
      'text',
      'text',
      'number',
      'number',
      'text',
      'currency',
      'currency',
      'currency',
      'text',
    ],
    rows: settlements.map((batch) => [
      batch.batchReference,
      batch.date,
      batch.estimatedPayoutDate ?? 'H+1 hari kerja',
      batch.orderCount,
      batch.itemsCount ?? batch.orderCount,
      (batch.paymentChannels ?? ['Belum tercatat']).join('; '),
      batch.totalGross,
      batch.gatewayMdrFee,
      batch.netPayout,
      getSettlementStatusLabel(batch.status),
    ]),
    emptyMessage: 'Belum ada batch pencairan kas pada periode ini.',
  }
}

function buildChannelSummaryBlock(settlements: SettlementRecord[]): ReportBlockSpec {
  const summary = buildSettlementSummary(settlements)
  return {
    title: 'Kanal Pembayaran Pencairan',
    columns: [
      'Kanal Pembayaran',
      'Jumlah Transaksi',
      'Dana Bruto (Rp)',
      'Biaya MDR (Rp)',
      'Dana Bersih (Rp)',
      'Porsi Bruto (%)',
    ],
    columnFormats: ['text', 'number', 'currency', 'currency', 'currency', 'percent'],
    rows: summary.channels.map((channel) => [
      channel.channel,
      channel.transactionsCount,
      channel.grossAmount,
      channel.mdrFee,
      channel.netAmount,
      channel.sharePct,
    ]),
    emptyMessage: 'Belum ada rincian kanal pembayaran.',
  }
}

function buildTopEbooksBlock(salesReport: AdminSalesReportResponse | null): ReportBlockSpec {
  return {
    title: 'E-Book Terlaris',
    columns: ['Judul E-Book', 'Kategori', 'Buku Terjual', 'Omzet (Rp)'],
    columnFormats: ['text', 'text', 'number', 'currency'],
    rows: (salesReport?.topEbooks ?? []).map((ebook) => [
      ebook.title,
      ebook.categoryName,
      ebook.unitsSold,
      ebook.revenue,
    ]),
    emptyMessage: 'Belum ada data e-book terlaris.',
  }
}

function buildRevenueTrendBlock(
  salesReport: AdminSalesReportResponse | null,
): ReportBlockSpec {
  return {
    title: 'Tren Omzet',
    columns: ['Periode', 'Omzet (Rp)', 'Jumlah Transaksi'],
    columnFormats: ['text', 'currency', 'number'],
    rows: (salesReport?.series ?? []).map((point) => [
      point.period,
      point.revenue,
      point.transactionsCount,
    ]),
    emptyMessage: 'Belum ada data tren omzet.',
  }
}

function buildIncomingPaymentsBlock(
  transactions: AdminOfficialTransactionRecord[],
): ReportBlockSpec {
  return {
    title: 'Pembayaran Masuk',
    columns: [
      'Kode Transaksi',
      'No. Pesanan',
      'Pelanggan',
      'Email',
      'Metode Bayar',
      'Penyedia',
      'Nominal (Rp)',
      'Status Pesanan',
      'Waktu Lunas',
      'Jumlah E-Book',
    ],
    columnFormats: [
      'text',
      'text',
      'text',
      'text',
      'text',
      'text',
      'currency',
      'text',
      'text',
      'number',
    ],
    rows: transactions.map((trx) => [
      trx.transactionCode,
      trx.orderNumber,
      trx.customerName,
      trx.customerEmail,
      trx.paymentMethod,
      trx.paymentProvider,
      trx.amount,
      trx.orderStatus,
      trx.paidAt,
      trx.items?.length ?? 0,
    ]),
    emptyMessage: 'Belum ada pembayaran masuk pada periode ini.',
  }
}

export function buildFinanceExcelSheets(input: FinanceReportInput): ExcelSheetSpec[] {
  const generatedAt = input.generatedAt ?? new Date()
  const metadata = buildMetadata(input, generatedAt)

  return [
    {
      name: 'Ringkasan',
      title: 'Laporan Kas & Pembayaran Masuk',
      metadata,
      blocks: [
        buildSummaryBlock(input),
        buildChannelSummaryBlock(input.settlements),
      ],
    },
    {
      name: 'Tren Omzet',
      title: 'Tren Omzet Periode Aktif',
      metadata,
      blocks: [buildRevenueTrendBlock(input.salesReport)],
    },
    {
      name: 'E-Book Terlaris',
      title: 'E-Book Terlaris Periode Aktif',
      metadata,
      blocks: [buildTopEbooksBlock(input.salesReport)],
    },
    {
      name: 'Pembayaran Masuk',
      title: 'Daftar Pembayaran Masuk',
      metadata,
      blocks: [buildIncomingPaymentsBlock(input.officialTransactions)],
    },
    {
      name: 'Rekap Pencairan',
      title: 'Rekap Riwayat Pencairan Kas',
      metadata,
      blocks: [buildSettlementTableBlock(input.settlements)],
    },
  ]
}

export function buildFinancePdfReport(input: FinanceReportInput): PdfReportSpec {
  const generatedAt = input.generatedAt ?? new Date()
  const metadata = buildMetadata(input, generatedAt)

  return {
    title: 'Laporan Kas & Pembayaran Masuk',
    subtitle:
      'Rekap omzet, pembayaran masuk, dan estimasi pencairan kas toko e-book.',
    periodLabel: input.periodLabel,
    metadata,
    orientation: 'landscape',
    blocks: [
      buildSummaryBlock(input),
      buildSettlementTableBlock(input.settlements),
      buildChannelSummaryBlock(input.settlements),
      buildTopEbooksBlock(input.salesReport),
      buildRevenueTrendBlock(input.salesReport),
      buildIncomingPaymentsBlock(input.officialTransactions),
    ],
    footnotes: [
      `Estimasi biaya layanan QRIS ${MDR_RATE_PCT} dan jadwal pencairan H+1 sesuai ketentuan kanal pembayaran.`,
      'Daftar pembayaran masuk mengikuti data yang tersedia pada halaman Keuangan.',
      'Dokumen ini dihasilkan otomatis dari data laporan server.',
    ],
    preparedBy: {
      name: input.preparedByName || 'Admin Keuangan',
      email: input.preparedByEmail || undefined,
    },
  }
}
