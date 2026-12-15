import { useState } from 'react'
import { SimulationBadge } from '../../../shared/components/ui'
import type { EbookFormData } from '../types/catalog'
import { formatRupiah } from '../utils/catalog.utils'

interface EbookLivePreviewProps {
  formData: EbookFormData
  categoryMeta: { icon: string; activeBg: string }
  categoryName: string
  coverUrl?: string | null
  isSimulationData?: boolean
}

export function EbookLivePreview({
  formData,
  categoryMeta,
  categoryName,
  coverUrl,
  isSimulationData = false,
}: EbookLivePreviewProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const resolvedCoverUrl = coverUrl || formData.coverUrl || null
  const showCoverImage = Boolean(resolvedCoverUrl && failedUrl !== resolvedCoverUrl)
  const initials =
    (formData.title.trim() || 'EB')
      .replace(/^DATA SIMULASI\s*[—-]\s*/i, '')
      .slice(0, 2)
      .toUpperCase() || 'EB'

  return (
    <div className="catalog-form-preview-col">
      <div className="catalog-preview-box">
        <div className="catalog-preview-top-bar">
          <div className="catalog-preview-top-label">
            <span className="catalog-preview-live-dot" />
            <span>Pratinjau di Toko</span>
          </div>
          {isSimulationData && <SimulationBadge />}
        </div>

        {/* Tangible Book Mockup Frame */}
        <div className="catalog-preview-mockup-frame">
          {/* Cover Stage */}
          <div
            className="catalog-preview-cover-stage"
            style={{ backgroundColor: categoryMeta.activeBg }}
          >
            {showCoverImage && resolvedCoverUrl ? (
              <div className="catalog-preview-cover-frame">
                <img
                  src={resolvedCoverUrl}
                  alt={`Pratinjau sampul ${formData.title.trim() || 'e-book'}`}
                  className="catalog-preview-cover-img"
                  onError={() => setFailedUrl(resolvedCoverUrl)}
                />
              </div>
            ) : (
              <div
                className="catalog-preview-cover-frame catalog-preview-cover-placeholder"
                title="Sampul belum diunggah"
              >
                <span className="catalog-card-cover-initials">{initials}</span>
                <span className="catalog-card-cover-empty-label">
                  Sampul belum diunggah
                </span>
              </div>
            )}

            <div className="catalog-preview-cover-chip">
              <span
                className="catalog-card-category-chip"
                style={{ backgroundColor: 'var(--nb-white)' }}
              >
                <span>{categoryName}</span>
              </span>
            </div>

            <div className="catalog-preview-cover-watermark">
              {formData.coverFileName ? formData.coverFileName : 'SAMPUL DIGITAL'}
            </div>
          </div>

          {/* Book Details */}
          <div className="catalog-preview-details">
            <div className="catalog-preview-meta-row">
              <span
                className="nb-status-badge font-mono-nb"
                style={{ fontSize: 10, padding: '1px 6px' }}
              >
                {formData.isActive ? '● AKTIF' : '○ DRAF'}
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontFamily: 'var(--font-mono)',
                  color: '#666',
                }}
              >
                {formData.publishedYear || '2025'}
              </span>
            </div>

            <h3 className="catalog-preview-book-title" title={formData.title}>
              {formData.title.trim() || 'Judul E-Book Belum Diisi'}
            </h3>

            <p className="catalog-preview-book-author">
              oleh {formData.author.trim() || 'Nama Penulis'}
            </p>

            <div className="catalog-preview-price-row">
              <span className="catalog-preview-price-tag">
                {formatRupiah(formData.price || 0)}
              </span>
              <span className="catalog-preview-specs">
                {formData.pageCount ? `${formData.pageCount} Hal` : '-'}
              </span>
            </div>
          </div>
        </div>

        {/* Storage & Delivery Info Footnote */}
        <div className="catalog-preview-security-box">
          <div className="catalog-preview-security-row">
            <span className="catalog-preview-security-label">Penyimpanan:</span>
            <span className="catalog-preview-security-val">Ruang Aman</span>
          </div>
          <div className="catalog-preview-security-row">
            <span className="catalog-preview-security-label">Akses Baca:</span>
            <span className="catalog-preview-security-val">Khusus Pembeli</span>
          </div>
          <div className="catalog-preview-security-row">
            <span className="catalog-preview-security-label">File PDF:</span>
            <span
              className="catalog-preview-security-val"
              title={formData.pdfFileName || 'Belum dipilih'}
            >
              {formData.pdfFileName || '(Belum diunggah)'}
            </span>
          </div>
          <div className="catalog-preview-security-row">
            <span className="catalog-preview-security-label">Keamanan:</span>
            <span
              className="catalog-preview-security-val"
              style={{ color: 'var(--nb-green)' }}
            >
              Tautan Baca Terproteksi
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
