import { useCallback, useEffect, useState } from 'react'
import { recordAdminActivity } from '../../../app/services/adminActivityBus'
import {
  AdminExportMenu,
  ConfirmDialog,
  TableSkeleton,
  Toast,
  type ToastMessage,
} from '../../../shared/components/ui'
import { downloadCsv } from '../../../shared/utils/csv'
import {
  downloadExcelReport,
  downloadPdfReport,
} from '../../../shared/utils/reportExport'
import { OrderDetailModal } from '../components/OrderDetailModal'
import { OrdersTablePanel } from '../components/OrdersTablePanel'
import { PaymentsTablePanel } from '../components/PaymentsTablePanel'
import { RawWebhookModal } from '../components/RawWebhookModal'
import type { WebhookSimulationOutcome } from '../components/WebhookSimulatorCard'
import {
  INITIAL_ORDERS_DATA,
  INITIAL_PAYMENTS_DATA,
} from '../data/transactionFinanceData'
import {
  fetchAdminTransactionsData,
  simulateAdminOrderPayment,
  toggleAdminOrderAccess,
} from '../services/transactionAdmin.service'
import type {
  OrderRecord,
  OrderStatus,
  PaymentAuditRecord,
  PaymentStatus,
  TransactionTab,
} from '../types/transactionFinance'
import {
  buildOrdersCsvFilename,
  buildOrdersCsvRows,
  buildPaymentsCsvFilename,
  buildPaymentsCsvRows,
  buildSelectedOrdersCsvFilename,
  filterOrdersByPaymentMethod,
} from '../utils/transactionCsv'
import {
  buildOrdersExcelSheets,
  buildOrdersPdfReport,
  buildOrdersReportFilename,
  buildPaymentsExcelSheets,
  buildPaymentsPdfReport,
  buildPaymentsReportFilename,
} from '../utils/transactionReportExport'

interface TransactionFinancePageProps {
  currentPath?: string
  initialSearch?: string
  searchTriggerKey?: number
  onNavigate?: (path: string) => void
}

