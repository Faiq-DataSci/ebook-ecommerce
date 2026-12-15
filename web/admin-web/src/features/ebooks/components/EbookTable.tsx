import { useCallback, useMemo } from 'react'
import {
  createColumnHelper,
  type SortingState,
  type Updater,
} from '@tanstack/react-table'
import {
  AdminDataTable,
  Pagination,
  StatusBadge,
  type AdminColumnMeta,
  type AdminTableFeatures,
} from '../../../shared/components/ui'
import type { CategoryListItem } from '../../categories/types/category'
import type { EbookListItem, EbookTableFilters } from '../types/catalog'
import { getCategoryMeta } from '../utils/catalog.utils'

type EbookSortableColumn = 'title' | 'price' | 'salesCount' | 'createdAt'

interface EbookTableProps {
  ebooks: EbookListItem[]
  categories: CategoryListItem[]
  filters: EbookTableFilters
  totalPages: number
  totalCount: number
  onSort: (column: EbookSortableColumn) => void
  onEdit: (ebook: EbookListItem) => void
  onToggleStatus: (ebook: EbookListItem) => void
  onDelete: (ebook: EbookListItem) => void
  onPageChange: (page: number) => void
}

const ebookColumnHelper = createColumnHelper<
  AdminTableFeatures,
  EbookListItem
>()

