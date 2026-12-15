import { buildCsvFileContent, type CsvCell } from '../../../shared/utils/csv.ts'
import {
  formatReadableDateId,
  formatShortAxisDate,
} from '../../business-intelligence/utils/biChartData.ts'
import type { AdminOfficialTransactionRecord } from '../../transactions/services/transactionAdmin.service'
import type {
  SettlementBatchTransaction,
  SettlementRecord,
} from '../../transactions/types/transactionFinance'

export const QRIS_MDR_RATE = 0.007

export interface SettlementChannelSummary {
  channel: string
  transactionsCount: number
  grossAmount: number
  mdrFee: number
  netAmount: number
  sharePct: number
}

export interface SettlementOverviewSummary {
  totalGross: number
  totalMdrFee: number
  totalNetPayout: number
  netRatioPct: number
  settledAmount: number
  settledCount: number
  processingAmount: number
  processingCount: number
  scheduledAmount: number
  scheduledCount: number
  totalOrders: number
  totalItems: number
  avgBatchNet: number
  channels: SettlementChannelSummary[]
}

export interface SettlementChartPoint {
  id: string
  batchReference: string
  dateKey: string
  shortDate: string
  readableDate: string
  netPayout: number
  mdrFee: number
  totalGross: number
  orderCount: number
  status: SettlementRecord['status']
}

