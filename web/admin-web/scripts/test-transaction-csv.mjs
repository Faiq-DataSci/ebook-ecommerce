import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildCsv,
  buildCsvFileContent,
  escapeCsvCell,
} from '../src/shared/utils/csv.ts'
import {
  buildOrdersCsv,
  buildOrdersCsvFilename,
  buildOrdersCsvRows,
  buildPaymentsCsvFilename,
  buildPaymentsCsvRows,
  buildSelectedOrdersCsvFilename,
  filterOrdersByPaymentMethod,
} from '../src/features/transactions/utils/transactionCsv.ts'

const fixedDate = new Date(2026, 11, 15, 9, 30)

const sampleOrders = [
  {
    id: 'ord-1',
    orderNumber: '#ORD-202612-001',
    customerName: 'Budi "B" Santoso',
    customerEmail: 'budi@example.com',
    items: [
      {
        ebookId: 'eb-1',
        title: '=SUM(A1:A2)',
        author: 'Penulis 1',
        price: 50000,
        priceFormatted: 'Rp 50.000',
      },
      {
        ebookId: 'eb-2',
        title: 'Buku, Panduan\nLengkap',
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
    timeline: [],
  },
]

const samplePayments = [
  {
    id: 'pay-1',
    paymentCode: 'PAY-001',
    orderNumber: '#ORD-202612-001',
    customerName: 'Budi "B" Santoso',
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
    externalRef: '=HYPERLINK("http://example.com")',
    signatureVerified: true,
    receivedAt: '15 Des 2026, 09:46 WIB',
    rawWebhookPayload: {},
  },
]

test('1. Escape sel CSV: kutip, newline, spasi, formula injection, dan angka', async (t) => {
  await t.test('Meng-escape kutip ganda, koma, dan newline sesuai RFC 4180', () => {
    assert.equal(escapeCsvCell('Budi "B" Santoso'), '"Budi ""B"" Santoso"')
    assert.equal(escapeCsvCell('Buku, Panduan'), '"Buku, Panduan"')
    assert.equal(escapeCsvCell('Baris 1\r\nBaris 2'), '"Baris 1\nBaris 2"')
    assert.equal(escapeCsvCell('  spasi  '), '"  spasi  "')
  })

  await t.test('Menetralkan sel teks yang diawali karakter formula', () => {
    assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)")
    assert.equal(escapeCsvCell('+62812'), "'+62812")
    assert.equal(escapeCsvCell('-1+1'), "'-1+1")
    assert.equal(escapeCsvCell('@cmd'), "'@cmd")
    assert.equal(escapeCsvCell(' =1+1'), "' =1+1")
  })

  await t.test('Tidak merusak angka, boolean, null, dan undefined', () => {
    assert.equal(escapeCsvCell(-500), '-500')
    assert.equal(escapeCsvCell(75000), '75000')
    assert.equal(escapeCsvCell(true), 'true')
    assert.equal(escapeCsvCell(null), '')
    assert.equal(escapeCsvCell(undefined), '')
  })

  await t.test('Menyusun baris CSV dengan CRLF dan BOM UTF-8', () => {
    assert.equal(buildCsv([['a', 'b'], ['c', 'd']]), 'a,b\r\nc,d')
    assert.ok(buildCsvFileContent([['a']]).startsWith('\uFEFF'))
  })
})

test('2. Laporan Daftar Pesanan', async (t) => {
  await t.test('Menulis metadata filter, label status, dan kolom laporan', () => {
    const rows = buildOrdersCsvRows(sampleOrders, {
      dataSource: 'SIMULATION',
      generatedAt: fixedDate,
      search: 'budi',
      statusFilter: 'PAID',
      paymentMethodFilter: 'qris',
    })

    assert.deepEqual(rows[0], ['Laporan Daftar Pesanan'])
    assert.deepEqual(rows[1], ['Dibuat Pada', '15/12/2026 09.30'])
    assert.deepEqual(rows[2], ['Sumber Data', 'DATA SIMULASI'])
    assert.deepEqual(rows[3], ['Jumlah Baris', 2])
    assert.deepEqual(rows[4], ['Filter Pencarian', 'budi'])
    assert.deepEqual(rows[5], ['Filter Status', 'Lunas'])
    assert.deepEqual(rows[6], ['Filter Metode Bayar', 'QRIS'])
    assert.deepEqual(rows[7], [])
    assert.equal(rows[8].length, 12)

    const firstRow = rows[9]
    assert.equal(firstRow[0], '#ORD-202612-001')
    assert.equal(firstRow[1], '15 Des 2026, 09:50 WIB')
    assert.equal(firstRow[2], 'Budi "B" Santoso')
    assert.equal(firstRow[3], 'budi@example.com')
    assert.equal(firstRow[4], '=SUM(A1:A2); Buku, Panduan\nLengkap')
    assert.equal(firstRow[5], 2)
    assert.equal(firstRow[6], 75000)
    assert.equal(firstRow[7], 'QRIS Dinamis (GoPay)')
    assert.equal(firstRow[8], 'REF-001')
    assert.equal(firstRow[9], 'Lunas')
    assert.equal(firstRow[10], 'Bisa Dibaca')
    assert.equal(firstRow[11], '15 Des 2026, 10:00 WIB')

    const secondRow = rows[10]
    assert.equal(secondRow[9], 'Menunggu Pembayaran')
    assert.equal(secondRow[10], 'Belum Aktif')
    assert.equal(secondRow[11], '')
  })

  await t.test('Menghasilkan CSV yang meng-escape judul formulir dan nominal numerik', () => {
    const csv = buildOrdersCsv(sampleOrders, {
      dataSource: 'LIVE',
      generatedAt: fixedDate,
    })
    assert.match(csv, /^Laporan Daftar Pesanan\r\n/)
    assert.match(csv, /^Sumber Data,Data Live Backend\r\n/m)
    assert.match(csv, /"'=SUM\(A1:A2\); Buku, Panduan\nLengkap"/)
    assert.match(csv, /,75000,/)
  })

  await t.test('Mode pesanan terpilih memakai cakupan manual tanpa metadata filter', () => {
    const rows = buildOrdersCsvRows(sampleOrders, {
      dataSource: 'LIVE',
      generatedAt: fixedDate,
      selectionOnly: true,
    })
    assert.deepEqual(rows[4], ['Cakupan Data', 'Pesanan terpilih'])
    assert.equal(rows.some((row) => row[0] === 'Filter Pencarian'), false)
  })

  await t.test('Memfilter pesanan berdasarkan metode bayar', () => {
    assert.equal(filterOrdersByPaymentMethod(sampleOrders, 'ALL').length, 2)
    assert.equal(filterOrdersByPaymentMethod(sampleOrders, 'qris').length, 1)
    assert.equal(filterOrdersByPaymentMethod(sampleOrders, 'bca').length, 1)
    assert.equal(filterOrdersByPaymentMethod(sampleOrders, 'mandiri').length, 0)
  })
})

test('3. Laporan Cek Pembayaran', async (t) => {
  await t.test('Menulis label penyedia, keaslian data, status, dan nominal numerik', () => {
    const rows = buildPaymentsCsvRows(samplePayments, {
      dataSource: 'SIMULATION',
      generatedAt: fixedDate,
      search: 'budi',
      statusFilter: 'ALL',
    })

    assert.deepEqual(rows[0], ['Laporan Cek Pembayaran'])
    assert.deepEqual(rows[2], ['Sumber Data', 'DATA SIMULASI'])
    assert.deepEqual(rows[4], ['Filter Pencarian', 'budi'])
    assert.deepEqual(rows[5], ['Filter Status', 'Semua Status'])
    assert.deepEqual(rows[6], [])
    assert.equal(rows[7].length, 11)

    const firstRow = rows[8]
    assert.equal(firstRow[0], 'PAY-001')
    assert.equal(firstRow[1], '#ORD-202612-001')
    assert.equal(firstRow[2], 'Budi "B" Santoso')
    assert.equal(firstRow[3], 'budi@example.com')
    assert.equal(firstRow[4], 'Xendit')
    assert.equal(firstRow[5], 'QRIS Dinamis (GoPay)')
    assert.equal(firstRow[6], 75000)
    assert.equal(firstRow[7], 'EXT-001')
    assert.equal(firstRow[8], 'Data Sah (Xendit)')
    assert.equal(firstRow[9], 'Sah / Lunas')
    assert.equal(firstRow[10], '15 Des 2026, 10:00 WIB')

    const secondRow = rows[9]
    assert.equal(secondRow[4], 'Simulasi')
    assert.equal(secondRow[7], '=HYPERLINK("http://example.com")')
    assert.equal(secondRow[8], 'Data Terkonfirmasi')
    assert.equal(secondRow[9], 'Menunggu Pembayaran')
  })

  await t.test('Menetralkan referensi berbahaya saat dirangkai ke CSV', () => {
    const rows = buildPaymentsCsvRows(samplePayments, {
      dataSource: 'LIVE',
      generatedAt: fixedDate,
      statusFilter: 'VERIFIED',
    })
    assert.deepEqual(rows[5], ['Filter Status', 'Sah / Lunas'])
    const csv = buildCsv(rows)
    assert.match(csv, /"'=HYPERLINK\(""http:\/\/example\.com""\)"/)
    assert.match(csv, /,75000,/)
  })

  await t.test('Menangani status belum sah dan label status lainnya', () => {
    const rows = buildPaymentsCsvRows(
      [
        {
          ...samplePayments[0],
          status: 'FAILED',
          signatureVerified: false,
        },
      ],
      { dataSource: 'LIVE', generatedAt: fixedDate },
    )
    assert.equal(rows[8][8], 'Belum Sah')
    assert.equal(rows[8][9], 'Gagal')
  })
})

test('4. Nama Berkas Ekspor', async (t) => {
  await t.test('Menyertakan tanggal dan penanda data simulasi', () => {
    assert.equal(
      buildOrdersCsvFilename('LIVE', fixedDate),
      'laporan-pesanan-2026-12-15.csv',
    )
    assert.equal(
      buildOrdersCsvFilename('SIMULATION', fixedDate),
      'laporan-pesanan-data-simulasi-2026-12-15.csv',
    )
    assert.equal(
      buildSelectedOrdersCsvFilename('SIMULATION', fixedDate),
      'pesanan-terpilih-data-simulasi-2026-12-15.csv',
    )
    assert.equal(
      buildPaymentsCsvFilename('LIVE', fixedDate),
      'laporan-pembayaran-2026-12-15.csv',
    )
    assert.equal(
      buildPaymentsCsvFilename('SIMULATION', fixedDate),
      'laporan-pembayaran-data-simulasi-2026-12-15.csv',
    )
  })
})
