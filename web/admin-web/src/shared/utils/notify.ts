import { toast } from 'sonner'

export type AdminNoticeType = 'success' | 'error' | 'info' | 'warning'

export interface NotifyOptions {
  description?: string
  duration?: number
}

export const notify = {
  success(message: string, options?: NotifyOptions) {
    return toast.success(message, {
      description: options?.description,
      duration: options?.duration ?? 4500,
    })
  },
  error(message: string, options?: NotifyOptions) {
    return toast.error(message, {
      description: options?.description,
      duration: options?.duration ?? 8000,
    })
  },
  info(message: string, options?: NotifyOptions) {
    return toast.info(message, {
      description: options?.description,
      duration: options?.duration ?? 4500,
    })
  },
  warning(message: string, options?: NotifyOptions) {
    return toast.warning(message, {
      description: options?.description,
      duration: options?.duration ?? 6000,
    })
  },
  fromType(type: AdminNoticeType, message: string, options?: NotifyOptions) {
    if (type === 'success') return notify.success(message, options)
    if (type === 'error') return notify.error(message, options)
    if (type === 'warning') return notify.warning(message, options)
    return notify.info(message, options)
  },
  dismiss(toastId?: string | number) {
    toast.dismiss(toastId)
  },
}
