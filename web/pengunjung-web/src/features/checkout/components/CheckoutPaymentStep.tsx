import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ExternalLink,
  Info,
  XCircle,
} from 'lucide-react';
import type { Order } from '../../../types/order.types';
import { ROUTES } from '../../../constants/routes';
import { getOrderItems } from '../../../services/order.service';
import { paymentService } from '../../../services/payment.service';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  SimulationBadge,
} from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Modal } from '../../../components/ui/Modal';
import { PaymentStatus } from '../../orders/components/PaymentStatus';

interface CheckoutPaymentStepProps {
  order: Order;
  isRefreshing: boolean;
  isCancelling: boolean;
  actionError: string | null;
  onRefreshStatus: () => void;
  onCancelOrder: () => Promise<void>;
}

export function CheckoutPaymentStep({
  order,
  isRefreshing,
  isCancelling,
  actionError,
  onRefreshStatus,
  onCancelOrder,
}: CheckoutPaymentStepProps) {
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const items = getOrderItems(order);
  const paymentSummary = paymentService.buildPaymentSummary(order);

  const handleConfirmCancel = async () => {
    setConfirmCancelOpen(false);
    await onCancelOrder();
  };

  return (
    <div className="nb-checkout-layout nb-checkout-payment-layout">
      {/* Kolom Kanan (Desktop) / Atas (Mobile & Tablet): Kode QRIS & Verifikasi */}
      <aside className="nb-checkout-qr-col" aria-label="Panel Pembayaran QRIS">
        <div className="nb-stack-3">
          <PaymentStatus
            status={order.paymentStatus}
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
            onRefreshStatus={onRefreshStatus}
          />

          {!order.isSimulation && (
            <p
              className="nb-mono"
              style={{
                fontSize: '0.72rem',
                color: 'var(--nb-text-muted)',
                textAlign: 'center',
              }}
            >
              Pemeriksaan status otomatis berjalan setiap 5 detik selama halaman
              ini terbuka.
            </p>
          )}
        </div>
      </aside>

      {/* Kolom Kiri (Desktop) / Bawah (Mobile & Tablet): Rincian Pesanan */}
      <div className="nb-checkout-details-col nb-stack-4" style={{ minWidth: 0 }}>
        <Card tone="white" zone="C" padding="md">
          <div className="nb-stack-4">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                borderBottom: 'var(--nb-border-thin)',
                paddingBottom: 'var(--nb-space-3)',
              }}
            >
              <div>
                <span className="nb-label">Nomor Pesanan:</span>{' '}
                <span className="nb-mono" style={{ fontSize: '0.875rem' }}>
                  {order.orderNumber}
                </span>
              </div>
              {order.isSimulation && <SimulationBadge />}
            </div>

            <div className="nb-cluster" style={{ gap: '8px' }}>
              <PaymentStatusBadge status={order.paymentStatus} />
              <OrderStatusBadge status={order.orderStatus} />
            </div>

            <dl
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: '10px',
                backgroundColor: 'var(--nb-paper)',
                border: 'var(--nb-border-thin)',
                padding: 'var(--nb-space-3)',
              }}
            >
              <div>
                <dt className="nb-label" style={{ fontSize: '0.72rem', color: 'var(--nb-text-muted)' }}>
                  Waktu Dibuat
                </dt>
                <dd className="nb-mono" style={{ fontSize: '0.8rem', marginTop: '2px' }}>
                  {formatDate(order.orderDate, true)}
                </dd>
              </div>
              <div>
                <dt className="nb-label" style={{ fontSize: '0.72rem', color: 'var(--nb-text-muted)' }}>
                  Batas Bayar
                </dt>
                <dd className="nb-mono" style={{ fontSize: '0.8rem', marginTop: '2px' }}>
                  {formatDate(order.expiresAt, true)}
                </dd>
              </div>
              <div>
                <dt className="nb-label" style={{ fontSize: '0.72rem', color: 'var(--nb-text-muted)' }}>
                  Total Tagihan
                </dt>
                <dd className="nb-mono" style={{ fontSize: '1rem', marginTop: '2px' }}>
                  {formatCurrency(order.totalAmount)}
                </dd>
              </div>
            </dl>

            {/* Daftar E-Book dalam Pesanan */}
            <div className="nb-stack-3">
              <h2 className="nb-h3">
                Rincian E-Book ({items.length} judul)
              </h2>
              <ul
                style={{
                  listStyle: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                {items.map((item) => (
                  <li key={item.ebookId} className="nb-checkout-line-item">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p className="nb-label" style={{ fontSize: '0.875rem' }}>
                        {item.title}
                      </p>
                      <p
                        className="nb-body-sm"
                        style={{ color: 'var(--nb-text-muted)', fontSize: '0.8rem' }}
                      >
                        {item.author} ({item.categoryName})
                      </p>
                    </div>
                    <span className="nb-mono" style={{ flexShrink: 0, fontSize: '0.875rem' }}>
                      {formatCurrency(item.unitPrice)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {order.isSimulation && (
              <div
                style={{
                  backgroundColor: 'var(--nb-paper)',
                  border: 'var(--nb-border-thin)',
                  padding: 'var(--nb-space-3)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                }}
              >
                <Info
                  size={17}
                  strokeWidth={2.25}
                  aria-hidden="true"
                  style={{ flexShrink: 0, marginTop: '2px' }}
                />
                <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
                  <strong>DATA SIMULASI:</strong> Kode QRIS di panel pembayaran
                  adalah pratinjau lokal. Saat masuk dengan akun Supabase dan
                  backend Express aktif, QRIS Dinamis Xendit resmi akan dibuat
                  dan diverifikasi otomatis melalui webhook.
                </p>
              </div>
            )}

            {actionError && (
              <div
                role="alert"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: 'var(--nb-space-3)',
                  backgroundColor: 'var(--nb-pink)',
                  border: 'var(--nb-border-thin)',
                }}
              >
                <AlertTriangle
                  size={18}
                  strokeWidth={2.5}
                  aria-hidden="true"
                  style={{ flexShrink: 0, marginTop: '2px' }}
                />
                <p className="nb-body-sm" style={{ fontWeight: 600 }}>
                  {actionError}
                </p>
              </div>
            )}

            {/* Tombol Aksi */}
            <div
              className="nb-cluster"
              style={{
                borderTop: 'var(--nb-border-thin)',
                paddingTop: 'var(--nb-space-3)',
                justifyContent: 'space-between',
              }}
            >
              <Link
                to={ROUTES.ORDER_DETAIL(order.id)}
                className="nb-pressable"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  minHeight: '44px',
                  paddingInline: 'var(--nb-space-4)',
                  backgroundColor: 'var(--nb-white)',
                  fontFamily: 'var(--nb-font-heading)',
                  fontWeight: 700,
                  fontSize: '0.8125rem',
                }}
              >
                <ExternalLink size={15} strokeWidth={2.25} aria-hidden="true" />
                <span>Rincian Transaksi</span>
              </Link>

              <Button
                variant="destructive"
                isLoading={isCancelling}
                disabled={isCancelling || isRefreshing}
                onClick={() => setConfirmCancelOpen(true)}
                leftIcon={<XCircle size={16} strokeWidth={2.25} aria-hidden="true" />}
              >
                Batalkan Pesanan
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Modal Konfirmasi Pembatalan Pesanan */}
      <Modal
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        title="Batalkan Pesanan Ini?"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setConfirmCancelOpen(false)}
            >
              Lanjutkan Pembayaran
            </Button>
            <Button variant="destructive" onClick={handleConfirmCancel}>
              Ya, Batalkan Pesanan
            </Button>
          </>
        }
      >
        <div className="nb-stack-3">
          <p className="nb-body">
            Pesanan <strong className="nb-mono">{order.orderNumber}</strong>{' '}
            akan dibatalkan dan kode pembayaran QRIS tidak lagi berlaku.
          </p>
          <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
            Anda tetap dapat menambahkan e-book kembali ke keranjang belanja
            kapan saja.
          </p>
        </div>
      </Modal>
    </div>
  );
}
