import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, ShoppingCart } from 'lucide-react';
import type { Book } from '../../types/book.types';
import { ROUTES } from '../../constants/routes';
import { CategoryBadge, SimulationBadge } from '../ui/Badge';
import { formatCurrency } from '../../utils/formatCurrency';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { useCart } from '../../features/cart/hooks/useCart';
import { BookCover, BookCoverArtwork } from './BookCoverArtwork';
import { BookCardHorizontal } from './BookCardHorizontal';

// Re-export subcomponent for backward-compatibility
export { BookCoverArtwork };

export interface BookCardProps {
  book: Book;
  rank?: number;
  viewMode?: 'grid' | 'list';
  onBuyClick?: (book: Book) => void;
  onAddToCart?: (book: Book) => void;
}

export function BookCard({
  book,
  rank,
  viewMode = 'grid',
  onBuyClick,
  onAddToCart,
}: BookCardProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { addToCart, isInCart, pushCartToast } = useCart();

  const alreadyInCart = isAuthenticated && isInCart(book.id);

  const handleBuyAction = () => {
    if (onBuyClick) {
      onBuyClick(book);
      return;
    }
    const checkoutUrl = `${ROUTES.CHECKOUT}?bookId=${encodeURIComponent(book.id)}`;
    if (!isAuthenticated) {
      pushCartToast(
        'Masuk ke akun pelanggan untuk membeli e-book dan melanjutkan checkout.',
        'yellow',
      );
      navigate(
        `${ROUTES.LOGIN}?redirect=${encodeURIComponent(checkoutUrl)}`,
      );
    } else {
      navigate(checkoutUrl);
    }
  };

  const handleCartAction = () => {
    if (!isAuthenticated) {
      const returnPath = `${location.pathname}${location.search}` || ROUTES.BOOK_DETAIL(book.id);
      pushCartToast(
        'Masuk ke akun pelanggan terlebih dahulu untuk menambahkan e-book ke Keranjang.',
        'yellow',
      );
      navigate(`${ROUTES.LOGIN}?redirect=${encodeURIComponent(returnPath)}`);
      return;
    }
    if (alreadyInCart) {
      navigate(ROUTES.CART);
      return;
    }
    if (onAddToCart) {
      onAddToCart(book);
      return;
    }
    addToCart(book);
  };

  // List View Mode
  if (viewMode === 'list') {
    return (
      <BookCardHorizontal
        book={book}
        isInCart={alreadyInCart}
        onBuyAction={handleBuyAction}
        onCartAction={handleCartAction}
      />
    );
  }

  const rankBadgeClass =
    rank === 1
      ? 'nb-mono nb-book-card-rank nb-book-card-rank--gold'
      : rank === 2
        ? 'nb-mono nb-book-card-rank nb-book-card-rank--blue'
        : rank === 3
          ? 'nb-mono nb-book-card-rank nb-book-card-rank--orange'
          : 'nb-mono nb-book-card-rank';

  // Grid View Mode (Kompak 2 Kolom di Handphone, 2-3 Kolom di Tablet/Desktop)
  return (
    <article className="nb-catalog-card ebook-card">
      {/* 1. Top Badges Row: Rank + Rating + Simulation */}
      <div className="nb-book-card-top">
        {typeof rank === 'number' && rank > 0 && (
          <div className={rankBadgeClass} aria-label={`Rekomendasi peringkat ${rank}`}>
            <span>TOP #{rank}</span>
          </div>
        )}
        {book.rating && (
          <div className="nb-mono nb-book-card-rating">
            <span style={{ color: 'var(--nb-orange)' }}>★</span>
            <span>{book.rating.toFixed(1)}</span>
          </div>
        )}
        {book.isSimulation && (
          <span className="nb-book-card-sim-wrap">
            <SimulationBadge />
          </span>
        )}
      </div>

      {/* 2. Cover Visual */}
      <div className="nb-card-cover-wrapper">
        <Link
          to={ROUTES.BOOK_DETAIL(book.id)}
          tabIndex={-1}
          style={{ display: 'block', textDecoration: 'none' }}
        >
          <BookCover book={book} size="md" />
        </Link>
      </div>

      {/* 3. Meta & Judul */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div className="nb-book-card-meta-row">
          <CategoryBadge
            categoryId={book.categoryId}
            categoryName={book.categoryName}
            size="sm"
          />

          <span className="nb-mono nb-book-card-edition">
            {book.publishedYear ? `EDISI ${book.publishedYear}` : 'DIGITAL'}
          </span>
        </div>

        {/* Title */}
        <h3 className="nb-book-card-title">
          <Link
            to={ROUTES.BOOK_DETAIL(book.id)}
            style={{ color: 'inherit', textDecoration: 'none' }}
            className="hover:underline"
          >
            {book.title}
          </Link>
        </h3>

        {/* Author */}
        <p className="nb-body-sm nb-book-card-author">
          Oleh {book.author}
        </p>
      </div>

      {/* 4. Price & Actions */}
      <div className="nb-book-card-bottom">
        <div className="nb-book-card-price-row">
          {book.originalPrice && book.originalPrice > book.price && (
            <span className="nb-mono nb-book-card-oldprice">
              {formatCurrency(book.originalPrice)}
            </span>
          )}
          <span className="nb-mono nb-book-card-price">
            {formatCurrency(book.price)}
          </span>
        </div>

        {/* 2 Buttons: + Troli & Beli Cepat */}
        <div className="nb-book-card-actions">
          <button
            type="button"
            onClick={handleCartAction}
            className={`nb-pressable nb-book-card-cart-btn ${alreadyInCart ? 'is-in-cart' : ''}`.trim()}
            aria-label={
              alreadyInCart
                ? `Lihat ${book.title} di keranjang`
                : `Tambahkan ${book.title} ke keranjang`
            }
            title={alreadyInCart ? 'Sudah di Keranjang' : 'Tambah ke Keranjang'}
          >
            {alreadyInCart ? (
              <>
                <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                <span className="nb-book-card-cart-text">Di Troli</span>
              </>
            ) : (
              <>
                <ShoppingCart size={16} strokeWidth={2.5} aria-hidden="true" />
                <span className="nb-book-card-cart-text">+ Troli</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleBuyAction}
            className="nb-pressable nb-book-card-buy-btn"
          >
            <span>Beli</span>
            <span className="nb-book-card-buy-suffix"> Cepat</span>
          </button>
        </div>
      </div>
    </article>
  );
}
