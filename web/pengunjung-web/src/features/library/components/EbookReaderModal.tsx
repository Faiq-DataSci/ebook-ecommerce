import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Lock, RefreshCw } from 'lucide-react';
import type { PurchasedBookAccess } from '../../../types/order.types';
import { orderService } from '../../../services/order.service';
import {
  AccessStatusBadge,
  Badge,
  SimulationBadge,
} from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Spinner } from '../../../components/ui/Spinner';

interface EbookReaderModalProps {
  item: PurchasedBookAccess | null;
  onClose: () => void;
}

export function EbookReaderModal({ item, onClose }: EbookReaderModalProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [expiresIn, setExpiresIn] = useState<number>(60);
  const [readerState, setReaderState] = useState<
    'idle' | 'loading' | 'ready' | 'error'
  >('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const requestSignedPdf = useCallback(async (bookId: string) => {
    setReaderState('loading');
    setErrorMessage('');
    try {
      const result = await orderService.getSignedAccessUrl(bookId);
      if (!result?.signedUrl) {
        setErrorMessage(
          'Signed URL PDF tidak tersedia. Pastikan sesi pelanggan aktif dan hak akses e-book belum dicabut.',
        );
        setReaderState('error');
        return;
      }
      setSignedUrl(result.signedUrl);
      setExpiresIn(result.expiresIn);
      setReaderState('ready');
    } catch {
      setErrorMessage(
        'Gagal meminta signed URL PDF dari backend. Silakan coba muat ulang.',
      );
      setReaderState('error');
    }
  }, []);

  useEffect(() => {
    if (!item || item.isSimulation) {
      return;
    }

    let active = true;
    orderService
      .getSignedAccessUrl(item.bookId)
      .then((result) => {
        if (!active) return;
        if (!result?.signedUrl) {
          setErrorMessage(
            'Signed URL PDF tidak tersedia. Pastikan sesi pelanggan aktif dan hak akses e-book belum dicabut.',
          );
          setReaderState('error');
          return;
        }
        setSignedUrl(result.signedUrl);
        setExpiresIn(result.expiresIn);
        setReaderState('ready');
      })
      .catch(() => {
        if (!active) return;
        setErrorMessage(
          'Gagal meminta signed URL PDF dari backend. Silakan coba muat ulang.',
        );
        setReaderState('error');
      });

    return () => {
      active = false;
    };
  }, [item]);

  const isLiveBook = Boolean(item && !item.isSimulation);
  const effectiveState =
    !item || item.isSimulation
      ? 'idle'
      : readerState === 'idle'
        ? 'loading'
        : readerState;

  return (
    <Modal
      isOpen={item !== null}
      onClose={() => {
        setSignedUrl(null);
        setReaderState('idle');
        setErrorMessage('');
        onClose();
      }}
      title={item ? `Pembaca E-Book: ${item.title}` : 'Pembaca E-Book'}
      footer={
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            width: '100%',
          }}
        >
          {isLiveBook && item ? (
            <Button
              variant="secondary"
              onClick={() => requestSignedPdf(item.bookId)}
              disabled={effectiveState === 'loading'}
              leftIcon={<RefreshCw size={16} strokeWidth={2.25} aria-hidden="true" />}
            >
              Perbarui Signed URL
            </Button>
          ) : (
            <span />
          )}

          <Button
            variant="primary"
            onClick={() => {
              setSignedUrl(null);
              setReaderState('idle');
              setErrorMessage('');
              onClose();
            }}
          >
            Tutup Pembaca
          </Button>
        </div>
      }
    >
      {item && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {item.isSimulation ? (
              <SimulationBadge />
            ) : (
              <Badge
                tone="blue"
                icon={<Lock size={14} strokeWidth={2.25} aria-hidden="true" />}
              >
                Bucket Privat (Signed URL {expiresIn} dtk)
              </Badge>
            )}
            <AccessStatusBadge status={item.accessStatus} />
          </div>

          {item.isSimulation ? (
            <>
              <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
                Mode DATA SIMULASI: pada sesi backend terhubung, pembaca ini
                meminta signed URL berjangka waktu singkat dari endpoint{' '}
                <code>GET /api/v1/ebooks/:id/access-url</code> setelah
                memvalidasi kepemilikan EbookAccess.
              </p>

              <div
                style={{
                  backgroundColor: 'var(--nb-paper)',
                  border: 'var(--nb-border)',
                  padding: 'var(--nb-space-5)',
                }}
              >
                <p
                  className="nb-mono"
                  style={{ fontSize: '0.75rem', marginBottom: '8px' }}
                >
                  CUPLIKAN ISI BUKU CONTOH ({item.orderNumber})
                </p>
                <p className="nb-body">{item.previewExcerpt}</p>
              </div>
            </>
          ) : effectiveState === 'loading' ? (
            <Spinner label="Meminta signed URL sementara dari bucket privat Supabase..." />
          ) : effectiveState === 'error' ? (
            <div
              role="alert"
              style={{
                backgroundColor: 'var(--nb-pink)',
                border: 'var(--nb-border-thin)',
                padding: 'var(--nb-space-4)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={18} strokeWidth={2.5} aria-hidden="true" />
                <span className="nb-label">Gagal Membuka Berkas PDF Privat</span>
              </div>
              <p className="nb-body-sm">{errorMessage}</p>
              <div>
                <Button
                  variant="secondary"
                  onClick={() => requestSignedPdf(item.bookId)}
                >
                  Coba Minta Ulang Signed URL
                </Button>
              </div>
            </div>
          ) : signedUrl ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
                Tautan baca sementara berlaku {expiresIn} detik dari bucket privat
                dan hanya tersedia untuk akun pemilik hak akses.
              </p>
              <div
                style={{
                  width: '100%',
                  height: '60vh',
                  minHeight: '360px',
                  border: 'var(--nb-border)',
                  backgroundColor: 'var(--nb-paper)',
                }}
              >
                <iframe
                  src={`${signedUrl}#toolbar=0`}
                  title={`Pembaca PDF ${item.title}`}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    display: 'block',
                  }}
                />
              </div>
            </div>
          ) : null}
        </div>
      )}
    </Modal>
  );
}
