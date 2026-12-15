import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildDailyConversionSeries,
  buildForecastChartModel,
  buildOlapCompositionModel,
  buildOrderFunnelStages,
  buildParetoModel,
  buildRfmDistributionSeries,
  buildSalesTrendSeries,
  buildSawImpactDonutModel,
  findLargestRfmSegment,
  formatCompactRupiahAxis,
  formatReadableDateId,
  formatShortAxisDate,
  resolveSalesTrendAxes,
  summarizeDailyConversion,
  summarizeSalesTrend,
  truncateAxisLabel,
} from '../src/features/business-intelligence/utils/biChartData.ts'
import { buildDashboardWeeklySalesModel } from '../src/features/dashboard/utils/dashboardChartData.ts'
import {
  buildDailySettlementBatches,
  buildSettlementChartSeries,
  buildSettlementHistoryCsv,
  buildSettlementSummary,
  buildSingleBatchCsv,
} from '../src/features/finance/utils/settlementData.ts'

function buildBiQueryString(params) {
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value))
    }
  }
  const str = qs.toString()
  return str ? `?${str}` : ''
}

function resolveBiTabFromPath(pathname) {
  if (pathname.includes('/bi/insights')) return 'insights'
  if (pathname.includes('/bi/warehouse')) return 'warehouse'
  return 'overview'
}

test('1. Query Builder Endpoint BI & OLAP Cube', async (t) => {
  await t.test('Menyusun query OLAP lengkap untuk slice/dice/roll-up tanpa nilai kosong', () => {
    const qs = buildBiQueryString({
      groupBy: 'date',
      granularity: 'month',
      startDate: '2026-11-01',
      endDate: '2026-12-15',
      categoryId: '',
      rfmSegment: 'CHAMPION',
      isTopSaw: 'true',
      sortBy: 'label',
      sortOrder: 'asc',
      limit: 50,
    })

    assert.match(qs, /groupBy=date/)
    assert.match(qs, /granularity=month/)
    assert.match(qs, /rfmSegment=CHAMPION/)
    assert.match(qs, /isTopSaw=true/)
    assert.doesNotMatch(qs, /categoryId=/)
  })

  await t.test('Menghasilkan string kosong jika tidak ada parameter aktif', () => {
    assert.equal(buildBiQueryString({ startDate: null, endDate: undefined }), '')
  })
})

test('2. Resolusi Rute Sub-Halaman Business Intelligence', async (t) => {
  await t.test('Memetakan rute /admin/bi/* dan alias /admin/analitik dengan benar', () => {
    assert.equal(resolveBiTabFromPath('/admin/bi/overview'), 'overview')
    assert.equal(resolveBiTabFromPath('/admin/analitik'), 'overview')
    assert.equal(resolveBiTabFromPath('/admin/bi/insights'), 'insights')
    assert.equal(resolveBiTabFromPath('/admin/bi/warehouse'), 'warehouse')
  })
})

test('3. Validasi Format Ekspor Data Warehouse CSV/JSON', async (t) => {
  await t.test('Menyusun parameter ekspor CSV untuk dimensi kategori', () => {
    const qs = buildBiQueryString({
      groupBy: 'category',
      sortBy: 'grossRevenue',
      sortOrder: 'desc',
      format: 'csv',
    })
    assert.match(qs, /groupBy=category/)
    assert.match(qs, /format=csv/)
  })
})

