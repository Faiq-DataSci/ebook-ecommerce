import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { CartItem } from '../../../types/cart.types';
import type { Order } from '../../../types/order.types';
import { ROUTES } from '../../../constants/routes';
import { bookService } from '../../../services/book.service';
import {
  orderContainsBook,
  orderService,
} from '../../../services/order.service';
import { useAuth } from '../../auth/hooks/useAuth';
import { useCart } from '../../cart/hooks/useCart';
import { Breadcrumb } from '../../../components/shared/Breadcrumb';
import { EmptyState } from '../../../components/shared/EmptyState';
import { Button } from '../../../components/ui/Button';
import { Spinner } from '../../../components/ui/Spinner';
import {
  CheckoutStepper,
  type CheckoutStepKey,
} from '../components/CheckoutStepper';
import { CheckoutReviewStep } from '../components/CheckoutReviewStep';
import { CheckoutPaymentStep } from '../components/CheckoutPaymentStep';
import { CheckoutResultStep } from '../components/CheckoutResultStep';

export function CheckoutPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { customer, apiHealth } = useAuth();
  const { selectedItems, removeItems, pushCartToast } = useCart();

  const bookIdParam = searchParams.get('bookId');
  const orderIdParam = searchParams.get('orderId');

  const [directBookItem, setDirectBookItem] = useState<CartItem | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [step, setStep] = useState<CheckoutStepKey>('review');
  const [initState, setInitState] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [initErrorMessage, setInitErrorMessage] = useState<string>('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadInitialData = useCallback(async () => {
    setInitState('loading');
    setInitErrorMessage('');
    setActionError(null);

    try {
      if (orderIdParam) {
        const existingOrder = await orderService.getOrderById(orderIdParam);
        if (!existingOrder) {
          setInitErrorMessage(
            'Pesanan yang ingin dilanjutkan pembayarannya tidak ditemukan pada akun Anda.',
          );
          setInitState('error');
          return;
        }
        setCurrentOrder(existingOrder);
        setStep(
          existingOrder.paymentStatus === 'pending' &&
            existingOrder.orderStatus === 'pending'
            ? 'payment'
            : 'completed',
        );
        setInitState('ready');
        return;
      }

      const [orders, directBook] = await Promise.all([
        orderService.getCustomerOrders(),
        bookIdParam ? bookService.getBookById(bookIdParam) : Promise.resolve(null),
      ]);

      setCustomerOrders(orders);

      if (bookIdParam) {
        if (!directBook) {
          setInitErrorMessage(
            'E-book yang dipilih untuk beli langsung tidak ditemukan di katalog aktif.',
          );
          setInitState('error');
          return;
        }
        setDirectBookItem({
          bookId: directBook.id,
          title: directBook.title,
          author: directBook.author,
          categoryId: directBook.categoryId,
          categoryName: directBook.categoryName,
          price: directBook.price,
          originalPrice: directBook.originalPrice,
          coverImage: directBook.coverImage,
          coverAccent: directBook.coverAccent,
          coverCode: directBook.coverCode,
          pageCount: directBook.pageCount,
          rating: directBook.rating,
          formats: directBook.formats,
          isSelected: true,
          addedAt: new Date().toISOString(),
          isSimulation: directBook.isSimulation,
        });
      } else {
        setDirectBookItem(null);
      }

      setCurrentOrder(null);
      setStep('review');
      setInitState('ready');
    } catch {
      setInitErrorMessage(
        'Terjadi kendala saat menyiapkan halaman checkout. Silakan muat ulang.',
      );
      setInitState('error');
    }
  }, [bookIdParam, orderIdParam]);

  useEffect(() => {
    let active = true;

    async function hydrateCheckout() {
      try {
        if (orderIdParam) {
          const existingOrder = await orderService.getOrderById(orderIdParam);
          if (!active) return;
          if (!existingOrder) {
            setInitErrorMessage(
              'Pesanan yang ingin dilanjutkan pembayarannya tidak ditemukan pada akun Anda.',
            );
            setInitState('error');
            return;
          }
          setCurrentOrder(existingOrder);
          setStep(
            existingOrder.paymentStatus === 'pending' &&
              existingOrder.orderStatus === 'pending'
              ? 'payment'
              : 'completed',
          );
          setInitState('ready');
          return;
        }

        const [orders, directBook] = await Promise.all([
          orderService.getCustomerOrders(),
          bookIdParam ? bookService.getBookById(bookIdParam) : Promise.resolve(null),
        ]);
        if (!active) return;

        setCustomerOrders(orders);

        if (bookIdParam) {
          if (!directBook) {
            setInitErrorMessage(
              'E-book yang dipilih untuk beli langsung tidak ditemukan di katalog aktif.',
            );
            setInitState('error');
            return;
          }
          setDirectBookItem({
            bookId: directBook.id,
            title: directBook.title,
            author: directBook.author,
            categoryId: directBook.categoryId,
            categoryName: directBook.categoryName,
            price: directBook.price,
            originalPrice: directBook.originalPrice,
            coverImage: directBook.coverImage,
            coverAccent: directBook.coverAccent,
            coverCode: directBook.coverCode,
            pageCount: directBook.pageCount,
            rating: directBook.rating,
            formats: directBook.formats,
            isSelected: true,
            addedAt: new Date().toISOString(),
            isSimulation: directBook.isSimulation,
          });
        } else {
          setDirectBookItem(null);
        }

        setCurrentOrder(null);
        setStep('review');
        setInitState('ready');
      } catch {
        if (!active) return;
        setInitErrorMessage(
          'Terjadi kendala saat menyiapkan halaman checkout. Silakan muat ulang.',
        );
        setInitState('error');
      }
    }

    hydrateCheckout();
    return () => {
      active = false;
    };
  }, [bookIdParam, orderIdParam]);

  // Auto-polling status pembayaran tiap 5 detik saat order live masih PENDING
  useEffect(() => {
    if (
      step !== 'payment' ||
      !currentOrder ||
      currentOrder.isSimulation ||
      currentOrder.paymentStatus !== 'pending'
    ) {
      return;
    }

    const orderId = currentOrder.id;
    let active = true;

    const timerId = window.setInterval(async () => {
      try {
        const latest = await orderService.getOrderById(orderId);
        if (!active || !latest) return;
        setCurrentOrder(latest);
        if (latest.paymentStatus !== 'pending' || latest.orderStatus !== 'pending') {
          setStep('completed');
        }
      } catch {
        // Biarkan polling mencoba lagi pada interval berikutnya
      }
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(timerId);
    };
  }, [step, currentOrder]);

  const checkoutItems = useMemo<CartItem[]>(() => {
    if (bookIdParam) {
      return directBookItem ? [directBookItem] : [];
    }
    return selectedItems;
  }, [bookIdParam, directBookItem, selectedItems]);

  const ownedBookIds = useMemo(() => {
    const owned = new Set<string>();
    for (const order of customerOrders) {
      if (order.paymentStatus === 'paid' && order.orderStatus === 'completed') {
        for (const item of checkoutItems) {
          if (orderContainsBook(order, item.bookId)) {
            owned.add(item.bookId);
          }
        }
      }
    }
    return owned;
  }, [customerOrders, checkoutItems]);

  const handleCreateOrder = async () => {
    if (isSubmitting || !customer) return;

    const payableItems = checkoutItems.filter(
      (item) => !ownedBookIds.has(item.bookId),
    );
    if (payableItems.length === 0) {
      setActionError('Tidak ada e-book baru yang dapat diproses untuk checkout.');
      return;
    }

    setIsSubmitting(true);
    setActionError(null);

    try {
      const ebookIds = payableItems.map((item) => item.bookId);
      const snapshot = payableItems.map((item) => ({
        id: item.bookId,
        title: item.title,
        author: item.author,
        categoryName: item.categoryName,
        price: item.price,
        coverAccent: item.coverAccent,
        coverCode: item.coverCode,
        coverImage: item.coverImage ?? '',
      }));

      const created = await orderService.createOrder(
        ebookIds,
        customer.id,
        snapshot,
      );

      // Bersihkan item yang berhasil dibuat pesanannya dari keranjang
      removeItems(ebookIds);

      setCurrentOrder(created);
      setStep(
        created.paymentStatus === 'pending' && created.orderStatus === 'pending'
          ? 'payment'
          : 'completed',
      );
      setSearchParams({ orderId: created.id }, { replace: true });
      pushCartToast(`Pesanan ${created.orderNumber} berhasil dibuat.`, 'green');
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat pesanan. Silakan coba beberapa saat lagi.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRefreshStatus = async () => {
    if (!currentOrder || isRefreshing) return;
    setIsRefreshing(true);
    setActionError(null);
    try {
      const updated = await orderService.getOrderById(currentOrder.id);
      if (updated) {
        setCurrentOrder(updated);
        if (updated.paymentStatus !== 'pending' || updated.orderStatus !== 'pending') {
          setStep('completed');
        } else {
          pushCartToast(
            'Status masih menunggu pembayaran. Selesaikan pembayaran QRIS lalu cek ulang.',
            'yellow',
          );
        }
      }
    } catch {
      setActionError('Gagal memeriksa status pembayaran terbaru.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!currentOrder || isCancelling) return;
    setIsCancelling(true);
    setActionError(null);
    try {
      const cancelled = await orderService.cancelOrder(currentOrder.id);
      setCurrentOrder(cancelled);
      setStep('completed');
      pushCartToast(`Pesanan ${cancelled.orderNumber} dibatalkan.`, 'pink');
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Gagal membatalkan pesanan.',
      );
    } finally {
      setIsCancelling(false);
    }
  };

  if (initState === 'loading') {
    return (
      <div className="nb-container nb-section">
        <Spinner label="Menyiapkan ringkasan checkout pesanan..." />
      </div>
    );
  }

  if (initState === 'error') {
    return (
      <div className="nb-container nb-section">
        <Breadcrumb
          items={[
            { label: 'Beranda', to: ROUTES.HOME },
            { label: 'Keranjang', to: ROUTES.CART },
            { label: 'Checkout' },
          ]}
        />
        <EmptyState
          tone="pink"
          title="Checkout Belum Dapat Diproses"
          description={initErrorMessage}
          customAction={
            <div className="nb-cluster">
              <Button variant="primary" onClick={loadInitialData}>
                Coba Muat Ulang
              </Button>
              <Button variant="secondary" onClick={() => navigate(ROUTES.CART)}>
                Buka Keranjang Belanja
              </Button>
              <Button variant="secondary" onClick={() => navigate(ROUTES.CATALOG)}>
                Kembali ke Katalog
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="nb-section" style={{ backgroundColor: 'var(--nb-paper)' }}>
      <div className="nb-container">
        <Breadcrumb
          items={[
            { label: 'Beranda', to: ROUTES.HOME },
            { label: 'Keranjang Belanja', to: ROUTES.CART },
            { label: 'Checkout Pesanan' },
          ]}
        />

        <div style={{ marginBottom: 'var(--nb-space-5)' }}>
          <h1 className="nb-h1">Checkout Pesanan E-Book</h1>
          <p className="nb-body" style={{ color: 'var(--nb-text-muted)', marginTop: '4px' }}>
            Tinjau daftar buku digital, buat pesanan resmi, lalu selesaikan
            pembayaran QRIS agar hak baca aktif di Pustaka Saya.
          </p>
        </div>

        <CheckoutStepper currentStep={step} />

        {step === 'review' && (
          <>
            {checkoutItems.length === 0 ? (
              <EmptyState
                tone="white"
                title="Belum Ada E-Book yang Dipilih untuk Checkout"
                description="Keranjang belanja Anda belum memiliki item terpilih. Pilih e-book di keranjang atau tambahkan buku dari katalog terlebih dahulu."
                customAction={
                  <div className="nb-cluster">
                    <Button
                      variant="primary"
                      onClick={() => navigate(ROUTES.CART)}
                    >
                      Buka Keranjang Belanja
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => navigate(ROUTES.CATALOG)}
                    >
                      Telusuri Katalog E-Book
                    </Button>
                  </div>
                }
              />
            ) : (
              customer && (
                <CheckoutReviewStep
                  customer={customer}
                  apiHealth={apiHealth}
                  items={checkoutItems}
                  ownedBookIds={ownedBookIds}
                  isDirectBuy={Boolean(bookIdParam)}
                  isSubmitting={isSubmitting}
                  submitError={actionError}
                  onCreateOrder={handleCreateOrder}
                  onBack={() =>
                    bookIdParam
                      ? navigate(ROUTES.BOOK_DETAIL(bookIdParam))
                      : navigate(ROUTES.CART)
                  }
                />
              )
            )}
          </>
        )}

        {step === 'payment' && currentOrder && (
          <CheckoutPaymentStep
            order={currentOrder}
            isRefreshing={isRefreshing}
            isCancelling={isCancelling}
            actionError={actionError}
            onRefreshStatus={handleRefreshStatus}
            onCancelOrder={handleCancelOrder}
          />
        )}

        {step === 'completed' && currentOrder && (
          <CheckoutResultStep order={currentOrder} />
        )}
      </div>
    </div>
  );
}
