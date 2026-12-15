import {
  CatalogKpiGrid,
  ConfirmDialog,
  SimulationBadge,
  Toast,
} from '../../../shared/components/ui'
import { AuthorFormModal } from '../components/AuthorFormModal'
import { AuthorTablePanel } from '../components/AuthorTablePanel'
import { useAuthorPublisher } from '../hooks/useAuthorPublisher'

interface AuthorPublisherPageProps {
  initialSearch?: string
  searchTriggerKey?: number
}

export function AuthorPublisherPage({
  initialSearch,
  searchTriggerKey,
}: AuthorPublisherPageProps) {
  const {
    authors,
    authorFilters,
    setAuthorFilters,
    filteredAuthors,
    paginatedAuthors,
    totalAuthorPages,
    isLoading,
    isLiveFromDb,
    authorErrorMessage,
    isSavingAuthor,
    isDeletingAuthor,
    loadAuthorsFromDatabase,
    isAuthorModalOpen,
    setIsAuthorModalOpen,
    editingAuthor,
    authorFormData,
    setAuthorFormData,
    authorErrors,
    authorToDelete,
    setAuthorToDelete,
    toasts,
    dismissToast,
    summaryMetrics,
    handleAuthorSort,
    handleOpenAddAuthor,
    handleOpenEditAuthor,
    handleSaveAuthor,
    handleConfirmDeleteAuthor,
    handleRefreshDirectory,
  } = useAuthorPublisher({ initialSearch, searchTriggerKey })

  return (
    <>
      <Toast toasts={toasts} onDismiss={dismissToast} />

      <div className="catalog-page-container">
        <div className="catalog-page-header">
          <div className="catalog-title-group">
            <div className="catalog-header-title-row">
              <h1 className="catalog-page-title">Daftar Penulis</h1>
              {!isLiveFromDb && <SimulationBadge />}
            </div>
            <p className="catalog-page-subtitle">
              Kelola data penulis agar mudah dipilih saat menambahkan atau mengubah e-book.
            </p>
          </div>

          <button
            type="button"
            className="nb-btn catalog-primary-btn"
            onClick={handleOpenAddAuthor}
          >
            <span>Tambah Penulis</span>
          </button>
        </div>

        {authorErrorMessage && (
          <section className="sys-banner is-error" role="alert">
            <div className="sys-banner-body">
              <h2 className="sys-banner-title">Daftar penulis belum bisa dimuat</h2>
              <p className="sys-banner-text">{authorErrorMessage}</p>
            </div>
            <div className="sys-banner-actions">
              <button
                type="button"
                className="sys-btn sys-btn-primary nb-btn"
                onClick={() => void loadAuthorsFromDatabase()}
              >
                Coba Lagi
              </button>
            </div>
          </section>
        )}

        <CatalogKpiGrid
          ariaLabel="Ringkasan data penulis"
          isLoading={isLoading}
          items={[
            {
              id: 'ap-total-authors',
              label: 'Total Penulis',
              value: summaryMetrics.totalAuthors,
              numericValue: summaryMetrics.totalAuthors,
              numericFormat: 'number',
              unit: 'penulis',
              subtext: `${summaryMetrics.activeAuthors} aktif · ${summaryMetrics.inactiveAuthors} nonaktif`,
              tone: 'yellow',
              isSelected: authorFilters.status === 'ALL',
              onClick: () =>
                setAuthorFilters((prev) => ({ ...prev, status: 'ALL', page: 1 })),
            },
            {
              id: 'ap-active-authors',
              label: 'Penulis Aktif',
              value: summaryMetrics.activeAuthors,
              numericValue: summaryMetrics.activeAuthors,
              numericFormat: 'number',
              unit: 'aktif',
              subtext: 'Bisa dipilih saat menambah e-book',
              tone: 'green',
              isSelected: authorFilters.status === 'AKTIF',
              onClick: () =>
                setAuthorFilters((prev) => ({ ...prev, status: 'AKTIF', page: 1 })),
            },
            {
              id: 'ap-inactive-authors',
              label: 'Penulis Nonaktif',
              value: summaryMetrics.inactiveAuthors,
              numericValue: summaryMetrics.inactiveAuthors,
              numericFormat: 'number',
              unit: 'nonaktif',
              subtext: 'Tidak muncul di pilihan e-book baru',
              tone: 'muted',
              isSelected: authorFilters.status === 'NONAKTIF',
              onClick: () =>
                setAuthorFilters((prev) => ({ ...prev, status: 'NONAKTIF', page: 1 })),
            },
            {
              id: 'ap-linked-ebooks',
              label: 'Total Karya',
              value: summaryMetrics.totalAuthorEbooks,
              numericValue: summaryMetrics.totalAuthorEbooks,
              numericFormat: 'number',
              unit: 'judul',
              subtext: 'Jumlah e-book yang sudah ditautkan ke penulis',
              tone: 'blue',
            },
          ]}
        />

        <AuthorTablePanel
          authors={authors}
          filteredAuthors={filteredAuthors}
          paginatedAuthors={paginatedAuthors}
          authorFilters={authorFilters}
          totalAuthorPages={totalAuthorPages}
          isLoading={isLoading}
          setAuthorFilters={setAuthorFilters}
          onSort={handleAuthorSort}
          onOpenAdd={handleOpenAddAuthor}
          onOpenEdit={handleOpenEditAuthor}
          onDelete={setAuthorToDelete}
          onRefresh={() =>
            handleRefreshDirectory('Daftar penulis berhasil dimuat ulang.')
          }
        />
      </div>

      <AuthorFormModal
        isOpen={isAuthorModalOpen}
        editingAuthor={editingAuthor}
        formData={authorFormData}
        errors={authorErrors}
        isSubmitting={isSavingAuthor}
        setFormData={setAuthorFormData}
        onClose={() => {
          if (!isSavingAuthor) setIsAuthorModalOpen(false)
        }}
        onSubmit={(e) => void handleSaveAuthor(e)}
      />

      <ConfirmDialog
        open={Boolean(authorToDelete)}
        title={`Hapus penulis "${authorToDelete?.name || ''}"?`}
        confirmLabel={isDeletingAuthor ? 'Menghapus...' : 'Hapus Penulis'}
        confirmVariant="danger"
        isConfirmDisabled={isDeletingAuthor || (authorToDelete?.ebookCount || 0) > 0}
        onConfirm={() => void handleConfirmDeleteAuthor()}
        onCancel={() => {
          if (!isDeletingAuthor) setAuthorToDelete(null)
        }}
      >
        {(authorToDelete?.ebookCount || 0) > 0 ? (
          <div className="nb-form-error-box" style={{ padding: 12 }}>
            <div>
              <strong>Penulis tidak dapat dihapus:</strong> Penulis ini masih terkait dengan{' '}
              <strong>{authorToDelete?.ebookCount} e-book</strong> di katalog. Pindahkan dulu
              buku tersebut ke penulis lain sebelum menghapus profil ini.
            </div>
          </div>
        ) : (
          <p style={{ margin: 0 }}>
            Penulis ini tidak memiliki e-book terdaftar. Apakah Anda yakin ingin menghapus profil
            penulis ini secara permanen?
          </p>
        )}
      </ConfirmDialog>
    </>
  )
}
