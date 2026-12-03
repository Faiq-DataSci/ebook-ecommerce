import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownUp,
  Check,
  Clock,
  FileText,
  QrCode,
  X,
} from 'lucide-react';
import type { Order } from '../../../types/order.types';
import type { PaymentStatus } from '../../../types/payment.types';
import { ROUTES } from '../../../constants/routes';
import { getOrderItems } from '../../../services/order.service';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import { SimulationBadge } from '../../../components/ui/Badge';

interface OrderTableProps {
  orders: Order[];
}

const ACCENT_BG: Record<Order['bookCoverAccent'], string> = {
  yellow: 'var(--nb-yellow)',
  blue: 'var(--nb-blue)',
  green: 'var(--nb-green)',
  orange: 'var(--nb-orange)',
  pink: 'var(--nb-pink)',
};

function getOrderStatusMeta(order: Order): {
  label: string;
  sublabel: string;
  toneClass: string;
  icon: 'check' | 'clock' | 'x';
} {
  const status: PaymentStatus = order.paymentStatus;
  switch (status) {
    case 'paid':
      return {
        label: 'Lunas',
        sublabel: 'Pesanan selesai',
        toneClass: 'nb-order-pill--green',
        icon: 'check',
      };
    case 'pending':
      return {
        label: 'Menunggu pembayaran',
        sublabel: 'Belum diverifikasi',
        toneClass: 'nb-order-pill--orange',
        icon: 'clock',
      };
    case 'expired':
      return {
        label: 'Kedaluwarsa',
        sublabel: 'Batas waktu habis',
        toneClass: 'nb-order-pill--pink',
        icon: 'x',
      };
    case 'failed':
      return {
        label: 'Gagal',
        sublabel: 'Pesanan dibatalkan',
        toneClass: 'nb-order-pill--pink',
        icon: 'x',
      };
  }
}

function StatusPill({ order }: { order: Order }) {
  const meta = getOrderStatusMeta(order);
  return (
    <div className="nb-order-status-cell">
      <span className={`nb-order-pill ${meta.toneClass}`}>
        {meta.icon === 'check' ? (
          <Check size={13} strokeWidth={2.75} aria-hidden="true" />
        ) : meta.icon === 'clock' ? (
          <Clock size={13} strokeWidth={2.5} aria-hidden="true" />
        ) : (
          <X size={13} strokeWidth={2.75} aria-hidden="true" />
        )}
        <span>{meta.label}</span>
      </span>
      <span className="nb-order-status-sub">{meta.sublabel}</span>
    </div>
  );
}

function OrderCoverThumb({
  title,
  coverImage,
  accent,
}: {
  title: string;
  coverImage?: string;
  accent: Order['bookCoverAccent'];
}) {
  const [failed, setFailed] = useState(false);
  const src = coverImage?.trim() ?? '';
  const hasImg = Boolean(
    src &&
      (src.startsWith('http://') ||
        src.startsWith('https://') ||
        src.startsWith('/') ||
        src.startsWith('data:')) &&
      !failed,
  );

  if (hasImg) {
    return (
      <div className="nb-order-thumb">
        <img
          src={src}
          alt={`Sampul ${title}`}
          onError={() => setFailed(true)}
          className="nb-order-thumb-img"
        />
      </div>
    );
  }

  const initials = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className="nb-order-thumb nb-order-thumb--fallback"
      style={{ backgroundColor: ACCENT_BG[accent] ?? 'var(--nb-muted)' }}
      aria-hidden="true"
    >
      <span className="nb-mono nb-order-thumb-initials">{initials || 'EB'}</span>
    </div>
  );
}

function OrderPriceCell({ amount }: { amount: number }) {
  if (amount <= 0) {
    return (
      <div className="nb-order-price-wrap">
        <span className="nb-mono nb-order-price-main">Gratis</span>
        <span className="nb-mono nb-order-price-zero">Rp 0</span>
      </div>
    );
  }
  return (
    <div className="nb-order-price-wrap">
      <span className="nb-mono nb-order-price-main">{formatCurrency(amount)}</span>
    </div>
  );
}

