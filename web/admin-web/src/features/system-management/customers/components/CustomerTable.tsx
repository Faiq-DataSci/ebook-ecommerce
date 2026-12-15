import { useCallback, useMemo } from 'react'
import {
  createColumnHelper,
  type SortingState,
  type Updater,
} from '@tanstack/react-table'
import {
  AdminDataTable,
  EmptyState,
  Pagination,
  StatusBadge,
  TableSkeleton,
  type AdminColumnMeta,
  type AdminTableFeatures,
} from '../../../../shared/components/ui'
import { formatRupiah } from '../../../../shared/utils/formatters'
import type {
  CustomerRecord,
  CustomerSortField,
  CustomerTableFilters,
} from '../types/customer.types'
import { formatIndonesianDate } from '../utils/customer.utils'

interface CustomerTableProps {
  customers: CustomerRecord[]
  filters: CustomerTableFilters
  totalItems: number
  totalPages: number
  isLoading: boolean
  isMutating: boolean
  hasActiveFilters: boolean
  onSort: (field: CustomerSortField) => void
  onPageChange: (page: number) => void
  onResetFilters: () => void
  onViewDetail: (customer: CustomerRecord) => void
  onRequestToggleStatus: (customer: CustomerRecord) => void
}

const customerColumnHelper = createColumnHelper<
  AdminTableFeatures,
  CustomerRecord
>()

