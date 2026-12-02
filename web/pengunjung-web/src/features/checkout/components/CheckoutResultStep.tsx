import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckSquare,
  Compass,
  ReceiptText,
  XSquare,
} from 'lucide-react';
import type { Order } from '../../../types/order.types';
import { ROUTES } from '../../../constants/routes';
import { getOrderItems } from '../../../services/order.service';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import {
  AccessStatusBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
  SimulationBadge,
} from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';

interface CheckoutResultStepProps {
  order: Order;
}

export function CheckoutResultStep({ order }: CheckoutResultStepProps) {
  const isPaid =
    order.paymentStatus === 'paid' && order.orderStatus === 'completed';
  const isCancelled = order.orderStatus === 'cancelled' && order.paymentStatus !== 'expired';
  const items = getOrderItems(order);

  const bannerTone = isPaid ? 'green' : isCancelled ? 'paper' : 'pink';
  const headingText = isPaid
    ? 'Pembayaran Terverifikasi dan Akses E-Book Aktif'
    : order.paymentStatus === 'expired'
      ? 'Batas Waktu Pembayaran Telah Berakhir'
      : isCancelled
        ? 'Pesanan Berhasil Dibatalkan'
        : 'Pembayaran Tidak Berhasil Diverifikasi';

  return (
    <Card
      tone="white"
      zone="B"
      padding="lg"
      style={{ maxWidth: '820px', marginInline: 'auto' }}
    >
      <div className="nb-stack-5">
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 'var(--nb-space-4)',
            padding: 'var(--nb-space-5)',
            backgroundColor: `var(--nb-${bannerTone})`,
            border: 'var(--nb-border)',
            boxShadow: 'var(--nb-shadow-sm)',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '48px',
              height: '48px',
              backgroundColor: 'var(--nb-white)',
              border: 'var(--nb-border-thin)',
              flexShrink: 0,
            }}
          >
            {isPaid ? (
              <CheckSquare size={26} strokeWidth={2.5} />
            ) : (
              <XSquare size={26} strokeWidth={2.5} />
            )}
          </span>

          <div className="nb-stack-2">
            <div className="nb-cluster" style={{ gap: '8px' }}>
              {order.isSimulation && <SimulationBadge />}
              <AccessStatusBadge status={isPaid ? 'granted' : 'revoked'} />
            </div>
            <h2 className="nb-h2">{headingText}</h2>
            <p className="nb-body-sm">{order.verificationNote}</p>
          </div>
        </div>

        <dl
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
            backgroundColor: 'var(--nb-paper)',
            border: 'var(--nb-border-thin)',
            padding: 'var(--nb-space-4)',
          }}
        >
          <div>
            <dt className="nb-label" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
              Nomor Pesanan
            </dt>
            <dd className="nb-mono" style={{ fontSize: '0.875rem', marginTop: '2px' }}>
              {order.orderNumber}
            </dd>
          </div>
          <div>
            <dt className="nb-label" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
              Tanggal Pesanan
            </dt>
            <dd className="nb-mono" style={{ fontSize: '0.875rem', marginTop: '2px' }}>
              {formatDate(order.orderDate, true)}
            </dd>
          </div>
          <div>
            <dt className="nb-label" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
              Total Tagihan
            </dt>
            <dd className="nb-mono" style={{ fontSize: '1rem', marginTop: '2px' }}>
              {formatCurrency(order.totalAmount)}
            </dd>
          </div>
        </dl>

        <div className="nb-cluster" style={{ gap: '8px' }}>
          <PaymentStatusBadge status={order.paymentStatus} />
          <OrderStatusBadge status={order.orderStatus} />
        </div>

        <div className="nb-stack-3">
          <h3 className="nb-h3">Rincian E-Book ({items.length} judul)</h3>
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
                  <p className="nb-label">{item.title}</p>
                  <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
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

        <div className="nb-cluster" style={{ paddingTop: 'var(--nb-space-2)' }}>
          {isPaid ? (
            <Link
              to={ROUTES.LIBRARY}
              className="nb-pressable"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                minHeight: '48px',
                paddingInline: 'var(--nb-space-5)',
                backgroundColor: 'var(--nb-green)',
                fontFamily: 'var(--nb-font-heading)',
                fontWeight: 700,
              }}
            >
              <BookOpen size={18} strokeWidth={2.25} aria-hidden="true" />
              <span>Buka Pustaka Digital Saya</span>
            </Link>
          ) : (
            <Link
              to={ROUTES.CATALOG}
              className="nb-pressable"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                minHeight: '48px',
                paddingInline: 'var(--nb-space-5)',
                backgroundColor: 'var(--nb-yellow)',
                fontFamily: 'var(--nb-font-heading)',
                fontWeight: 700,
              }}
            >
              <Compass size={18} strokeWidth={2.25} aria-hidden="true" />
              <span>Kembali ke Katalog E-Book</span>
            </Link>
          )}

          <Link
            to={ROUTES.ORDER_DETAIL(order.id)}
            className="nb-pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              minHeight: '48px',
              paddingInline: 'var(--nb-space-5)',
              backgroundColor: 'var(--nb-white)',
              fontFamily: 'var(--nb-font-heading)',
              fontWeight: 700,
            }}
          >
            <ReceiptText size={18} strokeWidth={2.25} aria-hidden="true" />
            <span>Lihat Rincian Transaksi</span>
          </Link>

          <Link
            to={ROUTES.ORDERS}
            className="nb-pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              minHeight: '48px',
              paddingInline: 'var(--nb-space-4)',
              backgroundColor: 'var(--nb-paper)',
              fontFamily: 'var(--nb-font-heading)',
              fontWeight: 700,
            }}
          >
            <span>Semua Riwayat Pesanan</span>
          </Link>
        </div>
      </div>
    </Card>
  );
}
