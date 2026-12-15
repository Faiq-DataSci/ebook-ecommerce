/**
 * Utilitas ekspor laporan bersama untuk halaman admin.
 *
 * Library berat (`exceljs`, `jspdf`, `jspdf-autotable`) sengaja dimuat
 * secara dinamis hanya ketika admin memilih format ekspor, sehingga tidak
 * menambah ukuran bundle awal aplikasi.
 */

export type ReportCellValue = string | number | boolean | null | undefined

export type ReportColumnFormat = 'text' | 'number' | 'currency' | 'percent'

export interface ReportBlockSpec {
  title?: string
  columns: string[]
  rows: ReportCellValue[][]
  columnFormats?: ReportColumnFormat[]
  emptyMessage?: string
}

export interface ExcelSheetSpec {
  name: string
  title?: string
  metadata?: Array<[string, string]>
  blocks: ReportBlockSpec[]
}

export interface PdfReportSpec {
  title: string
  subtitle?: string
  periodLabel?: string
  metadata?: Array<[string, string]>
  blocks: ReportBlockSpec[]
  footnotes?: string[]
  preparedBy?: {
    name: string
    email?: string
  }
  orientation?: 'portrait' | 'landscape'
}

const NAVY = '1B2A4A'
const ACCENT = 'FFE135'
const LINE = 'B9C0CE'
const MUTED = '5B6472'
const ROW_ALT = 'F3F5FA'
const PAPER = 'F7F5EE'

const PDF_NAVY: [number, number, number] = [27, 42, 74]
const PDF_MUTED: [number, number, number] = [91, 100, 114]
const PDF_LINE: [number, number, number] = [185, 192, 206]
const PDF_ROW_ALT: [number, number, number] = [243, 245, 250]

function sanitizeSheetName(name: string, index: number): string {
  const cleaned = name.replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31)
  return cleaned || `Sheet${index + 1}`
}

function isNumericFormat(format?: ReportColumnFormat): boolean {
  return format === 'number' || format === 'currency' || format === 'percent'
}

function excelNumberFormat(format?: ReportColumnFormat): string | undefined {
  if (format === 'currency') return '"Rp" #,##0'
  if (format === 'number') return '#,##0'
  if (format === 'percent') return '#,##0.0"%"'
  return undefined
}

