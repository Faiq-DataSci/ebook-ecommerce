import { apiClient } from '../../../services/api/apiClient'
import { isSupabaseConfigured, supabase } from '../../../services/supabase/client'

export interface WeeklySalesPointData {
  day: string
  date: string
  totalAmount: number
  totalLabel: string
  heightPercent: number
  regulerPercent: number
  bundlingPercent: number
  regulerTooltip: string
  bundlingTooltip: string
  isPeak?: boolean
  peakBadge?: string
}

export interface DashboardSummaryData {
  totalRevenue: number
  ordersCount: {
    PENDING: number
    PAID: number
    FAILED: number
    EXPIRED: number
    CANCELLED: number
    total: number
  }
  activeEbooksCount: number
  activeCustomersCount: number
  weeklySales?: WeeklySalesPointData[]
  yAxisTicks?: string[]
  lastSyncAt?: string
  source?: string
}

const salesRealtimeListeners = new Set<() => void>()
let sharedSalesChannel: ReturnType<typeof supabase.channel> | null = null
let salesChannelSeq = 0

/**
 * Berlangganan event perubahan data transaksi/pesanan riil di Supabase secara real-time.
 * Menggunakan satu channel bersama dengan nama topik unik per siklus agar aman dipanggil
 * oleh beberapa komponen sekaligus (Dashboard & Notifikasi Header) maupun React StrictMode.
 */
export function subscribeToRealtimeSalesUpdates(onUpdate: () => void): () => void {
  if (!isSupabaseConfigured) {
    return () => {}
  }

  salesRealtimeListeners.add(onUpdate)

  if (!sharedSalesChannel) {
    try {
      const topic = `realtime-dashboard-sales-${++salesChannelSeq}`
      sharedSalesChannel = supabase
        .channel(topic)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders' },
          () => {
            salesRealtimeListeners.forEach((listener) => listener())
          },
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'transactions' },
          () => {
            salesRealtimeListeners.forEach((listener) => listener())
          },
        )
        .subscribe()
    } catch (err) {
      console.warn('Gagal mengaktifkan pembaruan realtime penjualan:', err)
      sharedSalesChannel = null
    }
  }

  return () => {
    salesRealtimeListeners.delete(onUpdate)
    if (salesRealtimeListeners.size === 0 && sharedSalesChannel) {
      const channelToRemove = sharedSalesChannel
      sharedSalesChannel = null
      void supabase.removeChannel(channelToRemove).catch(() => {})
    }
  }
}

/**
 * Mengambil ringkasan statistik KPI langsung dari backend Express / PostgreSQL Supabase.
 * Endpoint: GET /api/v1/admin/dashboard
 */
export async function fetchDashboardSummary(): Promise<DashboardSummaryData | null> {
  try {
    const json = await apiClient.get<DashboardSummaryData>('/admin/dashboard')
    if (json && json.success && json.data) {
      return json.data
    }
    return null
  } catch {
    return null
  }
}
