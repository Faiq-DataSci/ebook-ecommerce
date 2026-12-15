import { useState } from 'react'
import {
  AdminDialog,
  AdminDialogTitle,
  AppIcon,
} from '../../../shared/components/ui'
import {
  formatPdfFileSize,
  type PdfInspectionResult,
} from '../utils/pdfInspector'

interface PdfPreviewPanelProps {
  inspection: PdfInspectionResult | null
  isInspecting: boolean
  errorMessage: string | null
  canApplyDetectedTitle?: boolean
  onApplyDetectedTitle?: (title: string) => void
}

export function PdfPreviewPanel({
  inspection,
  isInspecting,
  errorMessage,
  canApplyDetectedTitle = false,
  onApplyDetectedTitle,
}: PdfPreviewPanelProps) {
  const [activePageIndex, setActivePageIndex] = useState<number | null>(null)

  if (!isInspecting && !errorMessage && !inspection) {
    return null
  }

  const pages = inspection?.previewPages ?? []
  const activePage =
    activePageIndex !== null && pages[activePageIndex]
      ? pages[activePageIndex]
      : null

  return (
    <div className="nb-pdf-preview-panel" aria-live="polite">
      {isInspecting && (
        <div className="nb-pdf-inspecting-bar" role="status">
          <span className="nb-btn-spinner" aria-hidden="true" />
          <span>
            Memeriksa struktur PDF, menghitung jumlah halaman, dan menyiapkan
            pratinjau...
          </span>
        </div>
      )}

      {!isInspecting && errorMessage && (
        <div className="nb-form-error-box" role="alert">
          <span>{errorMessage}</span>
        </div>
      )}

      {!isInspecting && inspection && (
        <>
          <div className="nb-pdf-summary-bar">
            <div className="nb-pdf-summary-meta">
              <span className="nb-pdf-meta-pill is-pages">
                {inspection.pageCount.toLocaleString('id-ID')} halaman
              </span>
              <span className="nb-pdf-meta-pill">
                {formatPdfFileSize(inspection.fileSizeBytes)}
              </span>
              <span className="nb-pdf-summary-note">
                Jumlah halaman otomatis diisikan ke spesifikasi buku.
              </span>
            </div>

            {canApplyDetectedTitle &&
              inspection.title &&
              onApplyDetectedTitle && (
                <button
                  type="button"
                  className="nb-pdf-apply-title-btn"
                  onClick={() => onApplyDetectedTitle(inspection.title ?? '')}
                  title={`Isi judul buku dari metadata PDF: ${inspection.title}`}
                >
                  Pakai judul PDF: &ldquo;{inspection.title.slice(0, 36)}
                  {inspection.title.length > 36 ? '...' : ''}&rdquo;
                </button>
              )}
          </div>

          {pages.length > 0 && (
            <div className="nb-pdf-thumbs-section">
              <div className="nb-pdf-thumbs-heading">
                <span>
                  Pratinjau {pages.length} dari {inspection.pageCount} halaman
                </span>
                <span className="nb-pdf-thumbs-hint">
                  Klik halaman untuk memperbesar
                </span>
              </div>

              <div className="nb-pdf-thumb-grid">
                {pages.map((page, index) => (
                  <button
                    key={page.pageNumber}
                    type="button"
                    className="nb-pdf-thumb-btn"
                    onClick={() => setActivePageIndex(index)}
                    aria-label={`Perbesar pratinjau halaman ${page.pageNumber} dari ${inspection.pageCount}`}
                  >
                    <div className="nb-pdf-thumb-frame">
                      <img
                        src={page.dataUrl}
                        alt={`Pratinjau halaman ${page.pageNumber} berkas ${inspection.fileName}`}
                        className="nb-pdf-thumb-img"
                      />
                    </div>
                    <span className="nb-pdf-thumb-label">
                      Hal. {page.pageNumber}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <AdminDialog
            open={activePage !== null}
            onOpenChange={(nextOpen) => {
              if (!nextOpen) setActivePageIndex(null)
            }}
            overlayClassName="tf-modal-overlay"
            contentClassName="tf-modal-content"
            contentStyle={{ maxWidth: '720px' }}
            accessibleDescription="Pratinjau halaman berkas PDF e-book sebelum atau sesudah diunggah."
          >
            {activePage && (
              <>
                <div className="tf-modal-header">
                  <AdminDialogTitle className="tf-modal-title">
                    Pratinjau Halaman {activePage.pageNumber} dari{' '}
                    {inspection.pageCount}
                  </AdminDialogTitle>
                  <button
                    type="button"
                    className="nb-btn tf-action-btn"
                    style={{ minHeight: 34, padding: '0 12px', fontSize: 12 }}
                    onClick={() => setActivePageIndex(null)}
                    aria-label="Tutup pratinjau PDF"
                  >
                    Tutup
                  </button>
                </div>

                <div className="tf-modal-body nb-pdf-modal-body">
                  <div className="nb-pdf-modal-stage">
                    <img
                      src={activePage.dataUrl}
                      alt={`Tampilan besar halaman ${activePage.pageNumber} dari ${inspection.fileName}`}
                      className="nb-pdf-modal-img"
                    />
                  </div>
                </div>

                <div className="tf-modal-footer nb-pdf-modal-footer">
                  <span className="nb-pdf-modal-filename">
                    {inspection.fileName} ({inspection.pageCount} hal. ·{' '}
                    {formatPdfFileSize(inspection.fileSizeBytes)})
                  </span>
                  <div className="nb-pdf-modal-nav">
                    <button
                      type="button"
                      className="nb-btn tf-action-btn"
                      disabled={activePageIndex === 0}
                      onClick={() =>
                        setActivePageIndex((prev) =>
                          prev !== null && prev > 0 ? prev - 1 : prev,
                        )
                      }
                    >
                      <AppIcon name="keyboard_double_arrow_left" size={14} />
                      <span>Sebelumnya</span>
                    </button>
                    <button
                      type="button"
                      className="nb-btn tf-action-btn"
                      disabled={
                        activePageIndex === null ||
                        activePageIndex >= pages.length - 1
                      }
                      onClick={() =>
                        setActivePageIndex((prev) =>
                          prev !== null && prev < pages.length - 1
                            ? prev + 1
                            : prev,
                        )
                      }
                    >
                      <span>Berikutnya</span>
                      <AppIcon name="keyboard_double_arrow_right" size={14} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </AdminDialog>
        </>
      )}
    </div>
  )
}
