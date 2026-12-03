import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckSquare,
  Clock,
  Copy,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  XSquare,
} from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import type { QrisPayload } from '../../../types/order.types';
import type { PaymentStatus as PaymentStatusType } from '../../../types/payment.types';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import { QrisQrCode } from '../../../components/shared/QrisQrCode';
import {
  PaymentStatusBadge,
  SimulationBadge,
} from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';

interface PaymentStatusProps {
  status: PaymentStatusType;
  verificationStatusText: string;
  instructions: string[];
  qrPayload?: QrisPayload | null;
  amount?: number;
  expiresAt?: string;
  paymentProvider?: string;
  paymentMethod?: string;
  transactionReference?: string;
  isSimulation?: boolean;
  isRefreshing?: boolean;
  onRefreshStatus?: () => void;
}

function formatRemainingTime(expiresAtIso?: string): string | null {
  if (!expiresAtIso) return null;
  const targetMs = new Date(expiresAtIso).getTime();
  if (Number.isNaN(targetMs)) return null;
  const diffSec = Math.floor((targetMs - Date.now()) / 1000);
  if (diffSec <= 0) return 'Batas waktu habis';

  const hours = Math.floor(diffSec / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  return `${String(hours).padStart(2, '0')}j ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}d`;
}

export function PaymentStatus({
  status,
  verificationStatusText,
  instructions,
  qrPayload,
  amount,
  expiresAt,
  paymentProvider,
  paymentMethod,
  transactionReference,
  isSimulation = false,
  isRefreshing = false,
  onRefreshStatus,
}: PaymentStatusProps) {
  const [copied, setCopied] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const effectiveExpiresAt = qrPayload?.expiresAt ?? expiresAt;
  const effectiveAmount =
    typeof amount === 'number'
      ? amount
      : typeof qrPayload?.amount === 'number'
        ? qrPayload.amount
        : undefined;

  useEffect(() => {
    if (status !== 'pending' || !effectiveExpiresAt) return;
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status, effectiveExpiresAt]);

  // Gunakan nowTick agar countdown diperbarui setiap detik
  const remainingText =
    status === 'pending' && nowTick > 0
      ? formatRemainingTime(effectiveExpiresAt)
      : null;

  const headerTone =
    status === 'paid'
      ? 'green'
      : status === 'pending'
        ? 'yellow'
        : 'pink';

  const statusHeading =
    status === 'paid'
      ? 'Pembayaran Terverifikasi (Lunas)'
      : status === 'pending'
        ? 'Scan Kode QRIS untuk Membayar'
        : status === 'failed'
          ? 'Pembayaran Gagal / Dibatalkan'
          : 'Pesanan Kedaluwarsa';

  const statusIcon =
    status === 'paid' ? (
      <CheckSquare size={22} strokeWidth={2.5} aria-hidden="true" />
    ) : status === 'pending' ? (
      <QrCode size={22} strokeWidth={2.5} aria-hidden="true" />
    ) : (
      <XSquare size={22} strokeWidth={2.5} aria-hidden="true" />
    );

  const qrString = qrPayload?.qrString?.trim() || '';
  const showQrisBox = status === 'pending' && Boolean(qrString);

  const handleCopyQr = async () => {
    if (!qrString) return;
    try {
      await navigator.clipboard.writeText(qrString);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Card tone="white" zone="B" padding="md">
      <div className="nb-stack-4">
        {/* Baris Badge Provider */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          {isSimulation ? (
            <SimulationBadge />
          ) : (
            <span
              className="nb-label"
              style={{
                backgroundColor: 'var(--nb-yellow)',
                border: 'var(--nb-border-thin)',
                padding: '3px 8px',
                fontSize: '0.6875rem',
              }}
            >
              {(paymentProvider || 'XENDIT').toUpperCase()} •{' '}
              {(paymentMethod || 'QRIS').toUpperCase()}
            </span>
          )}
        </div>

        {/* Status Banner Utama */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            backgroundColor: `var(--nb-${headerTone})`,
            border: 'var(--nb-border-thin)',
            padding: 'var(--nb-space-3) var(--nb-space-4)',
          }}
        >
          <span style={{ flexShrink: 0, marginTop: '2px' }}>{statusIcon}</span>
          <div style={{ minWidth: 0 }}>
            <h2 className="nb-h3">{statusHeading}</h2>
            <p className="nb-body-sm" style={{ fontWeight: 600, marginTop: '2px' }}>
              {verificationStatusText}
            </p>
          </div>
        </div>

        {/* Kotak QRIS Dinamis (Lokal SVG, Selalu Tampil saat Pending) */}
        {showQrisBox && (
          <div className="nb-qris-panel">
            {/* Total Tagihan + Hitung Mundur */}
            {typeof effectiveAmount === 'number' && (
              <div className="nb-qris-amount-bar">
                <div>
                  <span
                    className="nb-mono"
                    style={{
                      display: 'block',
                      fontSize: '0.6875rem',
                      color: 'var(--nb-text-muted)',
                      textTransform: 'uppercase',
                    }}
                  >
                    Total Tagihan QRIS
                  </span>
                  <span className="nb-mono" style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                    {formatCurrency(effectiveAmount)}
                  </span>
                </div>
                {remainingText && (
                  <div style={{ textAlign: 'right' }}>
                    <span
                      className="nb-mono"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.6875rem',
                        color: 'var(--nb-text-muted)',
                      }}
                    >
                      <Clock size={12} strokeWidth={2.5} aria-hidden="true" />
                      Sisa Waktu
                    </span>
                    <span
                      className="nb-mono"
                      style={{
                        display: 'block',
                        fontSize: '0.8125rem',
                        fontWeight: 800,
                      }}
                    >
                      {remainingText}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Header QRIS */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                width: '100%',
                flexWrap: 'wrap',
              }}
            >
              <span
                className="nb-label"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.8125rem',
                }}
              >
                <QrCode size={16} strokeWidth={2.5} aria-hidden="true" />
                {isSimulation
                  ? 'QRIS Pratinjau (DATA SIMULASI)'
                  : `QRIS Dinamis (${(paymentProvider || 'Xendit').toUpperCase()})`}
              </span>
              {qrPayload?.qrId && (
                <span
                  className="nb-mono"
                  style={{
                    fontSize: '0.6875rem',
                    color: 'var(--nb-text-muted)',
                  }}
                >
                  ID: {qrPayload.qrId.slice(0, 16)}
                </span>
              )}
            </div>

            {/* SVG QR Code Lokal (Zero Network Dependency) */}
            <QrisQrCode
              value={qrString}
              size={212}
              label={
                isSimulation
                  ? 'Kode QRIS Pratinjau DATA SIMULASI'
                  : 'Kode QRIS Pembayaran Xendit'
              }
            />

            {effectiveExpiresAt && (
              <p
                className="nb-mono"
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--nb-text-muted)',
                  textAlign: 'center',
                }}
              >
                Berlaku hingga {formatDate(effectiveExpiresAt, true)}
              </p>
            )}

            {transactionReference && (
              <div
                className="nb-mono"
                style={{
                  fontSize: '0.72rem',
                  textAlign: 'center',
                  wordBreak: 'break-all',
                  color: 'var(--nb-text-muted)',
                }}
              >
                Ref: {transactionReference}
              </div>
            )}

            {/* 3 Langkah Cepat Membayar dengan QRIS */}
            <ol className="nb-qris-steps">
              <li>
                <span className="nb-qris-step-num" aria-hidden="true">1</span>
                <span>
                  Buka aplikasi e-wallet (GoPay, OVO, DANA, ShopeePay) atau
                  mobile banking berlogo <strong>QRIS</strong>.
                </span>
              </li>
              <li>
                <span className="nb-qris-step-num" aria-hidden="true">2</span>
                <span>
                  Pindai kode QRIS di atas. Nominal tagihan akan terisi otomatis.
                </span>
              </li>
              <li>
                <span className="nb-qris-step-num" aria-hidden="true">3</span>
                <span>
                  Setelah bayar, klik <strong>Cek Status Pembayaran</strong>{' '}
                  atau tunggu verifikasi otomatis server.
                </span>
              </li>
            </ol>

            {/* Tombol Aksi QR */}
            <div className="nb-qris-actions">
              {onRefreshStatus && (
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  isLoading={isRefreshing}
                  disabled={isRefreshing}
                  onClick={onRefreshStatus}
                  leftIcon={
                    <RefreshCw size={17} strokeWidth={2.25} aria-hidden="true" />
                  }
                >
                  {isRefreshing
                    ? 'Memeriksa Status...'
                    : 'Periksa Status Pembayaran'}
                </Button>
              )}

              <Button
                variant="secondary"
                fullWidth
                onClick={handleCopyQr}
                leftIcon={
                  copied ? (
                    <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    <Copy size={16} strokeWidth={2.25} aria-hidden="true" />
                  )
                }
              >
                {copied ? 'Kode QRIS Tersalin' : 'Salin Kode QRIS'}
              </Button>

              {!isSimulation && (
                <Link
                  to={
                    transactionReference
                      ? `${ROUTES.DEMO_QRIS_SCANNER}?code=${encodeURIComponent(transactionReference)}`
                      : ROUTES.DEMO_QRIS_SCANNER
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nb-pressable"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    width: '100%',
                    minHeight: '44px',
                    paddingInline: '14px',
                    backgroundColor: 'var(--nb-blue)',
                    color: 'var(--nb-black)',
                    fontFamily: 'var(--nb-font-heading)',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    textAlign: 'center',
                  }}
                >
                  <Smartphone size={16} strokeWidth={2.25} aria-hidden="true" />
                  <span>Buka Scanner QRIS Demo (Xendit Test Mode)</span>
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Status Badge + Ringkasan Verifikasi untuk Non-Pending atau Info Tambahan */}
        {!showQrisBox && (
          <div className="nb-stack-3">
            <div>
              <PaymentStatusBadge status={status} />
            </div>

            <div
              style={{
                backgroundColor: 'var(--nb-paper)',
                border: 'var(--nb-border-thin)',
                padding: 'var(--nb-space-3) var(--nb-space-4)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '8px',
                }}
              >
                {status === 'paid' ? (
                  <ShieldCheck size={18} strokeWidth={2.25} aria-hidden="true" />
                ) : (
                  <Lock size={18} strokeWidth={2.25} aria-hidden="true" />
                )}
                <span className="nb-label">Keterangan Status Pembayaran:</span>
              </div>

              <ul
                style={{
                  paddingLeft: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                {instructions.map((line, index) => (
                  <li key={index} className="nb-body-sm">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
