import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Check,
  Info,
  ShoppingBag,
  ShoppingCart,
  Star,
  TrendingUp,
} from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { formatCurrency } from '../../../utils/formatCurrency';
import { useAuth } from '../../auth/hooks/useAuth';
import { useCart } from '../../cart/hooks/useCart';
import { BookCoverArtwork } from '../../../components/shared/BookCoverArtwork';
import type {
  SawCalculationStep,
  SawRecommendationItem,
} from '../types/recommendation.types';

interface RecommendationRankCardProps {
  item: SawRecommendationItem;
  onOpenDetails: (item: SawRecommendationItem) => void;
}

function getFriendlyStrengths(steps: SawCalculationStep[]): string[] {
  const sorted = [...steps].sort(
    (a, b) => b.normalizedValue - a.normalizedValue,
  );

  const labels: string[] = [];
  for (const step of sorted) {
    if (labels.length >= 2) break;
    const nameLower = `${step.field} ${step.criterionName}`.toLowerCase();
    if (nameLower.includes('rating') || nameLower.includes('ulasan')) {
      labels.push('Rating Pembaca Tinggi');
    } else if (nameLower.includes('price') || nameLower.includes('harga')) {
      labels.push('Harga Sepadan');
    } else if (nameLower.includes('sales') || nameLower.includes('jual') || nameLower.includes('populer')) {
      labels.push('Banyak Diminati');
    } else if (nameLower.includes('page') || nameLower.includes('halaman')) {
      labels.push('Materi Lengkap');
    } else if (step.criterionName) {
      labels.push(`Unggul di ${step.criterionName}`);
    }
  }

  return labels;
}

