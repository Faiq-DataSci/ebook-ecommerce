import {
  CatalogKpiGrid,
  ConfirmDialog,
  EmptyState,
  TableSkeleton,
  Toast,
} from '../../../shared/components/ui'
import { AuthorFormModal } from '../../authors-publishers/components/AuthorFormModal'
import { EbookCardGrid } from '../components/EbookCardGrid'
import { EbookForm } from '../components/EbookForm'
import { EbookTable } from '../components/EbookTable'
import { EbookToolbar } from '../components/EbookToolbar'
import { useEbookCatalog } from '../hooks/useEbookCatalog'

interface EbookCatalogPageProps {
  initialView?: 'LIST' | 'FORM'
  currentPath?: string
  initialSearch?: string
  searchTriggerKey?: number
  onBreadcrumbChange?: (text: string) => void
  onNavigate?: (path: string) => void
}

export function EbookCatalogPage({
  initialView = 'LIST',
  currentPath,
  initialSearch,
  searchTriggerKey,
  onBreadcrumbChange,
  onNavigate,
}: EbookCatalogPageProps) {
  const {
    viewMode,
    displayMode,
    setDisplayMode,
    ebooks,
    totalCount,
    totalPages,
    categories,
    authors,
    isQuickAuthorModalOpen,
    setIsQuickAuthorModalOpen,
    quickAuthorFormData,
    setQuickAuthorFormData,
    quickAuthorErrors,
    isSavingQuickAuthor,
    errorMessage,
    filters,
    setFilters,
    isLoading,
    activeCount,
    archiveCount,
    categoryCounts,
    selectedCategoryObj,
    editingEbook,
    formData,
    setFormData,
    coverPreviewUrl,
    pdfInspection,
    isInspectingPdf,
    pdfInspectionError,
    isPageCountAutoDetected,
    setIsPageCountAutoDetected,
    formErrors,
    isSubmitting,
    isFormDirty,
    setIsFormDirty,
    showUnsavedConfirm,
    setShowUnsavedConfirm,
    ebookToToggleStatus,
    setEbookToToggleStatus,
    ebookToDelete,
    setEbookToDelete,
    isDeleting,
    toasts,
    dismissToast,
    loadEbooks,
    handleSort,
    handleApplySynopsisTemplate,
    handleOpenAdd,
    handleOpenEdit,
    handleOpenQuickAuthorModal,
    handleSaveQuickAuthor,
    handleCancelForm,
    handleDiscardForm,
    handleSaveEbook,
    handleCoverSelect,
    handleCoverRemove,
    handlePdfSelect,
    handlePdfRemove,
    handleConfirmToggleStatus,
    handleConfirmDeleteEbook,
    handleRefreshList,
  } = useEbookCatalog({
    initialView,
    currentPath,
    initialSearch,
    searchTriggerKey,
    onBreadcrumbChange,
    onNavigate,
  })

  return (
    <>
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {viewMode === 'LIST' && (
        <div className="catalog-page-container">
          <div className="catalog-page-header">
            <div className="catalog-title-group">
              <div className="catalog-header-title-row">
                <h1 className="catalog-page-title">Daftar E-Book</h1>
              </div>
              <p className="catalog-page-subtitle">
                Kelola daftar e-book, harga jual, status tampil di toko, serta file sampul dan PDF.
              </p>
            </div>

            <button
              type="button"
              className="nb-btn catalog-primary-btn"
              onClick={handleOpenAdd}
            >
              <span>Tambah E-Book</span>
            </button>
          </div>

          {errorMessage && (
            <section className="sys-banner is-error" role="alert">
              <div className="sys-banner-body">
                <h2 className="sys-banner-title">
                  Daftar e-book belum bisa dimuat
                </h2>
                <p className="sys-banner-text">{errorMessage}</p>
              </div>
              <div className="sys-banner-actions">
                <button
                  type="button"
                  className="sys-btn sys-btn-primary nb-btn"
                  onClick={() => void loadEbooks()}
                >
                  Coba Lagi
                </button>
              </div>
            </section>
          )}

          <CatalogKpiGrid
            ariaLabel="Ringkasan daftar e-book"
            isLoading={isLoading}
            items={[
              {
                id: 'ebook-total',
                label: 'Total E-Book',
                value: totalCount,
                numericValue: totalCount,
                numericFormat: 'number',
                unit: 'e-book',
                subtext: 'Semua judul yang terdaftar',
                tone: 'yellow',
                isSelected: filters.status === 'ALL',
                onClick: () =>
                  setFilters((prev) => ({ ...prev, status: 'ALL', page: 1 })),
              },
              {
                id: 'ebook-active',
                label: 'Tampil di Toko',
                value: activeCount,
                numericValue: activeCount,
                numericFormat: 'number',
                unit: 'aktif',
                subtext: 'Bisa dilihat dan dibeli pelanggan',
                tone: 'green',
                isSelected: filters.status === 'AKTIF',
                onClick: () =>
                  setFilters((prev) => ({ ...prev, status: 'AKTIF', page: 1 })),
              },
              {
                id: 'ebook-archive',
                label: 'Diarsipkan',
                value: archiveCount,
                numericValue: archiveCount,
                numericFormat: 'number',
                unit: 'arsip',
                subtext: 'Disembunyikan dari toko',
                tone: 'muted',
                isSelected: filters.status === 'ARSIP',
                onClick: () =>
                  setFilters((prev) => ({ ...prev, status: 'ARSIP', page: 1 })),
              },
              {
                id: 'ebook-private-storage',
                label: 'Keamanan File PDF',
                value: 'Terlindungi',
                subtext: 'Hanya bisa dibuka oleh pembeli resmi',
                tone: 'blue',
              },
            ]}
          />

          <EbookToolbar
            filters={filters}
            categories={categories}
            totalCount={totalCount}
            activeCount={activeCount}
            archiveCount={archiveCount}
            categoryCounts={categoryCounts}
            selectedCategoryObj={selectedCategoryObj}
            displayMode={displayMode}
            setDisplayMode={setDisplayMode}
            setFilters={setFilters}
            onRefresh={handleRefreshList}
          />

          {isLoading ? (
            <TableSkeleton rows={6} cols={7} />
          ) : totalCount === 0 ? (
            <EmptyState
              title="Tidak Ada E-Book Ditemukan"
              description={
                filters.search || filters.categoryId || filters.status !== 'ALL'
                  ? 'Tidak ada e-book yang cocok dengan kombinasi filter dan pencarian saat ini.'
                  : 'Belum ada data e-book pada katalog. Tambahkan e-book pertama Anda sekarang.'
              }
              actionLabel="Tambah E-Book Pertama"
              onAction={handleOpenAdd}
            />
          ) : displayMode === 'GRID' ? (
            <EbookCardGrid
              ebooks={ebooks}
              categories={categories}
              filters={filters}
              totalPages={totalPages}
              totalCount={totalCount}
              onEdit={handleOpenEdit}
              onToggleStatus={setEbookToToggleStatus}
              onDelete={setEbookToDelete}
              onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            />
          ) : (
            <EbookTable
              ebooks={ebooks}
              categories={categories}
              filters={filters}
              totalPages={totalPages}
              totalCount={totalCount}
              onSort={handleSort}
              onEdit={handleOpenEdit}
              onToggleStatus={setEbookToToggleStatus}
              onDelete={setEbookToDelete}
              onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            />
          )}
        </div>
      )}

      {viewMode === 'FORM' && (
        <EbookForm
          editingEbook={editingEbook}
          formData={formData}
          coverPreviewUrl={coverPreviewUrl}
          pdfInspection={pdfInspection}
          isInspectingPdf={isInspectingPdf}
          pdfInspectionError={pdfInspectionError}
          isPageCountAutoDetected={isPageCountAutoDetected}
          onClearAutoDetectedPageCount={() => setIsPageCountAutoDetected(false)}
          formErrors={formErrors}
          categories={categories}
          authors={authors}
          isSubmitting={isSubmitting}
          isFormDirty={isFormDirty}
          isSimulationData={false}
          setFormData={setFormData}
          setIsFormDirty={setIsFormDirty}
          onOpenQuickAddAuthor={handleOpenQuickAuthorModal}
          onApplySynopsisTemplate={handleApplySynopsisTemplate}
          onCancel={handleCancelForm}
          onSubmit={handleSaveEbook}
          onCoverSelect={handleCoverSelect}
          onCoverRemove={handleCoverRemove}
          onPdfSelect={handlePdfSelect}
          onPdfRemove={handlePdfRemove}
        />
      )}

      <AuthorFormModal
        isOpen={isQuickAuthorModalOpen}
        editingAuthor={null}
        formData={quickAuthorFormData}
        errors={quickAuthorErrors}
        isSubmitting={isSavingQuickAuthor}
        setFormData={setQuickAuthorFormData}
        onClose={() => {
          if (!isSavingQuickAuthor) setIsQuickAuthorModalOpen(false)
        }}
        onSubmit={(e) => void handleSaveQuickAuthor(e)}
      />

      <ConfirmDialog
        open={Boolean(ebookToToggleStatus)}
        title={
          ebookToToggleStatus?.isActive
            ? `Arsipkan e-book "${ebookToToggleStatus.title}"?`
            : `Tampilkan kembali e-book "${ebookToToggleStatus?.title}"?`
        }
        confirmLabel={
          ebookToToggleStatus?.isActive ? 'Arsipkan E-Book' : 'Tampilkan di Toko'
        }
        confirmVariant={ebookToToggleStatus?.isActive ? 'danger' : 'primary'}
        onConfirm={handleConfirmToggleStatus}
        onCancel={() => setEbookToToggleStatus(null)}
      >
        <p style={{ margin: 0 }}>
          {ebookToToggleStatus?.isActive
            ? 'E-book ini akan disembunyikan dari halaman toko. Pembeli yang sudah membayar tetap bisa membacanya di perpustakaan mereka.'
            : 'E-book ini akan muncul kembali di toko dan ikut masuk dalam daftar rekomendasi pelanggan.'}
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(ebookToDelete)}
        title={`Hapus permanen e-book "${ebookToDelete?.title ?? ''}"?`}
        confirmLabel={isDeleting ? 'Menghapus...' : 'Hapus Permanen'}
        confirmVariant="danger"
        isConfirmDisabled={isDeleting}
        onConfirm={() => void handleConfirmDeleteEbook()}
        onCancel={() => {
          if (!isDeleting) setEbookToDelete(null)
        }}
      >
        <p style={{ margin: 0 }}>
          E-book beserta file PDF dan gambar sampulnya akan dihapus permanen dan tidak bisa
          dikembalikan.
        </p>
        <p style={{ margin: 0, color: 'var(--nb-text-muted)' }}>
          Jika buku ini sudah pernah dibeli pelanggan, penghapusan akan ditolak otomatis agar
          riwayat belanja dan koleksi pembaca tetap aman.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={showUnsavedConfirm}
        title="Keluar tanpa menyimpan perubahan?"
        confirmLabel="Ya, Buang Perubahan"
        confirmVariant="danger"
        onConfirm={handleDiscardForm}
        onCancel={() => setShowUnsavedConfirm(false)}
      >
        <p style={{ margin: 0 }}>
          Perubahan pada formulir e-book ini belum disimpan. Jika keluar sekarang, data yang baru
          diisi akan hilang.
        </p>
      </ConfirmDialog>
    </>
  )
}
