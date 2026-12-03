import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  LogIn,
  MessageSquarePlus,
  Pencil,
  RefreshCw,
} from 'lucide-react';
import type {
  Book,
  BookReview,
  BookReviewSummary,
} from '../../../types/book.types';
import { ROUTES } from '../../../constants/routes';
import { reviewService } from '../../../services/review.service';
import { useAuth } from '../../auth/hooks/useAuth';
import { Badge, SimulationBadge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Spinner } from '../../../components/ui/Spinner';
import {
  type ReviewFilter,
  type ReviewSort,
} from '../utils/book-review.utils';
import { ReviewSummaryCard } from './ReviewSummaryCard';
import { ReviewForm } from './ReviewForm';
import { ReviewItemCard } from './ReviewItemCard';

interface BookReviewsSectionProps {
  book: Book;
  isVerifiedOwner: boolean;
  onSummaryChange?: (summary: BookReviewSummary) => void;
}

const EMPTY_SUMMARY: BookReviewSummary = {
  averageRating: 0,
  totalReviews: 0,
  distribution: [
    { star: 5, count: 0, percent: 0 },
    { star: 4, count: 0, percent: 0 },
    { star: 3, count: 0, percent: 0 },
    { star: 2, count: 0, percent: 0 },
    { star: 1, count: 0, percent: 0 },
  ],
};