export function OrderTable({ orders }: OrderTableProps) {
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const sortedOrders = useMemo(() => {
    return [...orders].sort((a, b) => {
      const timeA = new Date(a.orderDate).getTime();
      const timeB = new Date(b.orderDate).getTime();
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [orders, sortOrder]);

  const toggleSort = () => {
    setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'));
  };

  return (
    <section className="nb-orders-ledger-section" aria-label="Daftar riwayat pesanan">
      {orders.length > 1 && (
        <div className="nb-orders-toolbar">
          <span className="nb-body-sm nb-orders-toolbar-count">
            Menampilkan <strong>{orders.length}</strong> pesanan
          </span>
          <button
            type="button"
            onClick={toggleSort}
            className="nb-orders-sort-btn"
            aria-label={
              sortOrder === 'newest'
                ? 'Urutkan dari pesanan terlama'
                : 'Urutkan dari pesanan terbaru'
            }
          >
            <ArrowDownUp size={15} strokeWidth={2.25} aria-hidden="true" />
            <span>
              Urutan: {sortOrder === 'newest' ? 'Terbaru' : 'Terlama'}
            </span>
          </button>
        </div>
      )}

      {/* Desktop & Tablet (>= 768px): Tabel Zona C sesuai design.md */}
      <div className="nb-orders-table-shell">
        <table className="nb-orders-table">
          <caption className="nb-sr-only">
            Daftar riwayat pembelian e-book pada akun pelanggan
          </caption>

          <thead>
            <tr>
              <th scope="col" aria-sort={sortOrder === 'newest' ? 'descending' : 'ascending'}>
                Pesanan
              </th>
              <th scope="col">E-Book</th>
              <th scope="col" className="nb-orders-col-right">
                Total
              </th>
              <th scope="col">Status</th>
              <th scope="col" className="nb-orders-col-right">
                Tindakan
              </th>
            </tr>
          </thead>

          <tbody>
            {sortedOrders.map((order) => {
              const items = getOrderItems(order);
              const extraCount = items.length - 1;
              const primaryCover = items[0]?.coverImage;
              const isPendingPayable =
                order.paymentStatus === 'pending' && order.orderStatus === 'pending';

              return (
                <tr key={order.id}>
                  <td className="nb-orders-cell-code">
                    <span className="nb-mono nb-order-code">{order.orderNumber}</span>
                    <span className="nb-order-date">{formatDate(order.orderDate)}</span>
                    {order.isSimulation && (
                      <div style={{ marginTop: '6px' }}>
                        <SimulationBadge />
                      </div>
                    )}
                  </td>

                  <td className="nb-orders-cell-book">
                    <div className="nb-order-book-row">
                      <OrderCoverThumb
                        title={order.bookTitle}
                        coverImage={primaryCover}
                        accent={order.bookCoverAccent}
                      />
                      <div className="nb-order-book-meta">
                        <div className="nb-order-book-title-line">
                          <span className="nb-order-book-title">{order.bookTitle}</span>
                          {extraCount > 0 && (
                            <span className="nb-order-extra-tag nb-mono">
                              +{extraCount} judul
                            </span>
                          )}
                        </div>
                        <span className="nb-order-book-author">
                          {order.bookAuthor}
                        </span>
                        <span className="nb-order-book-cat">
                          {order.bookCategory}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="nb-orders-col-right nb-orders-cell-total">
                    <OrderPriceCell amount={order.totalAmount} />
                  </td>

                  <td className="nb-orders-cell-status">
                    <StatusPill order={order} />
                  </td>

                  <td className="nb-orders-col-right nb-orders-cell-actions">
                    <div className="nb-order-actions-group">
                      {isPendingPayable && (
                        <Link
                          to={`${ROUTES.CHECKOUT}?orderId=${encodeURIComponent(order.id)}`}
                          className="nb-pressable nb-order-action-btn nb-order-action-btn--primary"
                        >
                          <QrCode size={15} strokeWidth={2.25} aria-hidden="true" />
                          <span>Bayar</span>
                        </Link>
                      )}
                      <Link
                        to={ROUTES.ORDER_DETAIL(order.id)}
                        className="nb-pressable nb-order-action-btn"
                      >
                        <FileText size={15} strokeWidth={2.25} aria-hidden="true" />
                        <span>Lihat rincian</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Handphone (< 768px): Kartu struk bertumpuk sesuai design.md §2.4 & §5.6 */}
      <div className="nb-orders-mobile-list">
        {sortedOrders.map((order) => {
          const items = getOrderItems(order);
          const extraCount = items.length - 1;
          const primaryCover = items[0]?.coverImage;
          const isPendingPayable =
            order.paymentStatus === 'pending' && order.orderStatus === 'pending';

          return (
            <article key={order.id} className="nb-order-receipt-card">
              <div className="nb-order-receipt-head">
                <div className="nb-order-receipt-id-col">
                  <span className="nb-order-receipt-kicker">No. pesanan</span>
                  <span className="nb-mono nb-order-code">{order.orderNumber}</span>
                </div>
                <StatusPill order={order} />
              </div>

              <div className="nb-order-receipt-book">
                <OrderCoverThumb
                  title={order.bookTitle}
                  coverImage={primaryCover}
                  accent={order.bookCoverAccent}
                />
                <div className="nb-order-book-meta">
                  {order.isSimulation && (
                    <div style={{ marginBottom: '4px' }}>
                      <SimulationBadge />
                    </div>
                  )}
                  <h2 className="nb-order-book-title">{order.bookTitle}</h2>
                  {extraCount > 0 && (
                    <span className="nb-order-extra-tag nb-mono">
                      +{extraCount} judul lainnya
                    </span>
                  )}
                  <span className="nb-order-book-author">{order.bookAuthor}</span>
                  <span className="nb-order-receipt-date">
                    {order.bookCategory}, {formatDate(order.orderDate)}
                  </span>
                </div>
              </div>

              <div className="nb-order-receipt-foot">
                <div className="nb-order-receipt-total">
                  <span className="nb-order-receipt-kicker">Total</span>
                  <OrderPriceCell amount={order.totalAmount} />
                </div>

                <div className="nb-order-receipt-actions">
                  {isPendingPayable && (
                    <Link
                      to={`${ROUTES.CHECKOUT}?orderId=${encodeURIComponent(order.id)}`}
                      className="nb-pressable nb-order-action-btn nb-order-action-btn--primary"
                    >
                      <QrCode size={15} strokeWidth={2.25} aria-hidden="true" />
                      <span>Bayar</span>
                    </Link>
                  )}
                  <Link
                    to={ROUTES.ORDER_DETAIL(order.id)}
                    className="nb-pressable nb-order-action-btn"
                  >
                    <FileText size={15} strokeWidth={2.25} aria-hidden="true" />
                    <span>Lihat rincian</span>
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
