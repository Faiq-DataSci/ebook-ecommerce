import type { Book, ReviewDistributionRow } from '../../../types/book.types';
import { RatingStars } from '../../../components/shared/RatingStars';
import { Card } from '../../../components/ui/Card';

interface ReviewSummaryCardProps {
  book?: Book;
  effectiveRating: number;
  effectiveReviewCount: number;
  starDistribution: ReviewDistributionRow[];
}

export function ReviewSummaryCard({
  effectiveRating,
  effectiveReviewCount,
  starDistribution,
}: ReviewSummaryCardProps) {
  const hasReviews = effectiveReviewCount > 0;

  return (
    <Card tone="white" zone="B" padding="lg">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))',
          gap: 'var(--nb-space-6)',
          alignItems: 'center',
        }}
      >
        {/* Kiri: Skor Utama & RatingStars Persegi */}
        <div
          style={{
            backgroundColor: 'var(--nb-paper)',
            border: 'var(--nb-border)',
            boxShadow: 'var(--nb-shadow-sm)',
            padding: 'var(--nb-space-5)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
            <span
              className="nb-mono"
              style={{
                fontSize: 'clamp(2.25rem, 3.5vw, 3rem)',
                fontWeight: 700,
                lineHeight: 1,
              }}
            >
              {hasReviews ? effectiveRating.toFixed(2).replace('.', ',') : '0,00'}
            </span>
            <span className="nb-mono" style={{ fontSize: '1rem', color: 'var(--nb-text-muted)', fontWeight: 700 }}>
              / 5,00
            </span>
          </div>

          <RatingStars
            rating={hasReviews ? effectiveRating : 0}
            reviewCount={effectiveReviewCount}
            size="md"
            hideValue
          />

          <p className="nb-body-sm" style={{ fontWeight: 600 }}>
            {hasReviews ? (
              <>
                Berdasarkan{' '}
                <span className="nb-mono" style={{ fontWeight: 700 }}>
                  {effectiveReviewCount}
                </span>{' '}
                ulasan pembaca
              </>
            ) : (
              'Belum ada ulasan pembaca untuk e-book ini'
            )}
          </p>
        </div>

        {/* Kanan: Batang Distribusi 5 Bintang s/d 1 Bintang */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
            <span className="nb-label">Distribusi Penilaian Pembaca</span>
            <span className="nb-mono" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)' }}>
              {effectiveReviewCount} Total Ulasan
            </span>
          </div>

          {starDistribution.map((row) => (
            <div
              key={row.star}
              style={{
                display: 'grid',
                gridTemplateColumns: '48px 1fr 78px',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span className="nb-mono" style={{ fontWeight: 700, fontSize: '0.8125rem' }}>
                {row.star} ★
              </span>

              <div
                aria-hidden="true"
                style={{
                  height: '16px',
                  backgroundColor: 'var(--nb-paper)',
                  border: '2px solid var(--nb-black)',
                  borderRadius: 0,
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    width: `${row.percent}%`,
                    height: '100%',
                    backgroundColor:
                      row.star === 5
                        ? 'var(--nb-yellow)'
                        : row.star === 4
                          ? 'var(--nb-green)'
                          : row.star === 3
                            ? 'var(--nb-blue)'
                            : row.star === 2
                              ? 'var(--nb-orange)'
                              : 'var(--nb-pink)',
                    borderRight: row.percent > 0 && row.percent < 100 ? '2px solid var(--nb-black)' : 'none',
                  }}
                />
              </div>

              <span
                className="nb-mono"
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textAlign: 'right',
                  color: 'var(--nb-text-muted)',
                }}
              >
                {row.percent}% ({row.count})
              </span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
