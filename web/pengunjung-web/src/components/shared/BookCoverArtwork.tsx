import { useState } from 'react';
import type { Book } from '../../types/book.types';

export interface BookCoverArtworkProps {
  title: string;
  author: string;
  coverCode?: string;
  accent: Book['coverAccent'];
  size?: 'md' | 'lg';
  categoryId?: string;
  categoryName?: string;
}

const coverBgMap: Record<Book['coverAccent'], string> = {
  yellow: 'var(--nb-yellow)',
  blue: 'var(--nb-blue)',
  orange: 'var(--nb-orange)',
  green: 'var(--nb-green)',
  pink: 'var(--nb-pink)',
};

export function BookCoverArtwork({
  title,
  author,
  accent,
  size = 'md',
}: BookCoverArtworkProps) {
  return (
    <div
      role="img"
      aria-label={`Sampul ilustrasi untuk e-book ${title} karya ${author}`}
      className={`nb-cover-art ${size === 'lg' ? 'nb-cover-art--lg' : ''}`.trim()}
      style={{
        backgroundColor: coverBgMap[accent] ?? 'var(--nb-yellow)',
      }}
    >
      <div className="nb-cover-art-header">
        <span className="nb-mono nb-cover-art-pdf">PDF</span>
        <span className="nb-mono nb-cover-art-sub">E-BOOK</span>
      </div>

      <div className="nb-cover-art-titlebox">
        <p className="nb-cover-art-title">{title}</p>
      </div>

      <div className="nb-cover-art-authorbox">
        <span className="nb-cover-art-author">{author}</span>
      </div>
    </div>
  );
}

export function BookCover({
  book,
  size = 'md',
}: {
  book: Book;
  size?: 'md' | 'lg';
}) {
  const [imgError, setImgError] = useState(false);

  const hasRealImage = Boolean(
    book.coverImage &&
      (book.coverImage.startsWith('http') || book.coverImage.startsWith('/')) &&
      !book.coverImage.includes('placeholders') &&
      !imgError,
  );

  const formats = book.formats && book.formats.length > 0 ? book.formats : ['PDF'];

  if (hasRealImage) {
    return (
      <div className="nb-cover-photo">
        <img
          src={book.coverImage}
          alt={`Sampul buku digital ${book.title}`}
          onError={() => setImgError(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
        <div className="nb-cover-formats">
          {formats.slice(0, 2).map((fmt) => (
            <span key={fmt} className="nb-mono nb-cover-fmt-tag">
              {fmt}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <BookCoverArtwork
        title={book.title}
        author={book.author}
        categoryId={book.categoryId}
        categoryName={book.categoryName}
        coverCode={book.coverCode}
        accent={book.coverAccent}
        size={size}
      />
    </div>
  );
}
