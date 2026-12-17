import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { APP_CONFIG } from '../../../constants/app.constants';
import { useAuth } from '../../auth/hooks/useAuth';
import { HERO_CONTENT } from '../constants/heroContent';

interface HomeSkeletonProps {
  featuredCount?: number;
  categoryCount?: number;
  latestCount?: number;
}

interface SkeletonLineRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function measureTextLineRects(
  host: HTMLElement,
  heightRatio: number,
): SkeletonLineRect[] {
  const hostRect = host.getBoundingClientRect();
  if (hostRect.width <= 0 || hostRect.height <= 0) {
    return [];
  }

  const computed = window.getComputedStyle(host);
  const fontSize = parseFloat(computed.fontSize) || 16;
  const parsedLineHeight = parseFloat(computed.lineHeight);
  const lineHeightPx = Number.isFinite(parsedLineHeight)
    ? parsedLineHeight
    : fontSize * 1.25;
  const minLineGap = Math.max(5, Math.round(fontSize * 0.16));
  const maxBarHeight = Math.max(10, lineHeightPx - minLineGap);
  const lineTolerance = Math.max(4, fontSize * 0.45);

  const mergedLines: Array<{
    left: number;
    right: number;
    top: number;
    bottom: number;
    midY: number;
  }> = [];

  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();

  while (node) {
    if (node.textContent && node.textContent.trim().length > 0) {
      const range = document.createRange();
      range.selectNodeContents(node);

      for (const rect of Array.from(range.getClientRects())) {
        if (rect.width < 1 || rect.height < 1) continue;

        const left = rect.left - hostRect.left;
        const right = rect.right - hostRect.left;
        const top = rect.top - hostRect.top;
        const bottom = rect.bottom - hostRect.top;
        const midY = (top + bottom) / 2;

        const existing = mergedLines.find(
          (line) => Math.abs(line.midY - midY) <= lineTolerance,
        );

        if (existing) {
          existing.left = Math.min(existing.left, left);
          existing.right = Math.max(existing.right, right);
          existing.top = Math.min(existing.top, top);
          existing.bottom = Math.max(existing.bottom, bottom);
          existing.midY = (existing.top + existing.bottom) / 2;
        } else {
          mergedLines.push({ left, right, top, bottom, midY });
        }
      }
    }
    node = walker.nextNode();
  }

  mergedLines.sort((a, b) => a.top - b.top);

  return mergedLines
    .map((line) => {
      const rawHeight = line.bottom - line.top;
      const height =
        Math.round(Math.min(fontSize * heightRatio, maxBarHeight, rawHeight) * 10) /
        10;
      const top =
        Math.round((line.top + (rawHeight - height) / 2) * 10) / 10;
      const left = Math.max(0, Math.round(line.left * 10) / 10);
      const maxWidth = Math.max(0, hostRect.width - left);
      const width = Math.min(
        maxWidth,
        Math.round((line.right - line.left) * 10) / 10,
      );

      return { left, top, width, height };
    })
    .filter((bar) => bar.width >= 4 && bar.height >= 4);
}

function areLineRectsEqual(a: SkeletonLineRect[], b: SkeletonLineRect[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      Math.abs(a[i].left - b[i].left) >= 0.5 ||
      Math.abs(a[i].top - b[i].top) >= 0.5 ||
      Math.abs(a[i].width - b[i].width) >= 0.5 ||
      Math.abs(a[i].height - b[i].height) >= 0.5
    ) {
      return false;
    }
  }
  return true;
}

interface HeroLineSkeletonProps {
  className: string;
  heightRatio: number;
  children: ReactNode;
}

