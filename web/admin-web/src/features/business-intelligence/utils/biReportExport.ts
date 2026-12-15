import { formatRupiah } from '../../../shared/utils/formatters.ts'
import {
  formatReportCell,
  type ExcelSheetSpec,
  type PdfReportSpec,
  type ReportBlockSpec,
} from '../../../shared/utils/reportExport.ts'
import type {
  BiFunnelResponse,
  BiOlapCubeResponse,
  BiOverviewResponse,
  BiSawImpactResponse,
  OlapGroupBy,
  OlapMetricKey,
} from '../types/bi.types.ts'

export interface BiReportInput {
  overview: BiOverviewResponse | null
  cube: BiOlapCubeResponse | null
  funnel: BiFunnelResponse | null
  sawImpact: BiSawImpactResponse | null
  groupBy: OlapGroupBy
  metric: OlapMetricKey
  generatedAt?: Date
}

const GROUP_BY_LABELS: Record<OlapGroupBy, string> = {
  date: 'Tren Waktu',
  category: 'Kategori',
  ebook: 'Judul E-Book',
  paymentMethod: 'Metode Bayar',
  customerSegment: 'Segmen Pelanggan',
  sawTier: 'Rekomendasi SAW',
}

const METRIC_LABELS: Record<OlapMetricKey, string> = {
  grossRevenue: 'Omzet Kotor',
  netRevenue: 'Pendapatan Bersih',
  unitsSold: 'Buku Terjual',
  transactionsCount: 'Jumlah Transaksi',
}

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

function formatNumberId(value: number, fractionDigits = 1): string {
  return value.toLocaleString('id-ID', {
    maximumFractionDigits: fractionDigits,
  })
}

function formatGrowthPct(value: number | null): string {
  if (value === null) return '-'
  const sign = value > 0 ? '+' : ''
  return `${sign}${formatNumberId(value)}%`
}

function formatRatioOrDash(value: number | null): string {
  return value === null ? '-' : `${formatNumberId(value)}%`
}

function resolveCategoryLabel(input: BiReportInput): string {
  const categoryId = input.cube?.filters.categoryId
  if (!categoryId) return 'Semua Kategori'
  const match = input.overview?.availableFilters.categories.find(
    (category) => category.categoryId === categoryId,
  )
  return match ? match.name : categoryId
}

function resolvePaymentMethodLabel(input: BiReportInput): string {
  const method = input.cube?.filters.paymentMethod
  if (!method) return 'Semua Metode'
  const match = input.overview?.availableFilters.paymentMethods.find(
    (item) => item.paymentMethod === method,
  )
  return match ? match.displayLabel : method
}

function resolveRfmSegmentLabel(input: BiReportInput): string {
  const segment = input.cube?.filters.rfmSegment
  if (!segment) return 'Semua Segmen'
  const match = input.overview?.availableFilters.rfmSegments.find(
    (item) => item.value === segment,
  )
  return match ? match.label : segment
}

function resolveSawFilterLabel(input: BiReportInput): string {
  const isTopSaw = input.cube?.filters.isTopSaw
  if (isTopSaw === true) return 'Hanya Top 5 SAW'
  if (isTopSaw === false) return 'Hanya Non-Top SAW'
  return 'Semua Katalog'
}

function buildMetadata(input: BiReportInput, generatedAt: Date): Array<[string, string]> {
  const period = input.overview?.period
  const rangeLabel =
    period?.startDate && period?.endDate
      ? `${period.startDate} s/d ${period.endDate}`
      : 'Mengikuti tanggal penjualan terakhir di Data Warehouse'
  const syncLabel = input.overview
    ? input.overview.warehouse.isInSync
      ? 'Sinkron'
      : `Belum sinkron (${input.overview.warehouse.pendingSyncItems} antrean)`
    : '-'

  return [
    ['Periode', period?.label ?? 'Semua Waktu'],
    ['Rentang Tanggal', rangeLabel],
    ['Dimensi Eksplorasi', GROUP_BY_LABELS[input.groupBy]],
    ['Metrik Utama', METRIC_LABELS[input.metric]],
    ['Filter Kategori', resolveCategoryLabel(input)],
    ['Filter Metode Pembayaran', resolvePaymentMethodLabel(input)],
    ['Filter Segmen Pelanggan', resolveRfmSegmentLabel(input)],
    ['Filter Rekomendasi SAW', resolveSawFilterLabel(input)],
    ['Status Data Warehouse', syncLabel],
    ['Dibuat Pada', formatTimestampId(generatedAt)],
  ]
}

