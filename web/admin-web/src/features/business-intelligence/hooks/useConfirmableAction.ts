import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Konfirmasi ringan dua langkah untuk aksi berat (mis. ETL penuh):
 * klik pertama mengubah tombol menjadi mode konfirmasi, klik kedua
 * menjalankan aksi. Mode konfirmasi batal otomatis setelah beberapa detik.
 */
export function useConfirmableAction(onConfirm: () => void, resetAfterMs = 8000) {
  const [isConfirming, setIsConfirming] = useState(false)
  const confirmRef = useRef(false)
  const timerRef = useRef<number | null>(null)
  const onConfirmRef = useRef(onConfirm)

  useEffect(() => {
    onConfirmRef.current = onConfirm
  }, [onConfirm])

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useEffect(() => clearTimer, [clearTimer])

  const request = useCallback(() => {
    if (confirmRef.current) {
      confirmRef.current = false
      clearTimer()
      setIsConfirming(false)
      onConfirmRef.current()
      return
    }
    confirmRef.current = true
    setIsConfirming(true)
    timerRef.current = window.setTimeout(() => {
      confirmRef.current = false
      setIsConfirming(false)
    }, resetAfterMs)
  }, [clearTimer, resetAfterMs])

  const cancel = useCallback(() => {
    confirmRef.current = false
    clearTimer()
    setIsConfirming(false)
  }, [clearTimer])

  return { isConfirming, request, cancel }
}