export function RecommendationRankCard({
  item,
  onOpenDetails,
}: RecommendationRankCardProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { addToCart, isInCart, pushCartToast } = useCart();
  const [imgError, setImgError] = useState(false);

  const alreadyInCart = isAuthenticated && isInCart(item.ebookId);

  const isRank1 = item.rank === 1;
  const isRank2 = item.rank === 2;
  const isRank3 = item.rank === 3;

  const rankBadgeClass = isRank1
    ? 'nb-rec-rank-badge nb-rec-rank-badge--gold'
    : isRank2
      ? 'nb-rec-rank-badge nb-rec-rank-badge--blue'
      : isRank3
        ? 'nb-rec-rank-badge nb-rec-rank-badge--orange'
        : 'nb-rec-rank-badge';

  const parsedPrice =
    typeof item.price === 'number' ? item.price : Number(item.price) || 0;
  const ratingAvg = item.rawValues?.ratingAvg;
  const salesCount = item.rawValues?.salesCount;
  const strengths = getFriendlyStrengths(item.calculationSteps);

  const hasCoverImage = Boolean(
    item.coverUrl &&
      (item.coverUrl.startsWith('http') || item.coverUrl.startsWith('/')) &&
      !item.coverUrl.includes('placeholders') &&
      !imgError,
  );

  const coverAccent = isRank1
    ? 'yellow'
    : isRank2
      ? 'blue'
      : isRank3
        ? 'orange'
        : 'green';

  const handleCartClick = () => {
    if (!isAuthenticated) {
      const returnPath =
        `${location.pathname}${location.search}` || ROUTES.RECOMMENDATIONS;
      pushCartToast(
        'Masuk ke akun pelanggan terlebih dahulu untuk menambahkan e-book ke Keranjang.',
        'yellow',
      );
      navigate(`${ROUTES.LOGIN}?redirect=${encodeURIComponent(returnPath)}`);
      return;
    }
    if (alreadyInCart) {
      navigate(ROUTES.CART);
      return;
    }
    addToCart({
      id: item.ebookId,
      title: item.title,
      author: item.author,
      categoryId: item.category?.id ?? 'cat-technology',
      categoryName: item.category?.name ?? 'Umum',
      price: parsedPrice,
      coverImage: item.coverUrl ?? '',
      coverAccent,
      coverCode: `REC-${String(item.rank).padStart(2, '0')}`,
      rating: ratingAvg,
      isSimulation: !item.ebookId.includes('-') || item.ebookId.startsWith('ebk-'),
    });
  };

  const handleBuyClick = () => {
    const checkoutUrl = `${ROUTES.CHECKOUT}?bookId=${encodeURIComponent(item.ebookId)}`;
    if (!isAuthenticated) {
      pushCartToast(
        'Masuk ke akun pelanggan terlebih dahulu untuk melanjutkan pembelian.',
        'yellow',
      );
      navigate(`${ROUTES.LOGIN}?redirect=${encodeURIComponent(checkoutUrl)}`);
      return;
    }
    navigate(checkoutUrl);
  };

  return (
    <article
      className={`nb-rec-card ${isRank1 ? 'nb-rec-card--featured' : ''}`.trim()}
    >
      {isRank1 && <div className="nb-rec-card-winner-bar" aria-hidden="true" />}

      {/* Header Kartu: Peringkat + Kategori + Rating */}
      <div className="nb-rec-card-top">
        <div className="nb-cluster" style={{ gap: '8px' }}>
          <span className={rankBadgeClass}>
            <Award size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>
              {isRank1 ? 'Pilihan #1 Terbaik' : `Peringkat #${item.rank}`}
            </span>
          </span>

          {item.category && (
            <span className="nb-rec-category-pill">{item.category.name}</span>
          )}
        </div>

        <div className="nb-cluster" style={{ gap: '6px' }}>
          {typeof ratingAvg === 'number' && ratingAvg > 0 && (
            <span className="nb-rec-metric-pill nb-rec-metric-pill--rating">
              <Star size={13} strokeWidth={2.5} aria-hidden="true" />
              <span>{ratingAvg.toFixed(1)} / 5.0</span>
            </span>
          )}
          {typeof salesCount === 'number' && salesCount > 0 && (
            <span className="nb-rec-metric-pill">
              <TrendingUp size={13} strokeWidth={2.5} aria-hidden="true" />
              <span>{salesCount} Terjual</span>
            </span>
          )}
        </div>
      </div>

      {/* Isi Utama: Sampul Nyata + Info Buku + Keunggulan */}
      <div className="nb-rec-card-main">
        <Link
          to={ROUTES.BOOK_DETAIL(item.ebookId)}
          className="nb-rec-cover"
          aria-label={`Lihat detail ${item.title}`}
        >
          {hasCoverImage ? (
            <img
              src={item.coverUrl ?? ''}
              alt={`Sampul ${item.title}`}
              onError={() => setImgError(true)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          ) : (
            <BookCoverArtwork
              title={item.title}
              author={item.author}
              accent={coverAccent}
            />
          )}
        </Link>

        <div className="nb-rec-info">
          <h2 className="nb-rec-title">
            <Link
              to={ROUTES.BOOK_DETAIL(item.ebookId)}
              style={{ color: 'inherit', textDecoration: 'none' }}
            >
              {item.title}
            </Link>
          </h2>

          <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)', margin: '0 0 8px 0' }}>
            Penulis: <strong style={{ color: 'var(--nb-black)' }}>{item.author}</strong>
          </p>

          {/* Tag Keunggulan Bahasa Pembeli */}
          {strengths.length > 0 && (
            <div className="nb-rec-strengths">
              {strengths.map((label) => (
                <span key={label} className="nb-rec-strength-chip">
                  <Check size={12} strokeWidth={3} aria-hidden="true" />
                  <span>{label}</span>
                </span>
              ))}
            </div>
          )}

          {/* Harga */}
          <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span className="nb-rec-price-stamp">
              {formatCurrency(parsedPrice)}
            </span>
            <button
              type="button"
              onClick={() => onOpenDetails(item)}
              className="nb-rec-why-btn"
            >
              <Info size={14} strokeWidth={2.5} aria-hidden="true" />
              <span>Kenapa direkomendasikan?</span>
            </button>
          </div>
        </div>
      </div>

      {/* Baris Tombol Aksi */}
      <div className="nb-rec-card-actions">
        <button
          type="button"
          onClick={handleBuyClick}
          className="nb-pressable nb-rec-btn-buy"
        >
          <ShoppingBag size={16} strokeWidth={2.5} aria-hidden="true" />
          <span>Beli Sekarang</span>
        </button>

        <button
          type="button"
          onClick={handleCartClick}
          className={`nb-pressable nb-rec-btn-cart ${alreadyInCart ? 'is-in-cart' : ''}`.trim()}
        >
          {alreadyInCart ? (
            <>
              <Check size={16} strokeWidth={2.5} aria-hidden="true" />
              <span>Di Troli</span>
            </>
          ) : (
            <>
              <ShoppingCart size={16} strokeWidth={2.5} aria-hidden="true" />
              <span>+ Troli</span>
            </>
          )}
        </button>

        <Link
          to={ROUTES.BOOK_DETAIL(item.ebookId)}
          className="nb-pressable nb-rec-btn-detail"
        >
          <BookOpen size={15} strokeWidth={2.25} aria-hidden="true" />
          <span>Detail</span>
        </Link>
      </div>
    </article>
  );
}
