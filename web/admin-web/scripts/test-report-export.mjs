import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildExcelWorkbookBuffer,
  buildPdfReportBuffer,
  formatReportCell,
} from '../src/shared/utils/reportExport.ts'
import {
  buildFinanceExcelSheets,
  buildFinancePdfReport,
  buildFinanceReportFilename,
} from '../src/features/finance/utils/financeReportExport.ts'
import { buildDailySettlementBatches } from '../src/features/finance/utils/settlementData.ts'
import {
  buildOrdersExcelSheets,
  buildOrdersPdfReport,
  buildOrdersReportFilename,
  buildPaymentsExcelSheets,
  buildPaymentsPdfReport,
  buildPaymentsReportFilename,
} from '../src/features/transactions/utils/transactionReportExport.ts'
import {
  buildBiExcelSheets,
  buildBiPdfReport,
  buildBiReportFilename,
} from '../src/features/business-intelligence/utils/biReportExport.ts'

const fixedDate = new Date(2026, 11, 15, 9, 30)

const sampleOrders = [
  {
    id: 'ord-1',
    orderNumber: '#ORD-202612-001',
    customerName: 'Budi Santoso',
    customerEmail: 'budi@example.com',
    items: [
      {
        ebookId: 'eb-1',
        title: 'Buku A',
        author: 'Penulis 1',
        price: 50000,
        priceFormatted: 'Rp 50.000',
      },
      {
        ebookId: 'eb-2',
        title: 'Buku B',
        author: 'Penulis 2',
        price: 25000,
        priceFormatted: 'Rp 25.000',
      },
    ],
    totalAmount: 75000,
    totalAmountFormatted: 'Rp 75.000',
    status: 'PAID',
    paymentMethod: 'QRIS Dinamis (GoPay)',
    paymentGatewayRef: 'REF-001',
    paidAt: '15 Des 2026, 10:00 WIB',
    createdAt: '15 Des 2026, 09:50 WIB',
    ebookAccessGranted: true,
    ebookAccessRevoked: false,
    timeline: [],
  },
  {
    id: 'ord-2',
    orderNumber: '#ORD-202612-002',
    customerName: 'Siti Aminah',
    customerEmail: 'siti@example.com',
    items: [
      {
        ebookId: 'eb-3',
        title: 'Buku Biasa',
        author: 'Penulis 3',
        price: 50000,
        priceFormatted: 'Rp 50.000',
      },
    ],
    totalAmount: 50000,
    totalAmountFormatted: 'Rp 50.000',
    status: 'PENDING',
    paymentMethod: 'BCA Virtual Account',
    createdAt: '15 Des 2026, 09:45 WIB',
    ebookAccessGranted: false,
    ebookAccessRevoked: false,
    timeline: [],
  },
]

const samplePayments = [
  {
    id: 'pay-1',
    paymentCode: 'PAY-001',
    orderNumber: '#ORD-202612-001',
    customerName: 'Budi Santoso',
    customerEmail: 'budi@example.com',
    provider: 'xendit',
    paymentMethod: 'QRIS Dinamis (GoPay)',
    amount: 75000,
    amountFormatted: 'Rp 75.000',
    status: 'VERIFIED',
    externalRef: 'EXT-001',
    signatureVerified: true,
    receivedAt: '15 Des 2026, 10:00 WIB',
    rawWebhookPayload: {},
  },
  {
    id: 'pay-2',
    paymentCode: 'PAY-002',
    orderNumber: '#ORD-202612-002',
    customerName: 'Siti Aminah',
    customerEmail: 'siti@example.com',
    provider: 'simulator',
    paymentMethod: 'BCA Virtual Account',
    amount: 50000,
    amountFormatted: 'Rp 50.000',
    status: 'PENDING',
    externalRef: 'EXT-002',
    signatureVerified: false,
    receivedAt: '15 Des 2026, 09:46 WIB',
    rawWebhookPayload: {},
  },
]

