import { Toaster } from 'sonner'

export function AdminToaster() {
  return (
    <Toaster
      position="top-right"
      visibleToasts={4}
      gap={10}
      offset={20}
      closeButton
      containerAriaLabel="Pemberitahuan Sistem"
      toastOptions={{
        unstyled: true,
        duration: 4800,
        closeButtonAriaLabel: 'Tutup pemberitahuan',
        classNames: {
          toast: 'nb-sonner-toast',
          content: 'nb-sonner-content',
          title: 'nb-sonner-title',
          description: 'nb-sonner-desc',
          icon: 'nb-sonner-icon',
          closeButton: 'nb-sonner-close',
          actionButton: 'nb-sonner-action',
          cancelButton: 'nb-sonner-cancel',
          success: 'is-success',
          error: 'is-error',
          warning: 'is-warning',
          info: 'is-info',
          default: 'is-default',
        },
      }}
    />
  )
}
