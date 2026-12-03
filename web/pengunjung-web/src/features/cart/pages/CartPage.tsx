import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import type { Order } from '../../../types/order.types';
import { ROUTES } from '../../../constants/routes';
import { orderContainsBook, orderService } from '../../../services/order.service';
import { formatCurrency } from '../../../utils/formatCurrency';
import { useAuth } from '../../auth/hooks/useAuth';
import { Breadcrumb } from '../../../components/shared/Breadcrumb';
import { EmptyState } from '../../../components/shared/EmptyState';
import { Badge, SimulationBadge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Modal } from '../../../components/ui/Modal';
import { Spinner } from '../../../components/ui/Spinner';
import { useCart } from '../hooks/useCart';
import { CartItemRow } from '../components/CartItemRow';
import { CartSummaryPanel } from '../components/CartSummaryPanel';

export function CartPage() {
  const navigate = useNavigate();
  const { isAuthenticated, showSimulationUi } = useAuth();
  const {
    items,
    totalItemsCount,
    removeItem,
    removeItems,
    removeSelectedItems,
    toggleItemSelection,
    toggleSelectAll,
    clearCart,
    pushCartToast,
  } = useCart();

  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [ownershipState, setOwnershipState] = useState<
    'idle' | 'loading' | 'ready' | 'error'
  >(isAuthenticated ? 'loading' : 'ready');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const loadCustomerOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setCustomerOrders([]);
      setOwnershipState('ready');
      return;
    }
    setOwnershipState('loading');
    try {
      const orders = await orderService.getCustomerOrders();
      setCustomerOrders(orders);
      setOwnershipState('ready');
    } catch {
      setOwnershipState('error');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let active = true;
    orderService
      .getCustomerOrders()
      .then((orders) => {
        if (!active) return;
        setCustomerOrders(orders);
        setOwnershipState('ready');
      })
      .catch(() => {
        if (active) setOwnershipState('error');
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const effectiveOrders = useMemo(
    () => (isAuthenticated ? customerOrders : []),
    [isAuthenticated, customerOrders],
  );
  const effectiveOwnershipState = isAuthenticated ? ownershipState : 'ready';

  const ownedBookIds = useMemo(() => {
    const owned = new Set<string>();
    for (const order of effectiveOrders) {
      if (order.paymentStatus === 'paid' && order.orderStatus === 'completed') {
        for (const item of items) {
          if (orderContainsBook(order, item.bookId)) {
            owned.add(item.bookId);
          }
        }
      }
    }
    return owned;
  }, [effectiveOrders, items]);

  const pendingOrderByBookId = useMemo(() => {
    const map = new Map<string, string>();
    for (const order of effectiveOrders) {
      if (order.paymentStatus === 'pending' && order.orderStatus === 'pending') {
        for (const item of items) {
          if (!map.has(item.bookId) && orderContainsBook(order, item.bookId)) {
            map.set(item.bookId, order.id);
          }
        }
      }
    }
    return map;
  }, [effectiveOrders, items]);

  const payableItems = useMemo(
    () => items.filter((item) => !ownedBookIds.has(item.bookId)),
    [items, ownedBookIds],
  );

  const selectedPayableItems = useMemo(
    () => payableItems.filter((item) => item.isSelected),
    [payableItems],
  );

  const payableSubtotal = useMemo(
    () => selectedPayableItems.reduce((sum, item) => sum + item.price, 0),
    [selectedPayableItems],
  );

  const isAllPayableSelected =
    payableItems.length > 0 && payableItems.every((item) => item.isSelected);

  const hasSimulationItem =
    showSimulationUi || items.some((item) => item.isSimulation);

  const handleRemoveItem = (bookId: string) => {
    const target = items.find((item) => item.bookId === bookId);
    removeItem(bookId);
    if (target) {
      pushCartToast(`"${target.title}" dihapus dari keranjang.`, 'pink');
    }
  };

  const handleRemoveSelected = () => {
    const count = items.filter((item) => item.isSelected).length;
    if (count === 0) return;
    removeSelectedItems();
    pushCartToast(`${count} e-book terpilih dihapus dari keranjang.`, 'pink');
  };

  const handleRemoveOwned = () => {
    const ids = Array.from(ownedBookIds);
    if (ids.length === 0) return;
    removeItems(ids);
    pushCartToast(
      `${ids.length} e-book yang sudah dimiliki dibersihkan dari keranjang.`,
      'green',
    );
  };

  const handleConfirmClearCart = () => {
    clearCart();
    setConfirmClearOpen(false);
    pushCartToast('Seluruh isi keranjang belanja telah dikosongkan.', 'pink');
  };

  const handleProceedToCheckout = () => {
    if (selectedPayableItems.length === 0) return;
    navigate(ROUTES.CHECKOUT);
  };

  return (
    <div
      className={`nb-section ${items.length > 0 ? 'nb-cart-page-with-bar' : ''}`.trim()}
      style={{ backgroundColor: 'var(--nb-paper)' }}
    >
      <div className="nb-container">
        <Breadcrumb
          items={[
            { label: 'Beranda', to: ROUTES.HOME },
            { label: 'Keranjang Belanja' },
          ]}
        />

        {/* Header Halaman Keranjang + Ringkasan 3 Langkah Alur */}
        <Card
          tone="yellow"
          zone="B"
          padding="md"
          style={{ marginBottom: 'var(--nb-space-5)' }}
        >
          <div className="nb-stack-3">
            <div className="nb-cluster" style={{ gap: '8px' }}>
              {hasSimulationItem && <SimulationBadge />}
              <Badge
                tone="white"
                icon={<ShoppingCart size={14} strokeWidth={2.25} aria-hidden="true" />}
              >
                {totalItemsCount} E-Book di Keranjang
              </Badge>
            </div>
            <h1 className="nb-h1">Keranjang Belanja E-Book</h1>
            <p className="nb-body-sm" style={{ color: 'var(--nb-black)', maxWidth: '68ch' }}>
              Centang e-book yang ingin Anda beli, lalu lanjutkan ke Checkout
              untuk menampilkan kode QRIS pembayaran.
            </p>

            {/* Alur Ringkas 3 Langkah */}
            <ol className="nb-flow-strip" aria-label="Alur pembelian e-book">
              <li className="nb-flow-pill nb-flow-pill--active">
                <span className="nb-flow-num">1</span>
                <span>Pilih di Keranjang</span>
              </li>
              <li className="nb-flow-pill">
                <span className="nb-flow-num">2</span>
                <span>Checkout &amp; Scan QRIS</span>
              </li>
              <li className="nb-flow-pill">
                <span className="nb-flow-num">3</span>
                <span>Baca di Pustaka</span>
              </li>
            </ol>
          </div>
        </Card>

        {/* Banner Error Sinkronisasi Kepemilikan */}
        {effectiveOwnershipState === 'error' && (
          <Card
            tone="pink"
            zone="C"
            padding="md"
            style={{ marginBottom: 'var(--nb-space-5)' }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div>
                <h2 className="nb-h3">Gagal Memeriksa Status Kepemilikan E-Book</h2>
                <p className="nb-body-sm">
                  Sistem belum dapat mencocokkan isi keranjang dengan riwayat
                  pesanan akun Anda. Anda tetap dapat meninjau keranjang atau
                  memuat ulang pemeriksaan.
                </p>
              </div>
              <Button
                variant="secondary"
                onClick={loadCustomerOrders}
                leftIcon={<RefreshCw size={16} strokeWidth={2.25} aria-hidden="true" />}
              >
                Coba Muat Ulang
              </Button>
            </div>
          </Card>
        )}

        {/* Loading State */}
        {items.length > 0 && effectiveOwnershipState === 'loading' ? (
          <Spinner label="Memeriksa daftar kepemilikan e-book akun Anda..." />
        ) : items.length === 0 ? (
          <EmptyState
            tone="white"
            title="Keranjang Belanja Anda Masih Kosong"
            description="Belum ada e-book di keranjang Anda. Telusuri katalog lengkap atau lihat daftar rekomendasi e-book pilihan untuk menemukan judul pertama Anda."
            customAction={
              <div className="nb-cluster">
                <Button
                  variant="primary"
                  onClick={() => navigate(ROUTES.CATALOG)}
                >
                  Telusuri Katalog E-Book
                </Button>
                <Button
                  variant="secondary"
                  leftIcon={<Award size={17} strokeWidth={2.25} aria-hidden="true" />}
                  onClick={() => navigate(ROUTES.RECOMMENDATIONS)}
                >
                  Lihat Rekomendasi E-Book
                </Button>
              </div>
            }
          />
        ) : (
          <div className="nb-cart-layout">
            {/* Kolom Kiri: Toolbar Seleksi + Daftar Item */}
            <section
              aria-label="Daftar E-Book dalam Keranjang"
              className="nb-stack-4"
              style={{ minWidth: 0 }}
            >
              <Card tone="white" zone="C" padding="sm">
                <div className="nb-cart-toolbar">
                  <label className="nb-cart-select-all">
                    <input
                      type="checkbox"
                      checked={isAllPayableSelected}
                      disabled={payableItems.length === 0}
                      onChange={toggleSelectAll}
                      className="nb-checkbox-input"
                    />
                    <span className="nb-label">
                      Pilih Semua ({selectedPayableItems.length}/{payableItems.length})
                    </span>
                  </label>

                  <div className="nb-cluster" style={{ gap: '8px' }}>
                    <Button
                      variant="secondary"
                      disabled={selectedPayableItems.length === 0}
                      onClick={handleRemoveSelected}
                      leftIcon={<Trash2 size={15} strokeWidth={2.25} aria-hidden="true" />}
                    >
                      Hapus Terpilih
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => setConfirmClearOpen(true)}
                    >
                      Kosongkan
                    </Button>
                  </div>
                </div>
              </Card>

              <div className="nb-stack-3">
                {items.map((item) => (
                  <CartItemRow
                    key={item.bookId}
                    item={item}
                    isOwned={ownedBookIds.has(item.bookId)}
                    pendingOrderId={pendingOrderByBookId.get(item.bookId) ?? null}
                    onToggleSelect={toggleItemSelection}
                    onRemove={handleRemoveItem}
                  />
                ))}
              </div>
            </section>

            {/* Kolom Kanan: Ringkasan Belanja Sticky */}
            <aside aria-label="Ringkasan Pembayaran Keranjang" className="nb-cart-summary-col">
              <CartSummaryPanel
                totalItemsCount={totalItemsCount}
                selectedPayableCount={selectedPayableItems.length}
                subtotalAmount={payableSubtotal}
                ownedInCartCount={ownedBookIds.size}
                isSimulation={hasSimulationItem}
                onProceedToCheckout={handleProceedToCheckout}
                onRemoveOwnedItems={handleRemoveOwned}
              />
            </aside>
          </div>
        )}
      </div>

      {/* Sticky Quick Checkout Bar untuk HP & Tablet (< 980px) */}
      {items.length > 0 && effectiveOwnershipState !== 'loading' && (
        <div
          className="nb-cart-mobile-bar"
          role="region"
          aria-label="Ringkasan cepat checkout keranjang"
        >
          <div className="nb-cart-mobile-bar-meta">
            <span className="nb-mono" style={{ fontSize: '0.6875rem', color: 'var(--nb-text-muted)' }}>
              Terpilih: {selectedPayableItems.length} E-Book
            </span>
            <span className="nb-mono" style={{ fontSize: '1rem', fontWeight: 800 }}>
              {formatCurrency(payableSubtotal)}
            </span>
          </div>
          <Button
            variant="primary"
            disabled={selectedPayableItems.length === 0}
            onClick={handleProceedToCheckout}
            leftIcon={<ShoppingBag size={16} strokeWidth={2.25} aria-hidden="true" />}
            rightIcon={<ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />}
          >
            Checkout ({selectedPayableItems.length})
          </Button>
        </div>
      )}

      {/* Modal Konfirmasi Kosongkan Keranjang */}
      <Modal
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Kosongkan Keranjang Belanja?"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setConfirmClearOpen(false)}
            >
              Batal
            </Button>
            <Button variant="destructive" onClick={handleConfirmClearCart}>
              Ya, Kosongkan Semua ({totalItemsCount})
            </Button>
          </>
        }
      >
        <p className="nb-body">
          Seluruh {totalItemsCount} judul e-book di keranjang belanja Anda akan
          dihapus. Anda dapat menambahkannya kembali dari Katalog kapan saja.
        </p>
      </Modal>
    </div>
  );
}
