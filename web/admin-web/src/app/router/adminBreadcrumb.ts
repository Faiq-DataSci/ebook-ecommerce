import { createContext, useContext } from 'react'

export interface AdminCustomBreadcrumb {
  path: string
  text: string
}

export type AdminBreadcrumbSetter = (
  breadcrumb: AdminCustomBreadcrumb | null,
) => void

const AdminBreadcrumbContext = createContext<AdminBreadcrumbSetter | null>(null)

export function useAdminBreadcrumb(): AdminBreadcrumbSetter {
  const setter = useContext(AdminBreadcrumbContext)
  if (!setter) {
    throw new Error(
      'useAdminBreadcrumb harus digunakan di dalam <AdminAppShell>',
    )
  }
  return setter
}
