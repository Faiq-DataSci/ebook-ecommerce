export type CsvCell = string | number | boolean | null | undefined

const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/

export function escapeCsvCell(value: CsvCell): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : ''
  }
  if (typeof value === 'boolean') {
    return String(value)
  }

  let text = value.replace(/\r\n?/g, '\n')
  if (FORMULA_PREFIX_PATTERN.test(text.trimStart())) {
    text = `'${text}`
  }

  if (/[",\n]/.test(text) || /^\s|\s$/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

export function buildCsv(rows: CsvCell[][]): string {
  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')
}

export function buildCsvFileContent(rows: CsvCell[][]): string {
  return `\uFEFF${buildCsv(rows)}`
}

export function downloadCsv(filename: string, rows: CsvCell[][]): void {
  const blob = new Blob([buildCsvFileContent(rows)], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
