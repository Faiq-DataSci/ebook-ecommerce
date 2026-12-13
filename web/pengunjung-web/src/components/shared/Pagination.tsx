import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize = 9,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const isFirstPage = currentPage <= 1;
  const isLastPage = currentPage >= totalPages;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav aria-label="Navigasi Halaman Katalog" className="nb-pagination">
      <div className="nb-mono nb-pagination-summary">
        Menampilkan{' '}
        <strong style={{ color: 'var(--nb-black)' }}>
          {startItem} - {endItem}
        </strong>{' '}
        dari{' '}
        <strong style={{ color: 'var(--nb-black)' }}>{totalItems}</strong>{' '}
        E-Book Terfilter
      </div>

      <div className="nb-pagination-controls">
        <button
          type="button"
          disabled={isFirstPage}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Halaman sebelumnya"
          title="Halaman sebelumnya"
          className="nb-pressable nb-pagination-btn nb-pagination-btn--icon"
        >
          <ChevronLeft size={20} strokeWidth={2.5} aria-hidden="true" focusable="false" />
        </button>

        {pages.map((pageNumber) => {
          const isActive = pageNumber === currentPage;
          return (
            <button
              key={pageNumber}
              type="button"
              aria-label={`Halaman ${pageNumber}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onPageChange(pageNumber)}
              className={`nb-pressable nb-pagination-btn${
                isActive ? ' nb-pagination-btn--active' : ''
              }`}
            >
              {pageNumber}
            </button>
          );
        })}

        <button
          type="button"
          disabled={isLastPage}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Halaman berikutnya"
          title="Halaman berikutnya"
          className="nb-pressable nb-pagination-btn nb-pagination-btn--icon"
        >
          <ChevronRight size={20} strokeWidth={2.5} aria-hidden="true" focusable="false" />
        </button>
      </div>
    </nav>
  );
}