test('4. Utilitas Transformasi Data Chart Tren Penjualan', async (t) => {
  await t.test('Mengurutkan titik waktu secara kronologis dan memformat tanggal singkat', () => {
    const series = buildSalesTrendSeries([
      {
        key: '2026-12-03',
        label: '2026-12-03',
        grossRevenue: 150000,
        mdrFeeAmount: 3000,
        netRevenue: 147000,
        unitsSold: 3,
        transactionsCount: 2,
        uniqueBuyersCount: 2,
        distinctEbooksCount: 2,
        averageOrderValue: 75000,
        shareOfRevenuePct: 60,
        topSawUnitsSold: 1,
        topSawRevenue: 50000,
        meta: {},
      },
      {
        key: '2026-12-01',
        label: '2026-12-01',
        grossRevenue: 100000,
        mdrFeeAmount: 2000,
        netRevenue: 98000,
        unitsSold: 2,
        transactionsCount: 1,
        uniqueBuyersCount: 1,
        distinctEbooksCount: 1,
        averageOrderValue: 100000,
        shareOfRevenuePct: 40,
        topSawUnitsSold: 1,
        topSawRevenue: 50000,
        meta: {},
      },
    ])

    assert.equal(series.length, 2)
    assert.equal(series[0].key, '2026-12-01')
    assert.equal(series[0].axisLabel, '1 Des')
    assert.equal(series[1].key, '2026-12-03')
    assert.equal(series[1].axisLabel, '3 Des')
  })

  await t.test('Memetakan sumbu kiri (Rupiah) dan kanan (jumlah) sesuai metrik terpilih', () => {
    const netAxes = resolveSalesTrendAxes('netRevenue')
    assert.equal(netAxes.revenueKey, 'netRevenue')
    assert.equal(netAxes.volumeKey, 'unitsSold')
    assert.equal(netAxes.primarySeries, 'revenue')

    const trxAxes = resolveSalesTrendAxes('transactionsCount')
    assert.equal(trxAxes.revenueKey, 'grossRevenue')
    assert.equal(trxAxes.volumeKey, 'transactionsCount')
    assert.equal(trxAxes.primarySeries, 'volume')
  })

  await t.test('Mengaktifkan Brush hanya ketika jumlah titik melampaui ambang batas', () => {
    const axes = resolveSalesTrendAxes('grossRevenue')
    const shortRows = Array.from({ length: 10 }, (_, idx) => ({
      key: `2026-12-${String(idx + 1).padStart(2, '0')}`,
      label: `2026-12-${String(idx + 1).padStart(2, '0')}`,
      grossRevenue: (idx + 1) * 10000,
      mdrFeeAmount: 0,
      netRevenue: (idx + 1) * 10000,
      unitsSold: idx + 1,
      transactionsCount: 1,
      uniqueBuyersCount: 1,
      distinctEbooksCount: 1,
      averageOrderValue: 10000,
      shareOfRevenuePct: 10,
      topSawUnitsSold: 0,
      topSawRevenue: 0,
      meta: {},
    }))
    const longRows = [
      ...shortRows,
      ...Array.from({ length: 6 }, (_, idx) => ({
        ...shortRows[0],
        key: `2026-12-${String(idx + 11).padStart(2, '0')}`,
        label: `2026-12-${String(idx + 11).padStart(2, '0')}`,
      })),
    ]

    const shortSummary = summarizeSalesTrend(buildSalesTrendSeries(shortRows), axes)
    const longSummary = summarizeSalesTrend(buildSalesTrendSeries(longRows), axes)
    assert.equal(shortSummary.showBrush, false)
    assert.equal(shortSummary.peakRevenuePoint?.key, '2026-12-10')
    assert.equal(shortSummary.totalRevenue, 550000)
    assert.equal(shortSummary.avgRevenuePerPoint, 55000)
    assert.equal(longSummary.showBrush, true)
  })

  await t.test('Memformat sumbu Rupiah ringkas dan tanggal ramah pembaca Indonesia', () => {
    assert.equal(formatCompactRupiahAxis(0), 'Rp 0')
    assert.equal(formatCompactRupiahAxis(75000), 'Rp 75rb')
    assert.equal(formatCompactRupiahAxis(1500000), 'Rp 1.5jt')
    assert.equal(formatCompactRupiahAxis(2000000), 'Rp 2jt')
    assert.equal(formatShortAxisDate('2026-12-15'), '15 Des')
    assert.equal(formatShortAxisDate('2026-12'), 'Des 26')
    assert.equal(formatReadableDateId('2026-12-15'), '15 Des 2026')
    assert.equal(formatShortAxisDate('2026-W50'), '2026-W50')
  })
})

