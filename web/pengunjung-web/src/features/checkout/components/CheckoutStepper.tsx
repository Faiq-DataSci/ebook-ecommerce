import { Check } from 'lucide-react';

export type CheckoutStepKey = 'review' | 'payment' | 'completed';

interface CheckoutStepperProps {
  currentStep: CheckoutStepKey;
}

const STEPS: Array<{
  key: CheckoutStepKey;
  number: string;
  label: string;
  caption: string;
}> = [
  {
    key: 'review',
    number: '1',
    label: 'Tinjau Pesanan',
    caption: 'Cek daftar e-book & metode bayar',
  },
  {
    key: 'payment',
    number: '2',
    label: 'Pembayaran QRIS',
    caption: 'Selesaikan tagihan sebelum jatuh tempo',
  },
  {
    key: 'completed',
    number: '3',
    label: 'Status & Akses',
    caption: 'Verifikasi pembayaran & aktivasi pustaka',
  },
];

const STEP_INDEX: Record<CheckoutStepKey, number> = {
  review: 0,
  payment: 1,
  completed: 2,
};

export function CheckoutStepper({ currentStep }: CheckoutStepperProps) {
  const activeIndex = STEP_INDEX[currentStep];

  return (
    <nav
      aria-label="Tahapan proses checkout"
      style={{ marginBottom: 'var(--nb-space-6)' }}
    >
      <ol className="nb-checkout-stepper">
        {STEPS.map((step, index) => {
          const isCompleted = index < activeIndex;
          const isActive = index === activeIndex;

          const bgColor = isActive
            ? 'var(--nb-yellow)'
            : isCompleted
              ? 'var(--nb-green)'
              : 'var(--nb-white)';

          return (
            <li
              key={step.key}
              aria-current={isActive ? 'step' : undefined}
              className="nb-checkout-step"
              style={{
                backgroundColor: bgColor,
                border: isActive ? 'var(--nb-border)' : 'var(--nb-border-thin)',
                boxShadow: isActive ? 'var(--nb-shadow)' : 'var(--nb-shadow-sm)',
              }}
            >
              <span
                className="nb-mono"
                aria-hidden="true"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '32px',
                  height: '32px',
                  backgroundColor: isActive ? 'var(--nb-black)' : 'var(--nb-white)',
                  color: isActive ? 'var(--nb-yellow)' : 'var(--nb-black)',
                  border: '2px solid var(--nb-black)',
                  fontWeight: 800,
                  fontSize: '0.875rem',
                  flexShrink: 0,
                }}
              >
                {isCompleted ? (
                  <Check size={17} strokeWidth={3} aria-hidden="true" />
                ) : (
                  step.number
                )}
              </span>

              <div style={{ minWidth: 0 }}>
                <p className="nb-label" style={{ fontSize: '0.9375rem' }}>
                  {step.label}
                </p>
                <p
                  className="nb-body-sm"
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--nb-black)',
                    marginTop: '2px',
                  }}
                >
                  {step.caption}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
