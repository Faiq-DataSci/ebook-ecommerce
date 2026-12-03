export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  accentColor: 'yellow' | 'blue' | 'orange' | 'green' | 'pink' | 'white' | 'lavender';
  bookCount: number;
  isSimulation: boolean;
}

export interface BookReview {
  id: string;
  bookId: string;
  userId?: string;
  reviewerName: string;
  reviewerRole: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  updatedAt?: string;
  isVerifiedPurchase: boolean;
  helpfulCount: number;
  accentColor: 'yellow' | 'blue' | 'green' | 'lavender' | 'orange';
  isSimulation: boolean;
}

export interface ReviewDistributionRow {
  star: number;
  count: number;
  percent: number;
}

export interface BookReviewSummary {
  averageRating: number;
  totalReviews: number;
  distribution: ReviewDistributionRow[];
}

export interface Book {
  id: string;
  title: string;
  author: string;
  categoryId: string;
  categoryName: string;
  description: string;
  price: number;
  originalPrice?: number;
  rating?: number;
  reviewCount?: number;
  reviews?: BookReview[];
  badge1?: { text: string; bg: string; color?: string };
  badge2?: { text: string; bg: string; color?: string };
  formats?: string[];
  sawScore?: { code: string; value: number; label?: string };
  sawBreakdown?: { c1: number; c2: number; c3: number; c4: number };
  coverImage: string;
  coverAccent: 'yellow' | 'blue' | 'orange' | 'green' | 'pink';
  coverCode: string;
  pageCount?: number;
  publishedYear?: number;
  isFeatured?: boolean;
  createdAt: string;
  isSimulation: boolean;
}

export type CatalogSortOption =
  | 'saw_desc'
  | 'newest'
  | 'price_asc'
  | 'price_desc'
  | 'rating_desc'
  | 'alphabetical';

export type CatalogViewMode = 'grid' | 'list';

export type PricePreset = 'all' | 'under50' | '50to100' | 'above100' | 'custom';

export interface CatalogFilterState {
  search: string;
  categoryId: string;
  author: string;
  minPrice: string;
  maxPrice: string;
  pricePreset?: PricePreset;
  minRating?: number;
  selectedFormats?: string[];
  sortBy: CatalogSortOption;
  page: number;
}

