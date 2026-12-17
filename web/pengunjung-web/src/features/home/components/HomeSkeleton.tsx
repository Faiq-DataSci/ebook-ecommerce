import { BookOpen } from 'lucide-react';

interface HomeSkeletonProps {
  featuredCount?: number;
  categoryCount?: number;
  latestCount?: number;
}

function HomeBookCardSkeleton({ showRank = false }: { showRank?: boolean }) {
  return (
    <div className="nb-home-skeleton-book-card">
      <div className="nb-book-card-top">
        {showRank && (
          <div
            className="nb-skeleton"
            style={{ width: '58px', height: '22px' }}
          />
        )}
        <div
          className="nb-skeleton"
          style={{ width: '48px', height: '22px' }}
        />
      </div>

      <div className="nb-card-cover-wrapper">
        <div className="nb-skeleton nb-home-skeleton-cover" />
      </div>

      <div className="nb-home-skeleton-book-meta">
        <div className="nb-book-card-meta-row">
          <div
            className="nb-skeleton"
            style={{ width: 'min(88px, 65%)', height: '20px' }}
          />
          <div
            className="nb-skeleton nb-book-card-edition"
            style={{ width: '62px', height: '14px' }}
          />
        </div>

        <div className="nb-home-skeleton-book-title">
          <div
            className="nb-skeleton"
            style={{ width: '92%', height: '18px' }}
          />
          <div
            className="nb-skeleton"
            style={{ width: '68%', height: '18px' }}
          />
        </div>

        <div
          className="nb-skeleton"
          style={{ width: '58%', height: '14px', marginBottom: '6px' }}
        />
      </div>

      <div className="nb-book-card-bottom">
        <div className="nb-book-card-price-row">
          <div
            className="nb-skeleton"
            style={{ width: 'min(108px, 76%)', height: '30px' }}
          />
        </div>

        <div className="nb-book-card-actions">
          <div className="nb-skeleton nb-home-skeleton-cart-btn" />
          <div className="nb-skeleton nb-home-skeleton-buy-btn" />
        </div>
      </div>
    </div>
  );
}

function HomeCategoryCardSkeleton() {
  return (
    <div className="nb-home-skeleton-category-card">
      <div className="nb-skeleton nb-home-skeleton-category-icon" />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          marginBottom: 'var(--nb-space-4)',
        }}
      >
        <div
          className="nb-skeleton"
          style={{ width: '72%', height: '22px' }}
        />
        <div
          className="nb-skeleton"
          style={{ width: '100%', height: '14px' }}
        />
        <div
          className="nb-skeleton"
          style={{ width: '82%', height: '14px' }}
        />
      </div>

      <div className="nb-home-skeleton-category-footer">
        <div
          className="nb-skeleton"
          style={{ width: '84px', height: '26px' }}
        />
        <div
          className="nb-skeleton"
          style={{ width: '68px', height: '16px' }}
        />
      </div>
    </div>
  );
}

