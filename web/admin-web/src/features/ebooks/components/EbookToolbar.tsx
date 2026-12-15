import { FilterSelect, SearchInput } from '../../../shared/components/ui'
import type { CategoryListItem } from '../../categories/types/category'
import type { EbookStatus, EbookTableFilters } from '../types/catalog'
import { cleanCategoryLabel } from '../utils/catalog.utils'

interface EbookToolbarProps {
  filters: EbookTableFilters
  categories: CategoryListItem[]
  totalCount: number
  activeCount: number
  archiveCount: number
  categoryCounts: Record<string, number>
  selectedCategoryObj: CategoryListItem | null | undefined
  displayMode: 'TABLE' | 'GRID'
  setDisplayMode: (mode: 'TABLE' | 'GRID') => void
  setFilters: React.Dispatch<React.SetStateAction<EbookTableFilters>>
  onRefresh: () => void
}

export function EbookToolbar({
  filters,
  categories,
  totalCount,
  activeCount,
  archiveCount,
  categoryCounts,
  selectedCategoryObj,
  displayMode,
  setDisplayMode,
  setFilters,
  onRefresh,
}: EbookToolbarProps) {
  const categoryOptions = [
    {
      value: '',
      label: `Semua Kategori (${totalCount})`,
    },
    ...categories.map((cat) => ({
      value: cat.id,
      label: `${cleanCategoryLabel(cat.name)} (${categoryCounts[cat.id] ?? cat.ebookCount ?? 0})`,
    })),
  ]

  return (
    <div className="catalog-toolbar">
      {/* Baris 1: Pencarian, Filter Status, Kategori, dan Mode Tampilan */}
      <div className="catalog-filter-bar">
        <div className="catalog-filter-left">
          <SearchInput
            value={filters.search}
            onChange={(search) =>
              setFilters((prev) => ({ ...prev, search, page: 1 }))
            }
            onClear={() =>
              setFilters((prev) => ({ ...prev, search: '', page: 1 }))
            }
            placeholder="Cari judul atau penulis..."
            ariaLabel="Cari e-book"
          />

          <FilterSelect
            id="ebook-status-filter"
            label="Status"
            value={filters.status}
            onChange={(val) =>
              setFilters((prev) => ({
                ...prev,
                status: val as 'ALL' | EbookStatus,
                page: 1,
              }))
            }
            options={[
              { value: 'ALL', label: `Semua (${totalCount})` },
              { value: 'AKTIF', label: `Aktif (${activeCount})` },
              { value: 'ARSIP', label: `Arsip (${archiveCount})` },
            ]}
          />

          <FilterSelect
            id="ebook-category-filter"
            label="Kategori"
            value={filters.categoryId}
            onChange={(val) =>
              setFilters((prev) => ({ ...prev, categoryId: val, page: 1 }))
            }
            options={categoryOptions}
          />
        </div>

        <div className="catalog-filter-right">
          <div
            className="catalog-view-toggle"
            role="group"
            aria-label="Pilihan tampilan katalog"
          >
            <button
              type="button"
              className={`catalog-view-btn ${
                displayMode === 'TABLE' ? 'is-active' : ''
              }`}
              onClick={() => setDisplayMode('TABLE')}
              title="Tampilan Tabel"
            >
              <span>Tabel</span>
            </button>
            <button
              type="button"
              className={`catalog-view-btn ${
                displayMode === 'GRID' ? 'is-active' : ''
              }`}
              onClick={() => setDisplayMode('GRID')}
              title="Tampilan Kartu"
            >
              <span>Kartu</span>
            </button>
          </div>

          <button
            type="button"
            className="nb-btn nb-page-btn"
            style={{ width: 'auto', padding: '0 14px', fontSize: 13 }}
            onClick={onRefresh}
            title="Muat ulang daftar e-book"
          >
            Muat Ulang
          </button>
        </div>
      </div>

      {/* Baris 2: Ringkasan Filter Aktif */}
      {(filters.search || filters.categoryId || filters.status !== 'ALL') && (
        <div className="nb-active-filter-strip">
          <div className="nb-active-tags">
            <span className="nb-active-filter-label">Filter Aktif:</span>

            {filters.search && (
              <span className="nb-active-tag-badge">
                <span>Cari: &ldquo;{filters.search}&rdquo;</span>
                <button
                  type="button"
                  className="catalog-active-tag-close"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, search: '', page: 1 }))
                  }
                  aria-label="Hapus filter pencarian"
                >
                  ×
                </button>
              </span>
            )}

            {selectedCategoryObj && (
              <span className="nb-active-tag-badge">
                <span>
                  Kategori: {cleanCategoryLabel(selectedCategoryObj.name)}
                </span>
                <button
                  type="button"
                  className="catalog-active-tag-close"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, categoryId: '', page: 1 }))
                  }
                  aria-label="Hapus filter kategori"
                >
                  ×
                </button>
              </span>
            )}

            {filters.status !== 'ALL' && (
              <span className="nb-active-tag-badge">
                <span>
                  Status: {filters.status === 'AKTIF' ? 'Aktif' : 'Arsip'}
                </span>
                <button
                  type="button"
                  className="catalog-active-tag-close"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, status: 'ALL', page: 1 }))
                  }
                  aria-label="Hapus filter status"
                >
                  ×
                </button>
              </span>
            )}

            <span className="nb-active-filter-count">
              ({totalCount} e-book ditemukan)
            </span>
          </div>

          <button
            type="button"
            className="nb-btn nb-reset-filters-btn"
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                search: '',
                categoryId: '',
                status: 'ALL',
                page: 1,
              }))
            }
          >
            <span>Hapus Filter</span>
          </button>
        </div>
      )}
    </div>
  )
}
