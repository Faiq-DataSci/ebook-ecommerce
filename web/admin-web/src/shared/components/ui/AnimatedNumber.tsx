import NumberFlow, { type Format } from '@number-flow/react'

export interface AnimatedNumberProps {
  value: number
  format?: Format
  prefix?: string
  suffix?: string
  className?: string
  ariaLabel?: string
}

/**
 * Angka dengan transisi halus saat nilainya berubah.
 * NumberFlow otomatis menghormati preferensi reduced motion pengguna.
 */
export function AnimatedNumber({
  value,
  format,
  prefix,
  suffix,
  className,
  ariaLabel,
}: AnimatedNumberProps) {
  return (
    <NumberFlow
      value={value}
      locales="id-ID"
      format={format}
      prefix={prefix}
      suffix={suffix}
      className={className}
      aria-label={ariaLabel}
      willChange
    />
  )
}