const sampleTransactions = [
  {
    id: 'trx-1',
    transactionCode: 'TRX-001',
    orderId: 'ord-1',
    orderNumber: '#ORD-202612-001',
    orderStatus: 'PAID',
    paymentId: 'pay-1',
    paymentProvider: 'xendit',
    paymentMethod: 'QRIS',
    paymentRef: 'REF-001',
    customerId: 'cust-1',
    customerName: 'Budi Santoso',
    customerEmail: 'budi@example.com',
    amount: 75000,
    amountFormatted: 'Rp 75.000',
    recordedAt: '2026-12-15T10:00:00Z',
    paidAt: '15 Des 2026, 10:00 WIB',
    paidAtIso: '2026-12-15T10:00:00Z',
    items: [{ ebookId: 'eb-1', title: 'Buku A', unitPrice: 75000 }],
  },
  {
    id: 'trx-2',
    transactionCode: 'TRX-002',
    orderId: 'ord-3',
    orderNumber: '#ORD-202612-003',
    orderStatus: 'PAID',
    paymentId: 'pay-3',
    paymentProvider: 'xendit',
    paymentMethod: 'QRIS',
    paymentRef: 'REF-003',
    customerId: 'cust-2',
    customerName: 'Dewi Lestari',
    customerEmail: 'dewi@example.com',
    amount: 100000,
    amountFormatted: 'Rp 100.000',
    recordedAt: '2026-12-15T11:00:00Z',
    paidAt: '15 Des 2026, 11:00 WIB',
    paidAtIso: '2026-12-15T11:00:00Z',
    items: [{ ebookId: 'eb-4', title: 'Buku D', unitPrice: 100000 }],
  },
]

const sampleSalesReport = {
  period: { startDate: '2026-12-01', endDate: '2026-12-15', groupBy: 'day' },
  summary: {
    totalRevenue: 175000,
    totalTransactions: 2,
    averageOrderValue: 87500,
  },
  series: [
    { period: '2026-12-15', revenue: 175000, transactionsCount: 2 },
  ],
  topEbooks: [
    {
      ebookId: 'eb-1',
      title: 'Buku A',
      categoryName: 'Fiksi',
      unitsSold: 1,
      revenue: 75000,
    },
  ],
}

const sampleSettlements = buildDailySettlementBatches(
  sampleTransactions,
  new Date(2026, 11, 16),
)

const sampleOverview = {
  period: {
    code: '30D',
    label: '30 Hari Terakhir',
    startDate: '2026-11-16',
    endDate: '2026-12-15',
    previousStartDate: '2026-10-17',
    previousEndDate: '2026-11-15',
    latestSalesDateInDw: '2026-12-15',
  },
  kpis: {
    grossRevenue: { current: 1000000, previous: 800000, growthPct: 25 },
    netRevenue: { current: 993000, previous: 794400, growthPct: 25 },
    mdrFeeTotal: { current: 7000, previous: 5600, growthPct: 25 },
    transactionsCount: { current: 20, previous: 16, growthPct: 25 },
    unitsSold: { current: 24, previous: 18, growthPct: 33.3 },
    averageOrderValue: { current: 50000, previous: 50000, growthPct: 0 },
    conversionRatePct: { current: 80, previous: 76, growthPct: 5.3 },
    topSawRevenueSharePct: { current: 42.5, previous: null, growthPct: null },
  },
  monthlyTarget: {
    monthKey: '2026-12',
    monthStartDate: '2026-12-01',
    monthEndDate: '2026-12-31',
    targetAmount: 2000000,
    achievedAmount: 1000000,
    achievementPct: 50,
    remainingAmount: 1000000,
    isAchieved: false,
  },
  activitySummary: {
    ordersCreated: 25,
    paidOrders: 20,
    accessesGranted: 20,
    newCustomers: 5,
    uniqueBuyers: 18,
  },
  availableFilters: {
    categories: [{ categoryId: 'cat-1', name: 'Fiksi', slug: 'fiksi' }],
    paymentMethods: [
      { provider: 'xendit', paymentMethod: 'QRIS', displayLabel: 'QRIS (Xendit)' },
    ],
    rfmSegments: [{ value: 'CHAMPION', label: 'Juara' }],
  },
  warehouse: {
    schema: 'dw',
    lastSyncedAt: '2026-12-15T12:00:00Z',
    isInSync: true,
    pendingSyncItems: 0,
    factSalesCount: 120,
  },
}

