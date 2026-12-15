import { useEffect, useState } from 'react'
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
 *
 * NumberFlow hanya beranimasi ketika `value` berganti, bukan saat mount,
 * sehingga kartu KPI di halaman yang langsung merender nilai final tidak
 * pernah menghitung naik. Karena itu angka dimulai dari 0 selama satu frame
 * pertama, lalu dinaikkan ke nilai asli agar setiap navigasi modul tetap
 * menampilkan efek count-up yang sama seperti dashboard.
 *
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
  const [hasMounted, setHasMounted] = useState(false)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setHasMounted(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <NumberFlow
      value={hasMounted ? value : 0}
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