function buildKpiBlock(overview: BiOverviewResponse | null): ReportBlockSpec {
  const kpis = overview?.kpis
  const indicatorRows: Array<{
    label: string
    key: keyof NonNullable<BiOverviewResponse['kpis']>
    format: 'currency' | 'number' | 'percent'
  }> = [
    { label: 'Omzet Kotor', key: 'grossRevenue', format: 'currency' },
    { label: 'Pendapatan Bersih', key: 'netRevenue', format: 'currency' },
    { label: 'Total Biaya MDR', key: 'mdrFeeTotal', format: 'currency' },
    { label: 'Jumlah Transaksi', key: 'transactionsCount', format: 'number' },
    { label: 'Buku Terjual', key: 'unitsSold', format: 'number' },
    { label: 'Rata-Rata Nilai Pesanan', key: 'averageOrderValue', format: 'currency' },
    { label: 'Tingkat Konversi Pesanan', key: 'conversionRatePct', format: 'percent' },
    { label: 'Porsi Omzet Top SAW', key: 'topSawRevenueSharePct', format: 'percent' },
  ]

  return {
    title: 'Indikator Kinerja Utama (KPI)',
    columns: [
      'Indikator',
      'Nilai Saat Ini',
      'Periode Sebelumnya',
      'Pertumbuhan (%)',
    ],
    rows: indicatorRows.map((item) => {
      const delta = kpis?.[item.key]
      return [
        item.label,
        delta ? formatReportCell(delta.current, item.format) : '-',
        delta && delta.previous !== null
          ? formatReportCell(delta.previous, item.format)
          : '-',
        delta ? formatGrowthPct(delta.growthPct) : '-',
      ]
    }),
    emptyMessage: 'Ringkasan KPI belum tersedia.',
  }
}

function buildMonthlyTargetBlock(overview: BiOverviewResponse | null): ReportBlockSpec {
  const target = overview?.monthlyTarget ?? null
  return {
    title: 'Target Bulanan',
    columns: [
      'Bulan',
      'Target (Rp)',
      'Terealisasi (Rp)',
      'Capaian (%)',
      'Sisa Target (Rp)',
      'Status',
    ],
    columnFormats: ['text', 'currency', 'currency', 'percent', 'currency', 'text'],
    rows: target
      ? [
          [
            target.monthKey,
            target.targetAmount,
            target.achievedAmount,
            target.achievementPct,
            target.remainingAmount,
            target.isAchieved ? 'Tercapai' : 'Belum Tercapai',
          ],
        ]
      : [],
    emptyMessage: 'Target bulanan belum tersedia.',
  }
}

function buildActivityBlock(overview: BiOverviewResponse | null): ReportBlockSpec {
  const activity = overview?.activitySummary
  return {
    title: 'Ringkasan Aktivitas',
    columns: ['Aktivitas', 'Jumlah'],
    columnFormats: ['text', 'number'],
    rows: activity
      ? [
          ['Pesanan Dibuat', activity.ordersCreated],
          ['Pesanan Lunas', activity.paidOrders],
          ['Izin Baca Diberikan', activity.accessesGranted],
          ['Pelanggan Baru', activity.newCustomers],
          ['Pembeli Unik', activity.uniqueBuyers],
        ]
      : [],
    emptyMessage: 'Ringkasan aktivitas belum tersedia.',
  }
}