const sampleCube = {
  dimensions: { groupBy: 'category', granularity: null },
  filters: {
    startDate: '2026-11-16',
    endDate: '2026-12-15',
    categoryId: 'cat-1',
    paymentMethod: 'QRIS',
    rfmSegment: 'CHAMPION',
    isTopSaw: true,
  },
  totals: {
    grossRevenue: 1000000,
    mdrFeeTotal: 7000,
    netRevenue: 993000,
    transactionsCount: 20,
    unitsSold: 24,
    uniqueBuyersCount: 18,
    averageOrderValue: 50000,
    topSawRevenue: 425000,
    topSawUnits: 10,
    topSawRevenueSharePct: 42.5,
  },
  totalGroups: 1,
  rows: [
    {
      key: 'cat-1',
      label: 'Fiksi',
      grossRevenue: 1000000,
      mdrFeeAmount: 7000,
      netRevenue: 993000,
      unitsSold: 24,
      transactionsCount: 20,
      uniqueBuyersCount: 18,
      distinctEbooksCount: 4,
      averageOrderValue: 50000,
      shareOfRevenuePct: 100,
      topSawUnitsSold: 10,
      topSawRevenue: 425000,
      meta: {},
    },
  ],
  warehouse: {
    schema: 'dw',
    lastSyncedAt: '2026-12-15T12:00:00Z',
    isInSync: true,
  },
}

const sampleFunnel = {
  period: { startDate: '2026-11-16', endDate: '2026-12-15' },
  summary: {
    totalOrdersCreated: 25,
    paidOrdersCount: 20,
    pendingOrdersCount: 3,
    expiredOrdersCount: 1,
    cancelledOrdersCount: 1,
    failedOrdersCount: 0,
    accessesGrantedCount: 20,
    newCustomersCount: 5,
    grossOrderValue: 1250000,
    paidOrderValue: 1000000,
    orderToPaidRatePct: 80,
    realizedValuePct: 80,
  },
  stages: [
    { id: 'created', label: 'Pesanan Dibuat', count: 25, percentageOfBase: 100, dropOffPct: null },
    { id: 'paid', label: 'Pesanan Lunas', count: 20, percentageOfBase: 80, dropOffPct: 20 },
  ],
  statusBreakdown: [
    { status: 'PAID', label: 'Lunas', count: 20 },
    { status: 'PENDING', label: 'Menunggu', count: 3 },
  ],
  dailySeries: [],
  warehouse: { lastSyncedAt: '2026-12-15T12:00:00Z' },
}

const sampleSawImpact = {
  period: { startDate: '2026-11-16', endDate: '2026-12-15' },
  comparison: {
    topSaw: {
      catalogBooksCount: 5,
      unitsSold: 10,
      grossRevenue: 425000,
      netRevenue: 422025,
      revenueSharePct: 42.5,
      avgUnitsPerBook: 2,
      avgRevenuePerBook: 85000,
      avgSawScore: 0.92,
    },
    regular: {
      catalogBooksCount: 15,
      unitsSold: 14,
      grossRevenue: 575000,
      netRevenue: 570975,
      revenueSharePct: 57.5,
      avgUnitsPerBook: 0.93,
      avgRevenuePerBook: 38333,
    },
    upliftUnitsPerBookPct: 115,
    upliftRevenuePerBookPct: 121.7,
  },
  topSawBooks: [
    {
      ebookId: 'eb-1',
      title: 'Buku A',
      authorName: 'Penulis 1',
      categoryName: 'Fiksi',
      sawRank: 1,
      sawScore: 0.92,
      ratingAvg: 4.8,
      unitsSoldInPeriod: 10,
      grossRevenueInPeriod: 425000,
    },
  ],
  warehouse: { lastSyncedAt: '2026-12-15T12:00:00Z' },
}