export function CustomerTable({
  customers,
  filters,
  totalItems,
  totalPages,
  isLoading,
  isMutating,
  hasActiveFilters,
  onSort,
  onPageChange,
  onResetFilters,
  onViewDetail,
  onRequestToggleStatus,
}: CustomerTableProps) {
  const sorting = useMemo<SortingState>(
    () => [{ id: filters.sortBy, desc: filters.sortOrder === 'desc' }],
    [filters.sortBy, filters.sortOrder],
  )

  const handleSortingChange = useCallback(
    (updater: Updater<SortingState>) => {
      const next = typeof updater === 'function' ? updater(sorting) : updater
      const targetId = next[0]?.id
      if (
        targetId === 'fullName' ||
        targetId === 'createdAt' ||
        targetId === 'isActive' ||
        targetId === 'totalSpent'
      ) {
        onSort(targetId)
      }
    },
    [onSort, sorting],
  )

  const columns = useMemo(
    () =>
      customerColumnHelper.columns([
        customerColumnHelper.accessor('fullName', {
          id: 'fullName',
          header: 'Nama Pelanggan',
          cell: ({ row }) => {
            const customer = row.original
            return (
              <>
                <div className="sys-customer-name">{customer.fullName}</div>
                <div className="sys-customer-sub">
                  {customer.phone ? customer.phone : 'Nomor telepon belum diisi'}
                </div>
              </>
            )
          },
        }),
        customerColumnHelper.display({
          id: 'email',
          header: 'Email',
          enableSorting: false,
          cell: ({ row }) => {
            const customer = row.original
            return (
              <>
                <div>{customer.email}</div>
                <div className="sys-customer-sub">
                  <span
                    className={`sys-tag ${
                      customer.role === 'ADMIN' ? 'is-info' : 'is-muted'
                    }`}
                  >
                    {customer.role === 'ADMIN' ? 'Admin' : 'Pelanggan'}
                  </span>
                </div>
              </>
            )
          },
        }),
        customerColumnHelper.accessor('createdAt', {
          id: 'createdAt',
          header: 'Tanggal Bergabung',
          meta: {
            cellClassName: 'sys-mono-cell',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => formatIndonesianDate(row.original.createdAt),
        }),
        customerColumnHelper.accessor('isActive', {
          id: 'isActive',
          header: 'Status Akun',
          cell: ({ row }) =>
            row.original.isActive ? (
              <StatusBadge status="Aktif" fill="var(--nb-green)" />
            ) : (
              <StatusBadge status="Nonaktif" fill="var(--nb-muted)" />
            ),
        }),
        customerColumnHelper.accessor('totalSpent', {
          id: 'totalSpent',
          header: 'Total Belanja',
          meta: {
            headerClassName: 'is-numeric',
            cellClassName: 'is-numeric',
            align: 'right',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => {
            const customer = row.original
            return (
              <>
                <div>{formatRupiah(customer.totalSpent)}</div>
                <div className="sys-customer-sub">
                  {customer.ordersCount} pesanan · {customer.activeAccessCount}{' '}
                  buku dimiliki
                </div>
              </>
            )
          },
        }),
        customerColumnHelper.display({
          id: 'actions',
          header: 'Aksi',
          enableSorting: false,
          meta: {
            headerClassName: 'is-numeric',
            align: 'right',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => {
            const customer = row.original
            return (
              <div className="sys-row-actions">
                <button
                  type="button"
                  className="sys-btn sys-btn-sm nb-btn"
                  onClick={() => onViewDetail(customer)}
                >
                  Detail
                </button>
                <button
                  type="button"
                  className={`sys-btn sys-btn-sm nb-btn ${
                    customer.isActive ? 'sys-btn-danger' : 'sys-btn-success'
                  }`}
                  disabled={isMutating}
                  onClick={() => onRequestToggleStatus(customer)}
                >
                  {customer.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              </div>
            )
          },
        }),
      ]),
    [isMutating, onRequestToggleStatus, onViewDetail],
  )

  if (isLoading) {
    return <TableSkeleton rows={5} cols={6} />
  }

  if (customers.length === 0) {
    return (
      <EmptyState
        title={
          hasActiveFilters
            ? 'Tidak ada akun yang cocok dengan filter'
            : 'Belum ada data pelanggan terdaftar'
        }
        description={
          hasActiveFilters
            ? 'Ubah kata kunci pencarian atau hapus filter untuk melihat akun lainnya.'
            : 'Daftar pelanggan akan muncul di sini setelah ada akun yang mendaftar.'
        }
        actionLabel={hasActiveFilters ? 'Hapus Filter' : undefined}
        onAction={hasActiveFilters ? onResetFilters : undefined}
      />
    )
  }

  return (
    <section className="sys-table-card" aria-label="Daftar Pelanggan">
      {/* Desktop & Tablet Table View */}
      <div className="sys-table-scroll">
        <AdminDataTable
          data={customers}
          columns={columns}
          getRowId={(row) => row.id}
          tableClassName="sys-table"
          caption="Daftar akun pelanggan terdaftar"
          captionClassName=""
          sorting={sorting}
          onSortingChange={handleSortingChange}
          manualSorting
        />
      </div>

      {/* Mobile Stacked Card Layout (< 768px) */}
      <div
        className="sys-mobile-cards"
        aria-label="Daftar Pelanggan (Tampilan Kartu)"
      >
        {customers.map((customer) => (
          <article key={customer.id} className="sys-mobile-card">
            <div className="sys-mobile-card-head">
              <div>
                <div className="sys-customer-name">{customer.fullName}</div>
                <div className="sys-customer-sub">{customer.email}</div>
              </div>
              {customer.isActive ? (
                <StatusBadge status="Aktif" fill="var(--nb-green)" />
              ) : (
                <StatusBadge status="Nonaktif" fill="var(--nb-muted)" />
              )}
            </div>

            <div className="sys-mobile-kv">
              <div className="sys-mobile-kv-item">
                <span className="sys-mobile-kv-label">Peran</span>
                <span className="sys-mobile-kv-val">
                  {customer.role === 'ADMIN' ? 'Admin' : 'Pelanggan'}
                </span>
              </div>
              <div className="sys-mobile-kv-item">
                <span className="sys-mobile-kv-label">Bergabung</span>
                <span className="sys-mobile-kv-val font-mono-nb">
                  {formatIndonesianDate(customer.createdAt)}
                </span>
              </div>
              <div className="sys-mobile-kv-item">
                <span className="sys-mobile-kv-label">Total Belanja</span>
                <span className="sys-mobile-kv-val font-mono-nb">
                  {formatRupiah(customer.totalSpent)}
                </span>
              </div>
              <div className="sys-mobile-kv-item">
                <span className="sys-mobile-kv-label">Pesanan dan Buku</span>
                <span className="sys-mobile-kv-val">
                  {customer.ordersCount} pesanan · {customer.activeAccessCount}{' '}
                  buku
                </span>
              </div>
            </div>

            <div className="sys-mobile-card-actions">
              <button
                type="button"
                className="sys-btn sys-btn-sm nb-btn"
                onClick={() => onViewDetail(customer)}
              >
                Lihat Detail
              </button>
              <button
                type="button"
                className={`sys-btn sys-btn-sm nb-btn ${
                  customer.isActive ? 'sys-btn-danger' : 'sys-btn-success'
                }`}
                disabled={isMutating}
                onClick={() => onRequestToggleStatus(customer)}
              >
                {customer.isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
              </button>
            </div>
          </article>
        ))}
      </div>

      <Pagination
        currentPage={filters.page}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={filters.limit}
        onPageChange={onPageChange}
        labelItemName="akun"
      />
    </section>
  )
}
