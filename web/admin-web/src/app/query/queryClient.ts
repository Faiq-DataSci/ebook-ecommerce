import { QueryClient } from '@tanstack/react-query'
import type {
  BiPeriod,
  OlapGranularity,
  OlapGroupBy,
  OlapMetricKey,
  RfmSegmentCode,
} from '../../features/business-intelligence/types/bi.types'

export const adminQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
    mutations: {
      retry: 0,
    },
  },
})

export interface BiOlapCubeKeyParams {
  startDate: string | null
  endDate: string | null
  groupBy: OlapGroupBy
  granularity: OlapGranularity
  metric: OlapMetricKey
  categoryId: string
  paymentMethod: string
  rfmFilter: RfmSegmentCode | ''
  sawFilter: 'ALL' | 'TOP_SAW' | 'REGULAR'
}

export const adminQueryKeys = {
  dashboard: {
    all: ['dashboard'] as const,
    bundle: () => ['dashboard', 'bundle'] as const,
  },
  finance: {
    all: ['finance'] as const,
    report: (startDate?: string, endDate?: string) =>
      [
        'finance',
        'report',
        { startDate: startDate ?? null, endDate: endDate ?? null },
      ] as const,
  },
  bi: {
    all: ['bi'] as const,
    warehouseStatus: () => ['bi', 'warehouse-status'] as const,
    overviewBundle: (period: BiPeriod, customStart: string, customEnd: string) =>
      ['bi', 'overview-bundle', { period, customStart, customEnd }] as const,
    olapCube: (params: BiOlapCubeKeyParams) =>
      ['bi', 'olap-cube', params] as const,
    insights: (
      horizonDays: number,
      selectedRfmSegment: RfmSegmentCode | null,
      rfmLimit: number,
    ) =>
      [
        'bi',
        'insights',
        { horizonDays, selectedRfmSegment, rfmLimit },
      ] as const,
  },
  globalSearch: {
    all: ['admin-global-search'] as const,
    query: (keyword: string) => ['admin-global-search', keyword] as const,
  },
} as const
