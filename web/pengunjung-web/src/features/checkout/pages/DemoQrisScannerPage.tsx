import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckSquare,
  Image as ImageIcon,
  Keyboard,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import {
  demoQrisService,
  type DemoQrisLookupResult,
  type DemoQrisPayResult,
  type DemoQrisStatusResponse,
  type DemoWalletSource,
} from '../../../services/demoQris.service';
import {
  decodeQrFromImageFile,
  decodeQrFromVideoFrame,
} from '../../../utils/decodeQrFromImage';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import { Breadcrumb } from '../../../components/shared/Breadcrumb';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';

type ScannerInputMode = 'camera' | 'photo' | 'manual';

interface WalletOption {
  id: DemoWalletSource;
  name: string;
  subtitle: string;
  accent: string;
}

const DEMO_WALLETS: WalletOption[] = [
  {
    id: 'GOPAY_DEMO',
    name: 'GoPay Demo',
    subtitle: 'Saldo Uang Demo (Xendit Test Mode)',
    accent: 'var(--nb-blue)',
  },
  {
    id: 'DANA_DEMO',
    name: 'DANA Demo',
    subtitle: 'Saldo Uang Demo (Xendit Test Mode)',
    accent: 'var(--nb-yellow)',
  },
  {
    id: 'OVO_DEMO',
    name: 'OVO Demo',
    subtitle: 'Saldo Uang Demo (Xendit Test Mode)',
    accent: 'var(--nb-lavender)',
  },
  {
    id: 'SHOPEEPAY_DEMO',
    name: 'ShopeePay Demo',
    subtitle: 'Saldo Uang Demo (Xendit Test Mode)',
    accent: 'var(--nb-orange)',
  },
];

function getWalletLabel(id: DemoWalletSource): string {
  return DEMO_WALLETS.find((w) => w.id === id)?.name ?? 'QRIS Demo';
}

