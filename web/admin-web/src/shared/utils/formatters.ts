/**
 * Shared utility functions for formatting currency, dates, and percentages
 * Following Neo-Brutalism data presentation standards
 */

export function formatRupiah(amount: string | number): string {
  const num =
    typeof amount === 'string'
      ? parseInt(amount.replace(/\D/g, ''), 10)
      : amount
  if (Number.isNaN(num)) return 'Rp 0'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num)
}

export function formatCompactRupiah(value: number): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs === 0) return 'Rp 0'
  if (abs >= 1_000_000_000) {
    const num = abs / 1_000_000_000
    const formatted = Number.isInteger(num) ? String(num) : num.toFixed(1)
    return `${sign}Rp ${formatted}M`
  }
  if (abs >= 1_000_000) {
    const num = abs / 1_000_000
    const formatted = Number.isInteger(num) ? String(num) : num.toFixed(1)
    return `${sign}Rp ${formatted}jt`
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)}rb`
  }
  return `${sign}Rp ${Math.round(abs)}`
}
