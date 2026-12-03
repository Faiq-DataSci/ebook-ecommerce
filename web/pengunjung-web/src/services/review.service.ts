import type {
  Book,
  BookReview,
  BookReviewSummary,
  ReviewDistributionRow,
} from '../types/book.types';
import {
  STORAGE_KEY_PREFIX,
  buildDefaultReviewsForBook,
  loadStoredReviews,
} from '../features/book-detail/utils/book-review.utils';
import {
  fetchAuthenticatedApi,
  fetchPublicApi,
  getStoredAccessToken,
} from './api/apiClient';
import { API_ENDPOINTS } from './api/endpoints';

interface RawBackendReview {
  id: string;
  ebookId: string;
  userId: string;
  reviewerName: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
  updatedAt: string;
}

interface RawBackendReviewsData {
  summary: BookReviewSummary;
  items: RawBackendReview[];
}

interface RawBackendUpsertData {
  review: RawBackendReview;
  summary: BookReviewSummary;
}

interface RawBackendDeleteData {
  deletedReviewId: string;
  summary: BookReviewSummary;
}

export interface BookReviewsResult {
  summary: BookReviewSummary;
  items: BookReview[];
  isSimulation: boolean;
}

export interface SubmitReviewPayload {
  rating: number;
  title: string;
  comment: string;
}

export interface SubmitReviewFallbackMeta {
  userId: string;
  reviewerName: string;
  isVerifiedOwner: boolean;
}

const ACCENT_CYCLE: BookReview['accentColor'][] = [
  'yellow',
  'blue',
  'green',
  'lavender',
  'orange',
];

function pickAccent(seed: string, isVerifiedPurchase: boolean): BookReview['accentColor'] {
  if (isVerifiedPurchase) {
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    return ACCENT_CYCLE[hash % ACCENT_CYCLE.length];
  }
  return 'blue';
}

function mapBackendReview(raw: RawBackendReview): BookReview {
  return {
    id: raw.id,
    bookId: raw.ebookId,
    userId: raw.userId,
    reviewerName: raw.reviewerName || 'Pelanggan',
    reviewerRole: raw.isVerifiedPurchase
      ? 'Pembeli E-Book Terverifikasi'
      : 'Pelanggan Terdaftar',
    rating: raw.rating,
    title: raw.title,
    comment: raw.comment,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    isVerifiedPurchase: Boolean(raw.isVerifiedPurchase),
    helpfulCount: 0,
    accentColor: pickAccent(raw.id, Boolean(raw.isVerifiedPurchase)),
    isSimulation: false,
  };
}

function buildSummaryFromReviews(reviews: BookReview[]): BookReviewSummary {
  const totalReviews = reviews.length;
  const counts = new Map<number, number>();
  let sum = 0;

  for (const rev of reviews) {
    const star = Math.min(5, Math.max(1, Math.round(rev.rating)));
    counts.set(star, (counts.get(star) ?? 0) + 1);
    sum += star;
  }

  const averageRating =
    totalReviews > 0 ? Number((sum / totalReviews).toFixed(2)) : 0;

  const distribution: ReviewDistributionRow[] = [5, 4, 3, 2, 1].map((star) => {
    const count = counts.get(star) ?? 0;
    const percent = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
    return { star, count, percent };
  });

  return {
    averageRating,
    totalReviews,
    distribution,
  };
}

function isNetworkFailure(err: unknown): boolean {
  return (
    err instanceof TypeError ||
    (err instanceof DOMException && err.name === 'AbortError')
  );
}

function saveStoredSimulationReviews(bookId: string, reviews: BookReview[]): void {
  try {
    window.localStorage.setItem(
      `${STORAGE_KEY_PREFIX}${bookId}`,
      JSON.stringify(reviews),
    );
  } catch {
    // Abaikan jika penyimpanan lokal penuh
  }
}

