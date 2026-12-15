import { useMemo, useState } from 'react'
import { DayPicker, type DateRange } from 'react-day-picker'
import { id as idLocale } from 'react-day-picker/locale'
import 'react-day-picker/style.css'
import {
  buildQuickRangeIso,
  countInclusiveDays,
  formatIsoDateShort,
  parseIsoDate,
  toIsoDate,
} from '../../utils/periodRange'
import { AdminPopover } from './AdminPopover'
import { AppIcon } from './AppIcon'

export interface AdminDateRangePickerProps {
  startDate: string
  endDate: string
  onChangeRange: (startIso: string, endIso: string) => void
  disabled?: boolean
  idPrefix?: string
  ariaLabel?: string
}

const QUICK_RANGES: ReadonlyArray<{
  key: '7D' | '30D' | '90D' | 'MTD'
  label: string
}> = [
  { key: '7D', label: '7 Hari' },
  { key: '30D', label: '30 Hari' },
  { key: '90D', label: '90 Hari' },
  { key: 'MTD', label: 'Bulan Ini' },
]

export function AdminDateRangePicker({
  startDate,
  endDate,
  onChangeRange,
  disabled = false,
  idPrefix = 'date-range',
  ariaLabel = 'Pilih rentang tanggal laporan',
}: AdminDateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false)

  const committedRange = useMemo<DateRange | undefined>(() => {
    const from = parseIsoDate(startDate) ?? undefined
    const to = parseIsoDate(endDate) ?? undefined
    if (!from && !to) return undefined
    return { from, to }
  }, [startDate, endDate])

  const [draftRange, setDraftRange] = useState<DateRange | undefined>(
    committedRange,
  )
  const [visibleMonth, setVisibleMonth] = useState<Date>(
    () => committedRange?.to ?? committedRange?.from ?? new Date(),
  )

  const handleOpenChange = (nextOpen: boolean) => {
    if (disabled) {
      setIsOpen(false)
      return
    }
    if (nextOpen) {
      setDraftRange(committedRange)
      setVisibleMonth(committedRange?.to ?? committedRange?.from ?? new Date())
    }
    setIsOpen(nextOpen)
  }

  const handleQuickRange = (preset: '7D' | '30D' | '90D' | 'MTD') => {
    const { startDate: nextStart, endDate: nextEnd } =
      buildQuickRangeIso(preset)
    onChangeRange(nextStart, nextEnd)
    setIsOpen(false)
  }

  const handleApply = () => {
    if (!draftRange?.from) return
    const nextStart = toIsoDate(draftRange.from)
    const nextEnd = toIsoDate(draftRange.to ?? draftRange.from)
    onChangeRange(nextStart, nextEnd)
    setIsOpen(false)
  }

  const triggerSummary =
    startDate && endDate
      ? `${formatIsoDateShort(startDate)} - ${formatIsoDateShort(endDate)}`
      : startDate
        ? `Sejak ${formatIsoDateShort(startDate)}`
        : 'Pilih Rentang Tanggal'

  const draftStartIso = draftRange?.from ? toIsoDate(draftRange.from) : ''
  const draftEndIso = draftRange?.to
    ? toIsoDate(draftRange.to)
    : draftStartIso
  const draftDaysCount =
    draftStartIso && draftEndIso
      ? countInclusiveDays(draftStartIso, draftEndIso)
      : 0

  return (
    <AdminPopover
      open={isOpen && !disabled}
      onOpenChange={handleOpenChange}
      align="end"
      sideOffset={8}
      contentClassName="nb-drp-popover"
      ariaLabel={ariaLabel}
      trigger={
        <button
          id={`${idPrefix}-trigger`}
          type="button"
          className="nb-drp-trigger"
          disabled={disabled}
          aria-label={`${ariaLabel}: ${triggerSummary}`}
          aria-expanded={isOpen && !disabled}
          aria-haspopup="dialog"
        >
          <AppIcon name="calendar_month" size={15} className="nb-drp-icon" />
          <span className="nb-drp-trigger-text">{triggerSummary}</span>
          <AppIcon
            name={isOpen && !disabled ? 'expand_less' : 'expand_more'}
            size={15}
            className="nb-drp-chevron"
          />
        </button>
      }
    >
      <div className="nb-drp-panel">
        <div className="nb-drp-quick-bar" role="group" aria-label="Pintasan rentang cepat">
          {QUICK_RANGES.map((item) => (
            <button
              key={item.key}
              type="button"
              className="nb-drp-quick-btn"
              onClick={() => handleQuickRange(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="nb-drp-calendar-wrap">
          <DayPicker
            mode="range"
            locale={idLocale}
            weekStartsOn={1}
            showOutsideDays
            month={visibleMonth}
            onMonthChange={setVisibleMonth}
            selected={draftRange}
            onSelect={setDraftRange}
            className="nb-drp-calendar"
          />
        </div>

        <div className="nb-drp-footer">
          <div className="nb-drp-selection-meta">
            <span className="nb-drp-selection-dates">
              {draftStartIso
                ? `${formatIsoDateShort(draftStartIso)} - ${formatIsoDateShort(draftEndIso)}`
                : 'Klik tanggal mulai & selesai'}
            </span>
            {draftDaysCount > 0 && (
              <span className="nb-drp-days-badge">{draftDaysCount} hari</span>
            )}
          </div>

          <div className="nb-drp-actions">
            <button
              type="button"
              className="nb-drp-btn"
              onClick={() => setIsOpen(false)}
            >
              Batal
            </button>
            <button
              type="button"
              className="nb-drp-btn is-primary"
              disabled={!draftRange?.from}
              onClick={handleApply}
            >
              Terapkan
            </button>
          </div>
        </div>
      </div>
    </AdminPopover>
  )
}
