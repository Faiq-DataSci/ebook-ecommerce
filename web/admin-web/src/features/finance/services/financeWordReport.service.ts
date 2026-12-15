import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  PageNumber,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx'
import { formatRupiah } from '../../../shared/utils/formatters'
import type {
  AdminOfficialTransactionRecord,
  AdminSalesReportResponse,
} from '../../transactions/services/transactionAdmin.service'
import type { SettlementRecord } from '../../transactions/types/transactionFinance'

/**
 * Layanan ekspor Laporan Kas (keuangan) ke dokumen Microsoft Word (.docx).
 * Dokumen disusun mengikuti format laporan resmi berkop (letterhead):
 * kop lembaga, nomor dokumen, periode, ringkasan omzet, rincian metode
 * pembayaran, daftar pembayaran masuk, rekap pencairan kas, catatan,
 * dan blok tanda tangan penanggung jawab.
 */

const BRAND_NAME = 'BUKU KITA'
const BRAND_TAGLINE =
  'Konsol Manajemen Toko E-Book & Sistem Pendukung Keputusan (SAW)'
const BRAND_DIVISION = 'Divisi Keuangan — Dokumen Internal Administrasi'

const COLOR_NAVY = '1B2A4A'
const COLOR_ACCENT = 'FFE135'
const COLOR_LINE = 'B9C0CE'
const COLOR_MUTED = '5B6472'
const COLOR_ROW_ALT = 'F3F5FA'
const COLOR_TOTAL_FILL = 'FFF8D6'

const CELL_MARGINS = { top: 60, bottom: 60, left: 90, right: 90 }
const CELL_MARGINS_TIGHT = { top: 40, bottom: 40, left: 90, right: 90 }

export interface FinanceWordReportInput {
  salesReport: AdminSalesReportResponse | null
  officialTransactions: AdminOfficialTransactionRecord[]
  settlements: SettlementRecord[]
  preparedByName: string
  preparedByEmail: string
  isSimulated: boolean
}

