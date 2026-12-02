import type { Book } from '../../../types/book.types';
import { BookCover } from '../../../components/shared/BookCoverArtwork';
import { RatingStars } from '../../../components/shared/RatingStars';
import { CategoryBadge, SimulationBadge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';

interface BookInformationProps {
  book: Book;
}

export function BookInformation({ book }: BookInformationProps) {
  return (
    <div className="nb-stack-5">
      <Card tone="white" zone="B" padding="lg">
        <div className="nb-book-hero-grid">
          <div className="nb-book-cover-box">
            <BookCover book={book} size="lg" />
          </div>

          <div className="nb-stack-4" style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <CategoryBadge
                categoryId={book.categoryId}
                categoryName={book.categoryName}
                size="md"
              />
              {book.isSimulation && <SimulationBadge />}
            </div>

            <h1 className="nb-h1">{book.title}</h1>

            <p className="nb-body-lg" style={{ fontWeight: 600 }}>
              Penulis: {book.author}
            </p>

            {/* RatingStars Persegi */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <RatingStars
                rating={book.rating}
                reviewCount={book.reviewCount}
                size="md"
              />
              <a
                href="#ulasan-produk"
                className="nb-mono"
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
              >
                Lihat Ulasan Pembaca
              </a>
            </div>

            <div
              style={{
                borderTop: 'var(--nb-border-thin)',
                paddingTop: 'var(--nb-space-4)',
              }}
            >
              <h2 className="nb-h3" style={{ marginBottom: '8px' }}>
                Tentang Buku Ini
              </h2>
              <p className="nb-body">{book.description}</p>
            </div>
          </div>
        </div>
      </Card>

      <div className="nb-book-meta-grid">
        <Card tone="paper" zone="B" padding="md">
          <div className="nb-stack-2">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '6px',
              }}
            >
              <h2 className="nb-h3">Informasi Produk Digital</h2>
              {book.isSimulation && <SimulationBadge />}
            </div>
            <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
              Atribut di bawah ini berasal dari skema resmi produk e-book toko
              tanpa data penerbit atau nomor ISBN fabrikasi.
            </p>
            <dl
              style={{
                display: 'grid',
                gridTemplateColumns: 'auto 1fr',
                gap: '8px 14px',
                marginTop: '6px',
              }}
            >
              <dt className="nb-label">ID Produk:</dt>
              <dd className="nb-mono" style={{ wordBreak: 'break-all', fontSize: '0.8125rem' }}>
                {book.id}
              </dd>

              <dt className="nb-label">Kategori:</dt>
              <dd className="nb-body-sm">{book.categoryName}</dd>

              <dt className="nb-label">Format:</dt>
              <dd className="nb-body-sm">
                PDF Digital (Akses via Signed URL setelah pembayaran lunas)
              </dd>

              {book.pageCount && (
                <>
                  <dt className="nb-label">Halaman:</dt>
                  <dd className="nb-mono" style={{ fontSize: '0.8125rem' }}>
                    {book.pageCount} halaman
                  </dd>
                </>
              )}

              {book.publishedYear && (
                <>
                  <dt className="nb-label">Tahun:</dt>
                  <dd className="nb-mono" style={{ fontSize: '0.8125rem' }}>
                    {book.publishedYear}
                  </dd>
                </>
              )}
            </dl>
          </div>
        </Card>

        <Card tone="white" zone="B" padding="md">
          <div className="nb-stack-2">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '6px',
              }}
            >
              <h2 className="nb-h3">Informasi Penulis</h2>
              {book.isSimulation && <SimulationBadge />}
            </div>
            <p className="nb-label">{book.author}</p>
            <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)' }}>
              Kontributor kategori {book.categoryName}. Seluruh katalog dikelola
              secara terpusat oleh toko resmi (Single-Store B2C, bukan
              marketplace multi-penjual).
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