async function readWorkbookSheetNames(buffer) {
  const excelModule = await import('exceljs')
  const ExcelJS = excelModule.default ?? excelModule
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(Buffer.from(buffer))
  return workbook.worksheets.map((sheet) => sheet.name)
}

function assertPdfBuffer(buffer, minSize = 3000) {
  const bytes = Buffer.from(buffer)
  assert.equal(bytes.subarray(0, 5).toString('latin1'), '%PDF-')
  assert.ok(bytes.length > minSize, `PDF terlalu kecil: ${bytes.length} byte`)
  assert.match(bytes.subarray(-64).toString('latin1'), /%%EOF/)
}

test('1. Utilitas ekspor bersama: format, Excel multi-sheet, PDF', async (t) => {
  await t.test('Memformat sel angka, mata uang, persen, dan kosong', () => {
    assert.equal(formatReportCell(null), '-')
    assert.equal(formatReportCell(1234, 'number'), '1.234')
    assert.match(formatReportCell(75000, 'currency'), /Rp\s?75\.000/)
    assert.equal(formatReportCell(12.5, 'percent'), '12,5%')
    assert.equal(formatReportCell('Teks'), 'Teks')
  })

  await t.test('Menolak daftar lembar kosong', async () => {
    await assert.rejects(
      () => buildExcelWorkbookBuffer([]),
      /Minimal satu lembar/,
    )
  })

  await t.test('Membuat berkas .xlsx nyata dengan beberapa lembar', async () => {
    const buffer = await buildExcelWorkbookBuffer([
      {
        name: 'Ringkasan',
        title: 'Uji',
        metadata: [['Sumber Data', 'DATA SIMULASI']],
        blocks: [
          {
            columns: ['Indikator', 'Nilai'],
            columnFormats: ['text', 'currency'],
            rows: [['Omzet', 75000]],
          },
        ],
      },
      {
        name: 'Rincian',
        blocks: [
          {
            columns: ['No', 'Nama'],
            rows: [[1, 'Contoh']],
          },
        ],
      },
    ])
    const names = await readWorkbookSheetNames(buffer)
    assert.deepEqual(names, ['Ringkasan', 'Rincian'])
  })

  await t.test('Membuat berkas .pdf nyata dengan tabel', async () => {
    const buffer = await buildPdfReportBuffer({
      title: 'Laporan Uji',
      subtitle: 'Pengujian ekspor PDF',
      periodLabel: '30 Hari Terakhir',
      metadata: [['Sumber Data', 'DATA SIMULASI']],
      orientation: 'landscape',
      blocks: [
        {
          title: 'Tabel Uji',
          columns: ['Nama', 'Nominal (Rp)'],
          columnFormats: ['text', 'currency'],
          rows: [['Budi', 75000]],
        },
      ],
      footnotes: ['Dokumen uji.'],
    })
    assertPdfBuffer(buffer)
  })
})

