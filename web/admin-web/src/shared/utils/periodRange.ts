import {
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfYear,
  subDays,
} from 'date-fns'
import { id as idLocale } from 'date-fns/locale'

export type PeriodPresetKey = 'ALL' | '7D' | '30D' | '90D' | 'YTD' | 'CUSTOM'

export interface PeriodPresetOption {
  key: PeriodPresetKey
  label: string
}

export interface PeriodRange {
  startDate?: string
  endDate?: string
}

export const PERIOD_PRESET_OPTIONS: readonly PeriodPresetOption[] = [
  { key: 'ALL', label: 'Semua Waktu' },
  { key: '7D', label: '7 Hari' },
  { key: '30D', label: '30 Hari' },
  { key: '90D', label: '90 Hari' },
  { key: 'YTD', label: 'Tahun Ini' },
  { key: 'CUSTOM', label: 'Pilih Tanggal' },
]

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function toIsoDate(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

export function parseIsoDate(value: string): Date | null {
  if (!ISO_DATE_RE.test(value)) return null
  const parsed = parseISO(value)
  if (!isValid(parsed)) return null
  return toIsoDate(parsed) === value ? parsed : null
}

export function isValidIsoDate(value: string): boolean {
  return parseIsoDate(value) !== null
}

export function isValidCustomRange(customStart: string, customEnd: string): boolean {
  if (!isValidIsoDate(customStart) || !isValidIsoDate(customEnd)) return false
  return customStart <= customEnd
}

export function countInclusiveDays(startIso: string, endIso: string): number {
  const start = parseIsoDate(startIso)
  const end = parseIsoDate(endIso)
  if (!start || !end || start > end) return 0
  return differenceInCalendarDays(end, start) + 1
}

export function getPeriodPresetLabel(period: PeriodPresetKey): string {
  return (
    PERIOD_PRESET_OPTIONS.find((option) => option.key === period)?.label ??
    period
  )
}

export function buildQuickRangeIso(
  preset: '7D' | '30D' | '90D' | 'MTD',
  today: Date = new Date(),
): { startDate: string; endDate: string } {
  const endDate = toIsoDate(today)
  if (preset === 'MTD') {
    return { startDate: toIsoDate(startOfMonth(today)), endDate }
  }
  const days = preset === '7D' ? 7 : preset === '30D' ? 30 : 90
  return {
    startDate: toIsoDate(subDays(today, days - 1)),
    endDate,
  }
}

/**
 * Menghitung rentang tanggal yang dikirim ke API untuk preset periode.
 * - `ALL` mengembalikan objek kosong (backend memakai seluruh data tercatat).
 * - `CUSTOM` mengembalikan `null` bila rentang tanggal belum valid.
 */
export function resolvePeriodRange(
  period: PeriodPresetKey,
  customStart: string,
  customEnd: string,
  today: Date = new Date(),
): PeriodRange | null {
  if (period === 'ALL') return {}

  if (period === 'CUSTOM') {
    return isValidCustomRange(customStart, customEnd)
      ? { startDate: customStart, endDate: customEnd }
      : null
  }

  const endDate = toIsoDate(today)

  if (period === 'YTD') {
    return { startDate: toIsoDate(startOfYear(today)), endDate }
  }

  const days = period === '7D' ? 7 : period === '30D' ? 30 : 90
  return { startDate: toIsoDate(subDays(today, days - 1)), endDate }
}

export function formatIsoDateShort(iso?: string | null): string {
  if (!iso) return '-'
  const date = parseIsoDate(iso)
  if (!date) return iso
  return format(date, 'd MMM yyyy', { locale: idLocale })
}

export function describePeriodRange(
  period: PeriodPresetKey,
  range: PeriodRange | null,
): string {
  if (period === 'CUSTOM' && !range) return 'Rentang tanggal belum valid'
  if (!range || (!range.startDate && !range.endDate)) {
    return 'Seluruh periode tercatat'
  }

  if (range.startDate && range.endDate) {
    return `${formatIsoDateShort(range.startDate)} - ${formatIsoDateShort(range.endDate)}`
  }
  if (range.startDate) return `Sejak ${formatIsoDateShort(range.startDate)}`
  return `Sampai ${formatIsoDateShort(range.endDate)}`
}
