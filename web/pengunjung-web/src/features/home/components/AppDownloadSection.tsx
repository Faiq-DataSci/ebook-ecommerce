import { useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Smartphone,
  UserCheck,
  UserRound,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { APP_CONFIG } from '../../../constants/app.constants';
import { useAuth } from '../../auth/hooks/useAuth';

interface QrVectorGeometry {
  viewBoxSize: number;
  pathData: string;
}

function buildQrPath(data: Uint8Array, size: number, margin: number): string {
  const segments: string[] = [];
  let moveBy = 0;
  let newRow = false;
  let lineLength = 0;

  for (let i = 0; i < data.length; i += 1) {
    const col = i % size;
    const row = Math.floor(i / size);

    if (col === 0 && !newRow) {
      newRow = true;
    }

    if (data[i]) {
      lineLength += 1;

      if (!(i > 0 && col > 0 && data[i - 1])) {
        if (newRow) {
          segments.push(`M${col + margin} ${0.5 + row + margin}`);
        } else {
          segments.push(`m${moveBy} 0`);
        }
        moveBy = 0;
        newRow = false;
      }

      if (!(col + 1 < size && data[i + 1])) {
        segments.push(`h${lineLength}`);
        lineLength = 0;
      }
    } else {
      moveBy += 1;
    }
  }

  return segments.join('');
}

export function AppDownloadSection() {
  const { isAuthenticated, customer } = useAuth();
  const reduceMotion = useReducedMotion();

  const [downloadStarted, setDownloadStarted] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  const { VERSION, FILE_NAME, DOWNLOAD_URL, FILE_SIZE, PLATFORM } =
    APP_CONFIG.ANDROID_APP;

  const qrGeometry = useMemo<QrVectorGeometry | null>(() => {
    const trimmed = DOWNLOAD_URL.trim();
    if (!trimmed) return null;
    try {
      const margin = 3;
      const qr = QRCode.create(trimmed, { errorCorrectionLevel: 'M' });
      const moduleCount = qr.modules.size;
      return {
        viewBoxSize: moduleCount + margin * 2,
        pathData: buildQrPath(qr.modules.data, moduleCount, margin),
      };
    } catch {
      return null;
    }
  }, [DOWNLOAD_URL]);

  const handleDownloadClick = () => {
    setDownloadStarted(true);
  };

  const handleCopyLink = async () => {
    const markCopied = () => {
      setCopyStatus('copied');
      window.setTimeout(() => {
        setCopyStatus((prev) => (prev === 'copied' ? 'idle' : prev));
      }, 3000);
    };

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(DOWNLOAD_URL);
        markCopied();
        return;
      }
    } catch {
      // Lanjut ke fallback penyalinan dokumen bila izin Clipboard API terbatas
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = DOWNLOAD_URL;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (copied) {
        markCopied();
        return;
      }
    } catch {
      // Abaikan dan tampilkan pesan panduan salin manual
    }

    setCopyStatus('error');
  };

  return (
    <section
      id="download-app"
      aria-labelledby="download-app-heading"
      className="nb-section nb-app-download-section"
    >
      <div className="nb-container">
        <motion.div
          className="nb-app-download-shell"
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          {/* Bar Identitas Rilis */}
          <div className="nb-app-download-strip">
            <div className="nb-app-download-strip-title">
              <Smartphone size={16} strokeWidth={2.5} aria-hidden="true" />
              <span>Aplikasi Android {APP_CONFIG.BRAND_NAME}</span>
            </div>
            <div className="nb-app-download-strip-meta nb-mono">
              <span>{VERSION}</span>
              {FILE_SIZE && (
                <>
                  <span aria-hidden="true">/</span>
                  <span>{FILE_SIZE}</span>
                </>
              )}
              <span aria-hidden="true">/</span>
              <span>Unduh Langsung APK</span>
            </div>
          </div>

          {/* Konten Utama & Panel QR */}
          <div className="nb-app-download-grid">
            {/* Kolom Kiri: Aksi Unduh Utama */}
            <div className="nb-app-download-main">
              <div className="nb-app-download-copy">
                <h2 id="download-app-heading" className="nb-h1">
                  Pasang Aplikasi {APP_CONFIG.BRAND_NAME} Langsung di Android
                </h2>
                <p className="nb-body nb-app-download-desc">
                  Unduh berkas APK langsung dari halaman ini tanpa perlu membuka
                  GitHub. Baca koleksi e-book PDF, lihat rekomendasi pilihan, dan
                  pantau pesanan QRIS langsung dari ponsel Android Anda.
                </p>
              </div>

              {/* Keterangan Status Akses: Tanpa Akun vs Pakai Akun */}
              <div className="nb-app-download-access-note">
                {isAuthenticated && customer ? (
                  <>
                    <span className="nb-app-download-access-icon nb-app-download-access-icon--auth" aria-hidden="true">
                      <UserCheck size={16} strokeWidth={2.5} />
                    </span>
                    <p className="nb-body-sm">
                      <strong>Tersinkron dengan akun {customer.email}:</strong>{' '}
                      setelah aplikasi terpasang, masuk memakai akun yang sama
                      untuk membuka Pustaka Saya dan riwayat pesanan Anda.
                    </p>
                  </>
                ) : (
                  <>
                    <span className="nb-app-download-access-icon" aria-hidden="true">
                      <UserRound size={16} strokeWidth={2.5} />
                    </span>
                    <p className="nb-body-sm">
                      <strong>Bisa diunduh tanpa akun:</strong> pengunjung dapat
                      mengunduh dan memasang aplikasi sekarang juga, lalu
                      menjelajahi katalog atau masuk akun kapan saja di ponsel.
                    </p>
                  </>
                )}
              </div>

              {/* Ringkasan Spesifikasi Nyata */}
              <dl className="nb-app-download-specs">
                <div className="nb-app-download-spec-item">
                  <dt className="nb-label">Platform</dt>
                  <dd className="nb-mono">{PLATFORM}</dd>
                </div>
                <div className="nb-app-download-spec-item">
                  <dt className="nb-label">Versi Rilis</dt>
                  <dd className="nb-mono">{VERSION}</dd>
                </div>
                {FILE_SIZE && (
                  <div className="nb-app-download-spec-item">
                    <dt className="nb-label">Ukuran Berkas</dt>
                    <dd className="nb-mono">{FILE_SIZE}</dd>
                  </div>
                )}
              </dl>

              {/* Tombol Unduh Langsung + Panduan Pasang */}
              <div className="nb-app-download-actions">
                <a
                  href={DOWNLOAD_URL}
                  download={FILE_NAME}
                  rel="noopener noreferrer"
                  onClick={handleDownloadClick}
                  className="nb-pressable nb-app-download-cta"
                >
                  <Download size={19} strokeWidth={2.5} aria-hidden="true" />
                  <span>Unduh APK Android ({VERSION})</span>
                </a>

                <button
                  type="button"
                  onClick={() => setShowInstallGuide((prev) => !prev)}
                  aria-expanded={showInstallGuide}
                  aria-controls="nb-app-install-guide"
                  className="nb-pressable nb-app-download-secondary-btn"
                >
                  <span>Cara Pasang APK</span>
                  {showInstallGuide ? (
                    <ChevronUp size={17} strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={17} strokeWidth={2.5} aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Umpan Balik Saat Unduhan Dimulai */}
              {downloadStarted && (
                <div
                  role="status"
                  aria-live="polite"
                  className="nb-app-download-feedback"
                >
                  <Check size={17} strokeWidth={2.75} aria-hidden="true" />
                  <p className="nb-body-sm">
                    Unduhan <code className="nb-app-download-code">{FILE_NAME}</code>{' '}
                    dimulai di peramban Anda. Jika belum berjalan otomatis, klik
                    tombol unduh sekali lagi atau gunakan tautan di samping.
                  </p>
                </div>
              )}

              {/* Panduan Pemasangan APK (Toggle) */}
              {showInstallGuide && (
                <div
                  id="nb-app-install-guide"
                  className="nb-app-install-guide"
                >
                  <h3 className="nb-label nb-app-install-guide-title">
                    Langkah Pemasangan di Ponsel Android
                  </h3>
                  <ol className="nb-app-install-steps">
                    <li className="nb-body-sm">
                      Setelah unduhan selesai, ketuk berkas{' '}
                      <code className="nb-app-download-code">{FILE_NAME}</code>{' '}
                      dari notifikasi atau folder Unduhan (Downloads).
                    </li>
                    <li className="nb-body-sm">
                      Jika Android meminta izin pemasangan aplikasi dari luar
                      Play Store, aktifkan izin untuk peramban Anda lalu ketuk{' '}
                      <strong>Pasang (Install)</strong>.
                    </li>
                    <li className="nb-body-sm">
                      Buka aplikasi {APP_CONFIG.BRAND_NAME}. Anda dapat langsung
                      menjelajahi katalog atau masuk akun pelanggan untuk
                      mengakses Pustaka Saya.
                    </li>
                  </ol>
                </div>
              )}
            </div>

            {/* Kolom Kanan: QR Pindai Ponsel & Salin Tautan */}
            <aside
              aria-label="Kode QR dan detail berkas APK Android"
              className="nb-app-download-aside"
            >
              <div className="nb-app-qr-card">
                {qrGeometry ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    role="img"
                    aria-label={`Kode QR unduh langsung ${FILE_NAME}`}
                    viewBox={`0 0 ${qrGeometry.viewBoxSize} ${qrGeometry.viewBoxSize}`}
                    shapeRendering="crispEdges"
                    className="nb-app-qr-svg"
                    width={168}
                    height={168}
                  >
                    <title>Kode QR unduh langsung {FILE_NAME}</title>
                    <rect
                      width={qrGeometry.viewBoxSize}
                      height={qrGeometry.viewBoxSize}
                      fill="#FFFFFF"
                    />
                    <path
                      d={qrGeometry.pathData}
                      stroke="#000000"
                      strokeWidth={1}
                    />
                  </svg>
                ) : (
                  <div className="nb-app-qr-fallback" role="status">
                    <span className="nb-mono">Kode QR belum tersedia</span>
                  </div>
                )}
              </div>

              <div className="nb-app-aside-meta">
                <h3 className="nb-h3">Pindai di Ponsel Android</h3>
                <p className="nb-body-sm nb-app-aside-text">
                  Arahkan kamera HP Android ke kode QR untuk langsung mengunduh
                  berkas instalasi tanpa mengetik tautan.
                </p>

                <div className="nb-app-file-box">
                  <span className="nb-app-file-label">Nama Berkas</span>
                  <code className="nb-mono nb-app-file-name">{FILE_NAME}</code>
                </div>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="nb-pressable nb-app-copy-btn"
                >
                  {copyStatus === 'copied' ? (
                    <>
                      <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                      <span>Tautan Unduhan Disalin</span>
                    </>
                  ) : (
                    <>
                      <Copy size={16} strokeWidth={2.25} aria-hidden="true" />
                      <span>Salin Tautan Langsung</span>
                    </>
                  )}
                </button>

                {copyStatus === 'error' && (
                  <p role="alert" className="nb-body-sm nb-app-copy-error">
                    Gagal menyalin otomatis. Tekan lama atau klik kanan tombol
                    Unduh APK untuk menyalin tautan.
                  </p>
                )}
              </div>
            </aside>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