export const reviewService = {
  async getBookReviews(book: Book): Promise<BookReviewsResult> {
    if (!book.isSimulation) {
      try {
        const res = await fetchPublicApi<RawBackendReviewsData>(
          API_ENDPOINTS.BOOK_REVIEWS(book.id),
          6000,
        );

        if (res.ok && res.body?.data) {
          return {
            summary: res.body.data.summary,
            items: res.body.data.items.map(mapBackendReview),
            isSimulation: false,
          };
        }

        const msg =
          res.body?.error?.message ||
          res.body?.message ||
          'Gagal memuat ulasan pembaca dari server.';
        throw new Error(msg);
      } catch (err) {
        if (!isNetworkFailure(err)) {
          throw err;
        }
      }
    }

    // Fallback DATA SIMULASI hanya bila backend tidak terjangkau atau buku simulasi lokal
    const stored = loadStoredReviews(book.id);
    const defaults = buildDefaultReviewsForBook(book);
    const merged = [...stored, ...defaults];
    return {
      summary: buildSummaryFromReviews(merged),
      items: merged,
      isSimulation: true,
    };
  },

  async submitBookReview(
    book: Book,
    payload: SubmitReviewPayload,
    fallbackMeta: SubmitReviewFallbackMeta,
  ): Promise<{
    review: BookReview;
    summary: BookReviewSummary;
    isUpdated: boolean;
    isSimulation: boolean;
  }> {
    const token = getStoredAccessToken();

    if (!book.isSimulation && token) {
      try {
        const res = await fetchAuthenticatedApi<RawBackendUpsertData>(
          API_ENDPOINTS.BOOK_REVIEWS(book.id),
          {
            method: 'POST',
            body: {
              rating: payload.rating,
              title: payload.title.trim(),
              comment: payload.comment.trim(),
            },
            timeoutMs: 8000,
          },
        );

        if (res.ok && res.body?.data) {
          return {
            review: mapBackendReview(res.body.data.review),
            summary: res.body.data.summary,
            isUpdated: Boolean(res.body.meta?.isUpdated),
            isSimulation: false,
          };
        }

        if (res.status === 401) {
          throw new Error(
            'Sesi masuk Anda telah berakhir. Silakan masuk kembali ke akun pelanggan untuk mengirim ulasan.',
          );
        }

        const detailMsg = res.body?.error?.details?.[0]?.message;
        const msg =
          detailMsg ||
          res.body?.error?.message ||
          res.body?.message ||
          'Gagal menyimpan rating dan ulasan ke server.';
        throw new Error(msg);
      } catch (err) {
        if (!isNetworkFailure(err)) {
          throw err;
        }
      }
    } else if (!book.isSimulation && !token) {
      throw new Error(
        'Silakan masuk kembali dengan akun pelanggan Anda agar ulasan tersimpan ke database.',
      );
    }

    // Fallback DATA SIMULASI saat offline
    const stored = loadStoredReviews(book.id);
    const existingIndex = stored.findIndex((r) => r.userId === fallbackMeta.userId);
    const nowIso = new Date().toISOString();

    const savedReview: BookReview = {
      id: existingIndex >= 0 ? stored[existingIndex].id : `${book.id}-usr-${Date.now()}`,
      bookId: book.id,
      userId: fallbackMeta.userId,
      reviewerName: fallbackMeta.reviewerName,
      reviewerRole: fallbackMeta.isVerifiedOwner
        ? 'Pemilik E-Book Terverifikasi'
        : 'Pelanggan Terdaftar',
      rating: payload.rating,
      title: payload.title.trim(),
      comment: payload.comment.trim(),
      createdAt: existingIndex >= 0 ? stored[existingIndex].createdAt : nowIso,
      updatedAt: nowIso,
      isVerifiedPurchase: fallbackMeta.isVerifiedOwner,
      helpfulCount: 0,
      accentColor: fallbackMeta.isVerifiedOwner ? 'green' : 'yellow',
      isSimulation: true,
    };

    const nextStored =
      existingIndex >= 0
        ? stored.map((r, idx) => (idx === existingIndex ? savedReview : r))
        : [savedReview, ...stored];

    saveStoredSimulationReviews(book.id, nextStored);

    const defaults = buildDefaultReviewsForBook(book);
    return {
      review: savedReview,
      summary: buildSummaryFromReviews([...nextStored, ...defaults]),
      isUpdated: existingIndex >= 0,
      isSimulation: true,
    };
  },

  async deleteMyBookReview(
    book: Book,
    userId: string,
  ): Promise<{
    deletedReviewId: string;
    summary: BookReviewSummary;
    isSimulation: boolean;
  }> {
    const token = getStoredAccessToken();

    if (!book.isSimulation && token) {
      try {
        const res = await fetchAuthenticatedApi<RawBackendDeleteData>(
          API_ENDPOINTS.BOOK_MY_REVIEW(book.id),
          {
            method: 'DELETE',
            timeoutMs: 8000,
          },
        );

        if (res.ok && res.body?.data) {
          return {
            deletedReviewId: res.body.data.deletedReviewId,
            summary: res.body.data.summary,
            isSimulation: false,
          };
        }

        if (res.status === 401) {
          throw new Error(
            'Sesi masuk Anda telah berakhir. Silakan masuk kembali untuk menghapus ulasan.',
          );
        }

        const msg =
          res.body?.error?.message ||
          res.body?.message ||
          'Gagal menghapus ulasan dari server.';
        throw new Error(msg);
      } catch (err) {
        if (!isNetworkFailure(err)) {
          throw err;
        }
      }
    }

    const stored = loadStoredReviews(book.id);
    const target = stored.find((r) => r.userId === userId);
    const nextStored = stored.filter((r) => r.userId !== userId);
    saveStoredSimulationReviews(book.id, nextStored);

    const defaults = buildDefaultReviewsForBook(book);
    return {
      deletedReviewId: target?.id ?? '',
      summary: buildSummaryFromReviews([...nextStored, ...defaults]),
      isSimulation: true,
    };
  },
};