test('5. Utilitas Transformasi Data Chart Proyeksi & Pita Confidence', async (t) => {
  await t.test('Menyambungkan titik aktual terakhir ke proyeksi dan menghitung bandBase + bandRange', () => {
    const model = buildForecastChartModel({
      method: 'LINEAR_TREND',
      horizonDays: 2,
      historyDaysObserved: 2,
      activeSalesDays: 2,
      confidenceLevel: 'MEDIUM',
      trendDirection: 'UP',
      dailySlopeRevenue: 10000,
      trailingAvgDailyRevenue: 110000,
      projectedTotalRevenue: 270000,
      projectedTotalUnits: 6,
      projectedTotalTransactions: 4,
      disclaimer: 'Estimasi indikatif.',
      history: [
        { date: '2026-12-14', revenue: 100000, units: 2, transactions: 1 },
        { date: '2026-12-15', revenue: 120000, units: 3, transactions: 2 },
      ],
      forecast: [
        {
          date: '2026-12-16',
          projectedRevenue: 130000,
          projectedUnits: 3,
          projectedTransactions: 2,
          lowerBoundRevenue: 95000,
          upperBoundRevenue: 165000,
        },
        {
          date: '2026-12-17',
          projectedRevenue: 140000,
          projectedUnits: 3,
          projectedTransactions: 2,
          lowerBoundRevenue: -5000,
          upperBoundRevenue: 180000,
        },
      ],
      warehouse: { lastSyncedAt: '2026-12-15T12:00:00.000Z' },
    })

    assert.ok(model)
    assert.equal(model.points.length, 4)
    assert.equal(model.splitDate, '2026-12-15')
    assert.equal(model.lastForecastDate, '2026-12-17')
    assert.equal(model.avgProjectedDailyRevenue, 135000)
    assert.equal(model.maxY, 180000)

    const bridge = model.points[1]
    assert.equal(bridge.kind, 'bridge')
    assert.equal(bridge.actualRevenue, 120000)
    assert.equal(bridge.projectedRevenue, 120000)
    assert.equal(bridge.bandBase, 120000)
    assert.equal(bridge.bandRange, 0)

    const firstForecast = model.points[2]
    assert.equal(firstForecast.kind, 'forecast')
    assert.equal(firstForecast.actualRevenue, null)
    assert.equal(firstForecast.bandBase, 95000)
    assert.equal(firstForecast.bandRange, 70000)

    const clampedForecast = model.points[3]
    assert.equal(clampedForecast.lowerBoundRevenue, 0)
    assert.equal(clampedForecast.bandBase, 0)
    assert.equal(clampedForecast.bandRange, 180000)
  })

  await t.test('Mengembalikan null bila riwayat dan proyeksi sama-sama kosong', () => {
    const model = buildForecastChartModel({
      method: 'LINEAR_TREND',
      horizonDays: 7,
      historyDaysObserved: 0,
      activeSalesDays: 0,
      confidenceLevel: 'INSUFFICIENT',
      trendDirection: 'STABLE',
      dailySlopeRevenue: 0,
      trailingAvgDailyRevenue: 0,
      projectedTotalRevenue: 0,
      projectedTotalUnits: 0,
      projectedTotalTransactions: 0,
      disclaimer: '',
      history: [],
      forecast: [],
      warehouse: { lastSyncedAt: null },
    })
    assert.equal(model, null)
  })
})

