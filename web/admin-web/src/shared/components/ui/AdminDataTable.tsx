import { Fragment, useState, type CSSProperties, type ReactNode } from 'react'
import {
  useTable,
  type ExpandedState,
  type OnChangeFn,
  type PaginationState,
  type Row,
  type RowData,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/react-table'
import {
  ADMIN_TABLE_FEATURES,
  type AdminColumnDef,
  type AdminColumnMeta,
  type AdminTableFeatures,
} from './adminTableConfig'
import { AppIcon } from './AppIcon'

export interface AdminDataTableProps<TData extends RowData> {
  data: TData[]
  columns: AdminColumnDef<TData>[]
  getRowId?: (row: TData, index: number) => string
  tableClassName?: string
  caption?: string
  captionClassName?: string
  sorting?: SortingState
  onSortingChange?: OnChangeFn<SortingState>
  initialSorting?: SortingState
  manualSorting?: boolean
  enableSortingRemoval?: boolean
  rowSelection?: RowSelectionState
  onRowSelectionChange?: OnChangeFn<RowSelectionState>
  enableRowSelection?: boolean
  expanded?: ExpandedState
  onExpandedChange?: OnChangeFn<ExpandedState>
  getRowCanExpand?: (row: Row<AdminTableFeatures, TData>) => boolean
  renderExpandedRow?: (row: Row<AdminTableFeatures, TData>) => ReactNode
  expandedRowClassName?: string
  pagination?: PaginationState
  onPaginationChange?: OnChangeFn<PaginationState>
  manualPagination?: boolean
  emptyRowContent?: ReactNode
  emptyCellClassName?: string
  emptyCellStyle?: CSSProperties
  getRowClassName?: (row: Row<AdminTableFeatures, TData>) => string | undefined
}

export function AdminDataTable<TData extends RowData>({
  data,
  columns,
  getRowId,
  tableClassName = 'nb-table',
  caption,
  captionClassName = 'visually-hidden',
  sorting: controlledSorting,
  onSortingChange,
  initialSorting,
  manualSorting = false,
  enableSortingRemoval = false,
  rowSelection: controlledRowSelection,
  onRowSelectionChange,
  enableRowSelection = false,
  expanded: controlledExpanded,
  onExpandedChange,
  getRowCanExpand,
  renderExpandedRow,
  expandedRowClassName = 'tf-row-details',
  pagination,
  onPaginationChange,
  manualPagination,
  emptyRowContent,
  emptyCellClassName,
  emptyCellStyle,
  getRowClassName,
}: AdminDataTableProps<TData>) {
  const [internalSorting, setInternalSorting] = useState<SortingState>(
    () => initialSorting ?? [],
  )
  const [internalRowSelection, setInternalRowSelection] =
    useState<RowSelectionState>({})
  const [internalExpanded, setInternalExpanded] = useState<ExpandedState>({})

  const activeSorting = controlledSorting ?? internalSorting
  const handleSortingChange: OnChangeFn<SortingState> =
    onSortingChange ?? setInternalSorting

  const activeRowSelection = controlledRowSelection ?? internalRowSelection
  const handleRowSelectionChange: OnChangeFn<RowSelectionState> =
    onRowSelectionChange ?? setInternalRowSelection

  const activeExpanded = controlledExpanded ?? internalExpanded
  const handleExpandedChange: OnChangeFn<ExpandedState> =
    onExpandedChange ?? setInternalExpanded

  const isManualPagination = manualPagination ?? !pagination

  const table = useTable({
    features: ADMIN_TABLE_FEATURES,
    data,
    columns,
    getRowId,
    manualSorting,
    enableSortingRemoval,
    enableRowSelection,
    manualPagination: isManualPagination,
    autoResetPageIndex: false,
    getRowCanExpand,
    state: {
      sorting: activeSorting,
      rowSelection: activeRowSelection,
      expanded: activeExpanded,
      ...(pagination ? { pagination } : {}),
    },
    onSortingChange: handleSortingChange,
    onRowSelectionChange: handleRowSelectionChange,
    onExpandedChange: handleExpandedChange,
    ...(onPaginationChange ? { onPaginationChange } : {}),
  })

  const rows = table.getRowModel().rows
  const colSpan = Math.max(1, table.getAllLeafColumns().length)

  return (
    <table className={tableClassName}>
      {caption && <caption className={captionClassName}>{caption}</caption>}
      <thead>
        {table.getHeaderGroups().map((headerGroup) => (
          <tr key={headerGroup.id}>
            {headerGroup.headers.map((header) => {
              const meta = header.column.columnDef.meta as
                | AdminColumnMeta
                | undefined
              const canSort = header.column.getCanSort()
              const sortDir = header.column.getIsSorted()
              const ariaSort: 'ascending' | 'descending' | 'none' | undefined =
                canSort
                  ? sortDir === 'asc'
                    ? 'ascending'
                    : sortDir === 'desc'
                      ? 'descending'
                      : 'none'
                  : undefined
              const align = meta?.align
              const thClassName = [
                meta?.headerClassName,
                canSort ? 'is-sortable' : undefined,
              ]
                .filter(Boolean)
                .join(' ')

              const justifyContent =
                align === 'right'
                  ? 'flex-end'
                  : align === 'center'
                    ? 'center'
                    : 'flex-start'

              return (
                <th
                  key={header.id}
                  scope="col"
                  className={thClassName || undefined}
                  style={meta?.headerStyle}
                  aria-sort={ariaSort}
                >
                  {header.isPlaceholder ? null : canSort ? (
                    <button
                      type="button"
                      className="nb-dt-sort-btn"
                      style={{ justifyContent }}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <span>
                        <table.FlexRender header={header} />
                      </span>
                      <span
                        className={`nb-dt-sort-indicator ${
                          sortDir ? 'is-active' : ''
                        }`}
                        aria-hidden="true"
                      >
                        <AppIcon
                          name={sortDir === 'asc' ? 'expand_less' : 'expand_more'}
                          size={14}
                        />
                      </span>
                    </button>
                  ) : (
                    <table.FlexRender header={header} />
                  )}
                </th>
              )
            })}
          </tr>
        ))}
      </thead>

      <tbody>
        {rows.length === 0 && emptyRowContent ? (
          <tr>
            <td
              colSpan={colSpan}
              className={emptyCellClassName}
              style={emptyCellStyle}
            >
              {emptyRowContent}
            </td>
          </tr>
        ) : (
          rows.map((row) => {
            const customRowClass = getRowClassName?.(row)
            const rowClassName = [
              customRowClass,
              row.getIsSelected() ? 'is-selected' : undefined,
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <Fragment key={row.id}>
                <tr className={rowClassName || undefined}>
                  {row.getAllCells().map((cell) => {
                    const meta = cell.column.columnDef.meta as
                      | AdminColumnMeta
                      | undefined
                    return (
                      <td
                        key={cell.id}
                        data-label={meta?.dataLabel}
                        className={meta?.cellClassName}
                        style={meta?.cellStyle}
                      >
                        <table.FlexRender cell={cell} />
                      </td>
                    )
                  })}
                </tr>
                {renderExpandedRow && row.getIsExpanded() && (
                  <tr className={expandedRowClassName}>
                    <td colSpan={colSpan}>{renderExpandedRow(row)}</td>
                  </tr>
                )}
              </Fragment>
            )
          })
        )}
      </tbody>
    </table>
  )
}
