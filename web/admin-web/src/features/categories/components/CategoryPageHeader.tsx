import type { RefObject } from 'react'
import { SimulationBadge } from '../../../shared/components/ui'

interface CategoryPageHeaderProps {
  addButtonRef?: RefObject<HTMLButtonElement | null>
  isSimulation?: boolean
  onAddClick: () => void
}

export function CategoryPageHeader({
  addButtonRef,
  isSimulation = false,
  onAddClick,
}: CategoryPageHeaderProps) {
  return (
    <header className="catalog-page-header">
      <div className="catalog-title-group">
        <div className="catalog-header-title-row">
          <h1 className="catalog-page-title">Kategori</h1>
          {isSimulation && <SimulationBadge />}
        </div>
        <p className="catalog-page-subtitle">
          Atur pengelompokan buku agar pelanggan mudah menemukan topik yang dicari.
        </p>
      </div>

      <button
        ref={addButtonRef}
        type="button"
        className="nb-btn catalog-primary-btn"
        onClick={onAddClick}
      >
        <span>Tambah Kategori</span>
      </button>
    </header>
  )
}