test('6. Utilitas Pareto (Peringkat Kategori & Judul E-Book)', async (t) => {
  const sampleRows = [
    {
      key: 'cat-1',
      label: 'Pemrograman Backend dan Arsitektur Sistem',
      grossRevenue: 500000,
      mdrFeeAmount: 10000,
      netRevenue: 490000,
      unitsSold: 10,
      transactionsCount: 8,
      uniqueBuyersCount: 7,
      distinctEbooksCount: 4,
      averageOrderValue: 62500,
      shareOfRevenuePct: 50,
      topSawUnitsSold: 5,
      topSawRevenue: 250000,
      meta: { categoryId: 'cat-1' },
    },
    {
      key: 'cat-2',
      label: 'Data Science',
      grossRevenue: 350000,
      mdrFeeAmount: 7000,
      netRevenue: 343000,
      unitsSold: 7,
      transactionsCount: 5,
      uniqueBuyersCount: 5,
      distinctEbooksCount: 3,
      averageOrderValue: 70000,
      shareOfRevenuePct: 35,
      topSawUnitsSold: 3,
      topSawRevenue: 150000,
      meta: { categoryId: 'cat-2' },
    },
    {
      key: 'cat-3',
      label: 'Desain Antarmuka',
      grossRevenue: 150000,
      mdrFeeAmount: 3000,
      netRevenue: 147000,
      unitsSold: 3,
      transactionsCount: 2,
      uniqueBuyersCount: 2,
      distinctEbooksCount: 2,
      averageOrderValue: 75000,
      shareOfRevenuePct: 15,
      topSawUnitsSold: 0,
      topSawRevenue: 0,
      meta: { categoryId: 'cat-3' },
    },
  ]

  await t.test('Menghitung kurva kumulatif dan menandai kontributor inti 80%', () => {
    const pareto = buildParetoModel(sampleRows, 'grossRevenue', 1000000)
    assert.equal(pareto.points.length, 3)
    assert.equal(pareto.pareto80Count, 2)
    assert.equal(pareto.pareto80SharePct, 85)
    assert.equal(pareto.points[0].cumulativePct, 50)
    assert.equal(pareto.points[0].barValueLabel, 'Rp 500rb (50%)')
    assert.equal(pareto.points[0].isCorePareto, true)
    assert.equal(pareto.points[1].cumulativePct, 85)
    assert.equal(pareto.points[1].isCorePareto, true)
    assert.equal(pareto.points[2].cumulativePct, 100)
    assert.equal(pareto.points[2].isCorePareto, false)
    assert.equal(pareto.points[0].categoryId, 'cat-1')
  })

  await t.test('Menggunakan total cube sebagai penyebut saat grup yang tampil hanya sebagian teratas', () => {
    const pareto = buildParetoModel(sampleRows.slice(0, 1), 'grossRevenue', 1000000)
    assert.equal(pareto.pareto80Count, null)
    assert.equal(pareto.totalDisplayedSharePct, 50)
  })

  await t.test('Memangkas label panjang sumbu Y secara bersih', () => {
    const short = truncateAxisLabel('Data Science', 20)
    const clipped = truncateAxisLabel('Pemrograman Backend dan Arsitektur Sistem', 20)
    assert.equal(short, 'Data Science')
    assert.equal(clipped.length <= 20, true)
    assert.ok(clipped.endsWith('...'))
  })
})