function formatDateId(value?: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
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

function compactStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`
}

export function buildFinanceCashWordFilename(date = new Date()): string {
  const iso = date.toISOString().slice(0, 10)
  return `laporan-kas-pembayaran-masuk-${iso}.docx`
}

function headerCell(
  label: string,
  widthPct: number,
  align: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.LEFT,
): TableCell {
  return new TableCell({
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: COLOR_NAVY },
    verticalAlign: VerticalAlign.CENTER,
    margins: CELL_MARGINS,
    children: [
      new Paragraph({
        alignment: align,
        children: [
          new TextRun({ text: label, bold: true, color: 'FFFFFF', size: 18 }),
        ],
      }),
    ],
  })
}

interface BodyCellOptions {
  widthPct: number
  align?: (typeof AlignmentType)[keyof typeof AlignmentType]
  bold?: boolean
  color?: string
  fill?: string
  columnSpan?: number
}

function bodyCell(text: string, options: BodyCellOptions): TableCell {
  return new TableCell({
    width: { size: options.widthPct, type: WidthType.PERCENTAGE },
    columnSpan: options.columnSpan,
    shading: options.fill
      ? { type: ShadingType.CLEAR, color: 'auto', fill: options.fill }
      : undefined,
    verticalAlign: VerticalAlign.CENTER,
    margins: CELL_MARGINS_TIGHT,
    children: [
      new Paragraph({
        alignment: options.align ?? AlignmentType.LEFT,
        children: [
          new TextRun({
            text,
            bold: options.bold,
            color: options.color,
            size: 18,
          }),
        ],
      }),
    ],
  })
}

function buildLetterhead(
  input: FinanceWordReportInput,
  printedAt: Date,
  periodLabel: string,
): Table {
  const documentNumber = `BK-FIN/${compactStamp(printedAt)}/KAS`

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [5600, 3800],
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 60, type: WidthType.PERCENTAGE },
            margins: { top: 0, bottom: 0, left: 0, right: 120 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: BRAND_NAME,
                    bold: true,
                    size: 40,
                    color: COLOR_NAVY,
                    characterSpacing: 40,
                  }),
                ],
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: BRAND_TAGLINE, size: 18, color: COLOR_MUTED }),
                ],
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: BRAND_DIVISION, size: 18, color: COLOR_MUTED }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 40, type: WidthType.PERCENTAGE },
            margins: { top: 0, bottom: 0, left: 120, right: 0 },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'No. Dokumen',
                    bold: true,
                    size: 16,
                    color: COLOR_MUTED,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: documentNumber, size: 18, color: COLOR_NAVY }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `Periode: ${periodLabel}`,
                    size: 18,
                    color: COLOR_MUTED,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `Dicetak: ${formatTimestampId(printedAt)}`,
                    size: 18,
                    color: COLOR_MUTED,
                  }),
                ],
              }),
              ...(input.isSimulated
                ? [
                    new Paragraph({
                      alignment: AlignmentType.RIGHT,
                      children: [
                        new TextRun({
                          text: 'DATA SIMULASI',
                          bold: true,
                          size: 18,
                          color: 'C0392B',
                        }),
                      ],
                    }),
                  ]
                : []),
            ],
          }),
        ],
      }),
    ],
  })
}

function buildDivider(): Paragraph[] {
  return [
    new Paragraph({
      spacing: { before: 120, after: 40 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 18, color: COLOR_NAVY },
      },
      children: [],
    }),
    new Paragraph({
      spacing: { before: 0, after: 200 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 8, color: COLOR_ACCENT },
      },
      children: [],
    }),
  ]
}

function sectionHeading(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 320, after: 140 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR_LINE },
    },
    children: [
      new TextRun({ text, bold: true, size: 24, color: COLOR_NAVY }),
    ],
  })
}

function infoRow(label: string, value: string): TableRow {
  return new TableRow({
    children: [
      bodyCell(label, { widthPct: 38, bold: true, fill: COLOR_ROW_ALT }),
      bodyCell(value, { widthPct: 62 }),
    ],
  })
}

function buildSummaryTable(input: FinanceWordReportInput): Table {
  const totalRevenue = input.salesReport?.summary.totalRevenue ?? 0
  const trxCount = input.salesReport?.summary.totalTransactions ?? 0
  const averageOrderValue = input.salesReport?.summary.averageOrderValue ?? 0
  const mdrFee = Math.round(totalRevenue * 0.007)
  const netRevenue = Math.max(0, totalRevenue - mdrFee)

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [3800, 5600],
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: COLOR_LINE },
      insideVertical: { style: BorderStyle.SINGLE, size: 2, color: COLOR_LINE },
    },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Uraian', 38),
          headerCell('Nilai', 62, AlignmentType.RIGHT),
        ],
      }),
      infoRow('Omzet Kotor (Total Penjualan)', formatRupiah(totalRevenue)),
      infoRow('Jumlah Transaksi Lunas', `${trxCount} transaksi`),
      infoRow('Rata-rata Nilai Transaksi', formatRupiah(averageOrderValue)),
      infoRow(
        'Biaya Layanan Pembayaran (MDR QRIS 0,7%)',
        formatRupiah(mdrFee),
      ),
      new TableRow({
        children: [
          bodyCell('Pendapatan Bersih / Dana Cair', {
            widthPct: 38,
            bold: true,
            fill: COLOR_TOTAL_FILL,
          }),
          bodyCell(formatRupiah(netRevenue), {
            widthPct: 62,
            align: AlignmentType.RIGHT,
            bold: true,
            fill: COLOR_TOTAL_FILL,
          }),
        ],
      }),
    ],
  })
}

function buildChannelTable(
  input: FinanceWordReportInput,
): Table | null {
  if (input.officialTransactions.length === 0) return null

  const grouped = new Map<string, { count: number; amount: number }>()
  let grandTotal = 0
  for (const trx of input.officialTransactions) {
    const label =
      trx.paymentMethod?.toUpperCase() === 'QRIS'
        ? 'QRIS (Xendit)'
        : trx.paymentMethod || 'QRIS (Xendit)'
    const current = grouped.get(label) ?? { count: 0, amount: 0 }
    current.count += 1
    current.amount += trx.amount
    grandTotal += trx.amount
    grouped.set(label, current)
  }

  const rows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        headerCell('Metode Pembayaran', 34),
        headerCell('Jumlah Transaksi', 20, AlignmentType.CENTER),
        headerCell('Nominal Masuk', 26, AlignmentType.RIGHT),
        headerCell('Porsi', 20, AlignmentType.RIGHT),
      ],
    }),
  ]

  Array.from(grouped.entries()).forEach(([name, val], idx) => {
    const fill = idx % 2 === 1 ? COLOR_ROW_ALT : undefined
    rows.push(
      new TableRow({
        children: [
          bodyCell(name, { widthPct: 34, fill }),
          bodyCell(`${val.count} transaksi`, {
            widthPct: 20,
            align: AlignmentType.CENTER,
            fill,
          }),
          bodyCell(formatRupiah(val.amount), {
            widthPct: 26,
            align: AlignmentType.RIGHT,
            fill,
          }),
          bodyCell(
            `${grandTotal > 0 ? Math.round((val.amount / grandTotal) * 100) : 100}%`,
            { widthPct: 20, align: AlignmentType.RIGHT, fill },
          ),
        ],
      }),
    )
  })

  rows.push(
    new TableRow({
      children: [
        bodyCell('Total', {
          widthPct: 34,
          bold: true,
          fill: COLOR_TOTAL_FILL,
        }),
        bodyCell(`${input.officialTransactions.length} transaksi`, {
          widthPct: 20,
          align: AlignmentType.CENTER,
          bold: true,
          fill: COLOR_TOTAL_FILL,
        }),
        bodyCell(formatRupiah(grandTotal), {
          widthPct: 26,
          align: AlignmentType.RIGHT,
          bold: true,
          fill: COLOR_TOTAL_FILL,
        }),
        bodyCell('100%', {
          widthPct: 20,
          align: AlignmentType.RIGHT,
          bold: true,
          fill: COLOR_TOTAL_FILL,
        }),
      ],
    }),
  )

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [3200, 1900, 2400, 1900],
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: COLOR_LINE },
      insideVertical: { style: BorderStyle.SINGLE, size: 2, color: COLOR_LINE },
    },
    rows,
  })
}

function buildIncomingPaymentsTable(
  input: FinanceWordReportInput,
): Table {
  const rows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        headerCell('No', 5, AlignmentType.CENTER),
        headerCell('Kode Transaksi', 17),
        headerCell('No. Pesanan', 14),
        headerCell('Pelanggan', 18),
        headerCell('Metode', 11, AlignmentType.CENTER),
        headerCell('Nominal Masuk', 15, AlignmentType.RIGHT),
        headerCell('Waktu Lunas', 20),
      ],
    }),
  ]

  if (input.officialTransactions.length === 0) {
    rows.push(
      new TableRow({
        children: [
          bodyCell('Belum ada pembayaran masuk (transaksi lunas) yang tercatat.', {
            widthPct: 100,
            columnSpan: 7,
            align: AlignmentType.CENTER,
            color: COLOR_MUTED,
          }),
        ],
      }),
    )
  } else {
    const totalIncoming = input.officialTransactions.reduce(
      (sum, trx) => sum + trx.amount,
      0,
    )
    input.officialTransactions.forEach((trx, idx) => {
      const fill = idx % 2 === 1 ? COLOR_ROW_ALT : undefined
      rows.push(
        new TableRow({
          children: [
            bodyCell(String(idx + 1), {
              widthPct: 5,
              align: AlignmentType.CENTER,
              fill,
            }),
            bodyCell(trx.transactionCode || '-', { widthPct: 17, fill }),
            bodyCell(trx.orderNumber || '-', { widthPct: 14, fill }),
            bodyCell(trx.customerName || '-', { widthPct: 18, fill }),
            bodyCell(trx.paymentMethod || '-', {
              widthPct: 11,
              align: AlignmentType.CENTER,
              fill,
            }),
            bodyCell(trx.amountFormatted || formatRupiah(trx.amount), {
              widthPct: 15,
              align: AlignmentType.RIGHT,
              fill,
            }),
            bodyCell(trx.paidAt || trx.recordedAt || '-', {
              widthPct: 20,
              fill,
            }),
          ],
        }),
      )
    })

    rows.push(
      new TableRow({
        children: [
          bodyCell('Total Pembayaran Masuk', {
            widthPct: 85,
            columnSpan: 6,
            bold: true,
            align: AlignmentType.RIGHT,
            fill: COLOR_TOTAL_FILL,
          }),
          bodyCell(formatRupiah(totalIncoming), {
            widthPct: 15,
            bold: true,
            align: AlignmentType.RIGHT,
            fill: COLOR_TOTAL_FILL,
          }),
        ],
      }),
    )
  }

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [520, 1700, 1350, 1750, 1050, 1500, 1930],
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: COLOR_LINE },
      insideVertical: { style: BorderStyle.SINGLE, size: 2, color: COLOR_LINE },
    },
    rows,
  })
}

function buildSettlementTable(
  input: FinanceWordReportInput,
): Table {
  const rows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        headerCell('Kode Batch Pencairan', 24),
        headerCell('Tanggal', 13),
        headerCell('Pesanan', 10, AlignmentType.CENTER),
        headerCell('Total Penjualan', 15, AlignmentType.RIGHT),
        headerCell('Biaya Layanan', 13, AlignmentType.RIGHT),
        headerCell('Dana Cair Bersih', 14, AlignmentType.RIGHT),
        headerCell('Status', 11, AlignmentType.CENTER),
      ],
    }),
  ]

  if (input.settlements.length === 0) {
    rows.push(
      new TableRow({
        children: [
          bodyCell('Belum ada batch pencairan kas yang tercatat.', {
            widthPct: 100,
            columnSpan: 7,
            align: AlignmentType.CENTER,
            color: COLOR_MUTED,
          }),
        ],
      }),
    )
  } else {
    input.settlements.forEach((s) => {
      rows.push(
        new TableRow({
          children: [
            bodyCell(s.batchReference, { widthPct: 24 }),
            bodyCell(s.date, { widthPct: 13 }),
            bodyCell(String(s.orderCount), {
              widthPct: 10,
              align: AlignmentType.CENTER,
            }),
            bodyCell(s.totalGrossFormatted || formatRupiah(s.totalGross), {
              widthPct: 15,
              align: AlignmentType.RIGHT,
            }),
            bodyCell(
              s.gatewayMdrFeeFormatted || formatRupiah(s.gatewayMdrFee),
              { widthPct: 13, align: AlignmentType.RIGHT },
            ),
            bodyCell(s.netPayoutFormatted || formatRupiah(s.netPayout), {
              widthPct: 14,
              align: AlignmentType.RIGHT,
            }),
            bodyCell(s.status, {
              widthPct: 11,
              align: AlignmentType.CENTER,
            }),
          ],
        }),
      )
    })
  }

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [2400, 1250, 950, 1500, 1250, 1400, 1050],
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: COLOR_LINE },
      insideVertical: { style: BorderStyle.SINGLE, size: 2, color: COLOR_LINE },
    },
    rows,
  })
}

function buildNoteItem(text: string): Paragraph {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { after: 80 },
    children: [new TextRun({ text, size: 18, color: COLOR_MUTED })],
  })
}

function buildSignatureBlock(input: FinanceWordReportInput): Table {
  const signatureCell = (
    roleLabel: string,
    nameLine: string,
  ): TableCell =>
    new TableCell({
      width: { size: 50, type: WidthType.PERCENTAGE },
      margins: { top: 0, bottom: 0, left: 90, right: 90 },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: roleLabel, size: 18 })],
        }),
        new Paragraph({
          spacing: { before: 900, after: 900 },
          alignment: AlignmentType.CENTER,
          children: [],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: nameLine, bold: true, size: 18 }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: input.preparedByEmail || 'Divisi Keuangan',
              size: 16,
              color: COLOR_MUTED,
            }),
          ],
        }),
      ],
    })

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [4700, 4700],
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    },
    rows: [
      new TableRow({
        children: [
          signatureCell(
            'Disusun oleh,',
            input.preparedByName || 'Admin Keuangan',
          ),
          signatureCell('Mengetahui,', 'Pemilik Toko'),
        ],
      }),
    ],
  })
}

export async function generateFinanceCashWordReport(
  input: FinanceWordReportInput,
): Promise<Blob> {
  const printedAt = new Date()
  const periodStart = input.salesReport?.period.startDate ?? null
  const periodEnd = input.salesReport?.period.endDate ?? null
  const periodLabel =
    periodStart || periodEnd
      ? `${formatDateId(periodStart)} s.d. ${formatDateId(periodEnd)}`
      : 'Seluruh periode tercatat'

  const channelTable = buildChannelTable(input)

  const doc = new Document({
    creator: input.preparedByName || 'Admin Buku Kita',
    title: 'Laporan Kas & Pembayaran Masuk',
    description:
      'Rekapitulasi omzet, pembayaran masuk, dan pencairan dana toko e-book Buku Kita.',
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 20 },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720,
              right: 720,
              bottom: 720,
              left: 720,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                border: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_LINE },
                },
                children: [
                  new TextRun({
                    text: `${BRAND_NAME} — Laporan Kas & Pembayaran Masuk · Halaman `,
                    size: 16,
                    color: COLOR_MUTED,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 16,
                    color: COLOR_MUTED,
                  }),
                  new TextRun({
                    text: ' dari ',
                    size: 16,
                    color: COLOR_MUTED,
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 16,
                    color: COLOR_MUTED,
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          // ===== KOP LAPORAN =====
          buildLetterhead(input, printedAt, periodLabel),
          ...buildDivider(),

          // ===== JUDUL =====
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 160, after: 60 },
            children: [
              new TextRun({
                text: 'LAPORAN KAS & PEMBAYARAN MASUK',
                bold: true,
                size: 32,
                color: COLOR_NAVY,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: 'Rekapitulasi omzet penjualan, pembayaran masuk, dan rencana pencairan dana',
                italics: true,
                size: 20,
                color: COLOR_MUTED,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 240 },
            children: [
              new TextRun({
                text: `Periode Laporan: ${periodLabel}`,
                bold: true,
                size: 20,
              }),
            ],
          }),

          // ===== A. RINGKASAN OMZET =====
          sectionHeading('A. Ringkasan Omzet & Pendapatan'),
          buildSummaryTable(input),

          // ===== B. RINCIAN METODE PEMBAYARAN =====
          sectionHeading('B. Rincian Metode Pembayaran Masuk'),
          ...(channelTable
            ? [channelTable]
            : [
                new Paragraph({
                  spacing: { after: 120 },
                  children: [
                    new TextRun({
                      text: 'Belum ada transaksi lunas yang tercatat pada periode laporan.',
                      size: 18,
                      color: COLOR_MUTED,
                    }),
                  ],
                }),
              ]),

          // ===== C. PEMBAYARAN MASUK =====
          sectionHeading('C. Daftar Pembayaran Masuk (Transaksi Lunas)'),
          buildIncomingPaymentsTable(input),

          // ===== D. REKAP PENCAIRAN KAS =====
          sectionHeading('D. Rekap Pencairan Kas (Settlement)'),
          buildSettlementTable(input),

          // ===== CATATAN =====
          sectionHeading('Catatan'),
          buildNoteItem(
            'Pembayaran QRIS dikenakan potongan biaya layanan (MDR) 0,7% sesuai ketentuan Bank Indonesia melalui gerbang pembayaran Xendit.',
          ),
          buildNoteItem(
            'Setiap pembayaran masuk dikonfirmasi otomatis oleh webhook Xendit dan terekam pada daftar transaksi lunas.',
          ),
          buildNoteItem(
            'Nilai pendapatan bersih merupakan perkiraan dana yang siap dicairkan setelah dipotong biaya layanan pembayaran.',
          ),
          buildNoteItem(
            'Dokumen ini dihasilkan otomatis oleh konsol admin dan sah digunakan sebagai lampiran administrasi internal.',
          ),

          // ===== TANDA TANGAN =====
          new Paragraph({ spacing: { before: 400 }, children: [] }),
          buildSignatureBlock(input),
        ],
      },
    ],
  })

  return Packer.toBlob(doc)
}
