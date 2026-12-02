import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Lock,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import type { Book } from '../../../types/book.types';
import { ROUTES } from '../../../constants/routes';
import { formatCurrency } from '../../../utils/formatCurrency';
import { PriceDisplay } from '../../../components/shared/PriceDisplay';
import { Badge, SimulationBadge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';

interface PurchasePanelProps {
  book: Book;
  isAuthenticated: boolean;
  isAlreadyPurchasedAndVerified: boolean;
  existingPendingOrderId: string | null;
  isInCart: boolean;
  cartTotalCount: number;
  cartSelectedCount: number;
  cartSubtotal: number;
  onAddToCart: () => void;
  onRemoveFromCart: () => void;
  onBuyNow: () => void;
}

export function PurchasePanel({
  book,
  isAuthenticated,
  isAlreadyPurchasedAndVerified,
  existingPendingOrderId,
  isInCart,
  cartTotalCount,
  cartSelectedCount,
  cartSubtotal,
  onAddToCart,
  onRemoveFromCart,
  onBuyNow,
}: PurchasePanelProps) {
  return (
    <Card tone="white" zone="B" padding="lg">
      <div className="nb-stack-4">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <span className="nb-label">Pembelian &amp; Keranjang</span>
          {book.isSimulation && <SimulationBadge />}
        </div>

        {/* Harga Lisensi */}
        <div
          style={{
            backgroundColor: 'var(--nb-paper)',
            border: 'var(--nb-border-thin)',
            padding: 'var(--nb-space-3) var(--nb-space-4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div>
            <span className="nb-label" style={{ display: 'block' }}>
              Harga Lisensi Digital
            </span>
            <span
              className="nb-mono"
              style={{ fontSize: '0.6875rem', color: 'var(--nb-text-muted)' }}
            >
              1 Lisensi Permanen / Akun
            </span>
          </div>
          <PriceDisplay amount={book.price} size="lg" />
        </div>

        {/* Info Login Wajib bagi Pengunjung Tamu */}
        {!isAuthenticated && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              backgroundColor: 'var(--nb-yellow)',
              border: 'var(--nb-border-thin)',
              padding: 'var(--nb-space-3)',
            }}
          >
            <Lock
              size={18}
              strokeWidth={2.25}
              aria-hidden="true"
              style={{ flexShrink: 0, marginTop: '2px' }}
            />
            <p className="nb-body-sm" style={{ fontWeight: 600 }}>
              Fitur Keranjang dan Checkout memerlukan akun pelanggan. Klik tombol
              di bawah untuk masuk akun terlebih dahulu.
            </p>
          </div>
        )}

        {/* Aksi Utama Berdasarkan Status Kepemilikan */}
        {isAlreadyPurchasedAndVerified ? (
          <Link
            to={ROUTES.LIBRARY}
            className="nb-pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              minHeight: '48px',
              paddingInline: 'var(--nb-space-4)',
              backgroundColor: 'var(--nb-green)',
              fontFamily: 'var(--nb-font-heading)',
              fontWeight: 700,
              textAlign: 'center',
            }}
          >
            <BookOpen size={19} strokeWidth={2.25} aria-hidden="true" />
            <span>Buka di Pustaka Saya (Sudah Dimiliki)</span>
          </Link>
        ) : existingPendingOrderId ? (
          <Link
            to={`${ROUTES.CHECKOUT}?orderId=${encodeURIComponent(existingPendingOrderId)}`}
            className="nb-pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              minHeight: '48px',
              paddingInline: 'var(--nb-space-4)',
              backgroundColor: 'var(--nb-orange)',
              fontFamily: 'var(--nb-font-heading)',
              fontWeight: 700,
              textAlign: 'center',
            }}
          >
            <Clock size={18} strokeWidth={2.25} aria-hidden="true" />
            <span>Lanjutkan Bayar QRIS Pesanan Pending</span>
          </Link>
        ) : (
          <div className="nb-stack-3">
            {/* Aksi Keranjang Belanja */}
            {isInCart ? (
              <div
                style={{
                  backgroundColor: 'var(--nb-green)',
                  border: 'var(--nb-border-thin)',
                  boxShadow: 'var(--nb-shadow-sm)',
                  padding: 'var(--nb-space-3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <span
                    className="nb-label"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Check size={17} strokeWidth={3} aria-hidden="true" />
                    Sudah di Keranjang Anda
                  </span>
                  <button
                    type="button"
                    onClick={onRemoveFromCart}
                    aria-label={`Hapus ${book.title} dari keranjang`}
                    className="nb-pressable"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      minHeight: '44px',
                      minWidth: '44px',
                      paddingInline: '12px',
                      backgroundColor: 'var(--nb-white)',
                      border: 'var(--nb-border-thin)',
                      boxShadow: '2px 2px 0 0 var(--nb-black)',
                      fontFamily: 'var(--nb-font-heading)',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={14} strokeWidth={2.25} aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>

                <Link
                  to={ROUTES.CART}
                  className="nb-pressable"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    minHeight: '44px',
                    paddingInline: 'var(--nb-space-4)',
                    backgroundColor: 'var(--nb-white)',
                    fontFamily: 'var(--nb-font-heading)',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                  }}
                >
                  <ShoppingCart size={17} strokeWidth={2.25} aria-hidden="true" />
                  <span>Buka Keranjang ({cartTotalCount})</span>
                </Link>
              </div>
            ) : (
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                onClick={onAddToCart}
                leftIcon={
                  <ShoppingCart
                    size={18}
                    strokeWidth={2.25}
                    aria-hidden="true"
                  />
                }
              >
                {isAuthenticated
                  ? 'Tambah ke Keranjang'
                  : 'Masuk untuk Tambah ke Keranjang'}
              </Button>
            )}

            {/* Aksi Beli Langsung */}
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={onBuyNow}
              leftIcon={
                <ShoppingBag size={19} strokeWidth={2.25} aria-hidden="true" />
              }
            >
              Beli Langsung (Checkout QRIS)
            </Button>
          </div>
        )}

        {/* Ringkasan Keranjang Aktif bila Pelanggan Sudah Login & Memiliki Item */}
        {isAuthenticated && cartTotalCount > 0 && (
          <div
            style={{
              backgroundColor: 'var(--nb-paper)',
              border: 'var(--nb-border-thin)',
              padding: 'var(--nb-space-3)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <Badge
                tone="yellow"
                icon={<ShoppingCart size={13} strokeWidth={2.25} aria-hidden="true" />}
              >
                Keranjang Aktif: {cartTotalCount} E-Book
              </Badge>
              <span className="nb-mono" style={{ fontSize: '0.875rem' }}>
                {formatCurrency(cartSubtotal)}
              </span>
            </div>

            {cartSelectedCount > 0 && (
              <Link
                to={ROUTES.CHECKOUT}
                className="nb-pressable"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  minHeight: '44px',
                  paddingInline: 'var(--nb-space-3)',
                  backgroundColor: 'var(--nb-blue)',
                  fontFamily: 'var(--nb-font-heading)',
                  fontWeight: 700,
                  fontSize: '0.8125rem',
                }}
              >
                <span>Checkout Keranjang ({cartSelectedCount} Terpilih)</span>
                <ArrowRight size={15} strokeWidth={2.5} aria-hidden="true" />
              </Link>
            )}
          </div>
        )}

        {/* Jaminan Akses */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            backgroundColor: 'var(--nb-paper)',
            border: 'var(--nb-border-thin)',
            padding: 'var(--nb-space-3)',
          }}
        >
          <ShieldCheck
            size={18}
            strokeWidth={2.25}
            aria-hidden="true"
            style={{ flexShrink: 0, marginTop: '2px' }}
          />
          <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
            Gabungkan beberapa judul dalam Keranjang untuk satu kali pembayaran
            QRIS. Akses baca PDF di Pustaka Saya aktif otomatis setelah
            pembayaran terverifikasi.
          </p>
        </div>

        <Link
          to={ROUTES.CATALOG}
          className="nb-pressable"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '44px',
            paddingInline: 'var(--nb-space-4)',
            backgroundColor: 'var(--nb-white)',
            fontFamily: 'var(--nb-font-heading)',
            fontWeight: 700,
            fontSize: '0.875rem',
          }}
        >
          <span>Kembali ke Katalog</span>
        </Link>
      </div>
    </Card>
  );
}
