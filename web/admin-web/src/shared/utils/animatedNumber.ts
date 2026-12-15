import type { Format } from '@number-flow/react'

export const RUPIAH_NUMBER_FORMAT: Format = {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
}

/** Format skor presisi 4 desimal (mis. skor SAW 0.9482). */
export const SCORE_NUMBER_FORMAT: Format = {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
}
