import { Award, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { Category } from '../../../types/book.types';
import type { SawRecommendationFilter } from '../types/recommendation.types';

interface RecommendationFilterBarProps {
  categories: Category[];
  filter: SawRecommendationFilter;
  onFilterChange: (next: SawRecommendationFilter) => void;
  onApplyCalculation: () => void;
  isLoading: boolean;
}

export function RecommendationFilterBar({
  categories,
  filter,
  onFilterChange,
  onApplyCalculation,
  isLoading,
}: RecommendationFilterBarProps) {
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({
      ...filter,
      categoryId: e.target.value || undefined,
    });
  };

  const handleLimitChange = (limitVal: number) => {
    onFilterChange({
      ...filter,
      limit: limitVal,
    });
  };

  const handleReset = () => {
    onFilterChange({
      categoryId: undefined,
      limit: 5,
    });
  };

  return (
    <div className="nb-rec-filter-bar">
      <div className="nb-rec-filter-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <SlidersHorizontal size={17} strokeWidth={2.5} aria-hidden="true" />
          <h2 className="nb-h3" style={{ margin: 0 }}>
            Filter Rekomendasi E-Book
          </h2>
        </div>

        <span
          className="nb-mono"
          style={{
            fontSize: '0.72rem',
            color: 'var(--nb-text-muted)',
          }}
        >
          Sesuaikan kategori &amp; jumlah tampilan
        </span>
      </div>

      <div className="nb-rec-filter-controls">
        {/* Kategori E-Book */}
        <div className="nb-rec-filter-field">
          <label htmlFor="filter-rec-category" className="nb-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.8125rem' }}>
            Kategori E-Book
          </label>
          <select
            id="filter-rec-category"
            value={filter.categoryId || ''}
            onChange={handleCategoryChange}
            className="nb-rec-select"
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Jumlah Tampilan */}
        <div>
          <span className="nb-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.8125rem' }}>
            Tampilkan
          </span>
          <div style={{ display: 'flex', gap: '6px' }} role="group" aria-label="Jumlah rekomendasi ditampilkan">
            {[3, 5, 10].map((num) => {
              const active = filter.limit === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleLimitChange(num)}
                  className={`nb-pressable nb-rec-limit-btn ${active ? 'is-active' : ''}`.trim()}
                  aria-pressed={active}
                >
                  Top {num}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tombol Terapkan & Reset */}
        <div className="nb-rec-filter-actions">
          <button
            type="button"
            onClick={onApplyCalculation}
            disabled={isLoading}
            className="nb-pressable nb-rec-apply-btn"
          >
            <Award size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>{isLoading ? 'Memuat...' : 'Tampilkan Pilihan'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="nb-pressable nb-rec-reset-btn"
            title="Kembalikan pengaturan awal"
          >
            <RotateCcw size={15} strokeWidth={2.25} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
