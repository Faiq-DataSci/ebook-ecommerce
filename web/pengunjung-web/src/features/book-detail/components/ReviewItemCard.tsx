import { Pencil, ShieldCheck, Trash2, UserCheck } from 'lucide-react';
import type { BookReview } from '../../../types/book.types';
import { formatDate } from '../../../utils/formatDate';
import { RatingStars } from '../../../components/shared/RatingStars';
import { Badge, SimulationBadge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { ACCENT_BG_MAP } from '../utils/book-review.utils';

interface ReviewItemCardProps {
  review: BookReview;
  isOwnReview?: boolean;
  isDeleting?: boolean;
  onEditOwnReview?: () => void;
  onDeleteOwnReview?: () => void;
}

export function ReviewItemCard({
  review,
  isOwnReview = false,
  isDeleting = false,
  onEditOwnReview,
  onDeleteOwnReview,
}: ReviewItemCardProps) {
  const wasEdited =
    Boolean(review.updatedAt) &&
    review.updatedAt !== review.createdAt;

  return (
    <article
      className="ebook-card"
      style={{
        backgroundColor: 'var(--nb-white)',
        padding: 'var(--nb-space-5)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 'var(--nb-space-4)',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Baris Atas: Profil Pengulas & Status Verifikasi */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '10px',
            borderBottom: 'var(--nb-border-thin)',
            paddingBottom: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <span
              aria-hidden="true"
              style={{
                width: '40px',
                height: '40px',
                backgroundColor: ACCENT_BG_MAP[review.accentColor] ?? 'var(--nb-yellow)',
                border: '2px solid var(--nb-black)',
                boxShadow: '2px 2px 0 0 var(--nb-black)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--nb-font-display)',
                fontWeight: 800,
                fontSize: '1rem',
                flexShrink: 0,
              }}
            >
              {review.reviewerName.charAt(0).toUpperCase()}
            </span>
            <div style={{ minWidth: 0 }}>
              <p className="nb-label" style={{ fontSize: '0.9375rem', wordBreak: 'break-word' }}>
                {review.reviewerName}
              </p>
              <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
                {review.reviewerRole}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {isOwnReview && <Badge tone="yellow">Ulasan Anda</Badge>}
            {review.isVerifiedPurchase ? (
              <Badge tone="green">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <ShieldCheck size={13} strokeWidth={2.5} aria-hidden="true" />
                  Pembeli Terverifikasi
                </span>
              </Badge>
            ) : (
              <Badge tone="blue">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <UserCheck size={13} strokeWidth={2.5} aria-hidden="true" />
                  Ulasan Pelanggan
                </span>
              </Badge>
            )}
            {review.isSimulation && <SimulationBadge />}
          </div>
        </div>

        {/* RatingStars Persegi & Tanggal */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <RatingStars rating={review.rating} size="sm" />
          <span className="nb-mono" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
            {formatDate(review.updatedAt || review.createdAt)}
            {wasEdited ? ' (Diperbarui)' : ''}
          </span>
        </div>

        {/* Judul & Isi Ulasan */}
        <div>
          <h3 className="nb-h4" style={{ marginBottom: '6px', wordBreak: 'break-word' }}>
            {review.title}
          </h3>
          <p className="nb-body-sm" style={{ lineHeight: 1.6, wordBreak: 'break-word', whiteSpace: 'pre-line' }}>
            {review.comment}
          </p>
        </div>
      </div>

      {/* Footer Kartu: Hanya Aksi Edit / Hapus untuk Ulasan Milik Sendiri */}
      {isOwnReview && (onEditOwnReview || onDeleteOwnReview) && (
        <div
          style={{
            borderTop: 'var(--nb-border-thin)',
            paddingTop: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          {onEditOwnReview && (
            <Button
              type="button"
              variant="secondary"
              disabled={isDeleting}
              onClick={onEditOwnReview}
              leftIcon={<Pencil size={14} strokeWidth={2.5} aria-hidden="true" />}
            >
              Edit Ulasan
            </Button>
          )}
          {onDeleteOwnReview && (
            <Button
              type="button"
              variant="destructive"
              isLoading={isDeleting}
              onClick={onDeleteOwnReview}
              leftIcon={<Trash2 size={14} strokeWidth={2.5} aria-hidden="true" />}
            >
              Hapus
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
