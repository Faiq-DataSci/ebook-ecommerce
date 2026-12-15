import { useMemo, useState } from 'react'
import {
  createColumnHelper,
  type ExpandedState,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/react-table'
import {
  AdminDataTable,
  CatalogKpiGrid,
  EmptyState,
  FilterSelect,
  Pagination,
  SearchInput,
  StatusBadge,
  type AdminColumnMeta,
  type AdminTableFeatures,
} from '../../../shared/components/ui'
import type { OrderRecord, OrderStatus } from '../types/transactionFinance'
import { OrdersBatchActionBar } from './OrdersBatchActionBar'

interface OrdersTablePanelProps {
  orders: OrderRecord[]
  filteredOrders: OrderRecord[]
  orderSearch: string
  orderStatusFilter: OrderStatus
  paymentMethodFilter: string
  orderPage: number
  orderPageSize: number
  setOrderSearch: (val: string) => void
  setOrderStatusFilter: (val: OrderStatus) => void
  setPaymentMethodFilter: (val: string) => void
  setOrderPage: (page: number) => void
  onSelectOrder: (order: OrderRecord) => void
  onExportSelected: (orders: OrderRecord[]) => void
}

const orderColumnHelper = createColumnHelper<AdminTableFeatures, OrderRecord>()

function renderOrderStatusBadge(status: OrderRecord['status']) {
  switch (status) {
    case 'PAID':
      return (
        <StatusBadge
          status="LUNAS"
          fill="var(--nb-green)"
          textColor="var(--nb-white)"
        />
      )
    case 'PENDING':
      return (
        <StatusBadge
          status="MENUNGGU"
          fill="var(--nb-yellow)"
          textColor="var(--nb-black)"
        />
      )
    case 'EXPIRED':
      return (
        <StatusBadge
          status="KEDALUWARSA"
          fill="var(--nb-muted)"
          textColor="var(--nb-black)"
        />
      )
    case 'CANCELLED':
      return (
        <StatusBadge
          status="DIBATALKAN"
          fill="var(--nb-pink)"
          textColor="var(--nb-white)"
        />
      )
    default:
      return <StatusBadge status={status} fill="var(--nb-muted)" />
  }
}

export function OrdersTablePanel({
  orders,
  filteredOrders,
  orderSearch,
  orderStatusFilter,
  paymentMethodFilter,
  orderPage,
  orderPageSize,
  setOrderSearch,
  setOrderStatusFilter,
  setPaymentMethodFilter,
  setOrderPage,
  onSelectOrder,
  onExportSelected,
}: OrdersTablePanelProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'orderNumber', desc: true },
  ])
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [expanded, setExpanded] = useState<ExpandedState>({})

  const paidOrders = useMemo(
    () => orders.filter((o) => o.status === 'PAID'),
    [orders],
  )
  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'PENDING'),
    [orders],
  )
  const failedOrExpiredOrders = useMemo(
    () =>
      orders.filter((o) =>
        ['EXPIRED', 'CANCELLED', 'FAILED'].includes(o.status),
      ),
    [orders],
  )
  const totalOmzet = useMemo(
    () => paidOrders.reduce((acc, o) => acc + o.totalAmount, 0),
    [paidOrders],
  )

  const furtherFiltered = useMemo(
    () =>
      filteredOrders.filter((order) => {
        if (paymentMethodFilter === 'ALL') return true
        return order.paymentMethod
          .toLowerCase()
          .includes(paymentMethodFilter.toLowerCase())
      }),
    [filteredOrders, paymentMethodFilter],
  )

  const hasActiveOrderFilter =
    orderSearch.trim().length > 0 ||
    orderStatusFilter !== 'ALL' ||
    paymentMethodFilter !== 'ALL'

  const selectedIds = useMemo(
    () => Object.keys(rowSelection).filter((id) => Boolean(rowSelection[id])),
    [rowSelection],
  )

  const handleExportSelected = () => {
    const selectedSet = new Set(selectedIds)
    const selectedOrders = orders.filter((o) => selectedSet.has(o.id))
    onExportSelected(selectedOrders)
  }

  const columns = useMemo(
    () =>
      orderColumnHelper.columns([
        orderColumnHelper.display({
          id: 'select',
          enableSorting: false,
          meta: {
            headerStyle: { width: '40px', textAlign: 'center' },
            cellStyle: { textAlign: 'center' },
            align: 'center',
          } satisfies AdminColumnMeta,
          header: ({ table }) => (
            <input
              type="checkbox"
              className="tf-checkbox"
              aria-label="Pilih seluruh pesanan pada halaman ini"
              checked={table.getIsAllPageRowsSelected()}
              onChange={table.getToggleAllPageRowsSelectedHandler()}
            />
          ),
          cell: ({ row }) => (
            <input
              type="checkbox"
              className="tf-checkbox"
              aria-label={`Pilih pesanan ${row.original.orderNumber}`}
              checked={row.getIsSelected()}
              onChange={row.getToggleSelectedHandler()}
            />
          ),
        }),
        orderColumnHelper.accessor('orderNumber', {
          id: 'orderNumber',
          header: 'No. Pesanan',
          cell: ({ row }) => {
            const order = row.original
            const isExpanded = row.getIsExpanded()
            return (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  onClick={row.getToggleExpandedHandler()}
                  aria-label={
                    isExpanded ? 'Tutup rincian cepat' : 'Buka rincian cepat'
                  }
                  aria-expanded={isExpanded}
                  style={{
                    background: 'var(--nb-paper)',
                    border: '1.5px solid var(--nb-black)',
                    cursor: 'pointer',
                    padding: '0 5px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 800,
                    lineHeight: '18px',
                    color: 'var(--nb-black)',
                  }}
                >
                  {isExpanded ? '-' : '+'}
                </button>
                <div>
                  <span
                    className="tf-mono"
                    style={{ color: 'var(--nb-blue)', fontSize: '13px' }}
                  >
                    {order.orderNumber}
                  </span>
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--nb-text-muted)',
                    }}
                  >
                    {order.createdAt}
                  </div>
                </div>
              </div>
            )
          },
        }),
        orderColumnHelper.accessor('customerName', {
          id: 'customerName',
          header: 'Pelanggan',
          cell: ({ row }) => {
            const order = row.original
            const initialLetter =
              order.customerName.charAt(0).toUpperCase() || 'P'
            return (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="tf-avatar-badge">{initialLetter}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '13px' }}>
                    {order.customerName}
                  </div>
                  <div
                    className="tf-mono"
                    style={{ fontSize: '11px', color: 'var(--nb-text-muted)' }}
                  >
                    {order.customerEmail}
                  </div>
                </div>
              </div>
            )
          },
        }),
        orderColumnHelper.display({
          id: 'items',
          header: 'Buku Dipesan',
          enableSorting: false,
          cell: ({ row }) => (
            <div style={{ maxWidth: '260px' }}>
              {row.original.items.map((it, idx) => (
                <div
                  key={`${row.original.id}-item-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: 600,
                    fontSize: '12.5px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span
                    className="tf-badge"
                    style={{
                      backgroundColor: 'var(--nb-paper)',
                      fontSize: '9.5px',
                      padding: '1px 4px',
                    }}
                  >
                    PDF
                  </span>
                  <span>{it.title}</span>
                </div>
              ))}
            </div>
          ),
        }),
        orderColumnHelper.accessor('totalAmount', {
          id: 'totalAmount',
          header: 'Total Bayar',
          meta: {
            headerStyle: { textAlign: 'right' },
            cellClassName: 'tf-money',
            align: 'right',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => (
            <span style={{ fontSize: '13.5px' }}>
              {row.original.totalAmountFormatted}
            </span>
          ),
        }),
        orderColumnHelper.display({
          id: 'paymentMethod',
          header: 'Metode Bayar',
          enableSorting: false,
          cell: ({ row }) => {
            const order = row.original
            return (
              <div>
                <div style={{ fontWeight: 600, fontSize: '13px' }}>
                  {order.paymentMethod}
                </div>
                {order.paymentGatewayRef && (
                  <div
                    className="tf-mono"
                    style={{ fontSize: '10.5px', color: 'var(--nb-text-muted)' }}
                  >
                    Ref: {order.paymentGatewayRef}
                  </div>
                )}
              </div>
            )
          },
        }),
        orderColumnHelper.accessor('status', {
          id: 'status',
          header: 'Status',
          cell: ({ row }) => renderOrderStatusBadge(row.original.status),
        }),
        orderColumnHelper.display({
          id: 'access',
          header: 'Izin Baca',
          enableSorting: false,
          cell: ({ row }) => {
            const order = row.original
            if (order.status !== 'PAID') {
              return (
                <span className="tf-access-pill is-locked">
                  <span>Belum Aktif</span>
                </span>
              )
            }
            return order.ebookAccessRevoked ? (
              <span className="tf-access-pill is-revoked">
                <span>Dinonaktifkan</span>
              </span>
            ) : (
              <span className="tf-access-pill is-active">
                <span>Bisa Dibaca</span>
              </span>
            )
          },
        }),
        orderColumnHelper.display({
          id: 'actions',
          header: 'Aksi',
          enableSorting: false,
          meta: {
            headerStyle: { textAlign: 'center' },
            cellStyle: { textAlign: 'center' },
            align: 'center',
          } satisfies AdminColumnMeta,
          cell: ({ row }) => (
            <button
              type="button"
              className="tf-action-btn"
              onClick={() => onSelectOrder(row.original)}
              title="Lihat rincian pesanan dan atur izin baca"
            >
              <span>Lihat Detail</span>
            </button>
          ),
        }),
      ]),
    [onSelectOrder],
  )

  const pagination = useMemo(
    () => ({
      pageIndex: Math.max(0, orderPage - 1),
      pageSize: orderPageSize,
    }),
    [orderPage, orderPageSize],
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* KPI Cards */}
      <CatalogKpiGrid
        ariaLabel="Ringkasan Pesanan"
        items={[
          {
            id: 'ord-paid',
            label: 'Pesanan Lunas',
            value: paidOrders.length,
            numericValue: paidOrders.length,
            numericFormat: 'number',
            unit: 'pesanan',
            subtext: 'Buku sudah bisa dibaca pelanggan',
            tone: 'green',
          },
          {
            id: 'ord-pending',
            label: 'Menunggu Bayar',
            value: pendingOrders.length,
            numericValue: pendingOrders.length,
            numericFormat: 'number',
            unit: 'pesanan',
            subtext: 'Pelanggan belum menyelesaikan bayar',
            tone: 'yellow',
          },
          {
            id: 'ord-omzet',
            label: 'Total Omzet',
            value: `Rp ${totalOmzet.toLocaleString('id-ID')}`,
            numericValue: totalOmzet,
            numericFormat: 'currency',
            subtext: 'Total dari semua pesanan lunas',
            tone: 'blue',
          },
          {
            id: 'ord-failed',
            label: 'Batal / Kedaluwarsa',
            value: failedOrExpiredOrders.length,
            numericValue: failedOrExpiredOrders.length,
            numericFormat: 'number',
            unit: 'pesanan',
            subtext: 'Pembayaran tidak selesai',
            tone: 'pink',
          },
        ]}
      />

      {/* Filter Bar: Pencarian + Dropdown Status & Metode Bayar */}
      <div className="tf-filter-bar">
        <div className="tf-filter-row">
          <div className="tf-filter-left">
            <SearchInput
              value={orderSearch}
              onChange={(val) => {
                setOrderSearch(val)
                setOrderPage(1)
              }}
              placeholder="Cari no. pesanan, nama pelanggan, email, atau judul buku..."
            />
            <FilterSelect
              id="orders-status-filter"
              label="Status"
              value={orderStatusFilter}
              onChange={(val) => {
                setOrderStatusFilter(val as OrderStatus)
                setOrderPage(1)
              }}
              options={[
                { value: 'ALL', label: `Semua (${orders.length})` },
                { value: 'PAID', label: `Lunas (${paidOrders.length})` },
                {
                  value: 'PENDING',
                  label: `Menunggu (${pendingOrders.length})`,
                },
                {
                  value: 'EXPIRED',
                  label: `Kedaluwarsa (${orders.filter((o) => o.status === 'EXPIRED').length})`,
                },
                {
                  value: 'CANCELLED',
                  label: `Dibatalkan (${orders.filter((o) => o.status === 'CANCELLED').length})`,
                },
              ]}
            />
            <FilterSelect
              id="orders-payment-method-filter"
              label="Metode Bayar"
              value={paymentMethodFilter}
              onChange={(val) => {
                setPaymentMethodFilter(val)
                setOrderPage(1)
              }}
              options={[
                { value: 'ALL', label: 'Semua Metode' },
                { value: 'qris', label: 'QRIS' },
                { value: 'bca', label: 'BCA Virtual Account' },
                { value: 'mandiri', label: 'Mandiri Virtual Account' },
                { value: 'gopay', label: 'GoPay' },
              ]}
            />
          </div>
          <div className="tf-filter-right">
            <span
              className={`tf-tab-badge ${hasActiveOrderFilter ? 'is-filtered' : ''}`}
              role="status"
              aria-live="polite"
              aria-label={`Ditemukan ${furtherFiltered.length} dari ${orders.length} pesanan`}
            >
              {furtherFiltered.length} dari {orders.length} pesanan
            </span>
          </div>
        </div>
      </div>

      {/* Table of Orders (TanStack Table v9 Headless, Sortable, Selectable & Expandable) */}
      <div className="tf-table-card">
        <div className="tf-table-responsive">
          <AdminDataTable
            data={furtherFiltered}
            columns={columns}
            getRowId={(row) => row.id}
            tableClassName="tf-table"
            caption="Daftar Pesanan Pelanggan"
            sorting={sorting}
            onSortingChange={setSorting}
            rowSelection={rowSelection}
            onRowSelectionChange={setRowSelection}
            enableRowSelection
            expanded={expanded}
            onExpandedChange={setExpanded}
            getRowCanExpand={() => true}
            pagination={pagination}
            manualPagination={false}
            emptyCellStyle={{ padding: 0 }}
            emptyRowContent={
              <EmptyState
                title="Tidak Ada Pesanan Ditemukan"
                description="Coba ubah kata kunci pencarian atau reset filter status pesanan."
              />
            }
            renderExpandedRow={(row) => {
              const order = row.original
              return (
                <div className="tf-row-details-content">
                  <div>
                    <span className="tf-spec-label">Kontak Pelanggan:</span>
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        marginTop: '2px',
                      }}
                    >
                      {order.customerPhone || 'Tidak ada nomor telepon'}
                    </div>
                    <div
                      className="tf-mono"
                      style={{
                        fontSize: '11px',
                        color: 'var(--nb-text-muted)',
                      }}
                    >
                      Email: {order.customerEmail}
                    </div>
                  </div>

                  <div>
                    <span className="tf-spec-label">
                      Rincian Buku ({order.items.length} Judul):
                    </span>
                    <div style={{ fontSize: '12.5px', marginTop: '2px' }}>
                      {order.items.map((i, iIdx) => (
                        <div key={`${order.id}-exp-${iIdx}`}>
                          • <strong>{i.title}</strong>: {i.priceFormatted}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="tf-spec-label">Status Terakhir:</span>
                    <div style={{ fontSize: '12px', marginTop: '2px' }}>
                      Tahap Terakhir:{' '}
                      <strong>
                        {order.timeline[order.timeline.length - 1]?.stage ||
                          'Dibuat'}
                      </strong>
                    </div>
                    <div
                      className="tf-mono"
                      style={{
                        fontSize: '11px',
                        color: 'var(--nb-text-muted)',
                      }}
                    >
                      {order.paidAt
                        ? `Lunas: ${order.paidAt}`
                        : 'Belum Terbayar'}
                    </div>
                  </div>
                </div>
              )
            }}
          />
        </div>

        {/* Pagination */}
        {furtherFiltered.length > 0 && (
          <div
            style={{
              padding: '12px 18px',
              borderTop: '2px solid var(--nb-black)',
              backgroundColor: 'var(--nb-white)',
            }}
          >
            <Pagination
              currentPage={orderPage}
              totalPages={Math.ceil(furtherFiltered.length / orderPageSize) || 1}
              totalItems={furtherFiltered.length}
              pageSize={orderPageSize}
              onPageChange={setOrderPage}
              labelItemName="pesanan"
            />
          </div>
        )}
      </div>

      {/* Floating Batch Action Bar */}
      <OrdersBatchActionBar
        selectedCount={selectedIds.length}
        onExportSelected={handleExportSelected}
        onClearSelection={() => setRowSelection({})}
      />
    </div>
  )
}
