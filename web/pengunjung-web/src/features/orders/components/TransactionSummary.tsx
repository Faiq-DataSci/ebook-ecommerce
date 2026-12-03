import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import type { Order, OrderStatus } from '../../../types/order.types';
import type {
  PaymentStatus,
  PaymentSummary,
} from '../../../types/payment.types';
import { ROUTES } from '../../../constants/routes';
import { getOrderItems } from '../../../services/order.service';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import { BookCoverArtwork } from '../../../components/shared/BookCard';
import { PriceDisplay } from '../../../components/shared/PriceDisplay';
import {
  Badge,
  OrderStatusBadge,
  PaymentStatusBadge,
  SimulationBadge,
} from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';

interface TransactionSummaryProps {
  order: Order;
  paymentSummary: PaymentSummary;
  effectivePaymentStatus: PaymentStatus;
  effectiveOrderStatus: OrderStatus;
}

export function TransactionSummary({
  order,
  paymentSummary,
  effectivePaymentStatus,
  effectiveOrderStatus,
}: TransactionSummaryProps) {
  const [coverFailed, setCoverFailed] = useState(false);

  const canOpenInLibrary =
    effectivePaymentStatus === 'paid' && effectiveOrderStatus === 'completed';
  const orderItems = getOrderItems(order);
  const isMultiItem = orderItems.length > 1;
  const primaryCover = orderItems[0]?.coverImage?.trim() ?? '';
  const hasRealCover = Boolean(
    primaryCover &&
      (primaryCover.startsWith('http://') ||
        primaryCover.startsWith('https://') ||
        primaryCover.startsWith('/') ||
        primaryCover.startsWith('data:')) &&
      !coverFailed,
  );

  return (
    <Card tone="white" zone="C" padding="lg">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--nb-space-5)',
        }}
      >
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
            <span className="nb-label">ID Pesanan:</span>{' '}
            <span className="nb-mono">{order.orderNumber}</span>
          </div>
          {order.isSimulation ? (
            <SimulationBadge />
          ) : (
            <Badge tone="green">Terhubung Backend</Badge>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
            gap: 'var(--nb-space-5)',
            alignItems: 'start',
          }}
        >
          <div style={{ maxWidth: '200px', width: '100%' }}>
            {hasRealCover ? (
              <div className="nb-cover-photo">
                <img
                  src={primaryCover}
                  alt={`Sampul e-book ${order.bookTitle}`}
                  onError={() => setCoverFailed(true)}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                  }}
                />
              </div>
            ) : (
              <BookCoverArtwork
                title={order.bookTitle}
                author={order.bookAuthor}
                categoryName={order.bookCategory}
                coverCode={order.bookCoverCode}
                accent={order.bookCoverAccent}
              />
            )}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--nb-space-3)',
              minWidth: 0,
            }}
          >
            <div className="nb-cluster" style={{ gap: '8px' }}>
              <h2 className="nb-h2">
                {isMultiItem
                  ? `${order.bookTitle} (+${orderItems.length - 1} E-Book Lainnya)`
                  : order.bookTitle}
              </h2>
              {isMultiItem && (
                <Badge tone="blue">{orderItems.length} Judul E-Book</Badge>
              )}
            </div>
            <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
              Penulis: {order.bookAuthor} | Kategori: {order.bookCategory}
            </p>

            {isMultiItem && (
              <div
                style={{
                  backgroundColor: 'var(--nb-paper)',
                  border: 'var(--nb-border-thin)',
                  padding: 'var(--nb-space-3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <span className="nb-label">
                  Daftar Seluruh E-Book dalam Pesanan ({orderItems.length} judul):
                </span>
                <ul
                  style={{
                    listStyle: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  {orderItems.map((item) => (
                    <li
                      key={item.ebookId}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        padding: '8px 10px',
                        backgroundColor: 'var(--nb-white)',
                        border: '1.5px solid var(--nb-black)',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <Link
                          to={ROUTES.BOOK_DETAIL(item.ebookId)}
                          className="nb-label"
                          style={{ textDecoration: 'underline' }}
                        >
                          {item.title}
                        </Link>
                        <p
                          className="nb-body-sm"
                          style={{ color: 'var(--nb-text-muted)', fontSize: '0.75rem' }}
                        >
                          {item.author} ({item.categoryName})
                        </p>
                      </div>
                      <span className="nb-mono" style={{ fontSize: '0.8125rem' }}>
                        {formatCurrency(item.unitPrice)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <dl className="nb-tx-meta-dl">
              <div className="nb-tx-meta-row">
                <dt className="nb-label nb-tx-meta-label">ID Internal Pesanan</dt>
                <dd className="nb-mono nb-tx-meta-value">{order.id}</dd>
              </div>

              <div className="nb-tx-meta-row">
                <dt className="nb-label nb-tx-meta-label">Tanggal Pesanan</dt>
                <dd className="nb-mono nb-tx-meta-value">
                  {formatDate(order.orderDate, true)}
                </dd>
              </div>

              <div className="nb-tx-meta-row">
                <dt className="nb-label nb-tx-meta-label">
                  Batas Waktu Pembayaran
                </dt>
                <dd className="nb-mono nb-tx-meta-value">
                  {formatDate(order.expiresAt, true)}
                </dd>
              </div>

              <div className="nb-tx-meta-row">
                <dt className="nb-label nb-tx-meta-label">
                  Referensi Transaksi
                </dt>
                <dd className="nb-mono nb-tx-meta-value">
                  {paymentSummary.transactionId}
                </dd>
              </div>

              <div className="nb-tx-meta-row">
                <dt className="nb-label nb-tx-meta-label">Metode Pembayaran</dt>
                <dd className="nb-body-sm nb-tx-meta-value">
                  {paymentSummary.paymentChannelLabel}
                </dd>
              </div>

              <div className="nb-tx-meta-row">
                <dt className="nb-label nb-tx-meta-label">Status Pembayaran</dt>
                <dd className="nb-tx-meta-value">
                  <PaymentStatusBadge status={effectivePaymentStatus} />
                </dd>
              </div>

              <div className="nb-tx-meta-row">
                <dt className="nb-label nb-tx-meta-label">
                  Status Transaksi / Pesanan
                </dt>
                <dd className="nb-tx-meta-value">
                  <OrderStatusBadge status={effectiveOrderStatus} />
                </dd>
              </div>
            </dl>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                backgroundColor: 'var(--nb-paper)',
                border: 'var(--nb-border-thin)',
                padding: 'var(--nb-space-4)',
              }}
            >
              <span className="nb-label">Total Pembayaran</span>
              <PriceDisplay amount={order.totalAmount} size="lg" />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {canOpenInLibrary && (
                <Link
                  to={ROUTES.LIBRARY}
                  className="nb-pressable"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    minHeight: '48px',
                    paddingInline: 'var(--nb-space-5)',
                    backgroundColor: 'var(--nb-green)',
                    fontFamily: 'var(--nb-font-heading)',
                    fontWeight: 700,
                  }}
                >
                  <BookOpen size={18} strokeWidth={2.25} aria-hidden="true" />
                  <span>Buka E-Book di Pustaka Saya</span>
                </Link>
              )}

              <Link
                to={ROUTES.BOOK_DETAIL(order.bookId)}
                className="nb-pressable"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: '48px',
                  paddingInline: 'var(--nb-space-4)',
                  backgroundColor: 'var(--nb-white)',
                  fontFamily: 'var(--nb-font-heading)',
                  fontWeight: 700,
                }}
              >
                <span>Halaman Produk E-Book</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
