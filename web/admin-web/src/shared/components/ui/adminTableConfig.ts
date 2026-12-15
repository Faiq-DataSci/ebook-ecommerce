import type { CSSProperties } from 'react'
import {
  createExpandedRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  rowExpandingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  type CellData,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table'

export const ADMIN_TABLE_FEATURES = tableFeatures({
  rowSortingFeature,
  rowSelectionFeature,
  rowExpandingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  expandedRowModel: createExpandedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
    basic: sortFn_basic,
  },
})

export type AdminTableFeatures = typeof ADMIN_TABLE_FEATURES

export interface AdminColumnMeta {
  headerClassName?: string
  headerStyle?: CSSProperties
  cellClassName?: string
  cellStyle?: CSSProperties
  dataLabel?: string
  align?: 'left' | 'right' | 'center'
}

export type AdminColumnDef<TData extends RowData> = ColumnDef<
  AdminTableFeatures,
  TData,
  CellData
>