export function EbookTable({
  ebooks,
  categories,
  filters,
  totalPages,
  totalCount,
  onSort,
  onEdit,
  onToggleStatus,
  onDelete,
  onPageChange,
}: EbookTableProps) {
  const sorting = useMemo<SortingState>(
    () => [{ id: filters.sortBy, desc: filters.sortOrder === 'desc' }],
    [filters.sortBy, filters.sortOrder],
  )

  const handleSortingChange = useCallback(
    (updater: Updater<SortingState>) => {
      const next = typeof updater === 'function' ? updater(sorting) : updater
      const targetId = next[0]?.id
      if (
        targetId === 'title' ||
        targetId === 'price' ||
        targetId === 'salesCount' ||
        targetId === 'createdAt'
      ) {
        onSort(targetId)
      }
    },
    [onSort, sorting],
  )

  const columns = useMemo(
    () =>
      ebookColumnHelper.columns([
        ebookColumnHelper.display({
          id: 'cover',
          header: 'Sampul',
          enableSorting: false,
          meta: {
            headerStyle: { width: 60, textAlign: 'center' },
            cellClassName: 'nb-td-cover',
            dataLabel: 'Sampul',
            align: 'center',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => {
            const book = row.original
            const initials = book.title
              .replace(/^DATA SIMULASI\s*[-:]\s*/i, '')
              .slice(0, 2)
              .toUpperCase()
            return book.coverUrl ? (
              <img
                src={book.coverUrl}
                alt={`Sampul ${book.title}`}
                className="nb-cover-thumb"
              />
            ) : (
              <div
                className="nb-cover-placeholder"
                title="Sampul belum diunggah"
              >
                {initials}
              </div>
            )
          },
        }),
        ebookColumnHelper.accessor('title', {
          id: 'title',
          header: 'Judul & Penulis',
          meta: {
            cellClassName: 'nb-td-title',
            dataLabel: 'Judul & Penulis',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => {
            const book = row.original
            return (
              <>
                <div className="nb-ebook-title-text">{book.title}</div>
                <div
                  style={{
                    fontSize: 13,
                    color: 'var(--nb-text-muted)',
                    marginTop: 2,
                  }}
                >
                  {book.author}
                </div>
              </>
            )
          },
        }),
        ebookColumnHelper.display({
          id: 'category',
          header: 'Kategori',
          enableSorting: false,
          meta: {
            dataLabel: 'Kategori',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => {
            const book = row.original
            const cat = categories.find((c) => c.id === book.categoryId)
            const meta = getCategoryMeta(cat?.slug)
            return (
              <span
                className="nb-category-chip"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  backgroundColor: meta.activeBg,
                }}
              >
                <span>{book.categoryName}</span>
              </span>
            )
          },
        }),
        ebookColumnHelper.accessor('priceNumeric', {
          id: 'price',
          header: 'Harga',
          meta: {
            headerStyle: { textAlign: 'right' },
            cellClassName: 'nb-td-mono nb-td-right',
            cellStyle: { fontWeight: 700 },
            dataLabel: 'Harga',
            align: 'right',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => row.original.price,
        }),
        ebookColumnHelper.display({
          id: 'rating',
          header: 'Rating',
          enableSorting: false,
          meta: {
            headerStyle: { width: 110, textAlign: 'center' },
            cellClassName: 'nb-td-mono',
            cellStyle: { textAlign: 'center' },
            dataLabel: 'Rating',
            align: 'center',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => {
            const ratingAvg = row.original.ratingAvg
            return ratingAvg === 'Belum ada rating' ? (
              <span className="nb-td-muted-italic">Belum ada rating</span>
            ) : (
              <span style={{ fontWeight: 700 }}>{ratingAvg}</span>
            )
          },
        }),
        ebookColumnHelper.accessor('salesCount', {
          id: 'salesCount',
          header: 'Terjual',
          meta: {
            headerStyle: { textAlign: 'right', width: 100 },
            cellClassName: 'nb-td-mono nb-td-right',
            cellStyle: { fontWeight: 700 },
            dataLabel: 'Terjual',
            align: 'right',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => row.original.salesCount,
        }),
        ebookColumnHelper.display({
          id: 'status',
          header: 'Status',
          enableSorting: false,
          meta: {
            headerStyle: { width: 110 },
            dataLabel: 'Status',
          } satisfies AdminColumnMeta,
          cell: ({ row }) =>
            row.original.isActive ? (
              <StatusBadge status="Aktif" fill="var(--nb-green)" />
            ) : (
              <StatusBadge status="Arsip" fill="var(--nb-muted)" />
            ),
        }),
        ebookColumnHelper.display({
          id: 'actions',
          header: 'Aksi',
          enableSorting: false,
          meta: {
            headerStyle: { width: 220 },
            dataLabel: 'Aksi',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => {
            const book = row.original
            return (
              <div className="nb-action-btn-group">
                <button
                  type="button"
                  className="nb-btn nb-table-action-btn"
                  onClick={() => onEdit(book)}
                  aria-label={`Edit e-book ${book.title}`}
                  title="Edit data e-book"
                >
                  Edit
                </button>

                <button
                  type="button"
                  className="nb-btn nb-table-action-btn"
                  onClick={() => onToggleStatus(book)}
                  aria-label={
                    book.isActive
                      ? `Arsipkan e-book ${book.title}`
                      : `Aktifkan e-book ${book.title}`
                  }
                  title={
                    book.isActive
                      ? 'Arsipkan e-book'
                      : 'Aktifkan kembali e-book'
                  }
                >
                  {book.isActive ? 'Arsipkan' : 'Aktifkan'}
                </button>

                <button
                  type="button"
                  className="nb-btn nb-table-action-btn is-danger"
                  onClick={() => onDelete(book)}
                  aria-label={`Hapus permanen e-book ${book.title}`}
                  title="Hapus permanen e-book beserta file PDF dan sampul"
                >
                  Hapus
                </button>
              </div>
            )
          },
        }),
      ]),
    [categories, onDelete, onEdit, onToggleStatus],
  )

  return (
    <div className="nb-table-container">
      <AdminDataTable
        data={ebooks}
        columns={columns}
        getRowId={(row) => row.id}
        tableClassName="nb-table"
        caption="Daftar E-Book Toko"
        sorting={sorting}
        onSortingChange={handleSortingChange}
        manualSorting
      />

      <Pagination
        currentPage={filters.page}
        totalPages={totalPages}
        totalItems={totalCount}
        pageSize={filters.limit}
        onPageChange={onPageChange}
        labelItemName="e-book"
      />
    </div>
  )
}
