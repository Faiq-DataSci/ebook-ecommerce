import { Link } from 'react-router-dom';
import { ArrowRight, QrCode, ShieldCheck, ShoppingBag } from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { formatCurrency } from '../../../utils/formatCurrency';
import { Badge, SimulationBadge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';

interface CartSummaryPanelProps {
  totalItemsCount: number;
  selectedPayableCount: number;
  subtotalAmount: number;
  ownedInCartCount: number;
  isSimulation: boolean;
  onProceedToCheckout: () => void;
  onRemoveOwnedItems?: () => void;
}

export function CartSummaryPanel({
  totalItemsCount,
  selectedPayableCount,
  subtotalAmount,
  ownedInCartCount,
  isSimulation,
  onProceedToCheckout,
  onRemoveOwnedItems,
}: CartSummaryPanelProps) {
  const canCheckout = selectedPayableCount > 0;

  return (
    <Card tone="white" zone="B" padding="md">
      <div className="nb-stack-4">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            borderBottom: 'var(--nb-border-thin)',
            paddingBottom: 'var(--nb-space-3)',
          }}
        >
          <h2 className="nb-h3">Ringkasan Belanja</h2>
          {isSimulation ? (
            <SimulationBadge />
          ) : (
            <Badge tone="green">API Terhubung</Badge>
          )}
        </div>

        <dl
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            gap: '8px 12px',
            backgroundColor: 'var(--nb-paper)',
            border: 'var(--nb-border-thin)',
            padding: 'var(--nb-space-3)',
          }}
        >
          <dt className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
            Total di Keranjang
          </dt>
          <dd className="nb-mono" style={{ textAlign: 'right', fontSize: '0.875rem' }}>
            {totalItemsCount} judul
          </dd>

          <dt className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
            Dipilih untuk Checkout
          </dt>
          <dd className="nb-mono" style={{ textAlign: 'right', fontSize: '0.875rem' }}>
            {selectedPayableCount} judul
          </dd>

          <dt className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
            Subtotal E-Book
          </dt>
          <dd className="nb-mono" style={{ textAlign: 'right', fontSize: '0.9rem' }}>
            {formatCurrency(subtotalAmount)}
          </dd>

          <dt className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
            Biaya Layanan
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
            padding: 'var(--nb-space-3) var(--nb-space-4)',
          }}
        >
          <span className="nb-label" style={{ fontSize: '0.9rem' }}>
            Estimasi Total
          </span>
          <span className="nb-mono" style={{ fontSize: '1.15rem', fontWeight: 800 }}>
            {formatCurrency(subtotalAmount)}
          </span>
        </div>

        {ownedInCartCount > 0 && onRemoveOwnedItems && (
          <div
            style={{
              backgroundColor: 'var(--nb-paper)',
              border: 'var(--nb-border-thin)',
              padding: 'var(--nb-space-3)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <p className="nb-body-sm">
              Ada <strong>{ownedInCartCount} e-book</strong> yang sudah Anda
              miliki dan otomatis dikecualikan dari tagihan.
            </p>
            <Button
              variant="secondary"
              fullWidth
              onClick={onRemoveOwnedItems}
            >
              Bersihkan E-Book yang Sudah Dimiliki
            </Button>
          </div>
        )}

        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={!canCheckout}
          onClick={onProceedToCheckout}
          leftIcon={<ShoppingBag size={18} strokeWidth={2.25} aria-hidden="true" />}
          rightIcon={<ArrowRight size={18} strokeWidth={2.25} aria-hidden="true" />}
        >
          {canCheckout
            ? `Lanjut ke Checkout (${selectedPayableCount})`
            : 'Pilih Minimal 1 E-Book'}
        </Button>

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
          <QrCode
            size={18}
            strokeWidth={2.25}
            aria-hidden="true"
            style={{ flexShrink: 0, marginTop: '2px' }}
          />
          <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
            Kode <strong>QRIS Dinamis</strong> tampil otomatis di tahap
            pembayaran setelah Anda menekan tombol Checkout.
          </p>
        </div>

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
            Total tagihan diverifikasi ulang oleh server saat pesanan dibuat.
            Akses baca PDF aktif otomatis setelah pembayaran lunas.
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
          <span>Tambah E-Book Lain dari Katalog</span>
        </Link>
      </div>
    </Card>
  );
}