export function formatReportCell(
  value: ReportCellValue,
  format: ReportColumnFormat = 'text',
): string {
  if (value === null || value === undefined || value === '') return '-'
  if (typeof value !== 'number') return String(value)
  if (format === 'currency') {
    return `Rp ${Math.round(value).toLocaleString('id-ID')}`
  }
  if (format === 'percent') {
    return `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
  }
  if (format === 'number') {
    return value.toLocaleString('id-ID', { maximumFractionDigits: 2 })
  }
  return String(value)
}

export async function buildExcelWorkbookBuffer(
  sheets: ExcelSheetSpec[],
): Promise<ArrayBuffer> {
  if (sheets.length === 0) {
    throw new Error('Minimal satu lembar diperlukan untuk membuat berkas Excel.')
  }

  const excelModule = await import('exceljs')
  const ExcelJS =
    (excelModule as unknown as { default?: typeof excelModule }).default ??
    excelModule
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'BUKU KITA Admin Console'
  workbook.created = new Date()

  const usedSheetNames = new Set<string>()

  sheets.forEach((sheet, sheetIndex) => {
    const baseName = sanitizeSheetName(sheet.name, sheetIndex)
    let sheetName = baseName
    let suffix = 2
    while (usedSheetNames.has(sheetName)) {
      const suffixText = ` (${suffix})`
      sheetName = `${baseName.slice(0, 31 - suffixText.length)}${suffixText}`
      suffix += 1
    }
    usedSheetNames.add(sheetName)

    const worksheet = workbook.addWorksheet(sheetName, {
      views: [{ showGridLines: false }],
      pageSetup: { orientation: 'landscape', fitToPage: true },
    })

    const maxCols = Math.max(
      2,
      ...sheet.blocks.map((block) => block.columns.length),
    )
    const widths = new Array<number>(maxCols).fill(12)
    let currentRow = 1

    const updateWidths = (values: ReportCellValue[] | string[]) => {
      values.forEach((value, idx) => {
        if (idx >= maxCols) return
        const text =
          value === null || value === undefined ? '' : String(value)
        const longestLine = text
          .split(/\r?\n/)
          .reduce((max, line) => Math.max(max, line.length), 0)
        widths[idx] = Math.max(widths[idx], Math.min(longestLine + 2, 44))
      })
    }

    if (sheet.title) {
      const titleRow = worksheet.getRow(currentRow)
      titleRow.height = 26
      const titleCell = titleRow.getCell(1)
      titleCell.value = sheet.title
      titleCell.font = { bold: true, size: 14, color: { argb: NAVY } }
      titleCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: ACCENT },
      }
      titleCell.alignment = { vertical: 'middle', horizontal: 'left' }
      titleRow.getCell(maxCols).alignment = { vertical: 'middle' }
      worksheet.mergeCells(currentRow, 1, currentRow, maxCols)
      for (let col = 1; col <= maxCols; col += 1) {
        titleRow.getCell(col).border = {
          top: { style: 'thin', color: { argb: NAVY } },
          bottom: { style: 'thin', color: { argb: NAVY } },
          left: { style: 'thin', color: { argb: NAVY } },
          right: { style: 'thin', color: { argb: NAVY } },
        }
      }
      currentRow += 2
    }

    if (sheet.metadata && sheet.metadata.length > 0) {
      for (const [label, value] of sheet.metadata) {
        const row = worksheet.getRow(currentRow)
        const labelCell = row.getCell(1)
        labelCell.value = label
        labelCell.font = { bold: true, size: 10, color: { argb: NAVY } }
        labelCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: ROW_ALT },
        }
        labelCell.alignment = { vertical: 'middle', wrapText: true }
        labelCell.border = {
          top: { style: 'thin', color: { argb: LINE } },
          bottom: { style: 'thin', color: { argb: LINE } },
          left: { style: 'thin', color: { argb: LINE } },
          right: { style: 'thin', color: { argb: LINE } },
        }

        const valueCell = row.getCell(2)
        valueCell.value = value
        valueCell.font = { size: 10, color: { argb: NAVY } }
        valueCell.alignment = { vertical: 'middle', wrapText: true }
        valueCell.border = {
          top: { style: 'thin', color: { argb: LINE } },
          bottom: { style: 'thin', color: { argb: LINE } },
          left: { style: 'thin', color: { argb: LINE } },
          right: { style: 'thin', color: { argb: LINE } },
        }
        if (maxCols > 2) {
          worksheet.mergeCells(currentRow, 2, currentRow, maxCols)
          for (let col = 3; col <= maxCols; col += 1) {
            row.getCell(col).border = {
              top: { style: 'thin', color: { argb: LINE } },
              bottom: { style: 'thin', color: { argb: LINE } },
              left: { style: 'thin', color: { argb: LINE } },
              right: { style: 'thin', color: { argb: LINE } },
            }
          }
        }
        updateWidths([label])
        currentRow += 1
      }
      currentRow += 1
    }

    for (const block of sheet.blocks) {
      const colCount = Math.max(1, block.columns.length)

      if (block.title) {
        const blockTitleRow = worksheet.getRow(currentRow)
        blockTitleRow.height = 20
        const blockTitleCell = blockTitleRow.getCell(1)
        blockTitleCell.value = block.title
        blockTitleCell.font = { bold: true, size: 11, color: { argb: NAVY } }
        blockTitleCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: PAPER },
        }
        blockTitleCell.alignment = { vertical: 'middle', horizontal: 'left' }
        worksheet.mergeCells(currentRow, 1, currentRow, maxCols)
        for (let col = 1; col <= maxCols; col += 1) {
          blockTitleRow.getCell(col).border = {
            top: { style: 'thin', color: { argb: NAVY } },
            bottom: { style: 'thin', color: { argb: NAVY } },
            left: { style: 'thin', color: { argb: NAVY } },
            right: { style: 'thin', color: { argb: NAVY } },
          }
        }
        currentRow += 1
      }

      const headerRow = worksheet.getRow(currentRow)
      headerRow.height = 22
      block.columns.forEach((header, idx) => {
        if (idx >= colCount) return
        const cell = headerRow.getCell(idx + 1)
        cell.value = header
        const numeric = isNumericFormat(block.columnFormats?.[idx])
        cell.font = { bold: true, size: 10, color: { argb: 'FFFFFF' } }
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: NAVY },
        }
        cell.alignment = {
          vertical: 'middle',
          horizontal: numeric ? 'right' : 'left',
          wrapText: true,
        }
        cell.border = {
          top: { style: 'thin', color: { argb: NAVY } },
          bottom: { style: 'thin', color: { argb: NAVY } },
          left: { style: 'thin', color: { argb: NAVY } },
          right: { style: 'thin', color: { argb: NAVY } },
        }
      })
      updateWidths(block.columns)
      currentRow += 1

      if (block.rows.length === 0) {
        const emptyRow = worksheet.getRow(currentRow)
        const emptyCell = emptyRow.getCell(1)
        emptyCell.value = block.emptyMessage ?? 'Belum ada data.'
        emptyCell.font = { italic: true, size: 10, color: { argb: MUTED } }
        emptyCell.alignment = { vertical: 'middle', horizontal: 'left' }
        worksheet.mergeCells(currentRow, 1, currentRow, maxCols)
        for (let col = 1; col <= maxCols; col += 1) {
          emptyRow.getCell(col).border = {
            top: { style: 'thin', color: { argb: LINE } },
            bottom: { style: 'thin', color: { argb: LINE } },
            left: { style: 'thin', color: { argb: LINE } },
            right: { style: 'thin', color: { argb: LINE } },
          }
        }
        currentRow += 2
        continue
      }

      block.rows.forEach((rowValues, rowIndex) => {
        const row = worksheet.getRow(currentRow)
        const displayValues: ReportCellValue[] = []
        for (let idx = 0; idx < colCount; idx += 1) {
          const format = block.columnFormats?.[idx] ?? 'text'
          const rawValue = rowValues[idx]
          const cell = row.getCell(idx + 1)
          cell.value =
            rawValue === null || rawValue === undefined ? '' : rawValue
          const numberFormat = excelNumberFormat(format)
          if (typeof rawValue === 'number' && numberFormat) {
            cell.numFmt = numberFormat
          }
          cell.font = { size: 10, color: { argb: NAVY } }
          cell.alignment = {
            vertical: 'middle',
            horizontal: isNumericFormat(format) ? 'right' : 'left',
            wrapText: format === 'text',
          }
          if (rowIndex % 2 === 1) {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: ROW_ALT },
            }
          }
          cell.border = {
            top: { style: 'thin', color: { argb: LINE } },
            bottom: { style: 'thin', color: { argb: LINE } },
            left: { style: 'thin', color: { argb: LINE } },
            right: { style: 'thin', color: { argb: LINE } },
          }
          displayValues.push(
            typeof rawValue === 'number' ? formatReportCell(rawValue, format) : rawValue,
          )
        }
        updateWidths(displayValues)
        currentRow += 1
      })

      currentRow += 1
    }

    widths.forEach((width, idx) => {
      worksheet.getColumn(idx + 1).width = Math.max(12, width)
    })
  })

  const raw = (await workbook.xlsx.writeBuffer()) as
    | ArrayBuffer
    | ArrayBufferView
  if (raw instanceof ArrayBuffer) return raw
  const view = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength)
  return view.slice().buffer
}

export async function buildPdfReportBuffer(
  spec: PdfReportSpec,
): Promise<ArrayBuffer> {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])
  const autoTable =
    (autoTableModule as unknown as { default?: typeof autoTableModule.autoTable })
      .default ?? autoTableModule.autoTable

  const orientation = spec.orientation ?? 'portrait'
  const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 12
  const contentWidth = pageWidth - margin * 2
  let cursorY = margin

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(...PDF_NAVY)
  doc.text('BUKU KITA', margin, cursorY + 3)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(...PDF_MUTED)
  doc.text(
    'Konsol Manajemen Toko E-Book & Sistem Pendukung Keputusan (SAW)',
    margin,
    cursorY + 7,
  )
  doc.setDrawColor(...PDF_NAVY)
  doc.setLineWidth(0.6)
  doc.line(margin, cursorY + 10, pageWidth - margin, cursorY + 10)
  doc.setDrawColor(255, 225, 53)
  doc.setLineWidth(1)
  doc.line(margin, cursorY + 11.2, pageWidth - margin, cursorY + 11.2)
  cursorY += 18

  const ensureSpace = (needed: number) => {
    if (cursorY + needed > pageHeight - 18) {
      doc.addPage()
      cursorY = margin
    }
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.setTextColor(...PDF_NAVY)
  const titleLines = doc.splitTextToSize(spec.title, contentWidth) as string[]
  doc.text(titleLines, margin, cursorY)
  cursorY += titleLines.length * 6 + 1

  if (spec.subtitle) {
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(8.5)
    doc.setTextColor(...PDF_MUTED)
    const subtitleLines = doc.splitTextToSize(
      spec.subtitle,
      contentWidth,
    ) as string[]
    doc.text(subtitleLines, margin, cursorY)
    cursorY += subtitleLines.length * 4 + 1
  }

  if (spec.periodLabel) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...PDF_NAVY)
    const periodLines = doc.splitTextToSize(
      `Periode Laporan: ${spec.periodLabel}`,
      contentWidth,
    ) as string[]
    doc.text(periodLines, margin, cursorY)
    cursorY += periodLines.length * 4.5 + 1.5
  }

  if (spec.metadata && spec.metadata.length > 0) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...PDF_MUTED)
    for (const [label, value] of spec.metadata) {
      const lines = doc.splitTextToSize(
        `${label}: ${value}`,
        contentWidth,
      ) as string[]
      ensureSpace(lines.length * 4 + 1)
      doc.text(lines, margin, cursorY)
      cursorY += lines.length * 4 + 1
    }
    cursorY += 3
  }

  for (const block of spec.blocks) {
    ensureSpace(18)

    if (block.title) {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.setTextColor(...PDF_NAVY)
      doc.text(block.title, margin, cursorY)
      cursorY += 1.6
      doc.setDrawColor(255, 225, 53)
      doc.setLineWidth(0.8)
      doc.line(margin, cursorY, margin + Math.min(56, contentWidth), cursorY)
      cursorY += 3.2
    }

    if (block.rows.length === 0) {
      const message = block.emptyMessage ?? 'Belum ada data.'
      doc.setFont('helvetica', 'italic')
      doc.setFontSize(8)
      doc.setTextColor(...PDF_MUTED)
      const lines = doc.splitTextToSize(message, contentWidth) as string[]
      ensureSpace(lines.length * 4 + 2)
      doc.text(lines, margin, cursorY)
      cursorY += lines.length * 4 + 5
      continue
    }

    const head = [block.columns]
    const body = block.rows.map((row) =>
      block.columns.map((_, idx) =>
        formatReportCell(row[idx], block.columnFormats?.[idx] ?? 'text'),
      ),
    )
    const columnStyles: Record<number, { halign: 'left' | 'right' }> = {}
    block.columns.forEach((_, idx) => {
      if (isNumericFormat(block.columnFormats?.[idx])) {
        columnStyles[idx] = { halign: 'right' }
      }
    })

    autoTable(doc, {
      head,
      body,
      startY: cursorY,
      margin: { left: margin, right: margin, top: margin + 8, bottom: 16 },
      theme: 'grid',
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      styles: {
        font: 'helvetica',
        fontSize: 7.4,
        cellPadding: 1.8,
        overflow: 'linebreak',
        textColor: PDF_NAVY,
        lineColor: PDF_LINE,
        lineWidth: 0.1,
      },
      headStyles: {
        fillColor: PDF_NAVY,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.4,
      },
      alternateRowStyles: { fillColor: PDF_ROW_ALT },
      columnStyles,
    })

    const tableState = doc as unknown as {
      lastAutoTable?: { finalY?: number }
    }
    cursorY = (tableState.lastAutoTable?.finalY ?? cursorY) + 8
    if (cursorY > pageHeight - 22) {
      doc.addPage()
      cursorY = margin
    }
  }

  if (spec.footnotes && spec.footnotes.length > 0) {
    ensureSpace(18)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...PDF_NAVY)
    doc.text('Catatan', margin, cursorY)
    cursorY += 4.5
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.6)
    doc.setTextColor(...PDF_MUTED)
    for (const note of spec.footnotes) {
      const lines = doc.splitTextToSize(`- ${note}`, contentWidth) as string[]
      ensureSpace(lines.length * 3.8 + 1)
      doc.text(lines, margin, cursorY)
      cursorY += lines.length * 3.8 + 1.2
    }
    cursorY += 3
  }

  if (spec.preparedBy) {
    ensureSpace(16)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...PDF_MUTED)
    doc.text('Disusun oleh:', margin, cursorY)
    cursorY += 4
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...PDF_NAVY)
    doc.text(spec.preparedBy.name || 'Admin', margin, cursorY)
    cursorY += 4
    if (spec.preparedBy.email) {
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(...PDF_MUTED)
      doc.text(spec.preparedBy.email, margin, cursorY)
    }
  }

  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page)
    const height = doc.internal.pageSize.getHeight()
    const width = doc.internal.pageSize.getWidth()
    doc.setDrawColor(...PDF_LINE)
    doc.setLineWidth(0.2)
    doc.line(margin, height - 11, width - margin, height - 11)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor(...PDF_MUTED)
    doc.text(`BUKU KITA - ${spec.title}`, margin, height - 6)
    doc.text(
      `Halaman ${page} dari ${pageCount}`,
      width - margin,
      height - 6,
      { align: 'right' },
    )
  }

  return doc.output('arraybuffer')
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export async function downloadExcelReport(
  filename: string,
  sheets: ExcelSheetSpec[],
): Promise<void> {
  const buffer = await buildExcelWorkbookBuffer(sheets)
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  triggerBrowserDownload(blob, filename)
}

export async function downloadPdfReport(
  filename: string,
  spec: PdfReportSpec,
): Promise<void> {
  const buffer = await buildPdfReportBuffer(spec)
  const blob = new Blob([buffer], { type: 'application/pdf' })
  triggerBrowserDownload(blob, filename)
}