test('2. Laporan Keuangan (Excel 5 lembar & PDF)', async (t) => {
  const input = {
    salesReport: sampleSalesReport,
    officialTransactions: sampleTransactions,
    settlements: sampleSettlements,
    periodLabel: 'Semua Waktu - Semua periode',
    preparedByName: 'Admin Keuangan',
    preparedByEmail: 'keuangan@bukukita.id',
    generatedAt: fixedDate,
  }

  await t.test('Nama berkas Excel dan PDF konsisten', () => {
    assert.equal(
      buildFinanceReportFilename('xlsx', fixedDate),
      'laporan-kas-pembayaran-masuk-2026-12-15.xlsx',
    )
    assert.equal(
      buildFinanceReportFilename('pdf', fixedDate),
      'laporan-kas-pembayaran-masuk-2026-12-15.pdf',
    )
  })

  await t.test('Menyusun 5 lembar Excel dengan ringkasan dan rincian benar', async () => {
    const sheets = buildFinanceExcelSheets(input)
    assert.deepEqual(
      sheets.map((sheet) => sheet.name),
      ['Ringkasan', 'Tren Omzet', 'E-Book Terlaris', 'Pembayaran Masuk', 'Rekap Pencairan'],
    )
    assert.deepEqual(sheets[0].metadata?.find(([label]) => label === 'Sumber Data'), [
      'Sumber Data',
      'Data Live Backend',
    ])
    const summaryRows = sheets[0].blocks[0].rows
    const revenueRow = summaryRows.find((row) => row[0] === 'Total Penjualan (Bruto)')
    assert.match(String(revenueRow?.[1]), /175\.000/)
    const netRow = summaryRows.find((row) => row[0] === 'Pendapatan Bersih')
    assert.match(String(netRow?.[1]), /173\.775/)
    assert.equal(sheets[3].blocks[0].rows.length, 2)
    assert.equal(sheets[4].blocks[0].rows.length, 1)
    assert.equal(sheets[4].blocks[0].rows[0][0], sampleSettlements[0].batchReference)

    const buffer = await buildExcelWorkbookBuffer(sheets)
    const names = await readWorkbookSheetNames(buffer)
    assert.equal(names.length, 5)
    assert.equal(names[2], 'E-Book Terlaris')
  })

  await t.test('Membuat PDF Keuangan nyata dengan blok lengkap', async () => {
    const spec = buildFinancePdfReport(input)
    assert.equal(spec.title, 'Laporan Kas & Pembayaran Masuk')
    assert.equal(spec.orientation, 'landscape')
    assert.ok(spec.blocks.length >= 5)
    assert.equal(spec.preparedBy?.name, 'Admin Keuangan')
    const buffer = await buildPdfReportBuffer(spec)
    assertPdfBuffer(buffer)
  })
})

test('3. Laporan Transaksi (Pesanan & Pembayaran)', async (t) => {
  await t.test('Pesanan: 3 lembar Excel dan label DATA SIMULASI', async () => {
    const input = {
      orders: sampleOrders,
      dataSource: 'SIMULATION',
      generatedAt: fixedDate,
      search: 'budi',
      statusFilter: 'PAID',
      paymentMethodFilter: 'qris',
    }
    const sheets = buildOrdersExcelSheets(input)
    assert.deepEqual(
      sheets.map((sheet) => sheet.name),
      ['Ringkasan', 'Daftar Pesanan', 'Item Pesanan'],
    )
    assert.deepEqual(sheets[0].metadata?.find(([label]) => label === 'Sumber Data'), [
      'Sumber Data',
      'DATA SIMULASI',
    ])
    assert.equal(sheets[1].blocks[0].rows.length, 2)
    assert.equal(sheets[2].blocks[0].rows.length, 3)
    assert.equal(
      buildOrdersReportFilename('xlsx', 'SIMULATION', fixedDate),
      'laporan-pesanan-data-simulasi-2026-12-15.xlsx',
    )

    const buffer = await buildExcelWorkbookBuffer(sheets)
    assert.deepEqual(await readWorkbookSheetNames(buffer), [
      'Ringkasan',
      'Daftar Pesanan',
      'Item Pesanan',
    ])
  })

  await t.test('Pesanan: PDF nyata memuat sumber data dan blok rincian', async () => {
    const spec = buildOrdersPdfReport({
      orders: sampleOrders,
      dataSource: 'SIMULATION',
      generatedAt: fixedDate,
    })
    assert.equal(spec.title, 'Laporan Daftar Pesanan')
    assert.match(spec.subtitle ?? '', /DATA SIMULASI/)
    assert.equal(spec.blocks.length, 3)
    assert.equal(
      buildOrdersReportFilename('pdf', 'SIMULATION', fixedDate),
      'laporan-pesanan-data-simulasi-2026-12-15.pdf',
    )
    assertPdfBuffer(await buildPdfReportBuffer(spec))
  })

  await t.test('Pembayaran: 2 lembar Excel dan PDF siap dibuat', async () => {
    const input = {
      payments: samplePayments,
      dataSource: 'LIVE',
      generatedAt: fixedDate,
      statusFilter: 'VERIFIED',
    }
    const sheets = buildPaymentsExcelSheets(input)
    assert.deepEqual(
      sheets.map((sheet) => sheet.name),
      ['Ringkasan', 'Cek Pembayaran'],
    )
    assert.equal(sheets[0].blocks.length, 2)
    assert.equal(sheets[1].blocks[0].rows.length, 2)
    const buffer = await buildExcelWorkbookBuffer(sheets)
    assert.deepEqual(await readWorkbookSheetNames(buffer), [
      'Ringkasan',
      'Cek Pembayaran',
    ])
    const pdfSpec = buildPaymentsPdfReport(input)
    assert.equal(pdfSpec.title, 'Laporan Cek Pembayaran')
    assert.ok(pdfSpec.blocks.length >= 2)
    assert.equal(
      buildPaymentsReportFilename('pdf', 'LIVE', fixedDate),
      'laporan-pembayaran-2026-12-15.pdf',
    )
    assertPdfBuffer(await buildPdfReportBuffer(pdfSpec))
  })
})

