import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Book, BookReviewSummary } from '../../../types/book.types';
import type { Order } from '../../../types/order.types';
import { ROUTES } from '../../../constants/routes';
import { bookService } from '../../../services/book.service';
import { orderContainsBook, orderService } from '../../../services/order.service';
import { useAuth } from '../../auth/hooks/useAuth';
import { useCart } from '../../cart/hooks/useCart';
import { Breadcrumb } from '../../../components/shared/Breadcrumb';
import { BookCard } from '../../../components/shared/BookCard';
import { EmptyState } from '../../../components/shared/EmptyState';
import { SimulationBadge } from '../../../components/ui/Badge';
import { Spinner } from '../../../components/ui/Spinner';
import { BookInformation } from '../components/BookInformation';
import { BookReviewsSection } from '../components/BookReviewsSection';
import { PurchasePanel } from '../components/PurchasePanel';

export function BookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { customer, isAuthenticated } = useAuth();
  const {
    addToCart,
    removeItem,
    isInCart,
    totalItemsCount,
    selectedCount,
    subtotalPrice,
    pushCartToast,
  } = useCart();

  const [book, setBook] = useState<Book | null>(null);
  const [relatedBooks, setRelatedBooks] = useState<Book[]>([]);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState<
    'loading' | 'ready' | 'not_found' | 'error'
  >('loading');

  useEffect(() => {
    let active = true;

    async function fetchBookDetails() {
      if (!id) {
        if (active) setStatus('not_found');
        return;
      }

      try {
        const [foundBook, orders] = await Promise.all([
          bookService.getBookById(id),
          isAuthenticated
            ? orderService.getCustomerOrders()
            : Promise.resolve<Order[]>([]),
        ]);

        if (!active) return;
        if (!foundBook) {
          setStatus('not_found');
          return;
        }

        const related = await bookService.getRelatedBooks(foundBook, 3);
        if (!active) return;

        setBook(foundBook);
        setRelatedBooks(related);
        setCustomerOrders(orders);
        setStatus('ready');
      } catch {
        if (active) setStatus('error');
      }
    }

    fetchBookDetails();

    return () => {
      active = false;
    };
  }, [id, isAuthenticated]);

  const handleBuyNow = () => {
    if (!book) return;
    const checkoutUrl = `${ROUTES.CHECKOUT}?bookId=${encodeURIComponent(book.id)}`;
    if (!isAuthenticated || !customer) {
      pushCartToast(
        'Masuk ke akun pelanggan terlebih dahulu untuk membeli e-book ini.',
        'yellow',
      );
      navigate(
        `${ROUTES.LOGIN}?redirect=${encodeURIComponent(checkoutUrl)}`,
      );
      return;
    }

    navigate(checkoutUrl);
  };

  const handleAddToCart = () => {
    if (!book) return;
    if (!isAuthenticated || !customer) {
      const returnPath = ROUTES.BOOK_DETAIL(book.id);
      pushCartToast(
        'Masuk ke akun pelanggan terlebih dahulu untuk menambahkan e-book ke Keranjang.',
        'yellow',
      );
      navigate(`${ROUTES.LOGIN}?redirect=${encodeURIComponent(returnPath)}`);
      return;
    }
    addToCart(book);
  };

  const handleRemoveFromCart = () => {
    if (!book) return;
    removeItem(book.id);
    pushCartToast(`"${book.title}" dihapus dari keranjang.`, 'pink');
  };

  const handleReviewSummaryChange = (summary: BookReviewSummary) => {
    setBook((prev) =>
      prev
        ? {
            ...prev,
            rating: summary.totalReviews > 0 ? summary.averageRating : undefined,
            reviewCount: summary.totalReviews,
          }
        : prev,
    );
  };

  if (status === 'loading') {
    return (
      <div className="nb-container nb-section">
        <Spinner label="Memuat informasi detail e-book..." />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="nb-container nb-section">
        <EmptyState
          tone="pink"
          title="Gagal Memuat Detail E-Book"
          description="Terjadi gangguan saat mengambil rincian e-book. Silakan kembali ke katalog atau coba lagi."
          actionLabel="Kembali ke Katalog"
          onAction={() => navigate(ROUTES.CATALOG)}
        />
      </div>
    );
  }

  if (status === 'not_found' || !book) {
    return (
      <div className="nb-container nb-section">
        <Breadcrumb
          items={[
            { label: 'Beranda', to: ROUTES.HOME },
            { label: 'Katalog', to: ROUTES.CATALOG },
            { label: 'E-Book Tidak Ditemukan' },
          ]}
        />
        <EmptyState
          title="E-Book Tidak Ditemukan di Katalog"
          description="ID produk yang Anda cari tidak tersedia pada koleksi aktif saat ini."
          actionLabel="Buka Katalog E-Book"
          onAction={() => navigate(ROUTES.CATALOG)}
        />
      </div>
    );
  }

  const paidOrder = isAuthenticated
    ? customerOrders.find(
        (ord) =>
          orderContainsBook(ord, book.id) &&
          ord.paymentStatus === 'paid' &&
          ord.orderStatus === 'completed',
      )
    : undefined;

  const pendingOrder = isAuthenticated
    ? customerOrders.find(
        (ord) =>
          orderContainsBook(ord, book.id) &&
          ord.paymentStatus === 'pending' &&
          ord.orderStatus === 'pending',
      )
    : undefined;

  return (
    <div className="nb-section" style={{ backgroundColor: 'var(--nb-paper)' }}>
      <div className="nb-container">
        <Breadcrumb
          items={[
            { label: 'Beranda', to: ROUTES.HOME },
            { label: 'Katalog', to: ROUTES.CATALOG },
            { label: book.title },
          ]}
        />

        <div className="nb-detail-layout">
          <div className="nb-detail-main-col">
            <BookInformation book={book} />
          </div>

          <aside className="nb-detail-purchase-col" aria-label="Panel Pembelian dan Keranjang">
            <PurchasePanel
              book={book}
              isAuthenticated={isAuthenticated}
              isAlreadyPurchasedAndVerified={Boolean(paidOrder)}
              existingPendingOrderId={pendingOrder?.id ?? null}
              isInCart={isAuthenticated && isInCart(book.id)}
              cartTotalCount={totalItemsCount}
              cartSelectedCount={selectedCount}
              cartSubtotal={subtotalPrice}
              onAddToCart={handleAddToCart}
              onRemoveFromCart={handleRemoveFromCart}
              onBuyNow={handleBuyNow}
            />
          </aside>
        </div>

        {/* Seksi Ulasan Produk & Penilaian Pembaca */}
        <BookReviewsSection
          book={book}
          isVerifiedOwner={Boolean(paidOrder)}
          onSummaryChange={handleReviewSummaryChange}
        />

        {relatedBooks.length > 0 && (
          <section
            style={{
              marginTop: 'var(--nb-space-12)',
              paddingTop: 'var(--nb-space-8)',
              borderTop: 'var(--nb-border)',
            }}
          >
            <div style={{ marginBottom: 'var(--nb-space-6)' }}>
              {relatedBooks.some((item) => item.isSimulation) && (
                <div style={{ marginBottom: '8px' }}>
                  <SimulationBadge />
                </div>
              )}
              <h2 className="nb-h2">
                E-Book Terkait dalam Kategori {book.categoryName}
              </h2>
            </div>

            <div className="nb-grid-cards">
              {relatedBooks.map((item) => (
                <BookCard key={item.id} book={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