export function TransactionFinancePage({
  currentPath = '/admin/transaksi/pesanan',
  initialSearch,
  searchTriggerKey,
  onNavigate,
}: TransactionFinancePageProps) {
  // Derive active tab directly from route path
  const activeTab: TransactionTab = currentPath.includes('/verifikasi')
    ? 'verifikasi'
    : 'pesanan'

  const handleTabChange = (tab: TransactionTab) => {
    if (onNavigate) {
      if (tab === 'pesanan') onNavigate('/admin/transaksi/pesanan')
      else if (tab === 'verifikasi') onNavigate('/admin/transaksi/verifikasi')
    }
  }

  // State: Data Source & Loading
  const [dataSource, setDataSource] = useState<'LIVE' | 'SIMULATION' | 'UNAVAILABLE'>('LIVE')
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [exportingFormat, setExportingFormat] = useState<'csv' | 'xlsx' | 'pdf' | null>(null)

  // State: Orders Tab
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [orderSearch, setOrderSearch] = useState(initialSearch ?? '')
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus>('ALL')
  const [orderPaymentMethodFilter, setOrderPaymentMethodFilter] = useState('ALL')
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null)
  const [orderPage, setOrderPage] = useState(1)
  const orderPageSize = 5

  // State: Payments Tab
  const [payments, setPayments] = useState<PaymentAuditRecord[]>([])
  const [paymentSearch, setPaymentSearch] = useState(initialSearch ?? '')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<PaymentStatus>('ALL')
  const [selectedPaymentPayload, setSelectedPaymentPayload] = useState<PaymentAuditRecord | null>(null)

  const [prevSearchTriggerKey, setPrevSearchTriggerKey] = useState(searchTriggerKey)
  if (searchTriggerKey && searchTriggerKey !== prevSearchTriggerKey) {
    setPrevSearchTriggerKey(searchTriggerKey)
    if (typeof initialSearch === 'string') {
      setOrderSearch(initialSearch)
      setPaymentSearch(initialSearch)
      setOrderPage(1)
    }
  }

  // State: Feedback & Dialogs
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const showToast = useCallback((type: ToastMessage['type'], text: string) => {
    setToasts((prev) => [
      ...prev,
      { id: 'toast-' + Date.now() + Math.random(), type, text },
    ])
  }, [])
  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  const loadTransactions = useCallback(
    async (showFeedback = false) => {
      setIsLoading(true)
      setErrorMessage(null)
      try {
        const res = await fetchAdminTransactionsData()
        setOrders(res.orders)
        setPayments(res.payments)
        setDataSource('LIVE')
        if (showFeedback) {
          showToast('info', 'Data pesanan dan pembayaran berhasil dimuat ulang.')
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memuat data pesanan.'
        setErrorMessage(msg)
        setDataSource('UNAVAILABLE')
        setOrders([])
        setPayments([])
        if (showFeedback) {
          showToast('error', msg)
        }
      } finally {
        setIsLoading(false)
      }
    },
    [showToast],
  )

  useEffect(() => {
    let mounted = true
    fetchAdminTransactionsData()
      .then((res) => {
        if (!mounted) return
        setOrders(res.orders)
        setPayments(res.payments)
        setDataSource('LIVE')
        setErrorMessage(null)
      })
      .catch((err: unknown) => {
        if (!mounted) return
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memuat data pesanan.'
        setErrorMessage(msg)
        setDataSource('UNAVAILABLE')
        setOrders([])
        setPayments([])
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const handleEnableSimulation = () => {
    setOrders(INITIAL_ORDERS_DATA)
    setPayments(INITIAL_PAYMENTS_DATA)
    setDataSource('SIMULATION')
    setErrorMessage(null)
    showToast('info', 'Menampilkan pratinjau DATA SIMULASI lokal.')
  }

  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    title: string
    description: string
    confirmLabel: string
    confirmVariant: 'danger' | 'primary'
    onConfirm: () => void
  }>({
    open: false,
    title: '',
    description: '',
    confirmLabel: '',
    confirmVariant: 'danger',
    onConfirm: () => {},
  })

  // Filtered Orders
  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.orderNumber.toLowerCase().includes(orderSearch.toLowerCase()) ||
      order.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
      order.items.some((i) => i.title.toLowerCase().includes(orderSearch.toLowerCase()))
    const matchesStatus =
      orderStatusFilter === 'ALL' || order.status === orderStatusFilter
    return matchesSearch && matchesStatus
  })

  // Filtered Payments
  const filteredPayments = payments.filter((pay) => {
    const matchesSearch =
      pay.paymentCode.toLowerCase().includes(paymentSearch.toLowerCase()) ||
      pay.orderNumber.toLowerCase().includes(paymentSearch.toLowerCase()) ||
      pay.customerName.toLowerCase().includes(paymentSearch.toLowerCase()) ||
      pay.externalRef.toLowerCase().includes(paymentSearch.toLowerCase())
    const matchesStatus =
      paymentStatusFilter === 'ALL' || pay.status === paymentStatusFilter
    return matchesSearch && matchesStatus
  })

  // Action: Toggle Ebook Access (Revoke / Restore)
  const handleToggleAccess = (order: OrderRecord) => {
    const isRevoked = order.ebookAccessRevoked
    setConfirmDialog({
      open: true,
      title: isRevoked ? `Aktifkan Izin Baca #${order.orderNumber}?` : `Nonaktifkan Izin Baca #${order.orderNumber}?`,
      description: isRevoked
        ? `Izin baca e-book untuk ${order.customerName} akan diaktifkan kembali sehingga buku bisa dibuka lagi.`
        : `Izin baca e-book untuk ${order.customerName} pada pesanan ini akan dinonaktifkan sementara. Pelanggan tidak bisa membuka file PDF sampai izin diaktifkan kembali.`,
      confirmLabel: isRevoked ? 'Aktifkan Izin Baca' : 'Nonaktifkan Izin Baca',
      confirmVariant: isRevoked ? 'primary' : 'danger',
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, open: false }))
        const nextRevoked = !isRevoked

        if (dataSource === 'LIVE') {
          try {
            const res = await toggleAdminOrderAccess(order.id, nextRevoked)
            setOrders((prev) =>
              prev.map((o) => (o.id === order.id ? res.order : o)),
            )
            if (selectedOrder && selectedOrder.id === order.id) {
              setSelectedOrder(res.order)
            }
            showToast(nextRevoked ? 'info' : 'success', res.message)
            recordAdminActivity({
              section: 'pesanan',
              moduleLabel: 'Daftar Pesanan',
              title: `${nextRevoked ? 'Menonaktifkan' : 'Mengaktifkan'} izin baca ${order.orderNumber}`,
              description: `Izin baca e-book pelanggan ${order.customerName} telah diperbarui.`,
              targetPath: '/admin/transaksi/pesanan',
            })
          } catch (err: unknown) {
            const msg =
              err instanceof Error
                ? err.message
                : 'Gagal memperbarui izin baca e-book.'
            showToast('error', msg)
          }
          return
        }

        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  ebookAccessRevoked: nextRevoked,
                  timeline: [
                    ...o.timeline,
                    {
                      stage: isRevoked ? 'Izin Baca Diaktifkan Kembali' : 'Izin Baca Dinonaktifkan Admin',
                      timestamp: 'Baru saja',
                      description: isRevoked
                        ? 'Admin mengaktifkan kembali izin baca e-book (DATA SIMULASI).'
                        : 'Admin menonaktifkan izin baca e-book (DATA SIMULASI).',
                      status: isRevoked ? 'completed' : 'failed',
                    },
                  ],
                }
              : o,
          ),
        )
        if (selectedOrder && selectedOrder.id === order.id) {
          setSelectedOrder((prev) =>
            prev
              ? {
                  ...prev,
                  ebookAccessRevoked: nextRevoked,
                }
              : null,
          )
        }
        showToast(
          isRevoked ? 'success' : 'info',
          `Status izin baca pesanan ${order.orderNumber} diperbarui (DATA SIMULASI).`,
        )
      },
    })
  }

  // Action: Simulate Webhook Payment (Live Backend Xendit Test Mode or Local DATA SIMULASI)
  const handleSimulateWebhook = async (
    targetOrderNumber: string,
    eventType: 'settlement' | 'expire' | 'cancel' = 'settlement',
  ): Promise<WebhookSimulationOutcome> => {
    const startedAt = performance.now()
    const targetOrder = targetOrderNumber
      ? orders.find((o) => o.orderNumber === targetOrderNumber)
      : orders.find((o) => o.status === 'PENDING')

    if (!targetOrder) {
      const msg = 'Pesanan yang dipilih tidak ditemukan.'
      showToast('info', msg)
      return {
        ok: false,
        message: msg,
        durationMs: Math.round(performance.now() - startedAt),
        mode: dataSource === 'LIVE' ? 'LIVE_TEST_MODE' : 'LOCAL_SIMULATION',
      }
    }

    if (dataSource === 'LIVE') {
      try {
        const res = await simulateAdminOrderPayment(targetOrder.id, eventType)
        const refreshed = await fetchAdminTransactionsData()
        setOrders(refreshed.orders)
        setPayments(refreshed.payments)
        if (selectedOrder && selectedOrder.id === targetOrder.id) {
          const updatedSelected = refreshed.orders.find((o) => o.id === targetOrder.id) ?? res.order
          setSelectedOrder(updatedSelected)
        }
        showToast('success', res.message)
        recordAdminActivity({
          section: 'pesanan',
          moduleLabel: 'Cek Pembayaran',
          title: `Uji coba bayar ${targetOrder.orderNumber}`,
          description: res.message,
          targetPath: '/admin/transaksi/verifikasi',
        })
        return {
          ok: true,
          message: res.message,
          status: res.webhookStatus,
          xenditSimulated: res.xenditSimulated,
          xenditPaymentId: res.xenditPaymentId,
          durationMs: Math.round(performance.now() - startedAt),
          mode: 'LIVE_TEST_MODE',
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memproses uji coba pembayaran.'
        showToast('error', msg)
        return {
          ok: false,
          message: msg,
          durationMs: Math.round(performance.now() - startedAt),
          mode: 'LIVE_TEST_MODE',
        }
      }
    }

    const now = new Date()
    const nowFormatted =
      now.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }) +
      ', ' +
      now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) +
      ' WIB'

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== targetOrder.id) return o

        if (eventType === 'settlement') {
          return {
            ...o,
            status: 'PAID',
            paidAt: nowFormatted,
            ebookAccessGranted: true,
            ebookAccessRevoked: false,
            timeline: [
              ...o.timeline,
              {
                stage: 'Pembayaran Lunas (DATA SIMULASI)',
                timestamp: nowFormatted,
                description: 'Uji coba pembayaran lunas pada pratinjau lokal DATA SIMULASI.',
                status: 'completed',
                meta: 'DATA SIMULASI Lokal',
              },
            ],
          }
        } else if (eventType === 'expire') {
          return {
            ...o,
            status: 'EXPIRED',
            ebookAccessGranted: false,
            timeline: [
              ...o.timeline,
              {
                stage: 'Pembayaran Kedaluwarsa (DATA SIMULASI)',
                timestamp: nowFormatted,
                description: 'Batas waktu pembayaran habis (DATA SIMULASI).',
                status: 'failed',
                meta: 'DATA SIMULASI Lokal',
              },
            ],
          }
        } else {
          return {
            ...o,
            status: 'CANCELLED',
            ebookAccessGranted: false,
            ebookAccessRevoked: true,
            timeline: [
              ...o.timeline,
              {
                stage: 'Pesanan Dibatalkan (DATA SIMULASI)',
                timestamp: nowFormatted,
                description: 'Pesanan dibatalkan (DATA SIMULASI).',
                status: 'failed',
                meta: 'DATA SIMULASI Lokal',
              },
            ],
          }
        }
      }),
    )

    setPayments((prev) =>
      prev.map((p) => {
        if (p.orderNumber !== targetOrder.orderNumber) return p
        return {
          ...p,
          status:
            eventType === 'settlement'
              ? 'VERIFIED'
              : eventType === 'expire'
                ? 'EXPIRED'
                : 'FAILED',
          signatureVerified: eventType === 'settlement',
          receivedAt: nowFormatted,
          rawWebhookPayload: {
            ...p.rawWebhookPayload,
            transaction_status: eventType,
            status_code: eventType === 'settlement' ? '200' : '407',
          },
        }
      }),
    )

    const eventLabel =
      eventType === 'settlement'
        ? 'Lunas'
        : eventType === 'expire'
          ? 'Kedaluwarsa'
          : 'Dibatalkan'
    const msg = `DATA SIMULASI: Status pesanan ${targetOrder.orderNumber} diubah menjadi ${eventLabel} secara lokal.`
    showToast('success', msg)
    return {
      ok: true,
      message: msg,
      status: eventType === 'settlement' ? 'VERIFIED' : eventType === 'expire' ? 'EXPIRED' : 'FAILED',
      xenditSimulated: false,
      durationMs: Math.round(performance.now() - startedAt),
      mode: 'LOCAL_SIMULATION',
    }
  }

  const exportableOrders = filterOrdersByPaymentMethod(
    filteredOrders,
    orderPaymentMethodFilter,
  )

  // Action: Export laporan tab aktif (CSV, Excel multi-sheet, atau PDF)
  const handleExportReport = async (formatId: string) => {
    const format = formatId as 'csv' | 'xlsx' | 'pdf'
    const generatedAt = new Date()

    if (activeTab === 'pesanan') {
      if (exportableOrders.length === 0) {
        showToast('info', 'Tidak ada pesanan yang sesuai filter untuk diekspor.')
        return
      }

      const orderInput = {
        orders: exportableOrders,
        dataSource,
        generatedAt,
        search: orderSearch,
        statusFilter: orderStatusFilter,
        paymentMethodFilter: orderPaymentMethodFilter,
      }

      if (format === 'csv') {
        downloadCsv(
          buildOrdersCsvFilename(dataSource, generatedAt),
          buildOrdersCsvRows(exportableOrders, orderInput),
        )
        showToast(
          'success',
          `Laporan daftar pesanan (${exportableOrders.length} baris) berhasil diunduh.`,
        )
        return
      }

      setExportingFormat(format)
      try {
        const filename = buildOrdersReportFilename(format, dataSource, generatedAt)
        if (format === 'xlsx') {
          await downloadExcelReport(filename, buildOrdersExcelSheets(orderInput))
        } else {
          await downloadPdfReport(filename, buildOrdersPdfReport(orderInput))
        }
        const label = format === 'xlsx' ? 'Excel' : 'PDF'
        showToast(
          'success',
          `Laporan daftar pesanan (${label}, ${exportableOrders.length} baris) berhasil diunduh.`,
        )
        recordAdminActivity({
          section: 'pesanan',
          moduleLabel: 'Daftar Pesanan',
          title: `Mengunduh laporan pesanan (${label})`,
          description: `${exportableOrders.length} pesanan diekspor ke berkas ${filename}.`,
          targetPath: '/admin/transaksi/pesanan',
        })
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal membuat laporan pesanan.'
        showToast('error', msg)
      } finally {
        setExportingFormat(null)
      }
      return
    }

    if (filteredPayments.length === 0) {
      showToast('info', 'Tidak ada catatan pembayaran yang sesuai filter untuk diekspor.')
      return
    }

    const paymentInput = {
      payments: filteredPayments,
      dataSource,
      generatedAt,
      search: paymentSearch,
      statusFilter: paymentStatusFilter,
    }

    if (format === 'csv') {
      downloadCsv(
        buildPaymentsCsvFilename(dataSource, generatedAt),
        buildPaymentsCsvRows(filteredPayments, paymentInput),
      )
      showToast(
        'success',
        `Laporan cek pembayaran (${filteredPayments.length} baris) berhasil diunduh.`,
      )
      return
    }

    setExportingFormat(format)
    try {
      const filename = buildPaymentsReportFilename(format, dataSource, generatedAt)
      if (format === 'xlsx') {
        await downloadExcelReport(filename, buildPaymentsExcelSheets(paymentInput))
      } else {
        await downloadPdfReport(filename, buildPaymentsPdfReport(paymentInput))
      }
      const label = format === 'xlsx' ? 'Excel' : 'PDF'
      showToast(
        'success',
        `Laporan cek pembayaran (${label}, ${filteredPayments.length} baris) berhasil diunduh.`,
      )
      recordAdminActivity({
        section: 'pesanan',
        moduleLabel: 'Cek Pembayaran',
        title: `Mengunduh laporan cek pembayaran (${label})`,
        description: `${filteredPayments.length} catatan pembayaran diekspor ke berkas ${filename}.`,
        targetPath: '/admin/transaksi/verifikasi',
      })
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal membuat laporan cek pembayaran.'
      showToast('error', msg)
    } finally {
      setExportingFormat(null)
    }
  }

  const handleExportSelectedOrders = (selectedOrders: OrderRecord[]) => {
    if (selectedOrders.length === 0) return
    const generatedAt = new Date()

    downloadCsv(
      buildSelectedOrdersCsvFilename(dataSource, generatedAt),
      buildOrdersCsvRows(selectedOrders, {
        dataSource,
        generatedAt,
        selectionOnly: true,
      }),
    )
    showToast(
      'success',
      `Laporan ${selectedOrders.length} pesanan terpilih (CSV) berhasil diunduh.`,
    )
  }

  return (
    <div className="tf-page-container">
      {/* Page Header (Neubrutalism Zona C) */}
      <div className="tf-page-header">
        <div className="tf-title-group">
          {dataSource === 'SIMULATION' && (
            <div className="tf-header-title-row">
              <span className="tf-badge-simulation">DATA SIMULASI</span>
            </div>
          )}
          <h1 className="tf-page-title">Pesanan &amp; Pembayaran</h1>
          <p className="tf-page-subtitle">
            Pantau pesanan masuk, status pembayaran pelanggan, dan izin baca e-book.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="tf-action-btn"
            style={{ minHeight: '40px', padding: '0 16px', backgroundColor: 'var(--nb-white)' }}
            onClick={() => void loadTransactions(true)}
            disabled={isLoading}
            title="Muat ulang daftar pesanan dan pembayaran"
          >
            <span>{isLoading ? 'Memuat...' : 'Muat Ulang'}</span>
          </button>

          <AdminExportMenu
            label="Unduh Laporan"
            busyLabel="Menyiapkan Berkas..."
            menuAriaLabel="Pilih format unduhan laporan transaksi"
            isExporting={exportingFormat !== null}
            disabled={
              activeTab === 'pesanan'
                ? exportableOrders.length === 0
                : filteredPayments.length === 0
            }
            disabledReason={
              activeTab === 'pesanan'
                ? 'Tidak ada pesanan yang sesuai filter untuk diekspor'
                : 'Tidak ada catatan pembayaran yang sesuai filter untuk diekspor'
            }
            triggerClassName="tf-action-btn"
            triggerStyle={{
              minHeight: '40px',
              padding: '0 16px',
              backgroundColor: 'var(--nb-yellow)',
            }}
            items={[
              {
                id: 'csv',
                label: 'CSV',
                tag: 'Utama',
                tagAccent: true,
                description:
                  activeTab === 'pesanan'
                    ? 'Daftar pesanan siap dibuka di Excel atau Google Sheets.'
                    : 'Catatan cek pembayaran siap dibuka di Excel atau Google Sheets.',
              },
              {
                id: 'xlsx',
                label: 'Excel (.xlsx)',
                tag: 'Multi-Sheet',
                description:
                  activeTab === 'pesanan'
                    ? 'Ringkasan status, daftar pesanan, dan rincian item.'
                    : 'Ringkasan status/penyedia dan catatan pembayaran.',
              },
              {
                id: 'pdf',
                label: 'PDF (.pdf)',
                tag: 'Siap Cetak',
                description: 'Laporan ringkas siap cetak atau arsip rapat.',
              },
            ]}
            onSelect={(id) => void handleExportReport(id)}
          />
        </div>
      </div>

      {errorMessage && dataSource === 'UNAVAILABLE' && (
        <section className="sys-banner is-error" role="alert">
          <div className="sys-banner-body">
            <h2 className="sys-banner-title">
              Data pesanan belum bisa dimuat
            </h2>
            <p className="sys-banner-text">{errorMessage}</p>
          </div>
          <div className="sys-banner-actions">
            <button
              type="button"
              className="sys-btn sys-btn-primary nb-btn"
              onClick={() => void loadTransactions(true)}
            >
              Coba Lagi
            </button>
            <button
              type="button"
              className="sys-btn nb-btn"
              onClick={handleEnableSimulation}
            >
              Lihat DATA SIMULASI
            </button>
          </div>
        </section>
      )}

      {/* Sub-Navigation Tabs Strip */}
      <div className="tf-nav-tabs" role="tablist" aria-label="Navigasi Submenu Pesanan">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'pesanan'}
          className={`tf-tab-btn ${activeTab === 'pesanan' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('pesanan')}
        >
          <span>Daftar Pesanan</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'verifikasi'}
          className={`tf-tab-btn ${activeTab === 'verifikasi' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('verifikasi')}
        >
          <span>Cek Pembayaran</span>
        </button>
      </div>

      {/* TAB 1: SEMUA PESANAN */}
      {activeTab === 'pesanan' &&
        (isLoading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : (
          <OrdersTablePanel
            orders={orders}
            filteredOrders={filteredOrders}
            orderSearch={orderSearch}
            orderStatusFilter={orderStatusFilter}
            paymentMethodFilter={orderPaymentMethodFilter}
            orderPage={orderPage}
            orderPageSize={orderPageSize}
            setOrderSearch={setOrderSearch}
            setOrderStatusFilter={setOrderStatusFilter}
            setPaymentMethodFilter={setOrderPaymentMethodFilter}
            setOrderPage={setOrderPage}
            onSelectOrder={setSelectedOrder}
            onExportSelected={handleExportSelectedOrders}
          />
        ))}

      {/* TAB 2: VERIFIKASI BAYAR & WEBHOOK */}
      {activeTab === 'verifikasi' &&
        (isLoading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : (
          <PaymentsTablePanel
            orders={orders}
            payments={payments}
            filteredPayments={filteredPayments}
            dataSource={dataSource}
            paymentSearch={paymentSearch}
            paymentStatusFilter={paymentStatusFilter}
            setPaymentSearch={setPaymentSearch}
            setPaymentStatusFilter={setPaymentStatusFilter}
            onSimulateWebhook={handleSimulateWebhook}
            onSelectPaymentPayload={setSelectedPaymentPayload}
          />
        ))}

      {/* ORDER DETAIL MODAL */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onToggleAccess={handleToggleAccess}
        />
      )}

      {/* RAW WEBHOOK JSON PAYLOAD MODAL */}
      {selectedPaymentPayload && (
        <RawWebhookModal
          payment={selectedPaymentPayload}
          onClose={() => setSelectedPaymentPayload(null)}
          onCopyJson={() => {
            navigator.clipboard.writeText(
              JSON.stringify(selectedPaymentPayload.rawWebhookPayload, null, 2),
            )
            showToast('success', 'Rincian data pembayaran berhasil disalin.')
          }}
        />
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.title}
        confirmLabel={confirmDialog.confirmLabel}
        confirmVariant={confirmDialog.confirmVariant}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, open: false }))}
      >
        <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5 }}>
          {confirmDialog.description}
        </p>
      </ConfirmDialog>

      {/* Toasts */}
      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