function buildOlapTotalsBlock(cube: BiOlapCubeResponse | null): ReportBlockSpec {
  const totals = cube?.totals
  return {
    title: 'Total Eksplorasi OLAP',
    columns: ['Indikator', 'Nilai'],
    rows: totals
      ? [
          ['Jumlah Grup', String(cube?.totalGroups ?? 0)],
          ['Omzet Kotor', formatRupiah(totals.grossRevenue)],
          ['Total Biaya MDR', formatRupiah(totals.mdrFeeTotal)],
          ['Pendapatan Bersih', formatRupiah(totals.netRevenue)],
          ['Transaksi', formatNumberId(totals.transactionsCount, 0)],
          ['Buku Terjual', formatNumberId(totals.unitsSold, 0)],
          ['Pembeli Unik', formatNumberId(totals.uniqueBuyersCount, 0)],
          ['Rata-Rata Nilai Pesanan', formatRupiah(totals.averageOrderValue)],
          ['Omzet Top SAW', formatRupiah(totals.topSawRevenue)],
          ['Porsi Omzet Top SAW', `${formatNumberId(totals.topSawRevenueSharePct)}%`],
        ]
      : [],
    emptyMessage: 'Data eksplorasi OLAP belum tersedia.',
  }
}

function buildOlapRowsBlock(input: BiReportInput): ReportBlockSpec {
  const dimension = GROUP_BY_LABELS[input.groupBy]
  const metric = METRIC_LABELS[input.metric]
  return {
    title: `Eksplorasi ${dimension} - ${metric}`,
    columns: [
      'Label',
      'Omzet Kotor (Rp)',
      'Pendapatan Bersih (Rp)',
      'Buku Terjual',
      'Transaksi',
      'Pembeli Unik',
      'Rata-Rata Pesanan (Rp)',
      'Porsi Omzet (%)',
      'Buku SAW Terjual',
      'Omzet SAW (Rp)',
    ],
    columnFormats: [
      'text',
      'currency',
      'currency',
      'number',
      'number',
      'number',
      'currency',
      'percent',
      'number',
      'currency',
    ],
    rows: (input.cube?.rows ?? []).map((row) => [
      row.label,
      row.grossRevenue,
      row.netRevenue,
      row.unitsSold,
      row.transactionsCount,
      row.uniqueBuyersCount,
      row.averageOrderValue,
      row.shareOfRevenuePct,
      row.topSawUnitsSold,
      row.topSawRevenue,
    ]),
    emptyMessage: 'Belum ada data eksplorasi untuk filter aktif.',
  }
}

function buildFunnelSummaryBlock(funnel: BiFunnelResponse | null): ReportBlockSpec {
  const summary = funnel?.summary
  return {
    title: 'Ringkasan Funnel Pesanan',
    columns: ['Indikator', 'Jumlah'],
    columnFormats: ['text', 'number'],
    rows: summary
      ? [
          ['Total Pesanan Dibuat', summary.totalOrdersCreated],
          ['Pesanan Lunas', summary.paidOrdersCount],
          ['Menunggu Pembayaran', summary.pendingOrdersCount],
          ['Kedaluwarsa', summary.expiredOrdersCount],
          ['Dibatalkan', summary.cancelledOrdersCount],
          ['Gagal', summary.failedOrdersCount],
          ['Izin Baca Diberikan', summary.accessesGrantedCount],
          ['Pelanggan Baru', summary.newCustomersCount],
        ]
      : [],
    emptyMessage: 'Data funnel pesanan belum tersedia.',
  }
}

