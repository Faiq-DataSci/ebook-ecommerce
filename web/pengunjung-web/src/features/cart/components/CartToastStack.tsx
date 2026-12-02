import { Link } from 'react-router-dom';
import { ArrowRight, Check, Info, ShoppingCart, X } from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { useCart } from '../hooks/useCart';

export function CartToastStack() {
  const { toasts, dismissCartToast } = useCart();

  if (toasts.length === 0) return null;

  return (
    <div
      className="nb-toast-container"
      role="region"
      aria-live="polite"
      aria-label="Pemberitahuan Keranjang Belanja"
    >
      {toasts.map((toast) => {
        const toneClass =
          toast.tone === 'pink'
            ? 'nb-toast--pink'
            : toast.tone === 'lavender'
              ? 'nb-toast--lavender'
              : toast.tone === 'green'
                ? 'nb-toast--green'
                : 'nb-toast--yellow';

        return (
          <div key={toast.id} className={`nb-toast ${toneClass}`} role="status">
            {toast.tone === 'pink' ? (
              <Info size={18} strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Check size={18} strokeWidth={2.5} aria-hidden="true" />
            )}
            <span style={{ flex: 1, minWidth: '140px' }}>{toast.message}</span>

            {(toast.showCartLink || toast.showCheckoutLink) && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                {toast.showCartLink && (
                  <Link
                    to={ROUTES.CART}
                    onClick={() => dismissCartToast(toast.id)}
                    className="nb-toast-action-btn"
                  >
                    <ShoppingCart size={13} strokeWidth={2.5} aria-hidden="true" />
                    <span>Keranjang</span>
                  </Link>
                )}
                {toast.showCheckoutLink && (
                  <Link
                    to={ROUTES.CHECKOUT}
                    onClick={() => dismissCartToast(toast.id)}
                    className="nb-toast-action-btn nb-toast-action-btn--primary"
                  >
                    <span>Checkout</span>
                    <ArrowRight size={13} strokeWidth={2.5} aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => dismissCartToast(toast.id)}
              aria-label="Tutup notifikasi keranjang"
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: '32px',
                minHeight: '32px',
                color: 'var(--nb-black)',
              }}
            >
              <X size={15} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
