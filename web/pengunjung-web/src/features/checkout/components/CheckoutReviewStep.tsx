import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckSquare,
  QrCode,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { CartItem } from '../../../types/cart.types';
import type { CustomerProfile } from '../../../types/user.types';
import type { ApiHealthStatus } from '../../../services/api/apiClient';
import { ROUTES } from '../../../constants/routes';
import { formatCurrency } from '../../../utils/formatCurrency';
import { Badge, CategoryBadge, SimulationBadge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';

interface CheckoutReviewStepProps {
  customer: CustomerProfile;
  apiHealth: ApiHealthStatus;
  items: CartItem[];
  ownedBookIds: Set<string>;
  isDirectBuy: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  onCreateOrder: () => void;
  onBack: () => void;
}

export function CheckoutReviewStep({
  customer,
  apiHealth,
  items,
  ownedBookIds,
  isDirectBuy,
  isSubmitting,
  submitError,
  onCreateOrder,
  onBack,
}: CheckoutReviewStepProps) {
  const payableItems = items.filter((item) => !ownedBookIds.has(item.bookId));
  const ownedItems = items.filter((item) => ownedBookIds.has(item.bookId));
  const totalAmount = payableItems.reduce((sum, item) => sum + item.price, 0);
  const isSimulationMode =
    !apiHealth.reachable || payableItems.some((item) => item.isSimulation);

  return (
    <div className="nb-checkout-layout">
      {/* Kolom Kiri: Data Pemesan, Daftar E-Book, Metode Pembayaran */}
      <div className="nb-stack-5" style={{ minWidth: 0 }}>
        {/* 1. Data Akun Pelanggan */}
        <Card tone="white" zone="C" padding="md">
          <div className="nb-stack-3">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                borderBottom: 'var(--nb-border-thin)',
                paddingBottom: '10px',
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <UserCheck size={18} strokeWidth={2.25} aria-hidden="true" />
                <h2 className="nb-h3">Identitas Pemesan</h2>
              </div>
              {isSimulationMode ? (
                <SimulationBadge />
              ) : (
                <Badge tone="green">Backend REST API Aktif</Badge>
              )}
            </div>

            <dl
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '12px',
                backgroundColor: 'var(--nb-paper)',
                border: 'var(--nb-border-thin)',
                padding: 'var(--nb-space-3)',
              }}
            >
              <div>
                <dt className="nb-label" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                  Nama Pelanggan
                </dt>
                <dd className="nb-body-sm" style={{ fontWeight: 700, marginTop: '2px' }}>
                  {customer.fullName}
                </dd>
              </div>
              <div>
                <dt className="nb-label" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                  Email Penerima Akses Pustaka
                </dt>
                <dd className="nb-mono" style={{ fontSize: '0.8125rem', marginTop: '2px', wordBreak: 'break-all' }}>
                  {customer.email}
                </dd>
              </div>
            </dl>
          </div>
        </Card>

        {/* Peringatan bila ada item sudah dimiliki */}
        {ownedItems.length > 0 && (
          <Card tone="green" zone="C" padding="md">
            <div className="nb-stack-2">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckSquare size={18} strokeWidth={2.25} aria-hidden="true" />
                <h2 className="nb-h3">
                  {ownedItems.length} E-Book Sudah Dimiliki di Pustaka Anda
                </h2>
              </div>
              <p className="nb-body-sm">
                Judul berikut sudah aktif pada akun Anda dan otomatis tidak
                dimasukkan ke pesanan baru untuk mencegah pembelian ganda:{' '}
                <strong>{ownedItems.map((i) => i.title).join(', ')}</strong>.
              </p>
              <div>
                <Link
                  to={ROUTES.LIBRARY}
                  className="nb-label"
                  style={{ textDecoration: 'underline' }}
                >
                  Buka Pustaka Digital Saya
                </Link>
              </div>
            </div>
          </Card>
        )}

        {/* 2. Daftar E-Book Pesanan */}
        <Card tone="white" zone="C" padding="md">
          <div className="nb-stack-4">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                borderBottom: 'var(--nb-border-thin)',
                paddingBottom: '10px',
              }}
            >
              <h2 className="nb-h3">
                Rincian E-Book ({payableItems.length} judul)
              </h2>
              <Badge tone="white">
                1 Lisensi Permanen / Judul
              </Badge>
            </div>

            {payableItems.length === 0 ? (
              <div
                style={{
                  backgroundColor: 'var(--nb-paper)',
                  border: 'var(--nb-border-thin)',
                  padding: 'var(--nb-space-4)',
                }}
              >
                <p className="nb-body-sm">
                  Tidak ada e-book baru yang dapat diproses pada checkout ini
                  karena seluruh judul sudah Anda miliki.
                </p>
              </div>
            ) : (
              <ul
                style={{
                  listStyle: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                {payableItems.map((item, idx) => (
                  <li
                    key={item.bookId}
                    className="nb-checkout-line-item"
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="nb-cluster" style={{ gap: '6px', marginBottom: '4px' }}>
                        <span
                          className="nb-mono"
                          style={{
                            fontSize: '0.6875rem',
                            padding: '1px 6px',
                            backgroundColor: 'var(--nb-yellow)',
                            border: '1.5px solid var(--nb-black)',
                          }}
                        >
                          #{idx + 1}
                        </span>
                        <CategoryBadge
                          categoryId={item.categoryId}
                          categoryName={item.categoryName}
                          size="sm"
                        />
                      </div>
                      <p className="nb-label" style={{ fontSize: '0.9375rem' }}>
                        {item.title}
                      </p>
                      <p
                        className="nb-body-sm"
                        style={{ color: 'var(--nb-text-muted)', marginTop: '2px' }}
                      >
                        Penulis: {item.author}
                      </p>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <span
                        className="nb-mono"
                        style={{
                          display: 'inline-block',
                          padding: '3px 10px',
                          backgroundColor: 'var(--nb-paper)',
                          border: 'var(--nb-border-thin)',
                          fontSize: '0.9375rem',
                        }}
                      >
                        {formatCurrency(item.price)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        {/* 3. Metode Pembayaran */}
        <Card tone="white" zone="C" padding="md">
          <div className="nb-stack-3">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                borderBottom: 'var(--nb-border-thin)',
                paddingBottom: '10px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <QrCode size={18} strokeWidth={2.25} aria-hidden="true" />
                <h2 className="nb-h3">Metode Pembayaran</h2>
              </div>
              <Badge tone="blue">Verifikasi Webhook Otomatis</Badge>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: 'var(--nb-space-4)',
                backgroundColor: 'var(--nb-yellow)',
                border: 'var(--nb-border)',
                boxShadow: 'var(--nb-shadow-sm)',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '40px',
                  height: '40px',
                  backgroundColor: 'var(--nb-white)',
                  border: '2px solid var(--nb-black)',
                  flexShrink: 0,
                }}
              >
                <QrCode size={22} strokeWidth={2.25} />
              </span>
              <div className="nb-stack-2" style={{ gap: '4px' }}>
                <div className="nb-cluster" style={{ gap: '8px' }}>
                  <span className="nb-label" style={{ fontSize: '0.9375rem' }}>
                    QRIS Dinamis (Xendit Payment Gateway)
                  </span>
                  <span
                    className="nb-mono"
                    style={{
                      fontSize: '0.6875rem',
                      padding: '2px 6px',
                      backgroundColor: 'var(--nb-white)',
                      border: '1.5px solid var(--nb-black)',
                    }}
                  >
                    DIPILIH
                  </span>
                </div>
                <p className="nb-body-sm">
                  Kode QRIS dibuat otomatis sesuai total tagihan resmi dari server
                  dan berlaku selama 24 jam. Mendukung e-wallet dan mobile banking
                  berlogo QRIS.
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Kolom Kanan: Ringkasan Tagihan & Konfirmasi */}
      <aside className="nb-cart-summary-col" aria-label="Ringkasan Checkout">
        <Card tone="white" zone="B" padding="lg">
          <div className="nb-stack-4">
            <h2 className="nb-h3" style={{ borderBottom: 'var(--nb-border-thin)', paddingBottom: '10px' }}>
              Ringkasan Tagihan
            </h2>

            <dl
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto',
                gap: '10px 12px',
                backgroundColor: 'var(--nb-paper)',
                border: 'var(--nb-border-thin)',
                padding: 'var(--nb-space-4)',
              }}
            >
              <dt className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
                Jumlah E-Book
              </dt>
              <dd className="nb-mono" style={{ textAlign: 'right', fontSize: '0.875rem' }}>
                {payableItems.length} judul
              </dd>

              <dt className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
                Subtotal Harga
              </dt>
              <dd className="nb-mono" style={{ textAlign: 'right', fontSize: '0.9375rem' }}>
                {formatCurrency(totalAmount)}
              </dd>

              <dt className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
                Biaya Transaksi
              </dt>
              <dd className="nb-mono" style={{ textAlign: 'right', fontSize: '0.875rem' }}>
                Rp0
              </dd>
            </dl>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                backgroundColor: 'var(--nb-yellow)',
                border: 'var(--nb-border)',
                boxShadow: 'var(--nb-shadow-sm)',
                padding: 'var(--nb-space-4)',
              }}
            >
              <span className="nb-label">Total Tagihan</span>
              <span className="nb-mono" style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                {formatCurrency(totalAmount)}
              </span>
            </div>

            {submitError && (
              <div
                role="alert"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: 'var(--nb-space-3)',
                  backgroundColor: 'var(--nb-pink)',
                  border: 'var(--nb-border-thin)',
                }}
              >
                <AlertTriangle
                  size={18}
                  strokeWidth={2.5}
                  aria-hidden="true"
                  style={{ flexShrink: 0, marginTop: '2px' }}
                />
                <p className="nb-body-sm" style={{ fontWeight: 600 }}>
                  {submitError}
                </p>
              </div>
            )}

            <Button
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isSubmitting}
              disabled={payableItems.length === 0 || isSubmitting}
              onClick={onCreateOrder}
            >
              {isSubmitting
                ? 'Membuat Pesanan...'
                : 'Buat Pesanan & Lanjut Bayar'}
            </Button>

            <Button
              variant="secondary"
              fullWidth
              disabled={isSubmitting}
              onClick={onBack}
              leftIcon={<ArrowLeft size={16} strokeWidth={2.25} aria-hidden="true" />}
            >
              {isDirectBuy ? 'Kembali ke Halaman Buku' : 'Kembali ke Keranjang'}
            </Button>

            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                padding: 'var(--nb-space-3)',
                backgroundColor: 'var(--nb-paper)',
                border: 'var(--nb-border-thin)',
              }}
            >
              <ShieldCheck
                size={18}
                strokeWidth={2.25}
                aria-hidden="true"
                style={{ flexShrink: 0, marginTop: '2px' }}
              />
              <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
                Total harga dihitung ulang di server dari database katalog. Hak
                baca PDF privat diterbitkan hanya setelah webhook mengonfirmasi
                pembayaran lunas.
              </p>
            </div>
          </div>
        </Card>
      </aside>
    </div>
  );
}