function buildFunnelValueBlock(funnel: BiFunnelResponse | null): ReportBlockSpec {
  const summary = funnel?.summary
  return {
    title: 'Nilai & Rasio Funnel',
    columns: ['Indikator', 'Nilai'],
    rows: summary
      ? [
          ['Nilai Pesanan Kotor', formatRupiah(summary.grossOrderValue)],
          ['Nilai Pesanan Lunas', formatRupiah(summary.paidOrderValue)],
          ['Rasio Pesanan ke Lunas', `${formatNumberId(summary.orderToPaidRatePct)}%`],
          ['Rasio Nilai Terealisasi', `${formatNumberId(summary.realizedValuePct)}%`],
        ]
      : [],
    emptyMessage: 'Nilai funnel pesanan belum tersedia.',
  }
}

function buildFunnelStagesBlock(funnel: BiFunnelResponse | null): ReportBlockSpec {
  return {
    title: 'Tahapan Funnel Pesanan',
    columns: [
      'Tahap',
      'Jumlah',
      'Persentase dari Basis (%)',
      'Penurunan (%)',
    ],
    columnFormats: ['text', 'number', 'percent', 'percent'],
    rows: (funnel?.stages ?? []).map((stage) => [
      stage.label,
      stage.count,
      stage.percentageOfBase,
      stage.dropOffPct,
    ]),
    emptyMessage: 'Tahapan funnel pesanan belum tersedia.',
  }
}

function buildOrderStatusBreakdownBlock(
  funnel: BiFunnelResponse | null,
): ReportBlockSpec {
  return {
    title: 'Rincian Status Pesanan',
    columns: ['Kode Status', 'Label', 'Jumlah'],
    columnFormats: ['text', 'text', 'number'],
    rows: (funnel?.statusBreakdown ?? []).map((item) => [
      item.status,
      item.label,
      item.count,
    ]),
    emptyMessage: 'Rincian status pesanan belum tersedia.',
  }
}

function buildSawComparisonBlock(sawImpact: BiSawImpactResponse | null): ReportBlockSpec {
  const comparison = sawImpact?.comparison
  const mapGroup = (
    label: string,
    group: {
      catalogBooksCount: number
      unitsSold: number
      grossRevenue: number
      netRevenue: number
      revenueSharePct: number
      avgUnitsPerBook: number
      avgRevenuePerBook: number
      avgSawScore?: number
    },
  ) => [
    label,
    group.catalogBooksCount,
    group.unitsSold,
    group.grossRevenue,
    group.netRevenue,
    group.revenueSharePct,
    group.avgUnitsPerBook,
    group.avgRevenuePerBook,
    group.avgSawScore ?? null,
  ]

  return {
    title: 'Perbandingan Dampak Rekomendasi SAW',
    columns: [
      'Kelompok',
      'Jumlah Buku Katalog',
      'Buku Terjual',
      'Omzet Kotor (Rp)',
      'Omzet Bersih (Rp)',
      'Porsi Omzet (%)',
      'Rata-Rata Terjual per Buku',
      'Rata-Rata Omzet per Buku (Rp)',
      'Rata-Rata Skor SAW',
    ],
    columnFormats: [
      'text',
      'number',
      'number',
      'currency',
      'currency',
      'percent',
      'number',
      'currency',
      'number',
    ],
    rows: comparison
      ? [
          mapGroup('Top 5 SAW', comparison.topSaw),
          mapGroup('Reguler', comparison.regular),
        ]
      : [],
    emptyMessage: 'Perbandingan dampak SAW belum tersedia.',
  }
}

function buildSawUpliftBlock(sawImpact: BiSawImpactResponse | null): ReportBlockSpec {
  const comparison = sawImpact?.comparison
  return {
    title: 'Peningkatan per Buku (Top SAW vs Reguler)',
    columns: ['Indikator', 'Peningkatan (%)'],
    rows: comparison
      ? [
          [
            'Rata-Rata Buku Terjual per Buku',
            formatRatioOrDash(comparison.upliftUnitsPerBookPct),
          ],
          [
            'Rata-Rata Omzet per Buku',
            formatRatioOrDash(comparison.upliftRevenuePerBookPct),
          ],
        ]
      : [],
    emptyMessage: 'Data peningkatan SAW belum tersedia.',
  }
}

