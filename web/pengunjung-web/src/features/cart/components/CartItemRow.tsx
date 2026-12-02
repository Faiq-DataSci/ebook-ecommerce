import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckSquare,
  Clock,
  Trash2,
} from 'lucide-react';
import type { CartItem } from '../../../types/cart.types';
import { ROUTES } from '../../../constants/routes';
import { formatCurrency } from '../../../utils/formatCurrency';
import { Badge, CategoryBadge, SimulationBadge } from '../../../components/ui/Badge';
import { BookCoverArtwork } from '../../../components/shared/BookCoverArtwork';

interface CartItemRowProps {
  item: CartItem;
  isOwned: boolean;
  pendingOrderId: string | null;
  onToggleSelect: (bookId: string) => void;
  onRemove: (bookId: string) => void;
}

export function CartItemRow({
  item,
  isOwned,
  pendingOrderId,
  onToggleSelect,
  onRemove,
}: CartItemRowProps) {
  const [imgError, setImgError] = useState(false);

  const hasCoverImage = Boolean(
    item.coverImage &&
      (item.coverImage.startsWith('http') || item.coverImage.startsWith('/')) &&
      !item.coverImage.includes('placeholders') &&
      !imgError,
  );

  return (
    <article
      className={`nb-cart-item ${item.isSelected && !isOwned ? 'nb-cart-item--selected' : ''}`.trim()}
      style={{
        backgroundColor: isOwned
          ? 'var(--nb-paper)'
          : item.isSelected
            ? 'var(--nb-white)'
            : 'var(--nb-paper)',
        border: item.isSelected && !isOwned
          ? 'var(--nb-border)'
          : 'var(--nb-border-thin)',
        boxShadow: item.isSelected && !isOwned
          ? 'var(--nb-shadow)'
          : 'var(--nb-shadow-sm)',
      }}
    >
      <div className="nb-cart-item-main">
        <div className="nb-cart-item-lead">
          {/* Checkbox seleksi (target sentuh >= 44x44px) */}
          <label
            className="nb-cart-checkbox-wrap"
            aria-label={`Pilih e-book ${item.title}`}
          >
            <input
              type="checkbox"
              checked={item.isSelected && !isOwned}
              disabled={isOwned}
              onChange={() => onToggleSelect(item.bookId)}
              className="nb-checkbox-input"
            />
          </label>

          {/* Thumbnail Cover */}
          <Link
            to={ROUTES.BOOK_DETAIL(item.bookId)}
            className="nb-cart-item-cover"
            aria-label={`Lihat detail ${item.title}`}
          >
            {hasCoverImage ? (
              <img
                src={item.coverImage}
                alt={`Sampul ${item.title}`}
                onError={() => setImgError(true)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
            ) : (
              <BookCoverArtwork
                title={item.title}
                author={item.author}
                coverCode={item.coverCode}
                accent={item.coverAccent}
              />
            )}
          </Link>
        </div>

        {/* Info E-Book */}
        <div className="nb-cart-item-info">
          <div className="nb-cluster" style={{ gap: '6px', marginBottom: '6px' }}>
            <CategoryBadge
              categoryId={item.categoryId}
              categoryName={item.categoryName}
              size="sm"
            />
            <span
              className="nb-mono"
              style={{
                fontSize: '0.625rem',
                padding: '2px 6px',
                backgroundColor: 'var(--nb-paper)',
                border: '1.5px solid var(--nb-black)',
              }}
            >
              1 LISENSI
            </span>
            {item.isSimulation && <SimulationBadge />}
          </div>

          <h2
            className="nb-h3"
            style={{
              fontSize: '1rem',
              lineHeight: 1.25,
              marginBottom: '4px',
            }}
          >
            <Link
              to={ROUTES.BOOK_DETAIL(item.bookId)}
              style={{ textDecoration: 'none', color: 'var(--nb-black)' }}
            >
              {item.title}
            </Link>
          </h2>

          <p
            className="nb-body-sm"
            style={{
              color: 'var(--nb-text-muted)',
              marginBottom: '8px',
              fontSize: '0.8125rem',
            }}
          >
            Penulis: <strong>{item.author}</strong>
            {item.pageCount ? ` | ${item.pageCount} hal.` : ''}
          </p>

          {/* Status Kepemilikan / Pesanan Pending */}
          {isOwned && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 10px',
                backgroundColor: 'var(--nb-green)',
                border: 'var(--nb-border-thin)',
                marginBottom: '8px',
              }}
            >
              <Badge
                tone="white"
                icon={<CheckSquare size={14} strokeWidth={2.25} aria-hidden="true" />}
              >
                Sudah Dimiliki
              </Badge>
              <span className="nb-body-sm" style={{ fontWeight: 600 }}>
                E-book sudah aktif di akun Anda.
              </span>
              <Link
                to={ROUTES.LIBRARY}
                className="nb-label"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  textDecoration: 'underline',
                  minHeight: '32px',
                }}
              >
                <BookOpen size={15} strokeWidth={2.25} aria-hidden="true" />
                <span>Buka Pustaka</span>
              </Link>
            </div>
          )}

          {!isOwned && pendingOrderId && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 10px',
                backgroundColor: 'var(--nb-orange)',
                border: 'var(--nb-border-thin)',
                marginBottom: '8px',
              }}
            >
              <Badge
                tone="white"
                icon={<Clock size={14} strokeWidth={2.25} aria-hidden="true" />}
              >
                Pesanan Pending
              </Badge>
              <Link
                to={`${ROUTES.CHECKOUT}?orderId=${encodeURIComponent(pendingOrderId)}`}
                className="nb-label"
                style={{
                  textDecoration: 'underline',
                  minHeight: '32px',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                Lanjutkan Bayar QRIS
              </Link>
            </div>
          )}

          {/* Harga & Tombol Hapus */}
          <div className="nb-cart-item-footer">
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
              {item.originalPrice && item.originalPrice > item.price && (
                <span
                  className="nb-mono"
                  style={{
                    fontSize: '0.75rem',
                    textDecoration: 'line-through',
                    color: 'var(--nb-text-muted)',
                  }}
                >
                  {formatCurrency(item.originalPrice)}
                </span>
              )}
              <span
                className="nb-mono"
                style={{
                  display: 'inline-block',
                  backgroundColor: isOwned ? 'var(--nb-muted)' : 'var(--nb-yellow)',
                  border: 'var(--nb-border-thin)',
                  boxShadow: '2px 2px 0 0 var(--nb-black)',
                  padding: '2px 9px',
                  fontSize: '0.9375rem',
                  fontWeight: 700,
                  color: 'var(--nb-black)',
                }}
              >
                {formatCurrency(item.price)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onRemove(item.bookId)}
              className="nb-pressable"
              aria-label={`Hapus ${item.title} dari keranjang`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                minHeight: '44px',
                minWidth: '44px',
                paddingInline: '12px',
                backgroundColor: 'var(--nb-white)',
                color: 'var(--nb-black)',
                border: 'var(--nb-border-thin)',
                boxShadow: 'var(--nb-shadow-sm)',
                fontFamily: 'var(--nb-font-heading)',
                fontWeight: 700,
                fontSize: '0.8125rem',
                cursor: 'pointer',
              }}
            >
              <Trash2 size={15} strokeWidth={2.25} aria-hidden="true" />
              <span>Hapus</span>
            </button>
          </div>
        </div>
      </div>

      {!isOwned && !item.isSelected && (
        <div
          style={{
            marginTop: '10px',
            paddingTop: '8px',
            borderTop: '1.5px dashed var(--nb-black)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: 'var(--nb-text-muted)',
          }}
        >
          <AlertTriangle size={14} strokeWidth={2.25} aria-hidden="true" />
          <span className="nb-body-sm">
            Belum dicentang dan tidak ikut dalam checkout saat ini.
          </span>
        </div>
      )}
    </article>
  );
}