test('7. Utilitas Diagram Donat Komposisi (OLAP & Dampak SAW)', async (t) => {
  await t.test('Mengelompokkan irisan lebih dari 6 ke dalam Lainnya dan menjaga total', () => {
    const rows = Array.from({ length: 8 }, (_, idx) => ({
      key: `pm-${idx + 1}`,
      label: `Metode ${idx + 1}`,
      grossRevenue: 100000,
      mdrFeeAmount: 0,
      netRevenue: 100000,
      unitsSold: 2,
      transactionsCount: 1,
      uniqueBuyersCount: 1,
      distinctEbooksCount: 1,
      averageOrderValue: 100000,
      shareOfRevenuePct: 12.5,
      topSawUnitsSold: 0,
      topSawRevenue: 0,
      meta: {},
    }))

    const donut = buildOlapCompositionModel(rows, 'grossRevenue', 'paymentMethod', 800000, 6)
    assert.equal(donut.hasPositiveData, true)
    assert.equal(donut.slices.length, 7)
    assert.equal(donut.slices[6].key, '__others__')
    assert.equal(donut.slices[6].value, 200000)
    assert.equal(donut.slices[6].sharePct, 25)
    assert.equal(donut.centerValue, 'Rp 800rb')
  })

  await t.test('Memetakan warna lavender khusus Top 5 SAW pada dampak SAW dan menangani omzet 0', () => {
    const sawModel = buildSawImpactDonutModel({
      period: { startDate: '2026-12-01', endDate: '2026-12-15' },
      comparison: {
        topSaw: {
          catalogBooksCount: 5,
          unitsSold: 12,
          grossRevenue: 600000,
          netRevenue: 588000,
          revenueSharePct: 60,
          avgUnitsPerBook: 2.4,
          avgRevenuePerBook: 120000,
          avgSawScore: 0.89,
        },
        regular: {
          catalogBooksCount: 15,
          unitsSold: 8,
          grossRevenue: 400000,
          netRevenue: 392000,
          revenueSharePct: 40,
          avgUnitsPerBook: 0.5,
          avgRevenuePerBook: 26667,
        },
        upliftUnitsPerBookPct: 380,
        upliftRevenuePerBookPct: 350,
      },
      topSawBooks: [],
      warehouse: { lastSyncedAt: '2026-12-15T12:00:00Z' },
    })

    assert.equal(sawModel.hasPositiveData, true)
    assert.equal(sawModel.slices.length, 2)
    assert.equal(sawModel.slices[0].fill, '#B8A9FA')
    assert.equal(sawModel.slices[1].fill, '#FFD23F')
    assert.equal(sawModel.centerValue, 'Rp 1jt')

    const zeroModel = buildSawImpactDonutModel({
      period: { startDate: null, endDate: null },
      comparison: {
        topSaw: {
          catalogBooksCount: 5,
          unitsSold: 0,
          grossRevenue: 0,
          netRevenue: 0,
          revenueSharePct: 0,
          avgUnitsPerBook: 0,
          avgRevenuePerBook: 0,
          avgSawScore: 0.8,
        },
        regular: {
          catalogBooksCount: 10,
          unitsSold: 0,
          grossRevenue: 0,
          netRevenue: 0,
          revenueSharePct: 0,
          avgUnitsPerBook: 0,
          avgRevenuePerBook: 0,
        },
        upliftUnitsPerBookPct: null,
        upliftRevenuePerBookPct: null,
      },
      topSawBooks: [],
      warehouse: { lastSyncedAt: null },
    })
    assert.equal(zeroModel.hasPositiveData, false)
  })
})

test('8. Utilitas Corong Konversi Pesanan & Tren Konversi Harian', async (t) => {
  const sampleFunnel = {
    period: { startDate: '2026-12-01', endDate: '2026-12-15' },
    summary: {
      totalOrdersCreated: 20,
      paidOrdersCount: 15,
      pendingOrdersCount: 3,
      expiredOrdersCount: 2,
      cancelledOrdersCount: 0,
      failedOrdersCount: 0,
      accessesGrantedCount: 18,
      newCustomersCount: 6,
      grossOrderValue: 1000000,
      paidOrderValue: 750000,
      orderToPaidRatePct: 75,
      realizedValuePct: 75,
    },
    stages: [
      { id: 'created', label: 'Pesanan Dibuat', count: 20, percentageOfBase: 100, dropOffPct: null },
      { id: 'paid', label: 'Pesanan Lunas', count: 15, percentageOfBase: 75, dropOffPct: 25 },
      { id: 'access', label: 'Akses E-Book Aktif', count: 18, percentageOfBase: 90, dropOffPct: null },
    ],
    statusBreakdown: [],
    dailySeries: [
      {
        date: '2026-12-03',
        totalOrdersCreated: 8,
        paidOrdersCount: 6,
        accessesGrantedCount: 7,
        newCustomersCount: 2,
        conversionRatePct: 75,
      },
      {
        date: '2026-12-01',
        totalOrdersCreated: 4,
        paidOrdersCount: 2,
        accessesGrantedCount: 2,
        newCustomersCount: 1,
        conversionRatePct: 120,
      },
    ],
    warehouse: { lastSyncedAt: '2026-12-15T12:00:00Z' },
  }

  await t.test('Menyusun tahapan funnel dan menghitung perubahan negatif saat multi-buku menaikkan jumlah akses', () => {
    const stages = buildOrderFunnelStages(sampleFunnel)
    assert.equal(stages.length, 3)
    assert.equal(stages[0].dropOffPct, null)
    assert.equal(stages[1].dropOffPct, 25)
    assert.equal(stages[2].dropOffPct, -20)
    assert.equal(stages[2].percentageOfBase, 90)
  })

  await t.test('Mengurutkan tren konversi harian secara kronologis dan membatasi persentase 0-100%', () => {
    const daily = buildDailyConversionSeries(sampleFunnel, 30)
    assert.equal(daily.length, 2)
    assert.equal(daily[0].date, '2026-12-01')
    assert.equal(daily[0].shortDate, '1 Des')
    assert.equal(daily[0].unpaidOrdersCount, 2)
    assert.equal(daily[0].conversionRatePct, 100)
    assert.equal(daily[1].date, '2026-12-03')
    assert.equal(daily[1].unpaidOrdersCount, 2)
    assert.equal(daily[1].conversionRatePct, 75)

    const summary = summarizeDailyConversion(daily)
    assert.equal(summary.daysCount, 2)
    assert.equal(summary.totalOrders, 12)
    assert.equal(summary.totalPaid, 8)
    assert.equal(summary.avgConversionPct, 87.5)
  })
})