function buildSawTopBooksBlock(sawImpact: BiSawImpactResponse | null): ReportBlockSpec {
  return {
    title: 'Buku Rekomendasi SAW Teratas',
    columns: [
      'Peringkat SAW',
      'Judul',
      'Penulis',
      'Kategori',
      'Skor SAW',
      'Rating',
      'Buku Terjual',
      'Omzet (Rp)',
    ],
    columnFormats: [
      'number',
      'text',
      'text',
      'text',
      'number',
      'number',
      'number',
      'currency',
    ],
    rows: (sawImpact?.topSawBooks ?? []).map((book) => [
      book.sawRank,
      book.title,
      book.authorName,
      book.categoryName,
      book.sawScore,
      book.ratingAvg,
      book.unitsSoldInPeriod,
      book.grossRevenueInPeriod,
    ]),
    emptyMessage: 'Daftar buku rekomendasi SAW belum tersedia.',
  }
}

export function buildBiReportFilename(
  extension: 'xlsx' | 'pdf',
  groupBy: OlapGroupBy,
  date = new Date(),
): string {
  const iso = date.toISOString().slice(0, 10)
  return `laporan-bi-${groupBy}-${iso}.${extension}`
}

export function buildBiExcelSheets(input: BiReportInput): ExcelSheetSpec[] {
  const generatedAt = input.generatedAt ?? new Date()
  const metadata = buildMetadata(input, generatedAt)

  return [
    {
      name: 'Ringkasan KPI',
      title: 'Laporan Business Intelligence',
      metadata,
      blocks: [
        buildKpiBlock(input.overview),
        buildMonthlyTargetBlock(input.overview),
        buildActivityBlock(input.overview),
        buildOlapTotalsBlock(input.cube),
      ],
    },
    {
      name: 'Eksplorasi OLAP',
      title: `Eksplorasi ${GROUP_BY_LABELS[input.groupBy]}`,
      metadata,
      blocks: [buildOlapRowsBlock(input)],
    },
    {
      name: 'Funnel Pesanan',
      title: 'Funnel Penyelesaian Pesanan',
      metadata,
      blocks: [
        buildFunnelSummaryBlock(input.funnel),
        buildFunnelValueBlock(input.funnel),
        buildFunnelStagesBlock(input.funnel),
        buildOrderStatusBreakdownBlock(input.funnel),
      ],
    },
    {
      name: 'Dampak SAW',
      title: 'Dampak Rekomendasi SAW terhadap Penjualan',
      metadata,
      blocks: [
        buildSawComparisonBlock(input.sawImpact),
        buildSawUpliftBlock(input.sawImpact),
        buildSawTopBooksBlock(input.sawImpact),
      ],
    },
  ]
}

export function buildBiPdfReport(input: BiReportInput): PdfReportSpec {
  const generatedAt = input.generatedAt ?? new Date()
  const metadata = buildMetadata(input, generatedAt)

  return {
    title: 'Laporan Business Intelligence',
    subtitle:
      'Ringkasan KPI, eksplorasi OLAP, funnel pesanan, dan dampak rekomendasi SAW.',
    periodLabel: input.overview?.period.label ?? 'Semua Waktu',
    metadata,
    orientation: 'landscape',
    blocks: [
      buildKpiBlock(input.overview),
      buildMonthlyTargetBlock(input.overview),
      buildOlapTotalsBlock(input.cube),
      buildOlapRowsBlock(input),
      buildFunnelSummaryBlock(input.funnel),
      buildFunnelStagesBlock(input.funnel),
      buildSawComparisonBlock(input.sawImpact),
      buildSawTopBooksBlock(input.sawImpact),
    ],
    footnotes: [
      'Seluruh perhitungan rekomendasi SAW dilakukan di backend.',
      'Angka pertumbuhan membandingkan periode aktif dengan periode pembanding dari server.',
      'Data mengikuti periode dan filter aktif pada halaman Business Intelligence.',
    ],
  }
}
