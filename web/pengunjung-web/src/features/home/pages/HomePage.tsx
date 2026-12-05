import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Book, Category } from '../../../types/book.types';
import { bookService } from '../../../services/book.service';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../auth/hooks/useAuth';
import { BookCard } from '../../../components/shared/BookCard';
import { EmptyState } from '../../../components/shared/EmptyState';
import { Badge, SimulationBadge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { Spinner } from '../../../components/ui/Spinner';
import { HeroSection } from '../components/HeroSection';
import { CategorySection } from '../components/CategorySection';
import { FeaturedBooks } from '../components/FeaturedBooks';
import { PromotionalSection } from '../components/PromotionalSection';

const FEATURED_RECOMMENDATION_LIMIT = 6;

export function HomePage() {
  const { showSimulationUi } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredBooks, setFeaturedBooks] = useState<Book[]>([]);
  const [latestBooks, setLatestBooks] = useState<Book[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const loadHomeData = async () => {
    setStatus('loading');
    try {
      const allBooksPromise = bookService.getAllBooks();
      const [cats, featured, latest] = await Promise.all([
        bookService.getCategories(),
        bookService.getFeaturedBooks(FEATURED_RECOMMENDATION_LIMIT, allBooksPromise),
        bookService.getLatestBooks(4, allBooksPromise),
      ]);
      setCategories(cats);
      setFeaturedBooks(featured);
      setLatestBooks(latest);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  };

  useEffect(() => {
    let active = true;

    const syncHomeData = () => {
      const allBooksPromise = bookService.getAllBooks();
      Promise.all([
        bookService.getCategories(),
        bookService.getFeaturedBooks(FEATURED_RECOMMENDATION_LIMIT, allBooksPromise),
        bookService.getLatestBooks(4, allBooksPromise),
      ])
        .then(([cats, featured, latest]) => {
          if (!active) return;
          setCategories(cats);
          setFeaturedBooks(featured);
          setLatestBooks(latest);
          setStatus('ready');
        })
        .catch(() => {
          if (active) setStatus('error');
        });
    };

    syncHomeData();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncHomeData();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      active = false;
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, []);

  if (status === 'loading') {
    return (
      <div className="nb-container nb-section">
        <Spinner label="Memuat halaman beranda BUKU KITA..." />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="nb-container nb-section">
        <EmptyState
          tone="pink"
          title="Data Beranda Belum Dapat Dimuat"
          description="Terjadi kendala saat menyiapkan data katalog. Silakan muat ulang halaman beranda."
          actionLabel="Muat Ulang Beranda"
          onAction={loadHomeData}
        />
      </div>
    );
  }

  return (
    <div className="nb-homepage-root">
      <HeroSection />

      <FeaturedBooks books={featuredBooks} />

      <CategorySection categories={categories} />

      {/* Seksi Katalog Baru */}
      <section
        className="nb-section"
        style={{ backgroundColor: 'var(--nb-paper)', borderBottom: 'var(--nb-border-thick)' }}
      >
        <div className="nb-container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 'var(--nb-space-4)',
              marginBottom: 'clamp(1.75rem, 3vw, 2.5rem)',
            }}
          >
            <div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                {latestBooks.some((book) => book.isSimulation) && <SimulationBadge />}
                <Badge tone="blue">Kurasi Terbaru</Badge>
              </div>
              <h2 className="nb-h1">Baru Ditambahkan ke Katalog</h2>
              <p className="nb-body" style={{ color: 'var(--nb-text-muted)' }}>
                Rilisan literatur terbaru yang baru dikurasi ke dalam katalog toko digital resmi.
              </p>
            </div>

            <Link
              to={ROUTES.CATALOG}
              className="nb-pressable nb-section-header-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '44px',
                paddingInline: 'var(--nb-space-5)',
                backgroundColor: 'var(--nb-white)',
                border: 'var(--nb-border-thin)',
                fontFamily: 'var(--nb-font-heading)',
                fontWeight: 700,
                fontSize: '0.9rem',
                textDecoration: 'none',
                color: 'var(--nb-black)',
              }}
            >
              Jelajahi Semua Koleksi
            </Link>
          </div>

          <div className="nb-grid-cards nb-grid-cards-4">
            {latestBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </div>
      </section>

      {/* Seksi Panduan Alur Belanja & Hak Akses */}
      <section
        id="tentang-toko"
        className="nb-section"
        style={{
          backgroundColor: 'var(--nb-white)',
          borderBottom: 'var(--nb-border-thick)',
        }}
      >
        <div className="nb-container">
          <Card tone="paper" zone="B" padding="lg">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: 'clamp(2rem, 4vw, 3.5rem)',
                alignItems: 'start',
              }}
            >
              <div>
                {showSimulationUi && (
                  <div style={{ marginBottom: '12px' }}>
                    <SimulationBadge />
                  </div>
                )}
                <h2 className="nb-h2" style={{ marginBottom: '10px' }}>
                  Alur Pembelian &amp; Hak Akses E-Book
                </h2>
                <p className="nb-body" style={{ color: 'var(--nb-text-muted)', lineHeight: 1.6 }}>
                  Toko e-book ini menerapkan model bisnis toko tunggal resmi (Single-Store B2C).
                  Anda dapat memilih satu atau beberapa e-book melalui Keranjang Belanja,
                  menyelesaikan checkout, dan menerima hak akses baca yang diverifikasi sistem.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--nb-space-4)' }}>
                <div
                  style={{
                    display: 'flex',
                    gap: '12px',
                    padding: '12px 16px',
                    backgroundColor: 'var(--nb-white)',
                    border: 'var(--nb-border-thin)',
                  }}
                >
                  <span
                    className="nb-mono"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '28px',
                      height: '28px',
                      backgroundColor: 'var(--nb-yellow)',
                      border: '1px solid var(--nb-black)',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      flexShrink: 0,
                    }}
                  >
                    1
                  </span>
                  <div>
                    <h3 className="nb-label" style={{ margin: '0 0 2px' }}>Telusuri &amp; Pilih Buku Digital</h3>
                    <p className="nb-body-sm" style={{ margin: 0, color: 'var(--nb-text-muted)' }}>
                      Pengunjung bebas menjelajahi katalog publik, mencari judul bahasan, dan meninjau informasi buku.
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: '12px',
                    padding: '12px 16px',
                    backgroundColor: 'var(--nb-white)',
                    border: 'var(--nb-border-thin)',
                  }}
                >
                  <span
                    className="nb-mono"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '28px',
                      height: '28px',
                      backgroundColor: 'var(--nb-blue)',
                      border: '1px solid var(--nb-black)',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      flexShrink: 0,
                    }}
                  >
                    2
                  </span>
                  <div>
                    <h3 className="nb-label" style={{ margin: '0 0 2px' }}>Keranjang, Checkout &amp; Verifikasi Pembayaran</h3>
                    <p className="nb-body-sm" style={{ margin: 0, color: 'var(--nb-text-muted)' }}>
                      Kumpulkan judul pilihan di keranjang, lanjut checkout QRIS, dan tunggu verifikasi otomatis sistem.
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: '12px',
                    padding: '12px 16px',
                    backgroundColor: 'var(--nb-white)',
                    border: 'var(--nb-border-thin)',
                  }}
                >
                  <span
                    className="nb-mono"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '28px',
                      height: '28px',
                      backgroundColor: 'var(--nb-green)',
                      border: '1px solid var(--nb-black)',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      flexShrink: 0,
                    }}
                  >
                    3
                  </span>
                  <div>
                    <h3 className="nb-label" style={{ margin: '0 0 2px' }}>Akses Seketika di Pustaka Saya</h3>
                    <p className="nb-body-sm" style={{ margin: 0, color: 'var(--nb-text-muted)' }}>
                      E-book yang telah lunas otomatis tersimpan di menu Pustaka akun dan siap dibaca kapan saja.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {showSimulationUi && <PromotionalSection />}
    </div>
  );
}
