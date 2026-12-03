import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FileText } from 'lucide-react';
import type { PurchasedBookAccess } from '../../../types/order.types';
import { ROUTES } from '../../../constants/routes';
import { formatDate } from '../../../utils/formatDate';
import { BookCoverArtwork } from '../../../components/shared/BookCard';
import {
  PaymentStatusBadge,
  SimulationBadge,
} from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';

interface PurchasedBookCardProps {
  item: PurchasedBookAccess;
  onOpenReader: (item: PurchasedBookAccess) => void;
}

export function PurchasedBookCard({
  item,
  onOpenReader,
}: PurchasedBookCardProps) {
  const [coverFailed, setCoverFailed] = useState(false);

  const isAuthorized =
    item.paymentStatus === 'paid' && item.accessStatus === 'granted';

  const trimmedCover = item.coverImage?.trim() ?? '';
  const hasRealCover = Boolean(
    trimmedCover &&
      (trimmedCover.startsWith('http://') ||
        trimmedCover.startsWith('https://') ||
        trimmedCover.startsWith('/') ||
        trimmedCover.startsWith('data:')) &&
      !coverFailed,
  );

  return (
    <article className="ebook-card nb-purchased-card">
      <div className="nb-purchased-content">
        {item.isSimulation && (
          <div className="nb-purchased-top-badges">
            <SimulationBadge />
          </div>
        )}

        <div className="nb-purchased-lead">
          <div className="nb-purchased-cover">
            {hasRealCover ? (
              <div className="nb-cover-photo">
                <img
                  src={trimmedCover}
                  alt={`Sampul e-book ${item.title}`}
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
                title={item.title}
                author={item.author}
                categoryName={item.categoryName}
                coverCode={item.coverCode}
                accent={item.coverAccent}
              />
            )}
          </div>

          <div className="nb-purchased-info">
            <h3 className="nb-h3 nb-purchased-title">{item.title}</h3>
            <p className="nb-body-sm nb-purchased-author">
              Penulis: {item.author}
            </p>
            <div className="nb-purchased-payment-mobile">
              <PaymentStatusBadge status={item.paymentStatus} />
            </div>
          </div>
        </div>

        <dl className="nb-purchased-meta">
          <div className="nb-purchased-meta-row">
            <dt className="nb-label nb-purchased-meta-label">Tanggal Beli</dt>
            <dd className="nb-mono nb-purchased-meta-value">
              {formatDate(item.purchaseDate)}
            </dd>
          </div>

          <div className="nb-purchased-meta-row">
            <dt className="nb-label nb-purchased-meta-label">No. Pesanan</dt>
            <dd className="nb-mono nb-purchased-meta-value">
              {item.orderNumber}
            </dd>
          </div>
        </dl>

        <div className="nb-purchased-payment-desktop">
          <PaymentStatusBadge status={item.paymentStatus} />
        </div>
      </div>

      <div className="nb-purchased-actions">
        <Button
          variant="primary"
          fullWidth
          disabled={!isAuthorized}
          onClick={() => onOpenReader(item)}
          className="nb-purchased-read-btn"
          leftIcon={<BookOpen size={18} strokeWidth={2.25} aria-hidden="true" />}
        >
          {isAuthorized
            ? 'Baca E-Book (Akses Terverifikasi)'
            : 'Akses Terkunci'}
        </Button>

        <Link
          to={ROUTES.ORDER_DETAIL(item.orderId)}
          className="nb-pressable nb-purchased-receipt-link"
        >
          <FileText size={16} strokeWidth={2.25} aria-hidden="true" />
          <span>Lihat Bukti Transaksi</span>
        </Link>
      </div>
    </article>
  );
}