test('9. Utilitas Distribusi Segmen Pelanggan RFM', async (t) => {
  await t.test('Memetakan warna semantik per kode segmen dan memangkas label panjang sumbu X', () => {
    const series = buildRfmDistributionSeries({
      summary: {
        totalCustomers: 30,
        payingCustomersCount: 20,
        repeatBuyersCount: 8,
        repeatBuyerRatePct: 40,
        avgCustomerLtv: 150000,
        totalLifetimeRevenue: 3000000,
      },
      segments: [
        {
          segment: 'CHAMPION',
          label: 'Pelanggan Andalan Utama',
          description: 'Sering beli dan belanja tinggi',
          actionHint: 'Tawarkan rilis terbaru',
          customersCount: 10,
          sharePct: 33.3,
          totalSpend: 1800000,
          avgSpend: 180000,
        },
        {
          segment: 'AT_RISK',
          label: 'Berisiko',
          description: 'Lama tidak transaksi',
          actionHint: 'Kirim pengingat katalog',
          customersCount: 5,
          sharePct: 16.7,
          totalSpend: 500000,
          avgSpend: 100000,
        },
      ],
      selectedSegment: null,
      customers: [],
      warehouse: { lastSyncedAt: '2026-12-15T12:00:00Z' },
    })

    assert.equal(series.length, 2)
    assert.equal(series[0].fill, '#FFD23F')
    assert.ok(series[0].shortLabel.length <= 16)
    assert.equal(series[1].fill, '#FFA552')
    assert.equal(series[1].shortLabel, 'Berisiko')
    assert.equal(findLargestRfmSegment(series)?.segment, 'CHAMPION')
  })
})

test('10. Utilitas Grafik Penjualan Mingguan Dashboard (Recharts)', async (t) => {
  await t.test('Memecah omzet harian menjadi porsi Lunas dan Menunggu tanpa kehilangan total', () => {
    const model = buildDashboardWeeklySalesModel([
      {
        day: 'SEN',
        date: '2026-12-14',
        totalLabel: 'Rp 200rb',
        totalNumeric: 200000,
        heightPercent: 80,
        regulerPercent: 75,
        bundlingPercent: 25,
        regulerTooltip: 'Lunas: Rp 150.000',
        bundlingTooltip: 'Menunggu: Rp 50.000',
        isPeak: true,
        peakBadge: 'PUNCAK',
      },
      {
        day: 'SEL',
        date: '2026-12-15',
        totalLabel: '0',
        totalNumeric: 0,
        heightPercent: 0,
        regulerPercent: 0,
        bundlingPercent: 0,
        regulerTooltip: 'Rp 0',
        bundlingTooltip: 'Rp 0',
      },
    ])

    assert.equal(model.hasSales, true)
    assert.equal(model.maxTotal, 200000)
    assert.equal(model.points[0].paidAmount, 150000)
    assert.equal(model.points[0].pendingAmount, 50000)
    assert.equal(model.points[0].dateLabel, '14 Des 2026')
    assert.equal(model.points[0].topLabel, 'Rp 200rb')
    assert.equal(model.points[1].paidAmount, 0)
    assert.equal(model.points[1].pendingAmount, 0)
    assert.equal(model.points[1].topLabel, '')
  })
})