test('4. Laporan Business Intelligence (Excel 4 lembar & PDF)', async (t) => {
  const input = {
    overview: sampleOverview,
    cube: sampleCube,
    funnel: sampleFunnel,
    sawImpact: sampleSawImpact,
    groupBy: 'category',
    metric: 'grossRevenue',
    generatedAt: fixedDate,
  }

  await t.test('Menyusun metadata filter dan 4 lembar Excel', async () => {
    const sheets = buildBiExcelSheets(input)
    assert.deepEqual(
      sheets.map((sheet) => sheet.name),
      ['Ringkasan KPI', 'Eksplorasi OLAP', 'Funnel Pesanan', 'Dampak SAW'],
    )
    const metadata = new Map(sheets[0].metadata ?? [])
    assert.equal(metadata.get('Periode'), '30 Hari Terakhir')
    assert.equal(metadata.get('Filter Kategori'), 'Fiksi')
    assert.equal(metadata.get('Filter Metode Pembayaran'), 'QRIS (Xendit)')
    assert.equal(metadata.get('Filter Segmen Pelanggan'), 'Juara')
    assert.equal(metadata.get('Filter Rekomendasi SAW'), 'Hanya Top 5 SAW')

    const kpiRows = sheets[0].blocks[0].rows
    const grossRow = kpiRows.find((row) => row[0] === 'Omzet Kotor')
    assert.match(String(grossRow?.[1]), /1\.000\.000/)
    assert.match(String(grossRow?.[2]), /800\.000/)
    assert.equal(grossRow?.[3], '+25%')

    assert.equal(sheets[1].blocks[0].rows.length, 1)
    assert.equal(sheets[2].blocks[2].rows.length, 2)
    assert.equal(sheets[3].blocks[0].rows.length, 2)
    assert.equal(
      buildBiReportFilename('xlsx', 'category', fixedDate),
      'laporan-bi-category-2026-12-15.xlsx',
    )

    const buffer = await buildExcelWorkbookBuffer(sheets)
    assert.deepEqual(await readWorkbookSheetNames(buffer), [
      'Ringkasan KPI',
      'Eksplorasi OLAP',
      'Funnel Pesanan',
      'Dampak SAW',
    ])
  })

  await t.test('PDF BI memuat KPI, OLAP, funnel, dan SAW', () => {
    const spec = buildBiPdfReport(input)
    assert.equal(spec.title, 'Laporan Business Intelligence')
    assert.equal(spec.orientation, 'landscape')
    const titles = spec.blocks.map((block) => block.title)
    assert.ok(titles.includes('Indikator Kinerja Utama (KPI)'))
    assert.ok(titles.some((title) => title?.startsWith('Eksplorasi Kategori')))
    assert.ok(titles.includes('Tahapan Funnel Pesanan'))
    assert.ok(titles.includes('Perbandingan Dampak Rekomendasi SAW'))
    assert.equal(
      buildBiReportFilename('pdf', 'category', fixedDate),
      'laporan-bi-category-2026-12-15.pdf',
    )
  })

  await t.test('Membuat PDF nyata untuk laporan BI', async () => {
    const buffer = await buildPdfReportBuffer(buildBiPdfReport(input))
    assertPdfBuffer(buffer)
  })
})