export function DemoQrisScannerPage() {
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get('code')?.trim() || '';

  const [demoStatus, setDemoStatus] = useState<DemoQrisStatusResponse | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<ScannerInputMode>(
    initialCode ? 'manual' : 'camera',
  );

  // Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Scan / lookup / payment state
  const [manualCode, setManualCode] = useState(initialCode);
  const [scannedCode, setScannedCode] = useState<string>(initialCode);
  const [isLookingUp, setIsLookingUp] = useState(Boolean(initialCode));
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [bill, setBill] = useState<DemoQrisLookupResult | null>(null);

  const [selectedWallet, setSelectedWallet] = useState<DemoWalletSource>('GOPAY_DEMO');
  const [isPaying, setIsPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<DemoQrisPayResult | null>(null);

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  }, []);

  const performLookup = useCallback(
    async (rawCode: string) => {
      const cleaned = rawCode.trim();
      if (!cleaned) {
        setLookupError('Masukkan atau pindai kode QRIS terlebih dahulu.');
        return;
      }

      stopCamera();
      setIsLookingUp(true);
      setLookupError(null);
      setPayError(null);
      setReceipt(null);
      setScannedCode(cleaned);

      try {
        const result = await demoQrisService.lookupByScannedCode(cleaned);
        setBill(result);
      } catch (err) {
        setBill(null);
        setLookupError(
          err instanceof Error
            ? err.message
            : 'Kode QRIS tidak ditemukan di sistem.',
        );
      } finally {
        setIsLookingUp(false);
      }
    },
    [stopCamera],
  );

  // Cek status Test Mode dari backend
  useEffect(() => {
    let active = true;
    demoQrisService
      .getStatus()
      .then((res) => {
        if (!active) return;
        setDemoStatus(res);
        setStatusError(null);
      })
      .catch((err) => {
        if (!active) return;
        setStatusError(
          err instanceof Error
            ? err.message
            : 'Backend tidak terjangkau. Pastikan server backend Express sedang aktif.',
        );
      });
    return () => {
      active = false;
    };
  }, []);

  // Auto-lookup apabila dibuka dengan ?code=...
  useEffect(() => {
    if (!initialCode) return;
    let active = true;

    demoQrisService
      .lookupByScannedCode(initialCode)
      .then((result) => {
        if (!active) return;
        setBill(result);
        setLookupError(null);
      })
      .catch((err) => {
        if (!active) return;
        setBill(null);
        setLookupError(
          err instanceof Error
            ? err.message
            : 'Kode QRIS tidak ditemukan di sistem.',
        );
      })
      .finally(() => {
        if (active) setIsLookingUp(false);
      });

    return () => {
      active = false;
    };
  }, [initialCode]);

  // Bersihkan kamera saat unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError(null);
    setLookupError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraError(
        'Kamera live memerlukan HTTPS (atau localhost). Jika dibuka lewat IP Wi-Fi lokal HTTP, gunakan tombol "Foto / Gambar QRIS" di sebelah kanan untuk memotret layar QRIS langsung dari kamera HP Anda.',
      );
      return;
    }

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      setIsCameraActive(true);

      // Tunggu video element siap lalu mulai pemindaian frame
      window.setTimeout(async () => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        try {
          await video.play();
        } catch {
          // Abaikan autoplay notice jika browser sudah memulai stream
        }

        scanTimerRef.current = window.setInterval(() => {
          const v = videoRef.current;
          const c = canvasRef.current;
          if (!v || !c || v.readyState < 2) return;
          const decoded = decodeQrFromVideoFrame(v, c);
          if (decoded) {
            if (typeof navigator.vibrate === 'function') {
              navigator.vibrate(80);
            }
            void performLookup(decoded);
          }
        }, 160);
      }, 60);
    } catch (err) {
      stopCamera();
      const message =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Izinkan akses kamera pada browser atau gunakan mode Foto / Gambar QRIS.'
          : 'Kamera tidak dapat dibuka pada perangkat ini. Silakan gunakan mode Foto / Gambar QRIS atau Tempel Kode.';
      setCameraError(message);
    }
  };

  const handlePhotoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setLookupError(null);
    setCameraError(null);
    setIsLookingUp(true);
    try {
      const decoded = await decodeQrFromImageFile(file);
      if (!decoded) {
        setIsLookingUp(false);
        setLookupError(
          'QR Code tidak terdeteksi pada foto tersebut. Pastikan kotak QRIS terlihat jelas, tidak silau, dan berada di tengah foto.',
        );
        return;
      }
      await performLookup(decoded);
    } catch (err) {
      setIsLookingUp(false);
      setLookupError(
        err instanceof Error ? err.message : 'Gagal memproses foto QRIS.',
      );
    }
  };

  const handlePayDemo = async () => {
    if (!bill || isPaying) return;
    setIsPaying(true);
    setPayError(null);
    try {
      const targetCode = bill.externalRef || scannedCode || bill.orderNumber;
      const result = await demoQrisService.payWithDemoWallet(
        targetCode,
        selectedWallet,
      );
      setReceipt(result);
      setBill((prev) =>
        prev
          ? {
              ...prev,
              status: 'VERIFIED',
              orderStatus: 'PAID',
              paidAt: result.paidAt,
              transactionCode: result.transactionCode,
            }
          : null,
      );
    } catch (err) {
      setPayError(
        err instanceof Error
          ? err.message
          : 'Gagal memproses pembayaran uang demo.',
      );
    } finally {
      setIsPaying(false);
    }
  };

  const handleResetScan = () => {
    stopCamera();
    setBill(null);
    setReceipt(null);
    setLookupError(null);
    setPayError(null);
    setScannedCode('');
    setManualCode('');
  };

  const demoDisabled = demoStatus !== null && !demoStatus.demoEnabled;

  return (
    <div className="nb-section" style={{ backgroundColor: 'var(--nb-paper)' }}>
      <div className="nb-container" style={{ maxWidth: '820px' }}>
        <Breadcrumb
          items={[
            { label: 'Beranda', to: ROUTES.HOME },
            { label: 'Scanner QRIS Demo' },
          ]}
        />

        {/* Header Scanner */}
        <div className="nb-stack-3" style={{ marginBottom: 'var(--nb-space-5)' }}>
          <div className="nb-cluster" style={{ gap: '8px' }}>
            <Badge
              tone="orange"
              icon={<Smartphone size={14} strokeWidth={2.25} aria-hidden="true" />}
            >
              MODE DEMO — XENDIT TEST MODE
            </Badge>
            {demoStatus?.demoEnabled && (
              <Badge
                tone="green"
                icon={<ShieldCheck size={14} strokeWidth={2.25} aria-hidden="true" />}
              >
                Backend Xendit Test Mode Aktif
              </Badge>
            )}
          </div>

          <h1 className="nb-h1">Scanner QRIS Demo (Uang Demo)</h1>
          <p className="nb-body" style={{ color: 'var(--nb-text-muted)' }}>
            Pindai kode QRIS dari halaman Checkout menggunakan kamera HP (atau
            foto layar QRIS) untuk melakukan pembayaran dengan{' '}
            <strong>uang demo Xendit Test Mode</strong>. Transaksi lunas
            otomatis masuk ke omzet Admin Web dan membuka akses baca PDF.
          </p>
        </div>

        {/* Peringatan jika backend tidak terjangkau atau mode produksi */}
        {(statusError || demoDisabled) && (
          <Card tone="pink" zone="B" padding="md" style={{ marginBottom: 'var(--nb-space-5)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <AlertTriangle size={20} strokeWidth={2.5} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div className="nb-stack-2">
                <p className="nb-label">
                  {demoDisabled
                    ? 'Simulasi Demo Dinonaktifkan (Mode Produksi)'
                    : 'Server Backend Belum Terhubung'}
                </p>
                <p className="nb-body-sm">
                  {demoDisabled
                    ? 'Backend sedang berjalan dalam mode produksi Xendit Live. Pembayaran harus dilakukan melalui e-wallet/m-banking asli.'
                    : statusError}
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* STATE 3: STRUK PEMBAYARAN BERHASIL */}
        {receipt ? (
          <Card tone="white" zone="A" padding="lg">
            <div className="nb-stack-5">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  backgroundColor: 'var(--nb-green)',
                  border: 'var(--nb-border)',
                  padding: 'var(--nb-space-4)',
                }}
              >
                <CheckSquare size={26} strokeWidth={2.5} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h2 className="nb-h2">Pembayaran QRIS Demo Berhasil!</h2>
                  <p className="nb-body-sm" style={{ fontWeight: 600, marginTop: '4px' }}>
                    {receipt.message}
                  </p>
                </div>
              </div>

              <dl className="nb-demo-receipt-grid">
                <div>
                  <dt className="nb-label">Kode Transaksi (Omzet Admin)</dt>
                  <dd className="nb-mono">{receipt.transactionCode}</dd>
                </div>
                <div>
                  <dt className="nb-label">Nomor Pesanan</dt>
                  <dd className="nb-mono">{receipt.orderNumber}</dd>
                </div>
                <div>
                  <dt className="nb-label">Dompet Demo Digunakan</dt>
                  <dd className="nb-mono">{getWalletLabel(receipt.walletSource)}</dd>
                </div>
                <div>
                  <dt className="nb-label">Total Dibayar (Uang Demo)</dt>
                  <dd className="nb-mono" style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                    {formatCurrency(receipt.amount)}
                  </dd>
                </div>
                <div>
                  <dt className="nb-label">Status Xendit Test Mode</dt>
                  <dd className="nb-mono">
                    {receipt.xenditSimulated
                      ? `SUCCEEDED (${receipt.xenditPaymentId || 'Xendit Simulated'})`
                      : 'VERIFIED (Database Test Mode)'}
                  </dd>
                </div>
                <div>
                  <dt className="nb-label">Waktu Pelunasan</dt>
                  <dd className="nb-mono">{formatDate(receipt.paidAt, true)}</dd>
                </div>
              </dl>

              <div
                style={{
                  backgroundColor: 'var(--nb-paper)',
                  border: 'var(--nb-border-thin)',
                  padding: 'var(--nb-space-3)',
                }}
              >
                <p className="nb-body-sm">
                  <strong>Langkah berikutnya:</strong> Lihat layar Checkout di
                  laptop/HP pembeli (status akan otomatis berubah menjadi{' '}
                  <strong>Lunas</strong> dalam 5 detik) lalu buka{' '}
                  <strong>Pustaka Saya</strong> untuk membaca PDF. Pada{' '}
                  <strong>Admin Web</strong>, omzet penjualan dan transaksi resmi
                  sudah langsung tercatat.
                </p>
              </div>

              <div className="nb-cluster" style={{ justifyContent: 'space-between' }}>
                <Button
                  variant="primary"
                  size="lg"
                  leftIcon={<QrCode size={18} strokeWidth={2.25} aria-hidden="true" />}
                  onClick={handleResetScan}
                >
                  Scan QRIS Lainnya
                </Button>
                <Link
                  to={ROUTES.LIBRARY}
                  className="nb-pressable"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: '48px',
                    paddingInline: '20px',
                    backgroundColor: 'var(--nb-white)',
                    fontFamily: 'var(--nb-font-heading)',
                    fontWeight: 700,
                  }}
                >
                  Buka Pustaka Saya
                </Link>
              </div>
            </div>
          </Card>
        ) : bill ? (
          /* STATE 2: KONFIRMASI TAGIHAN ALA E-WALLET DEMO */
          <Card tone="white" zone="A" padding="lg">
            <div className="nb-stack-5">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  borderBottom: 'var(--nb-border)',
                  paddingBottom: 'var(--nb-space-3)',
                }}
              >
                <div>
                  <span className="nb-mono" style={{ fontSize: '0.72rem', color: 'var(--nb-text-muted)' }}>
                    MERCHANT QRIS TERDETEKSI
                  </span>
                  <h2 className="nb-h2">{bill.merchantName}</h2>
                </div>
                <Badge tone={bill.status === 'PENDING' ? 'yellow' : bill.status === 'VERIFIED' ? 'green' : 'pink'}>
                  {bill.status === 'PENDING'
                    ? 'SIAP DIBAYAR'
                    : bill.status === 'VERIFIED'
                      ? 'SUDAH LUNAS'
                      : bill.status}
                </Badge>
              </div>

              {/* Nominal Utama */}
              <div className="nb-demo-amount-hero">
                <span className="nb-mono" style={{ fontSize: '0.75rem' }}>
                  TOTAL TAGIHAN QRIS ({bill.orderNumber})
                </span>
                <div className="nb-mono" style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1.15 }}>
                  {formatCurrency(bill.amount)}
                </div>
                <span className="nb-mono" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                  Ref: {bill.externalRef || bill.orderNumber} • Berlaku s/d {formatDate(bill.expiresAt, true)}
                </span>
              </div>

              {/* Item E-Book */}
              <div className="nb-stack-2">
                <h3 className="nb-h3">Rincian E-Book ({bill.items.length} judul)</h3>
                <ul className="nb-demo-items-list">
                  {bill.items.map((item) => (
                    <li key={item.ebookId} className="nb-demo-item-row">
                      <div style={{ minWidth: 0 }}>
                        <div className="nb-label">{item.title}</div>
                        <div className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
                          {item.author}
                        </div>
                      </div>
                      <span className="nb-mono" style={{ fontWeight: 700, flexShrink: 0 }}>
                        {formatCurrency(item.unitPrice)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Pemilih Dompet Demo */}
              {bill.status === 'PENDING' && (
                <div className="nb-stack-3">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Wallet size={18} strokeWidth={2.5} aria-hidden="true" />
                    <h3 className="nb-h3">Pilih Sumber Uang Demo</h3>
                  </div>

                  <div className="nb-demo-wallet-grid" role="radiogroup" aria-label="Pilih dompet demo">
                    {DEMO_WALLETS.map((wallet) => {
                      const active = selectedWallet === wallet.id;
                      return (
                        <button
                          key={wallet.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`nb-demo-wallet-option ${active ? 'is-selected' : ''}`}
                          onClick={() => setSelectedWallet(wallet.id)}
                          disabled={isPaying}
                        >
                          <span
                            className="nb-demo-wallet-check"
                            style={{ backgroundColor: active ? wallet.accent : 'var(--nb-white)' }}
                            aria-hidden="true"
                          >
                            {active ? '✓' : ''}
                          </span>
                          <span style={{ textAlign: 'left', minWidth: 0 }}>
                            <strong style={{ display: 'block', fontSize: '0.9rem' }}>
                              {wallet.name}
                            </strong>
                            <span
                              className="nb-mono"
                              style={{ fontSize: '0.7rem', color: 'var(--nb-text-muted)' }}
                            >
                              {wallet.subtitle}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {payError && (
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
                  <AlertTriangle size={18} strokeWidth={2.5} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p className="nb-body-sm" style={{ fontWeight: 600 }}>{payError}</p>
                </div>
              )}

              {/* Tombol Konfirmasi Bayar */}
              <div className="nb-cluster" style={{ justifyContent: 'space-between' }}>
                <Button
                  variant="secondary"
                  disabled={isPaying}
                  onClick={handleResetScan}
                >
                  Scan QR Lain
                </Button>

                {bill.status === 'PENDING' ? (
                  <Button
                    variant="primary"
                    size="lg"
                    isLoading={isPaying}
                    disabled={isPaying || demoDisabled}
                    onClick={() => void handlePayDemo()}
                    leftIcon={<ShieldCheck size={18} strokeWidth={2.25} aria-hidden="true" />}
                  >
                    {isPaying
                      ? 'Memproses ke Xendit Test Mode...'
                      : `Bayar ${formatCurrency(bill.amount)} (${getWalletLabel(selectedWallet)})`}
                  </Button>
                ) : (
                  <Link
                    to={ROUTES.LIBRARY}
                    className="nb-pressable"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: '48px',
                      paddingInline: '20px',
                      backgroundColor: 'var(--nb-green)',
                      fontFamily: 'var(--nb-font-heading)',
                      fontWeight: 700,
                    }}
                  >
                    Buka Pustaka Saya
                  </Link>
                )}
              </div>
            </div>
          </Card>
        ) : (
          /* STATE 1: AREA SCANNER QRIS (KAMERA LIVE / FOTO QR / TEMPEL KODE) */
          <Card tone="white" zone="B" padding="lg">
            <div className="nb-stack-5">
              {/* Pilihan Metode Input QR */}
              <div className="nb-demo-mode-tabs" role="tablist" aria-label="Metode pemindaian QRIS demo">
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'camera'}
                  className={`nb-demo-mode-tab ${inputMode === 'camera' ? 'is-active' : ''}`}
                  onClick={() => {
                    setInputMode('camera');
                    setLookupError(null);
                  }}
                >
                  <Camera size={16} strokeWidth={2.25} aria-hidden="true" />
                  <span>Kamera Live</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'photo'}
                  className={`nb-demo-mode-tab ${inputMode === 'photo' ? 'is-active' : ''}`}
                  onClick={() => {
                    stopCamera();
                    setInputMode('photo');
                    setLookupError(null);
                  }}
                >
                  <ImageIcon size={16} strokeWidth={2.25} aria-hidden="true" />
                  <span>Foto / Gambar QRIS</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'manual'}
                  className={`nb-demo-mode-tab ${inputMode === 'manual' ? 'is-active' : ''}`}
                  onClick={() => {
                    stopCamera();
                    setInputMode('manual');
                    setLookupError(null);
                  }}
                >
                  <Keyboard size={16} strokeWidth={2.25} aria-hidden="true" />
                  <span>Tempel Kode / No. Order</span>
                </button>
              </div>

              {/* Hidden file input untuk foto kamera HP / galeri */}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: 'none' }}
                onChange={(e) => void handlePhotoFileSelect(e)}
              />

              {/* PANEL 1: KAMERA LIVE */}
              {inputMode === 'camera' && (
                <div className="nb-stack-4">
                  <div className="nb-demo-viewfinder">
                    {isCameraActive ? (
                      <>
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          autoPlay
                          className="nb-demo-video"
                        />
                        <div className="nb-demo-reticle" aria-hidden="true" />
                        <div className="nb-demo-camera-pill">
                          Arahkan kamera ke kotak QRIS Checkout...
                        </div>
                      </>
                    ) : (
                      <div className="nb-demo-camera-placeholder">
                        <QrCode size={56} strokeWidth={2} aria-hidden="true" />
                        <p className="nb-label">Kamera Scanner Belum Aktif</p>
                        <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)', maxWidth: '380px' }}>
                          Tekan tombol di bawah untuk mengaktifkan kamera belakang HP dan memindai QRIS Dinamis pada layar Checkout.
                        </p>
                      </div>
                    )}
                    <canvas ref={canvasRef} style={{ display: 'none' }} />
                  </div>

                  {cameraError && (
                    <div
                      role="alert"
                      style={{
                        backgroundColor: 'var(--nb-orange)',
                        border: 'var(--nb-border-thin)',
                        padding: 'var(--nb-space-3)',
                      }}
                    >
                      <p className="nb-body-sm" style={{ fontWeight: 600 }}>
                        {cameraError}
                      </p>
                    </div>
                  )}

                  <div className="nb-cluster" style={{ justifyContent: 'center' }}>
                    {isCameraActive ? (
                      <Button
                        variant="destructive"
                        leftIcon={<CameraOff size={17} strokeWidth={2.25} aria-hidden="true" />}
                        onClick={stopCamera}
                      >
                        Matikan Kamera
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="lg"
                        disabled={demoDisabled || isLookingUp}
                        leftIcon={<Camera size={18} strokeWidth={2.25} aria-hidden="true" />}
                        onClick={() => void startCamera()}
                      >
                        Aktifkan Kamera Scanner
                      </Button>
                    )}

                    <Button
                      variant="secondary"
                      disabled={demoDisabled || isLookingUp}
                      leftIcon={<ImageIcon size={17} strokeWidth={2.25} aria-hidden="true" />}
                      onClick={() => photoInputRef.current?.click()}
                    >
                      Ambil Foto QRIS
                    </Button>
                  </div>
                </div>
              )}

              {/* PANEL 2: FOTO / GAMBAR QRIS */}
              {inputMode === 'photo' && (
                <div className="nb-demo-photo-box">
                  <ImageIcon size={44} strokeWidth={2} aria-hidden="true" />
                  <h2 className="nb-h3">Potret atau Pilih Gambar QRIS</h2>
                  <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)', maxWidth: '440px' }}>
                    Cocok jika HP terhubung lewat Wi-Fi lokal (HTTP tanpa HTTPS). Tombol ini langsung membuka kamera bawaan HP atau galeri, lalu membaca kode QRIS secara otomatis.
                  </p>
                  <Button
                    variant="primary"
                    size="lg"
                    isLoading={isLookingUp}
                    disabled={demoDisabled || isLookingUp}
                    leftIcon={<Camera size={18} strokeWidth={2.25} aria-hidden="true" />}
                    onClick={() => photoInputRef.current?.click()}
                  >
                    {isLookingUp ? 'Membaca Kode QRIS...' : 'Ambil Foto / Pilih Gambar QRIS'}
                  </Button>
                </div>
              )}

              {/* PANEL 3: TEMPEL STRING QRIS / NOMOR PESANAN */}
              {inputMode === 'manual' && (
                <form
                  className="nb-stack-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void performLookup(manualCode);
                  }}
                >
                  <label htmlFor="demo-qris-manual-input" className="nb-label">
                    Tempel String QRIS (`000201...`), Referensi (`PAY-ORD-...`), atau Nomor Pesanan (`ORD-...`)
                  </label>
                  <textarea
                    id="demo-qris-manual-input"
                    rows={3}
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="Contoh: 000201010212... atau ORD-1764691800000-ABC12"
                    className="nb-demo-textarea"
                    disabled={isLookingUp}
                  />
                  <div className="nb-cluster">
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      isLoading={isLookingUp}
                      disabled={demoDisabled || isLookingUp || !manualCode.trim()}
                      leftIcon={<RefreshCw size={17} strokeWidth={2.25} aria-hidden="true" />}
                    >
                      {isLookingUp ? 'Mencari Tagihan...' : 'Periksa Tagihan QRIS'}
                    </Button>
                  </div>
                </form>
              )}

              {lookupError && (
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
                  <AlertTriangle size={18} strokeWidth={2.5} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p className="nb-body-sm" style={{ fontWeight: 600 }}>{lookupError}</p>
                </div>
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
