import { useAutoAnimate } from '@formkit/auto-animate/react'
import type { BestsellingBookItem } from '../types/dashboard'

interface DashboardTopEbooksProps {
  books?: BestsellingBookItem[]
  isLive?: boolean
}

export function DashboardTopEbooks({ books = [] }: DashboardTopEbooksProps) {
  const [listRef] = useAutoAnimate<HTMLDivElement>({
    duration: 160,
    easing: 'ease-out',
  })

  return (
    <div className="bestseller-card" role="region" aria-label="Top Bestselling E-Book">
      <div className="widget-header">
        <div className="widget-title-row">
          <h2 className="widget-heading">Top Bestselling E-Book</h2>
        </div>
      </div>

      <div ref={listRef} className="bestseller-list">
        {books.length === 0 ? (
          <div style={{ padding: '16px 8px', fontSize: 13, color: '#525252' }}>
            Belum ada penjualan e-book terverifikasi di database.
          </div>
        ) : (
          books.map((book) => (
            <div key={book.rank} className="bestseller-item">
              <div className="bestseller-top-row">
                <span
                  className="bestseller-rank"
                  style={{ backgroundColor: book.rankBg }}
                >
                  {book.rank}
                </span>
                <span className="bestseller-sold">{book.soldText}</span>
              </div>
              <h3 className="bestseller-title">{book.title}</h3>
              <div className="bestseller-bar-track">
                <div
                  className="bestseller-bar-fill"
                  style={{
                    width: `${book.progressPercent}%`,
                    backgroundColor: book.barBg,
                  }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
