import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QrCode, XCircle } from 'lucide-react';
import type { Order } from '../../../types/order.types';
import { ROUTES } from '../../../constants/routes';
import { orderService } from '../../../services/order.service';
import { paymentService } from '../../../services/payment.service';
import { Breadcrumb } from '../../../components/shared/Breadcrumb';
import { EmptyState } from '../../../components/shared/EmptyState';
import { SimulationBadge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Modal } from '../../../components/ui/Modal';
import { Spinner } from '../../../components/ui/Spinner';
import { PaymentStatus } from '../components/PaymentStatus';
import { TransactionSummary } from '../components/TransactionSummary';

export function TransactionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<Order | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [pageStatus, setPageStatus] = useState<
    'loading' | 'ready' | 'not_found' | 'error'
  >('loading');

  const handleRefreshStatus = async () => {
    if (!id) return;
    setIsRefreshing(true);
    try {
      const updated = await orderService.getOrderById(id);
      if (updated) {
        setOrder(updated);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleConfirmCancelOrder = async () => {
    if (!order || isCancelling) return;
    setConfirmCancelOpen(false);
    setIsCancelling(true);
    setCancelError(null);
    try {
      const cancelled = await orderService.cancelOrder(order.id);
      setOrder(cancelled);
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : 'Gagal membatalkan pesanan.',
      );
    } finally {
      setIsCancelling(false);
    }
  };

  useEffect(() => {
    let active = true;

    async function loadOrderDetail() {
      if (!id) {
        if (active) setPageStatus('not_found');
        return;
      }

      try {
        const found = await orderService.getOrderById(id);
        if (!active) return;
        if (!found) {
          setPageStatus('not_found');
          return;
        }
        setOrder(found);
        setPageStatus('ready');
      } catch {
        if (active) setPageStatus('error');
      }
    }

    void loadOrderDetail();
    return () => {
      active = false;
    };
  }, [id]);

  if (pageStatus === 'loading') {
    return (
      <div className="nb-container nb-section">
        <Spinner label="Memuat rincian transaksi pesanan..." />
      </div>
    );
  }

  if (pageStatus === 'error') {
    return (
      <div className="nb-container nb-section">
        <EmptyState
          tone="pink"
          title="Gagal Memuat Rincian Transaksi"
          description="Terjadi kendala saat mengambil informasi pesanan."
          actionLabel="Kembali ke Riwayat Pembelian"
          onAction={() => navigate(ROUTES.ORDERS)}
        />
      </div>
    );
  }

  if (pageStatus === 'not_found' || !order) {
    return (
      <div className="nb-container nb-section">
        <Breadcrumb
          items={[
            { label: 'Beranda', to: ROUTES.HOME },
            { label: 'Riwayat Pembelian', to: ROUTES.ORDERS },
            { label: 'Pesanan Tidak Ditemukan' },
          ]}
        />
        <EmptyState
          title="Pesanan Tidak Ditemukan"
          description="ID pesanan yang Anda pilih tidak terdaftar pada riwayat akun pelanggan Anda."
          actionLabel="Buka Riwayat Pembelian"
          onAction={() => navigate(ROUTES.ORDERS)}
        />
      </div>
    );
  }

  const effectivePaymentStatus = order.paymentStatus;
  const effectiveOrderStatus = order.orderStatus;

  const paymentSummary = paymentService.buildPaymentSummary(
    order,
    effectivePaymentStatus,
  );

  return (
    <div className="nb-section" style={{ backgroundColor: 'var(--nb-paper)' }}>
      <div className="nb-container">
        <Breadcrumb
          items={[
            { label: 'Beranda', to: ROUTES.HOME },
            { label: 'Riwayat Pembelian', to: ROUTES.ORDERS },
            { label: order.orderNumber },
          ]}
        />

        <Card
          tone="white"
          zone="C"
          padding="md"
          style={{ marginBottom: 'var(--nb-space-6)' }}
        >
          <div className="nb-stack-2">
            {order.isSimulation && (
              <div>
                <SimulationBadge />
              </div>
            )}
            <h1 className="nb-h2">Rincian Transaksi &amp; Status Pembayaran</h1>
          </div>
        </Card>

        <div className="nb-transaction-layout">
          <div className="nb-transaction-main-col">
            <TransactionSummary
              order={order}
              paymentSummary={paymentSummary}
              effectivePaymentStatus={effectivePaymentStatus}
              effectiveOrderStatus={effectiveOrderStatus}
            />
          </div>

          <div className="nb-transaction-side-col">
            <PaymentStatus
              status={effectivePaymentStatus}
              verificationStatusText={paymentSummary.verificationStatusText}
              instructions={paymentSummary.instructions}
              qrPayload={paymentSummary.qrPayload}
              amount={order.totalAmount}
              expiresAt={order.expiresAt}
              paymentProvider={paymentSummary.paymentProvider}
              paymentMethod={paymentSummary.paymentMethod}
              transactionReference={order.transactionReference}
              isSimulation={paymentSummary.isSimulation}
              isRefreshing={isRefreshing}
              onRefreshStatus={handleRefreshStatus}
            />

            <div
              className="nb-stack-3"
              style={{ marginTop: 'var(--nb-space-4)' }}
            >
              {order.paymentStatus === 'pending' &&
                order.orderStatus === 'pending' && (
                  <>
                    <Link
                      to={`${ROUTES.CHECKOUT}?orderId=${encodeURIComponent(order.id)}`}
                      className="nb-pressable"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        width: '100%',
                        minHeight: '48px',
                        paddingInline: 'var(--nb-space-4)',
                        backgroundColor: 'var(--nb-yellow)',
                        fontFamily: 'var(--nb-font-heading)',
                        fontWeight: 700,
                      }}
                    >
                      <QrCode size={18} strokeWidth={2.25} aria-hidden="true" />
                      <span>Lanjutkan Pembayaran di Checkout</span>
                    </Link>

                    <Button
                      variant="destructive"
                      fullWidth
                      isLoading={isCancelling}
                      onClick={() => setConfirmCancelOpen(true)}
                      leftIcon={<XCircle size={17} strokeWidth={2.25} aria-hidden="true" />}
                    >
                      Batalkan Pesanan Ini
                    </Button>
                  </>
                )}

              {cancelError && (
                <p
                  role="alert"
                  className="nb-body-sm"
                  style={{
                    backgroundColor: 'var(--nb-pink)',
                    border: 'var(--nb-border-thin)',
                    padding: '10px 12px',
                    fontWeight: 600,
                  }}
                >
                  {cancelError}
                </p>
              )}

              <Link
                to={ROUTES.ORDERS}
                className="nb-pressable"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  width: '100%',
                  minHeight: '48px',
                  paddingInline: 'var(--nb-space-4)',
                  backgroundColor: 'var(--nb-white)',
                  fontFamily: 'var(--nb-font-heading)',
                  fontWeight: 700,
                }}
              >
                <span>Kembali ke Riwayat Pembelian</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        title="Konfirmasi Pembatalan Pesanan"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setConfirmCancelOpen(false)}
            >
              Tidak, Kembali
            </Button>
            <Button variant="destructive" onClick={handleConfirmCancelOrder}>
              Ya, Batalkan Pesanan
            </Button>
          </>
        }
      >
        <p className="nb-body">
          Apakah Anda yakin ingin membatalkan pesanan{' '}
          <strong className="nb-mono">{order.orderNumber}</strong>? Status
          pesanan akan diubah menjadi dibatalkan dan tidak dapat dibayar lagi.
        </p>
      </Modal>
    </div>
  );
}