export function HomeSkeleton({
  featuredCount = 6,
  categoryCount = 6,
  latestCount = 4,
}: HomeSkeletonProps) {
  const featuredItems = Array.from({ length: featuredCount }, (_, i) => i);
  const categoryItems = Array.from({ length: categoryCount }, (_, i) => i);
  const latestItems = Array.from({ length: latestCount }, (_, i) => i);
  const trustItems = [0, 1, 2, 3];

  return (
    <div
      className="nb-homepage-root"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Memuat halaman beranda BUKU KITA"
    >
      {/* 1. Hero Editorial Skeleton */}
      <section className="nb-hero-editorial-section nb-home-skeleton-hero">
        <div className="nb-hero-grid-pattern" aria-hidden="true" />

        <div className="nb-hero-editorial-container">
          <div className="nb-home-skeleton-status-badge">
            <BookOpen size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>Memuat halaman beranda BUKU KITA...</span>
          </div>

          <div className="nb-hero-badge-cluster" aria-hidden="true">
            <div
              className="nb-skeleton"
              style={{ width: 'min(220px, 100%)', height: '30px' }}
            />
            <div
              className="nb-skeleton"
              style={{ width: 'min(184px, 100%)', height: '30px' }}
            />
          </div>

          <div className="nb-home-skeleton-hero-title" aria-hidden="true">
            <div
              className="nb-skeleton"
              style={{
                width: 'min(520px, 86%)',
                height: 'clamp(2rem, 3.6vw, 3.25rem)',
              }}
            />
            <div
              className="nb-skeleton"
              style={{
                width: 'min(680px, 96%)',
                height: 'clamp(2rem, 3.6vw, 3.25rem)',
              }}
            />
          </div>

          <div className="nb-home-skeleton-hero-desc" aria-hidden="true">
            <div
              className="nb-skeleton"
              style={{ width: 'min(560px, 92%)', height: '18px' }}
            />
            <div
              className="nb-skeleton"
              style={{ width: 'min(420px, 74%)', height: '18px' }}
            />
          </div>

          <div
            className="nb-hero-trust-bar nb-home-skeleton-trust-bar"
            aria-hidden="true"
          >
            {trustItems.map((item) => (
              <div
                key={item}
                className="nb-skeleton nb-home-skeleton-trust-item"
              />
            ))}
          </div>
        </div>
      </section>

      {/* 2. Pilihan E-Book Unggulan Skeleton */}
      <section
        className="nb-section"
        style={{
          backgroundColor: 'var(--nb-white)',
          borderBottom: 'var(--nb-border-thick)',
        }}
        aria-hidden="true"
      >
        <div className="nb-container">
          <div className="nb-home-skeleton-section-header">
            <div className="nb-home-skeleton-section-heading">
              <div
                className="nb-skeleton"
                style={{
                  width: 'min(340px, 85%)',
                  height: 'clamp(1.75rem, 3vw, 2.5rem)',
                }}
              />
              <div
                className="nb-skeleton"
                style={{ width: 'min(500px, 96%)', height: '18px' }}
              />
            </div>

            <div
              className="nb-skeleton nb-section-header-btn"
              style={{ width: '220px', height: '44px' }}
            />
          </div>

          <div className="nb-grid-cards">
            {featuredItems.map((key) => (
              <HomeBookCardSkeleton key={key} showRank />
            ))}
          </div>
        </div>
      </section>

      {/* 3. Kategori & Bidang E-Book Skeleton */}
      <section
        className="nb-section"
        style={{
          backgroundColor: 'var(--nb-paper)',
          borderBottom: 'var(--nb-border-thick)',
        }}
        aria-hidden="true"
      >
        <div className="nb-container">
          <div className="nb-home-skeleton-section-header">
            <div className="nb-home-skeleton-section-heading">
              <div className="nb-home-skeleton-badge-row">
                <div
                  className="nb-skeleton"
                  style={{ width: '160px', height: '26px' }}
                />
                <div
                  className="nb-skeleton"
                  style={{ width: '124px', height: '26px' }}
                />
              </div>
              <div
                className="nb-skeleton"
                style={{
                  width: 'min(360px, 88%)',
                  height: 'clamp(1.75rem, 3vw, 2.5rem)',
                }}
              />
              <div
                className="nb-skeleton"
                style={{ width: 'min(480px, 95%)', height: '18px' }}
              />
            </div>

            <div
              className="nb-skeleton nb-section-header-btn"
              style={{ width: '210px', height: '44px' }}
            />
          </div>

          <div className="nb-category-grid">
            {categoryItems.map((key) => (
              <HomeCategoryCardSkeleton key={key} />
            ))}
          </div>

          <div className="nb-home-skeleton-summary-bar">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                flex: '1 1 260px',
                minWidth: 0,
              }}
            >
              <div
                className="nb-skeleton"
                style={{ width: '140px', height: '26px' }}
              />
              <div
                className="nb-skeleton"
                style={{ width: 'min(320px, 100%)', height: '18px' }}
              />
            </div>

            <div
              className="nb-skeleton"
              style={{ width: 'min(220px, 100%)', height: '20px' }}
            />
          </div>
        </div>
      </section>

      {/* 4. Baru Ditambahkan ke Katalog Skeleton */}
      <section
        className="nb-section"
        style={{
          backgroundColor: 'var(--nb-paper)',
          borderBottom: 'var(--nb-border-thick)',
        }}
        aria-hidden="true"
      >
        <div className="nb-container">
          <div className="nb-home-skeleton-section-header">
            <div className="nb-home-skeleton-section-heading">
              <div className="nb-home-skeleton-badge-row">
                <div
                  className="nb-skeleton"
                  style={{ width: '124px', height: '26px' }}
                />
              </div>
              <div
                className="nb-skeleton"
                style={{
                  width: 'min(380px, 88%)',
                  height: 'clamp(1.75rem, 3vw, 2.5rem)',
                }}
              />
              <div
                className="nb-skeleton"
                style={{ width: 'min(460px, 94%)', height: '18px' }}
              />
            </div>

            <div
              className="nb-skeleton nb-section-header-btn"
              style={{ width: '210px', height: '44px' }}
            />
          </div>

          <div className="nb-grid-cards nb-grid-cards-4">
            {latestItems.map((key) => (
              <HomeBookCardSkeleton key={key} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
