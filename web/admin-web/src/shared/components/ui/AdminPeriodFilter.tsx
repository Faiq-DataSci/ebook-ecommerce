import { AdminDateRangePicker } from './AdminDateRangePicker'
import { AppIcon } from './AppIcon'
import {
  PERIOD_PRESET_OPTIONS,
  isValidCustomRange,
  type PeriodPresetKey,
  type PeriodPresetOption,
} from '../../utils/periodRange'

interface AdminPeriodFilterProps {
  period: PeriodPresetKey
  customStart: string
  customEnd: string
  onPeriodChange: (period: PeriodPresetKey) => void
  onCustomStartChange: (value: string) => void
  onCustomEndChange: (value: string) => void
  options?: readonly PeriodPresetOption[]
  idPrefix?: string
  label?: string
  ariaLabel?: string
  disabled?: boolean
}

export function AdminPeriodFilter({
  period,
  customStart,
  customEnd,
  onPeriodChange,
  onCustomStartChange,
  onCustomEndChange,
  options = PERIOD_PRESET_OPTIONS,
  idPrefix = 'period',
  label = 'Periode',
  ariaLabel,
  disabled = false,
}: AdminPeriodFilterProps) {
  const selectId = `${idPrefix}-preset`
  const showCustom = period === 'CUSTOM'
  const customValid = !showCustom || isValidCustomRange(customStart, customEnd)

  const handleRangeChange = (nextStart: string, nextEnd: string) => {
    onCustomStartChange(nextStart)
    onCustomEndChange(nextEnd)
  }

  return (
    <div className="aw-period-filter-wrap">
      <div
        className="aw-period-filter"
        role="group"
        aria-label={ariaLabel ?? 'Filter periode laporan'}
      >
        <label className="aw-period-label" htmlFor={selectId}>
          <AppIcon name="calendar_month" size={16} className="aw-period-icon" />
          <span>{label}</span>
        </label>
        <select
          id={selectId}
          className="aw-period-select"
          value={period}
          onChange={(event) =>
            onPeriodChange(event.target.value as PeriodPresetKey)
          }
          disabled={disabled}
        >
          {options.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>

        {showCustom && (
          <div className="aw-period-custom">
            <AdminDateRangePicker
              startDate={customStart}
              endDate={customEnd}
              onChangeRange={handleRangeChange}
              disabled={disabled}
              idPrefix={idPrefix}
              ariaLabel="Pilih rentang tanggal kustom"
            />
          </div>
        )}
      </div>

      {!customValid && (
        <p className="aw-period-error" role="alert">
          Rentang tanggal belum valid. Pastikan tanggal mulai tidak melewati
          tanggal akhir.
        </p>
      )}
    </div>
  )
}
