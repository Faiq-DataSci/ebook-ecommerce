import { CatalogKpiGrid } from '../../../../shared/components/ui'
import type {
  CustomerStatusFilter,
  CustomerSummaryMetrics,
} from '../types/customer.types'

interface CustomerSummaryCardsProps {
  summary: CustomerSummaryMetrics | null
  liveDashboardActiveCount: number | null
  activeStatus: CustomerStatusFilter
  isLoading: boolean
  isSimulation: boolean
  onSelectStatus: (status: CustomerStatusFilter) => void
}

export function CustomerSummaryCards({
  summary,
  liveDashboardActiveCount,
  activeStatus,
  isLoading,
  isSimulation,
  onSelectStatus,
}: CustomerSummaryCardsProps) {
  if (isLoading) {
    return (
      <CatalogKpiGrid
        ariaLabel="Ringkasan statistik pelanggan"
        isLoading
        items={[]}
      />
    )
  }

  if (!summary) {
    if (liveDashboardActiveCount === null) {
      return null
    }

    return (
      <CatalogKpiGrid
        ariaLabel="Ringkasan pelanggan dari backend"
        items={[
          {
            id: 'active-backend',
            label: 'Pelanggan Aktif',
            value: liveDashboardActiveCount,
            unit: 'akun',
            subtext: 'Sumber: GET /api/v1/admin/dashboard',
            tone: 'green',
          },
        ]}
      />
    )
  }

  return (
    <CatalogKpiGrid
      ariaLabel="Ringkasan statistik pelanggan"
      items={[
        {
          id: 'total',
          label: 'Total Pengguna',
          value: summary.totalCustomers,
          unit: 'akun',
          subtext: isSimulation
            ? 'DATA SIMULASI · seluruh akun terdaftar'
            : 'Seluruh akun terdaftar',
          tone: 'yellow',
          isSelected: activeStatus === 'ALL',
          onClick: () => onSelectStatus('ALL'),
        },
        {
          id: 'active',
          label: 'Akun Aktif',
          value: summary.activeCustomers,
          unit: 'akun',
          subtext: 'Dapat masuk & bertransaksi',
          tone: 'green',
          isSelected: activeStatus === 'ACTIVE',
          onClick: () => onSelectStatus('ACTIVE'),
        },
        {
          id: 'inactive',
          label: 'Akun Nonaktif',
          value: summary.inactiveCustomers,
          unit: 'akun',
          subtext: 'Akses masuk ditangguhkan',
          tone: 'muted',
          isSelected: activeStatus === 'INACTIVE',
          onClick: () => onSelectStatus('INACTIVE'),
        },
        {
          id: 'new-30d',
          label: 'Baru 30 Hari',
          value: summary.newCustomersLast30Days,
          unit: 'akun',
          subtext: 'Pendaftaran 30 hari terakhir',
          tone: 'blue',
        },
      ]}
    />
  )
}
