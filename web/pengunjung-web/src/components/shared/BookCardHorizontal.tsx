import { Link } from 'react-router-dom';
import { BookOpen, Check, ShoppingCart } from 'lucide-react';
import type { Book } from '../../types/book.types';
import { ROUTES } from '../../constants/routes';
import { CategoryBadge, SimulationBadge } from '../ui/Badge';
import { formatCurrency } from '../../utils/formatCurrency';
import { BookCover } from './BookCoverArtwork';

interface BookCardHorizontalProps {
  book: Book;
  isInCart?: boolean;
  onBuyAction: () => void;
  onCartAction: () => void;
}

export function BookCardHorizontal({
  book,
  isInCart = false,
  onBuyAction,
  onCartAction,
}: BookCardHorizontalProps) {
  return (
    <article className="nb-catalog-card-list ebook-card">
      {/* Baris Utama: Selalu Horizontal (Cover Kiri Kompak + Informasi Kanan) */}
      <div className="nb-list-card-body">
        <Link
          to={ROUTES.BOOK_DETAIL(book.id)}
          className="nb-card-list-cover"
          aria-label={`Lihat detail ${book.title}`}
        >
          <BookCover book={book} size="md" />
        </Link>

        <div className="nb-card-list-content">
          {/* Badges Row */}
          <div className="nb-list-card-badges">
            <CategoryBadge
              categoryId={book.categoryId}
              categoryName={book.categoryName}
              size="sm"
            />

            {book.rating && (
              <span className="nb-mono nb-list-card-rating">
                <span style={{ color: 'var(--nb-orange)' }}>★</span>
                <span>{book.rating.toFixed(1)}</span>
                {book.reviewCount ? (
                  <span style={{ color: 'var(--nb-text-muted)', fontWeight: 400 }}>
                    ({book.reviewCount})
                  </span>
                ) : null}
              </span>
            )}

            {book.isSimulation && (
              <span className="nb-list-card-sim-wrap">
                <SimulationBadge />
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="nb-list-card-title">
            <Link
              to={ROUTES.BOOK_DETAIL(book.id)}
              style={{ color: 'inherit', textDecoration: 'none' }}
              className="hover:underline"
            >
              {book.title}
            </Link>
          </h3>

          {/* Author */}
          <p className="nb-body-sm nb-list-card-author">
            Oleh {book.author}
            {book.publishedYear ? ` • ${book.publishedYear}` : ''}
          </p>

          {/* Description */}
          {book.description && (
            <p className="nb-body-sm nb-list-card-desc">
              {book.description}
            </p>
          )}

          {/* Harga Ringkas di Mobile (tampil tepat di bawah penulis/deskripsi) */}
          <div className="nb-list-card-price-inline">
            {book.originalPrice && book.originalPrice > book.price && (
              <span className="nb-mono nb-book-card-oldprice">
                {formatCurrency(book.originalPrice)}
              </span>
            )}
            <span className="nb-mono nb-book-card-price">
              {formatCurrency(book.price)}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Harga (Desktop/Tablet) + Baris Tombol Aksi */}
      <div className="nb-list-card-footer">
        <div className="nb-list-card-price-desktop">
          {book.originalPrice && book.originalPrice > book.price && (
            <span className="nb-mono nb-book-card-oldprice">
              {formatCurrency(book.originalPrice)}
            </span>
          )}
          <span className="nb-mono nb-book-card-price">
            {formatCurrency(book.price)}
          </span>
        </div>

        <div className="nb-list-card-actions">
          <Link
            to={ROUTES.BOOK_DETAIL(book.id)}
            className="nb-pressable nb-list-btn-detail"
          >
            <BookOpen size={15} strokeWidth={2.25} aria-hidden="true" />
            <span>Detail</span>
          </Link>

          <button
            type="button"
            onClick={onCartAction}
            className={`nb-pressable nb-list-btn-cart ${isInCart ? 'is-in-cart' : ''}`.trim()}
            aria-label={
              isInCart
                ? `Lihat ${book.title} di keranjang`
                : `Tambahkan ${book.title} ke keranjang`
            }
          >
            {isInCart ? (
              <>
                <Check size={15} strokeWidth={2.5} aria-hidden="true" />
                <span>Di Troli</span>
              </>
            ) : (
              <>
                <ShoppingCart size={15} strokeWidth={2.25} aria-hidden="true" />
                <span>+ Troli</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onBuyAction}
            className="nb-pressable nb-list-btn-buy"
          >
            <span>Beli</span>
            <span className="nb-book-card-buy-suffix"> Cepat</span>
          </button>
        </div>
      </div>
    </article>
  );
}