test('11. Utilitas Pencairan Kas (Batch Harian, Ringkasan, dan Ekspor CSV)', async (t) => {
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
      paymentRef: 'REF-1',
      customerId: 'u-1',
      customerName: 'Budi Santoso',
      customerEmail: 'budi@example.com',
      amount: 100000,
      amountFormatted: 'Rp 100.000',
      recordedAt: '15 Des 2026, 09:00 WIB',
      paidAt: '15 Des 2026, 09:00 WIB',
      paidAtIso: '2026-12-15T02:00:00.000Z',
      items: [
        { ebookId: 'eb-1', title: 'Buku A', unitPrice: 60000 },
        { ebookId: 'eb-2', title: 'Buku B', unitPrice: 40000 },
      ],
    },
    {
      id: 'trx-2',
      transactionCode: 'TRX-002',
      orderId: 'ord-2',
      orderNumber: '#ORD-202612-002',
      orderStatus: 'PAID',
      paymentId: 'pay-2',
      paymentProvider: 'xendit',
      paymentMethod: 'QRIS',
      paymentRef: 'REF-2',
      customerId: 'u-2',
      customerName: 'Siti Aminah',
      customerEmail: 'siti@example.com',
      amount: 200000,
      amountFormatted: 'Rp 200.000',
      recordedAt: '14 Des 2026, 10:00 WIB',
      paidAt: '14 Des 2026, 10:00 WIB',
      paidAtIso: '2026-12-14T03:00:00.000Z',
      items: [{ ebookId: 'eb-3', title: 'Buku C', unitPrice: 200000 }],
    },
  ]

  await t.test('Mengelompokkan transaksi lunas ke batch harian dengan status H+1 yang tepat', () => {
    const refToday = new Date(2026, 11, 15, 12, 0, 0)
    const batches = buildDailySettlementBatches(sampleTransactions, refToday)

    assert.equal(batches.length, 2)
    assert.equal(batches[0].batchReference, 'STL-20261215')
    assert.equal(batches[0].status, 'PROCESSING')
    assert.equal(batches[0].itemsCount, 2)
    assert.equal(batches[0].gatewayMdrFee, 700)
    assert.equal(batches[0].netPayout, 99300)
    assert.equal(batches[0].transactions?.length, 1)

    assert.equal(batches[1].batchReference, 'STL-20261214')
    assert.equal(batches[1].status, 'SETTLED')
    assert.equal(batches[1].gatewayMdrFee, 1400)
    assert.equal(batches[1].netPayout, 198600)

    const summary = buildSettlementSummary(batches)
    assert.equal(summary.totalGross, 300000)
    assert.equal(summary.totalMdrFee, 2100)
    assert.equal(summary.totalNetPayout, 297900)
    assert.equal(summary.settledCount, 1)
    assert.equal(summary.processingCount, 1)
    assert.equal(summary.totalItems, 3)
    assert.equal(summary.channels.length, 1)
    assert.equal(summary.channels[0].channel, 'QRIS (Xendit)')

    const chart = buildSettlementChartSeries(batches, 14)
    assert.equal(chart.length, 2)
    assert.equal(chart[0].shortDate, '14 Des')
    assert.equal(chart[1].shortDate, '15 Des')

    const historyCsv = buildSettlementHistoryCsv(batches)
    assert.ok(historyCsv.startsWith('\uFEFF'))
    assert.match(historyCsv, /STL-20261215/)
    assert.match(historyCsv, /STL-20261214/)

    const singleCsv = buildSingleBatchCsv(batches[0])
    assert.match(singleCsv, /#ORD-202612-001/)
    assert.match(singleCsv, /Budi Santoso/)
  })
})