function HeroLineSkeleton({
  className,
  heightRatio,
  children,
}: HeroLineSkeletonProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [lines, setLines] = useState<SkeletonLineRect[]>([]);

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let rafId: number | null = null;
    let dprQuery: MediaQueryList | null = null;

    const updateRects = () => {
      const next = measureTextLineRects(host, heightRatio);
      setLines((prev) => (areLineRectsEqual(prev, next) ? prev : next));
    };

    const scheduleUpdate = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateRects();
      });
    };

    const bindDprListener = () => {
      if (dprQuery) {
        dprQuery.removeEventListener('change', handleDprChange);
      }
      dprQuery = window.matchMedia(
        `(resolution: ${window.devicePixelRatio || 1}dppx)`,
      );
      dprQuery.addEventListener('change', handleDprChange);
    };

    const handleDprChange = () => {
      bindDprListener();
      scheduleUpdate();
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        updateRects();
      });
      resizeObserver.observe(host);
      const heroSection = host.closest('.nb-hero-editorial-section');
      if (heroSection) {
        resizeObserver.observe(heroSection);
      }
      resizeObserver.observe(document.documentElement);
    } else {
      scheduleUpdate();
    }

    window.addEventListener('resize', scheduleUpdate);
    window.visualViewport?.addEventListener('resize', scheduleUpdate);
    bindDprListener();

    let fontsDisposed = false;
    const handleFontsDone = () => {
      if (!fontsDisposed) {
        scheduleUpdate();
      }
    };
    document.fonts?.ready.then(handleFontsDone).catch(() => {});
    document.fonts?.addEventListener?.('loadingdone', handleFontsDone);

    return () => {
      fontsDisposed = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver?.disconnect();
      window.removeEventListener('resize', scheduleUpdate);
      window.visualViewport?.removeEventListener('resize', scheduleUpdate);
      dprQuery?.removeEventListener('change', handleDprChange);
      document.fonts?.removeEventListener?.('loadingdone', handleFontsDone);
    };
  }, [heightRatio]);

  return (
    <div
      ref={hostRef}
      className={`${className} nb-home-skeleton-text-host`}
      aria-hidden="true"
    >
      {children}
      {lines.length > 0 ? (
        lines.map((bar, index) => (
          <span
            key={index}
            className="nb-skeleton nb-home-skeleton-line-bar"
            style={{
              left: `${bar.left}px`,
              top: `${bar.top}px`,
              width: `${bar.width}px`,
              height: `${bar.height}px`,
            }}
          />
        ))
      ) : (
        <span className="nb-skeleton nb-home-skeleton-fill" />
      )}
    </div>
  );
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
  const { customer, isAuthenticated, showSimulationUi } = useAuth();
  const featuredItems = Array.from({ length: featuredCount }, (_, i) => i);
  const categoryItems = Array.from({ length: categoryCount }, (_, i) => i);
  const latestItems = Array.from({ length: latestCount }, (_, i) => i);
  const sessionBadgeLabel = isAuthenticated
    ? `${HERO_CONTENT.activeSessionBadgePrefix}${customer?.fullName ?? HERO_CONTENT.defaultCustomerName}`
    : HERO_CONTENT.guestBadge;

  return (
    <div
      className="nb-homepage-root"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Memuat beranda"
    >
      <span className="nb-sr-only">Memuat beranda</span>

      {/* 1. Hero Editorial Skeleton */}
      <section className="nb-hero-editorial-section nb-home-skeleton-hero">
        <div className="nb-hero-grid-pattern" aria-hidden="true" />

        <div className="nb-hero-editorial-container">
          <div className="nb-hero-badge-cluster" aria-hidden="true">
            {showSimulationUi && (
              <span className="nb-skeleton nb-home-skeleton-badge">
                <span className="nb-home-skeleton-badge-icon" />
                <span className="nb-home-skeleton-ghost-text">
                  {APP_CONFIG.SIMULATION_LABEL}
                </span>
              </span>
            )}
            <span className="nb-skeleton nb-home-skeleton-badge">
              <span className="nb-home-skeleton-badge-icon" />
              <span className="nb-home-skeleton-ghost-text">
                {HERO_CONTENT.primaryBadge}
              </span>
            </span>
            <span className="nb-skeleton nb-home-skeleton-badge">
              <span className="nb-home-skeleton-ghost-text">
                {sessionBadgeLabel}
              </span>
            </span>
          </div>

          <HeroLineSkeleton className="nb-hero-editorial-title" heightRatio={0.8}>
            {HERO_CONTENT.headlineLines.map((line) => (
              <span
                key={line}
                className="nb-hero-title-line nb-home-skeleton-ghost-text"
              >
                {line}
              </span>
            ))}
          </HeroLineSkeleton>

          <HeroLineSkeleton
            className="nb-hero-editorial-description"
            heightRatio={0.92}
          >
            <span className="nb-home-skeleton-ghost-text">
              {HERO_CONTENT.description}
            </span>
          </HeroLineSkeleton>

          <div
            className="nb-hero-trust-bar nb-home-skeleton-trust-bar"
            aria-hidden="true"
          >
            {HERO_CONTENT.trustItems.map((label, index) => (
              <Fragment key={label}>
                {index > 0 && (
                  <span className="nb-hero-trust-divider nb-home-skeleton-ghost-text">
                    •
                  </span>
                )}
                <div className="nb-hero-trust-item nb-home-skeleton-trust-item">
                  <span className="nb-home-skeleton-trust-icon" />
                  <span className="nb-home-skeleton-ghost-text">{label}</span>
                  <span className="nb-skeleton nb-home-skeleton-fill" />
                </div>
              </Fragment>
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