export function BookReviewsSection({
  book,
  isVerifiedOwner,
  onSummaryChange,
}: BookReviewsSectionProps) {
  const {
    customer,
    isAuthenticated,
    showAuthSimulationUi,
    loginWithDemoAccount,
  } = useAuth();

  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [summary, setSummary] = useState<BookReviewSummary>(EMPTY_SUMMARY);
  const [isSimulationData, setIsSimulationData] = useState(false);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeFilter, setActiveFilter] = useState<ReviewFilter>('all');
  const [sortBy, setSortBy] = useState<ReviewSort>('newest');

  // State form tulis / ubah ulasan
  const [showForm, setShowForm] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newTitle, setNewTitle] = useState('');
  const [newComment, setNewComment] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  const bookRef = useRef(book);
  useEffect(() => {
    bookRef.current = book;
  }, [book]);

  const fetchReviews = useCallback(async () => {
    setLoadState('loading');
    setLoadError(null);
    try {
      const result = await reviewService.getBookReviews(bookRef.current);
      setReviews(result.items);
      setSummary(result.summary);
      setIsSimulationData(result.isSimulation);
      setLoadState('ready');
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat rating dan ulasan pembaca.',
      );
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    let active = true;

    reviewService
      .getBookReviews(bookRef.current)
      .then((result) => {
        if (!active) return;
        setReviews(result.items);
        setSummary(result.summary);
        setIsSimulationData(result.isSimulation);
        setLoadState('ready');
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat rating dan ulasan pembaca.',
        );
        setLoadState('error');
      });

    return () => {
      active = false;
    };
  }, [book.id, book.isSimulation]);

  const customerId = customer?.id;
  const myReview = useMemo(() => {
    if (!isAuthenticated || !customerId) return null;
    return reviews.find((rev) => rev.userId === customerId) ?? null;
  }, [reviews, isAuthenticated, customerId]);

  const filteredAndSortedReviews = useMemo(() => {
    const filtered = reviews.filter((rev) => {
      if (activeFilter === '5') return rev.rating === 5;
      if (activeFilter === '4') return rev.rating === 4;
      if (activeFilter === 'verified') return rev.isVerifiedPurchase;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'highest') {
        if (b.rating !== a.rating) return b.rating - a.rating;
      } else if (sortBy === 'lowest') {
        if (a.rating !== b.rating) return a.rating - b.rating;
      }
      const timeA = new Date(a.updatedAt || a.createdAt).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt).getTime();
      return timeB - timeA;
    });
  }, [reviews, activeFilter, sortBy]);

  const openReviewForm = () => {
    setFeedbackMessage(null);
    setFormError(null);
    if (myReview) {
      setNewRating(myReview.rating);
      setNewTitle(myReview.title);
      setNewComment(myReview.comment);
    } else {
      setNewRating(5);
      setNewTitle('');
      setNewComment('');
    }
    setShowForm(true);
  };

  const handleToggleForm = () => {
    if (showForm) {
      setShowForm(false);
      setFormError(null);
      return;
    }
    openReviewForm();
  };

  const handleSubmitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFeedbackMessage(null);

    if (newTitle.trim().length < 3) {
      setFormError('Judul ringkas ulasan minimal terdiri dari 3 karakter.');
      return;
    }
    if (newComment.trim().length < 10) {
      setFormError('Isi ulasan produk minimal terdiri dari 10 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await reviewService.submitBookReview(
        book,
        {
          rating: newRating,
          title: newTitle.trim(),
          comment: newComment.trim(),
        },
        {
          userId: customer?.id ?? 'sim-customer',
          reviewerName: customer?.fullName ?? 'Pelanggan',
          isVerifiedOwner,
        },
      );

      setReviews((prev) => {
        const exists = prev.some((item) => item.id === result.review.id || (result.review.userId && item.userId === result.review.userId));
        if (exists) {
          return prev.map((item) =>
            item.id === result.review.id || (result.review.userId && item.userId === result.review.userId)
              ? result.review
              : item,
          );
        }
        return [result.review, ...prev];
      });
      setSummary(result.summary);
      setIsSimulationData(result.isSimulation);
      onSummaryChange?.(result.summary);

      setShowForm(false);
      setFeedbackMessage(
        result.isUpdated
          ? result.isSimulation
            ? 'Ulasan diperbarui (DATA SIMULASI).'
            : 'Rating dan ulasan Anda telah diperbarui.'
          : result.isSimulation
            ? 'Ulasan disimpan (DATA SIMULASI). Terima kasih atas penilaian Anda.'
            : 'Rating dan ulasan Anda telah disimpan. Terima kasih atas penilaian Anda.',
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan rating dan ulasan Anda.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteOwnReview = async () => {
    if (!customer?.id) return;
    setIsDeleting(true);
    setFormError(null);
    setFeedbackMessage(null);
    try {
      const result = await reviewService.deleteMyBookReview(book, customer.id);
      setReviews((prev) =>
        prev.filter(
          (item) =>
            item.id !== result.deletedReviewId && item.userId !== customer.id,
        ),
      );
      setSummary(result.summary);
      setIsSimulationData(result.isSimulation);
      onSummaryChange?.(result.summary);
      setShowForm(false);
      setFeedbackMessage('Ulasan Anda telah dihapus.');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal menghapus ulasan Anda.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDemoLoginForReview = async () => {
    setIsDemoLoading(true);
    try {
      await loginWithDemoAccount();
      setShowForm(true);
    } finally {
      setIsDemoLoading(false);
    }
  };

  return (
    <section
      id="ulasan-produk"
      aria-label="Ulasan Produk dan Penilaian Pembaca"
      style={{
        marginTop: 'var(--nb-space-10)',
        paddingTop: 'var(--nb-space-8)',
        borderTop: 'var(--nb-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--nb-space-6)',
      }}
    >
      {/* Header Seksi Ulasan Produk */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 'var(--nb-space-4)',
        }}
      >
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
            {isSimulationData && <SimulationBadge />}
            <Badge tone="yellow">Rating &amp; Ulasan Pembeli</Badge>
            <Badge tone="lavender">Penilaian Pembaca</Badge>
          </div>
          <h2 className="nb-h2">Rating &amp; Ulasan Pembeli</h2>
          <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)', marginTop: '4px' }}>
            {isAuthenticated
              ? 'Lihat penilaian pembaca lain atau bagikan rating dan ulasan Anda untuk e-book ini.'
              : 'Tinjau hasil rating dan ulasan pembaca. Masuk ke akun pelanggan untuk ikut memberi rating dan ulasan.'}
          </p>
        </div>

        {isAuthenticated ? (
          <Button
            type="button"
            variant={showForm ? 'secondary' : 'primary'}
            leftIcon={
              myReview ? (
                <Pencil size={17} strokeWidth={2.25} aria-hidden="true" />
              ) : (
                <MessageSquarePlus size={18} strokeWidth={2.25} aria-hidden="true" />
              )
            }
            onClick={handleToggleForm}
          >
            {showForm
              ? 'Tutup Formulir Ulasan'
              : myReview
                ? 'Edit Ulasan Saya'
                : 'Beri Rating & Ulasan'}
          </Button>
        ) : (
          <Link
            to={`${ROUTES.LOGIN}?redirect=${encodeURIComponent(ROUTES.BOOK_DETAIL(book.id))}`}
            className="nb-pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              minHeight: '44px',
              paddingInline: '16px',
              backgroundColor: 'var(--nb-yellow)',
              color: 'var(--nb-black)',
              border: 'var(--nb-border)',
              boxShadow: 'var(--nb-shadow-sm)',
              fontFamily: 'var(--nb-font-heading)',
              fontSize: '0.875rem',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <LogIn size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>Masuk untuk Beri Ulasan</span>
          </Link>
        )}
      </div>

      {/* Notifikasi Sukses */}
      {feedbackMessage && (
        <div
          role="status"
          style={{
            backgroundColor: 'var(--nb-green)',
            border: 'var(--nb-border)',
            boxShadow: 'var(--nb-shadow-sm)',
            padding: 'var(--nb-space-4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <CheckCircle2 size={20} strokeWidth={2.5} aria-hidden="true" />
            <p className="nb-label">{feedbackMessage}</p>
          </div>
          {isSimulationData && <SimulationBadge />}
        </div>
      )}

      {/* Error Memuat Ulasan */}
      {loadState === 'error' && (
        <Card tone="pink" zone="C" padding="md">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <AlertTriangle size={20} strokeWidth={2.5} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <h3 className="nb-h4">Gagal Memuat Ulasan Pembeli</h3>
                <p className="nb-body-sm">{loadError}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={fetchReviews}
              leftIcon={<RefreshCw size={15} strokeWidth={2.25} aria-hidden="true" />}
            >
              Muat Ulang
            </Button>
          </div>
        </Card>
      )}

      {loadState === 'loading' ? (
        <Spinner label="Memuat rating dan ulasan pembaca..." />
      ) : (
        <>
          {/* Panel Formulir Tulis / Edit Ulasan (Langsung Terlihat di Atas Ringkasan saat Dibuka) */}
          {showForm && (
            <ReviewForm
              book={book}
              customer={customer}
              isAuthenticated={isAuthenticated}
              isVerifiedOwner={isVerifiedOwner}
              isEditingExisting={Boolean(myReview)}
              isSimulationMode={isSimulationData}
              showAuthSimulationUi={showAuthSimulationUi}
              newRating={newRating}
              onRatingChange={(star) => setNewRating(star)}
              newTitle={newTitle}
              onTitleChange={(val) => {
                setNewTitle(val);
                if (formError) setFormError(null);
              }}
              newComment={newComment}
              onCommentChange={(val) => {
                setNewComment(val);
                if (formError) setFormError(null);
              }}
              formError={formError}
              isSubmitting={isSubmitting}
              isDemoLoading={isDemoLoading}
              onSubmit={handleSubmitReview}
              onCancel={() => {
                setShowForm(false);
                setFormError(null);
              }}
              onDemoLogin={handleDemoLoginForReview}
            />
          )}

          {/* Panel Ringkasan Rating & Distribusi Bintang */}
          <ReviewSummaryCard
            book={book}
            effectiveRating={summary.averageRating}
            effectiveReviewCount={summary.totalReviews}
            starDistribution={summary.distribution}
          />

          {/* Baris Filter & Pengurutan (Tampil bila ada ulasan) */}
          {reviews.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                backgroundColor: 'var(--nb-paper)',
                border: 'var(--nb-border-thin)',
                padding: '12px 16px',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                <span className="nb-label" style={{ fontSize: '0.8125rem' }}>
                  Saring:
                </span>
                {(
                  [
                    { id: 'all', label: `Semua (${reviews.length})` },
                    { id: '5', label: '5 Bintang' },
                    { id: '4', label: '4 Bintang' },
                    { id: 'verified', label: 'Pembeli Terverifikasi' },
                  ] as const
                ).map((chip) => {
                  const isActive = activeFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setActiveFilter(chip.id)}
                      className="nb-pressable"
                      aria-pressed={isActive}
                      style={{
                        minHeight: '44px',
                        paddingInline: '12px',
                        backgroundColor: isActive ? 'var(--nb-yellow)' : 'var(--nb-white)',
                        color: 'var(--nb-black)',
                        fontFamily: 'var(--nb-font-heading)',
                        fontSize: '0.8125rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label htmlFor="review-sort-select" className="nb-label" style={{ fontSize: '0.8125rem' }}>
                  Urutkan:
                </label>
                <select
                  id="review-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as ReviewSort)}
                  style={{
                    minHeight: '44px',
                    paddingInline: '10px',
                    backgroundColor: 'var(--nb-white)',
                    border: '2px solid var(--nb-black)',
                    borderRadius: 0,
                    boxShadow: '2px 2px 0 0 var(--nb-black)',
                    fontFamily: 'var(--nb-font-heading)',
                    fontSize: '0.8125rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <option value="newest">Terbaru</option>
                  <option value="highest">Rating Tertinggi</option>
                  <option value="lowest">Rating Terendah</option>
                </select>
              </div>
            </div>
          )}

          {/* Daftar Kartu Ulasan atau Empty State */}
          {reviews.length === 0 ? (
            <Card tone="white" zone="C" padding="lg">
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: '10px',
                }}
              >
                <h3 className="nb-h3">Belum Ada Ulasan Pembeli</h3>
                <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
                  {isAuthenticated
                    ? 'Jadilah pembaca pertama yang memberikan rating dan ulasan untuk e-book ini.'
                    : 'Belum ada ulasan untuk e-book ini. Masuk ke akun pelanggan untuk menjadi pengulas pertama.'}
                </p>
                {isAuthenticated ? (
                  !showForm && (
                    <Button
                      type="button"
                      variant="primary"
                      onClick={openReviewForm}
                      leftIcon={<MessageSquarePlus size={17} strokeWidth={2.25} aria-hidden="true" />}
                    >
                      Tulis Ulasan Pertama
                    </Button>
                  )
                ) : (
                  <Link
                    to={`${ROUTES.LOGIN}?redirect=${encodeURIComponent(ROUTES.BOOK_DETAIL(book.id))}`}
                    className="nb-pressable"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      minHeight: '44px',
                      paddingInline: '16px',
                      backgroundColor: 'var(--nb-yellow)',
                      color: 'var(--nb-black)',
                      border: 'var(--nb-border)',
                      boxShadow: 'var(--nb-shadow-sm)',
                      fontFamily: 'var(--nb-font-heading)',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    <LogIn size={16} strokeWidth={2.5} aria-hidden="true" />
                    <span>Masuk Akun untuk Mengulas</span>
                  </Link>
                )}
              </div>
            </Card>
          ) : filteredAndSortedReviews.length === 0 ? (
            <Card tone="white" zone="C" padding="md">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <p className="nb-body-sm">
                  Tidak ada ulasan yang cocok dengan filter yang dipilih.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setActiveFilter('all')}
                >
                  Tampilkan Semua Ulasan
                </Button>
              </div>
            </Card>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
                gap: 'var(--nb-space-4)',
              }}
            >
              {filteredAndSortedReviews.map((review) => {
                const isOwn = Boolean(
                  isAuthenticated && customer?.id && review.userId === customer.id,
                );
                return (
                  <ReviewItemCard
                    key={review.id}
                    review={review}
                    isOwnReview={isOwn}
                    isDeleting={isOwn && isDeleting}
                    onEditOwnReview={isOwn ? openReviewForm : undefined}
                    onDeleteOwnReview={isOwn ? handleDeleteOwnReview : undefined}
                  />
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