function formatRupiahPlain(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`
}

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function extractIsoDateKey(isoOrFormatted?: string | null): string {
  if (!isoOrFormatted) return ''
  const trimmed = isoOrFormatted.trim()
  const isoPrefix = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed)
  if (isoPrefix) {
    const parsed = new Date(trimmed)
    if (!Number.isNaN(parsed.getTime())) {
      return toLocalIsoDate(parsed)
    }
    return isoPrefix[1]
  }
  const parsed = new Date(trimmed)
  if (!Number.isNaN(parsed.getTime())) {
    return toLocalIsoDate(parsed)
  }
  return ''
}

function addDaysIso(isoDate: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) return isoDate
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  dt.setDate(dt.getDate() + days)
  return toLocalIsoDate(dt)
}

function normalizeChannelLabel(method?: string | null, provider?: string | null): string {
  const upper = (method || '').trim().toUpperCase()
  if (!upper || upper === 'QRIS') {
    return provider?.toLowerCase() === 'simulator'
      ? 'QRIS (Simulasi)'
      : 'QRIS (Xendit)'
  }
  return method!.trim()
}

export function buildDailySettlementBatches(
  transactions: AdminOfficialTransactionRecord[],
  referenceDate = new Date(),
): SettlementRecord[] {
  if (transactions.length === 0) return []

  const todayIso = toLocalIsoDate(referenceDate)
  const grouped = new Map<
    string,
    {
      dateKey: string
      fallbackDateLabel: string
      transactions: AdminOfficialTransactionRecord[]
    }
  >()

  for (const trx of transactions) {
    const dateKey = extractIsoDateKey(trx.paidAtIso ?? trx.paidAt) || 'UNKNOWN'
    const existing = grouped.get(dateKey)
    if (existing) {
      existing.transactions.push(trx)
    } else {
      grouped.set(dateKey, {
        dateKey,
        fallbackDateLabel: trx.paidAt || '-',
        transactions: [trx],
      })
    }
  }

  return Array.from(grouped.values())
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .map((group) => {
      const totalGross = group.transactions.reduce(
        (sum, trx) => sum + Math.max(0, trx.amount),
        0,
      )
      const gatewayMdrFee = Math.round(totalGross * QRIS_MDR_RATE)
      const netPayout = Math.max(0, totalGross - gatewayMdrFee)
      const itemsCount = group.transactions.reduce(
        (sum, trx) => sum + Math.max(1, trx.items?.length ?? 0),
        0,
      )

      const channelSet = new Set<string>()
      const batchTransactions: SettlementBatchTransaction[] = group.transactions.map(
        (trx) => {
          const channel = normalizeChannelLabel(
            trx.paymentMethod,
            trx.paymentProvider,
          )
          channelSet.add(channel)
          return {
            id: trx.id,
            transactionCode: trx.transactionCode,
            orderNumber: trx.orderNumber,
            customerName: trx.customerName,
            customerEmail: trx.customerEmail,
            paymentMethod: channel,
            amount: trx.amount,
            amountFormatted: trx.amountFormatted || formatRupiahPlain(trx.amount),
            paidAt: trx.paidAt,
            itemCount: Math.max(1, trx.items?.length ?? 0),
          }
        },
      )

      const isValidDateKey = /^\d{4}-\d{2}-\d{2}$/.test(group.dateKey)
      const compactKey = isValidDateKey
        ? group.dateKey.replace(/-/g, '')
        : 'REKAP'
      const readableDate = isValidDateKey
        ? formatReadableDateId(group.dateKey)
        : group.fallbackDateLabel
      const estimatedPayoutDate = isValidDateKey
        ? formatReadableDateId(addDaysIso(group.dateKey, 1))
        : 'H+1 hari kerja'
      const status: SettlementRecord['status'] =
        isValidDateKey && group.dateKey >= todayIso ? 'PROCESSING' : 'SETTLED'

      const channels = Array.from(channelSet)
      return {
        id: `stl-${group.dateKey}`,
        batchReference: `STL-${compactKey}`,
        date: readableDate,
        dateKey: isValidDateKey ? group.dateKey : undefined,
        estimatedPayoutDate,
        totalGross,
        totalGrossFormatted: formatRupiahPlain(totalGross),
        gatewayMdrFee,
        gatewayMdrFeeFormatted: formatRupiahPlain(gatewayMdrFee),
        netPayout,
        netPayoutFormatted: formatRupiahPlain(netPayout),
        orderCount: group.transactions.length,
        itemsCount,
        paymentChannels: channels,
        status,
        transactions: batchTransactions,
      }
    })
}

export function buildSettlementSummary(
  settlements: SettlementRecord[],
): SettlementOverviewSummary {
  let totalGross = 0
  let totalMdrFee = 0
  let totalNetPayout = 0
  let settledAmount = 0
  let settledCount = 0
  let processingAmount = 0
  let processingCount = 0
  let scheduledAmount = 0
  let scheduledCount = 0
  let totalOrders = 0
  let totalItems = 0

  const channelMap = new Map<
    string,
    { transactionsCount: number; grossAmount: number }
  >()

  for (const batch of settlements) {
    totalGross += batch.totalGross
    totalMdrFee += batch.gatewayMdrFee
    totalNetPayout += batch.netPayout
    totalOrders += batch.orderCount
    totalItems += batch.itemsCount ?? batch.orderCount

    if (batch.status === 'SETTLED') {
      settledAmount += batch.netPayout
      settledCount += 1
    } else if (batch.status === 'PROCESSING') {
      processingAmount += batch.netPayout
      processingCount += 1
    } else {
      scheduledAmount += batch.netPayout
      scheduledCount += 1
    }

    if (batch.transactions && batch.transactions.length > 0) {
      for (const trx of batch.transactions) {
        const key = trx.paymentMethod || 'QRIS (Xendit)'
        const cur = channelMap.get(key) ?? {
          transactionsCount: 0,
          grossAmount: 0,
        }
        cur.transactionsCount += 1
        cur.grossAmount += trx.amount
        channelMap.set(key, cur)
      }
    } else {
      const key = batch.paymentChannels?.[0] ?? 'Belum tercatat'
      const cur = channelMap.get(key) ?? {
        transactionsCount: 0,
        grossAmount: 0,
      }
      cur.transactionsCount += batch.orderCount
      cur.grossAmount += batch.totalGross
      channelMap.set(key, cur)
    }
  }

  const netRatioPct =
    totalGross > 0
      ? Math.round((totalNetPayout / totalGross) * 1000) / 10
      : 0

  const channels: SettlementChannelSummary[] = Array.from(channelMap.entries())
    .map(([channel, data]) => {
      const mdrFee = Math.round(data.grossAmount * QRIS_MDR_RATE)
      const netAmount = Math.max(0, data.grossAmount - mdrFee)
      const sharePct =
        totalGross > 0
          ? Math.round((data.grossAmount / totalGross) * 1000) / 10
          : 0
      return {
        channel,
        transactionsCount: data.transactionsCount,
        grossAmount: data.grossAmount,
        mdrFee,
        netAmount,
        sharePct,
      }
    })
    .sort((a, b) => b.grossAmount - a.grossAmount)

  return {
    totalGross,
    totalMdrFee,
    totalNetPayout,
    netRatioPct,
    settledAmount,
    settledCount,
    processingAmount,
    processingCount,
    scheduledAmount,
    scheduledCount,
    totalOrders,
    totalItems,
    avgBatchNet:
      settlements.length > 0
        ? Math.round(totalNetPayout / settlements.length)
        : 0,
    channels,
  }
}

export function buildSettlementChartSeries(
  settlements: SettlementRecord[],
  maxBatches = 14,
): SettlementChartPoint[] {
  return [...settlements]
    .sort((a, b) =>
      (a.dateKey ?? a.date).localeCompare(b.dateKey ?? b.date),
    )
    .slice(-maxBatches)
    .map((batch) => ({
      id: batch.id,
      batchReference: batch.batchReference,
      dateKey: batch.dateKey ?? batch.date,
      shortDate: batch.dateKey
        ? formatShortAxisDate(batch.dateKey)
        : batch.date,
      readableDate: batch.date,
      netPayout: batch.netPayout,
      mdrFee: batch.gatewayMdrFee,
      totalGross: batch.totalGross,
      orderCount: batch.orderCount,
      status: batch.status,
    }))
}

function getStatusLabelId(status: SettlementRecord['status']): string {
  if (status === 'SETTLED') return 'Sudah Cair'
  if (status === 'PROCESSING') return 'Sedang Diproses (H+1)'
  return 'Dijadwalkan'
}

export function buildSettlementHistoryCsv(
  settlements: SettlementRecord[],
): string {
  const rows: CsvCell[][] = [
    ['Rekap Riwayat Pencairan Kas'],
    ['Catatan', 'Estimasi rekap harian dari transaksi lunas (potongan QRIS 0,7%, jadwal H+1)'],
    [],
    [
      'Kode Batch',
      'Tanggal Transaksi',
      'Estimasi Masuk Rekening',
      'Jumlah Transaksi',
      'E-Book Terjual',
      'Kanal Pembayaran',
      'Dana Bruto (Rp)',
      'Biaya Layanan MDR (Rp)',
      'Dana Bersih (Rp)',
      'Status',
    ],
    ...settlements.map((batch) => [
      batch.batchReference,
      batch.date,
      batch.estimatedPayoutDate ?? 'H+1 hari kerja',
      batch.orderCount,
      batch.itemsCount ?? batch.orderCount,
      (batch.paymentChannels ?? ['QRIS']).join('; '),
      batch.totalGross,
      batch.gatewayMdrFee,
      batch.netPayout,
      getStatusLabelId(batch.status),
    ]),
  ]

  return buildCsvFileContent(rows)
}

export function buildSingleBatchCsv(batch: SettlementRecord): string {
  const rows: CsvCell[][] = [
    [`Rincian Batch Pencairan ${batch.batchReference}`],
    ['Tanggal Transaksi', batch.date],
    ['Estimasi Masuk Rekening', batch.estimatedPayoutDate ?? 'H+1 hari kerja'],
    ['Status', getStatusLabelId(batch.status)],
    ['Kanal Pembayaran', (batch.paymentChannels ?? ['Belum tercatat']).join('; ')],
    ['Total Penjualan Masuk (Bruto)', batch.totalGross],
    ['Potongan Biaya Layanan (0,7%)', batch.gatewayMdrFee],
    ['Dana Bersih Diterima', batch.netPayout],
    [],
    [
      'Kode Transaksi',
      'No. Pesanan',
      'Nama Pelanggan',
      'Email',
      'Kanal Pembayaran',
      'Jumlah E-Book',
      'Nominal (Rp)',
      'Waktu Lunas',
    ],
    ...(batch.transactions ?? []).map((trx) => [
      trx.transactionCode,
      trx.orderNumber,
      trx.customerName,
      trx.customerEmail,
      trx.paymentMethod,
      trx.itemCount,
      trx.amount,
      trx.paidAt,
    ]),
  ]

  return buildCsvFileContent(rows)
}
