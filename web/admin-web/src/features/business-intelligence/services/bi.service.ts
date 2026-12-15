import { API_BASE_URL, apiClient, getAuthHeader } from '../../../services/api/apiClient'
import type {
  BiCustomerRfmResponse,
  BiEtlRunResponse,
  BiForecastResponse,
  BiFunnelResponse,
  BiOlapCubeResponse,
  BiOverviewResponse,
  BiPeriod,
  BiSawImpactResponse,
  BiWarehouseStatusResponse,
  OlapGranularity,
  OlapGroupBy,
  OlapMetricKey,
  RfmSegmentCode,
} from '../types/bi.types'

function buildQueryString(params: Record<string, string | number | boolean | undefined | null>) {
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value))
    }
  }
  const str = qs.toString()
  return str ? `?${str}` : ''
}

export interface OlapCubeQueryParams {
  groupBy: OlapGroupBy
  granularity?: OlapGranularity
  startDate?: string | null
  endDate?: string | null
  categoryId?: string | null
  paymentMethod?: string | null
  rfmSegment?: RfmSegmentCode | null
  isTopSaw?: boolean | null
  sortBy?: OlapMetricKey | 'label'
  sortOrder?: 'asc' | 'desc'
  limit?: number
}

export async function runDataWarehouseEtl(
  runType: 'FULL' | 'INCREMENTAL' = 'FULL',
): Promise<BiEtlRunResponse> {
  const res = await apiClient.post<BiEtlRunResponse>('/admin/bi/etl/run', { runType })
  return res.data
}

export async function fetchWarehouseStatus(): Promise<BiWarehouseStatusResponse> {
  const res = await apiClient.get<BiWarehouseStatusResponse>('/admin/bi/etl/status')
  return res.data
}

export async function fetchBiOverview(params: {
  period: BiPeriod
  startDate?: string
  endDate?: string
}): Promise<BiOverviewResponse> {
  const qs = buildQueryString({
    period: params.period,
    startDate: params.period === 'CUSTOM' ? params.startDate : undefined,
    endDate: params.period === 'CUSTOM' ? params.endDate : undefined,
  })
  const res = await apiClient.get<BiOverviewResponse>(`/admin/bi/overview${qs}`)
  return res.data
}

export async function fetchBiOlapCube(params: OlapCubeQueryParams): Promise<BiOlapCubeResponse> {
  const qs = buildQueryString({
    groupBy: params.groupBy,
    granularity: params.groupBy === 'date' ? params.granularity : undefined,
    startDate: params.startDate ?? undefined,
    endDate: params.endDate ?? undefined,
    categoryId: params.categoryId ?? undefined,
    paymentMethod: params.paymentMethod ?? undefined,
    rfmSegment: params.rfmSegment ?? undefined,
    isTopSaw:
      params.isTopSaw === true ? 'true' : params.isTopSaw === false ? 'false' : undefined,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
    limit: params.limit,
  })
  const res = await apiClient.get<BiOlapCubeResponse>(`/admin/bi/olap/cube${qs}`)
  return res.data
}

export async function fetchBiFunnel(params: {
  startDate?: string | null
  endDate?: string | null
}): Promise<BiFunnelResponse> {
  const qs = buildQueryString({
    startDate: params.startDate ?? undefined,
    endDate: params.endDate ?? undefined,
  })
  const res = await apiClient.get<BiFunnelResponse>(`/admin/bi/funnel${qs}`)
  return res.data
}

export async function fetchBiSawImpact(params: {
  startDate?: string | null
  endDate?: string | null
}): Promise<BiSawImpactResponse> {
  const qs = buildQueryString({
    startDate: params.startDate ?? undefined,
    endDate: params.endDate ?? undefined,
  })
  const res = await apiClient.get<BiSawImpactResponse>(`/admin/bi/saw-impact${qs}`)
  return res.data
}

export async function fetchBiCustomerRfm(params: {
  segment?: RfmSegmentCode | null
  limit?: number
}): Promise<BiCustomerRfmResponse> {
  const qs = buildQueryString({
    segment: params.segment ?? undefined,
    limit: params.limit ?? 20,
  })
  const res = await apiClient.get<BiCustomerRfmResponse>(`/admin/bi/customers/rfm${qs}`)
  return res.data
}

export async function fetchBiForecast(params: {
  horizonDays?: number
  lookbackDays?: number
}): Promise<BiForecastResponse> {
  const qs = buildQueryString({
    horizonDays: params.horizonDays ?? 14,
    lookbackDays: params.lookbackDays ?? 60,
  })
  const res = await apiClient.get<BiForecastResponse>(`/admin/bi/forecast${qs}`)
  return res.data
}

export async function downloadBiExport(
  params: OlapCubeQueryParams & { format: 'csv' | 'json' },
): Promise<string> {
  const qs = buildQueryString({
    groupBy: params.groupBy,
    granularity: params.groupBy === 'date' ? params.granularity : undefined,
    startDate: params.startDate ?? undefined,
    endDate: params.endDate ?? undefined,
    categoryId: params.categoryId ?? undefined,
    paymentMethod: params.paymentMethod ?? undefined,
    rfmSegment: params.rfmSegment ?? undefined,
    isTopSaw:
      params.isTopSaw === true ? 'true' : params.isTopSaw === false ? 'false' : undefined,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
    limit: params.limit,
    format: params.format,
  })

  const authHeaders = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/admin/bi/export${qs}`, {
    method: 'GET',
    headers: authHeaders,
  })

  if (!res.ok) {
    throw new Error(`Gagal mengekspor data BI (HTTP ${res.status})`)
  }

  const blob = await res.blob()
  const contentDisposition = res.headers.get('Content-Disposition') || ''
  const match = /filename="([^"]+)"/.exec(contentDisposition)
  const filename =
    match?.[1] || `bi-dw-${params.groupBy}-${new Date().toISOString().slice(0, 10)}.${params.format}`

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  return filename
}
