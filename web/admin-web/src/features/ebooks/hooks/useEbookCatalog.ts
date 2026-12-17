import { useCallback, useEffect, useMemo, useState } from 'react'
import { recordAdminActivity } from '../../../app/services/adminActivityBus'
import type { ToastMessage } from '../../../shared/components/ui'
import {
  authorFormSchema,
  ebookFormSchema,
  zodIssuesToFieldErrors,
} from '../../../shared/schemas/adminForms.schema'
import {
  createAdminAuthor,
  fetchAdminAuthors,
} from '../../authors-publishers/services/author.service'
import type {
  AuthorFormData,
  AuthorListItem,
} from '../../authors-publishers/types/authorPublisher'
import type { CategoryListItem } from '../../categories/types/category'
import {
  createAdminEbook,
  deleteAdminEbook,
  fetchAdminEbooks,
  fetchCategories,
  toggleAdminEbookStatus,
  updateAdminEbook,
  uploadAdminEbookCover,
  uploadAdminEbookPdf,
} from '../services/catalog.service'
import {
  inspectLocalPdfFile,
  type PdfInspectionResult,
} from '../utils/pdfInspector'
import type {
  EbookFormData,
  EbookListItem,
  EbookTableFilters,
} from '../types/catalog'

interface UseEbookCatalogOptions {
  initialView?: 'LIST' | 'FORM'
  currentPath?: string
  initialSearch?: string
  searchTriggerKey?: number
  onBreadcrumbChange?: (text: string) => void
  onNavigate?: (path: string) => void
}

const DEFAULT_FORM_DATA: EbookFormData = {
  categoryId: '',
  authorId: '',
  title: '',
  author: '',
  description: '',
  price: '75000',
  pageCount: '240',
  publishedYear: '2026',
  isActive: true,
  coverFileName: '',
  coverUrl: null,
  pdfFileName: '',
}

const INITIAL_QUICK_AUTHOR_FORM: AuthorFormData = {
  name: '',
  email: '',
  affiliation: '',
  bio: '',
  isActive: true,
}

const SYNOPSIS_TEMPLATE = `Ringkasan Buku:\nBuku ini membahas konsep dasar hingga contoh penerapan praktis yang mudah diikuti.\n\nCocok Untuk:\nPembaca umum, pelajar, mahasiswa, dan siapa saja yang ingin memperdalam topik ini.\n\nPembahasan Utama:\n1. Pengenalan dan Konsep Dasar\n2. Panduan Langkah demi Langkah\n3. Contoh Kasus dan Tips Praktis`

export function useEbookCatalog({
  initialView = 'LIST',
  currentPath,
  initialSearch,
  searchTriggerKey,
  onBreadcrumbChange,
  onNavigate,
}: UseEbookCatalogOptions) {
  const [viewMode, setViewMode] = useState<'LIST' | 'FORM'>(initialView)
  const [prevInitialView, setPrevInitialView] = useState(initialView)
  const [prevPath, setPrevPath] = useState(currentPath)
  const [displayMode, setDisplayMode] = useState<'TABLE' | 'GRID'>('TABLE')

  if (initialView !== prevInitialView) {
    setPrevInitialView(initialView)
    setViewMode(initialView)
  }

  if (currentPath !== prevPath) {
    setPrevPath(currentPath)
    if (currentPath === '/admin/katalog/tambah') {
      setViewMode('FORM')
    } else if (currentPath === '/admin/katalog/ebook') {
      setViewMode('LIST')
    }
  }

  useEffect(() => {
    if (currentPath === '/admin/katalog/tambah') {
      onBreadcrumbChange?.('KATALOG / TAMBAH E-BOOK')
    } else if (currentPath === '/admin/katalog/ebook') {
      onBreadcrumbChange?.('KATALOG / DAFTAR E-BOOK')
    }
  }, [currentPath, onBreadcrumbChange])

  const [ebooks, setEbooks] = useState<EbookListItem[]>([])
  const [totalCount, setTotalCount] = useState<number>(0)
  const [totalPages, setTotalPages] = useState<number>(1)
  const [categories, setCategories] = useState<CategoryListItem[]>([])
  const [authors, setAuthors] = useState<AuthorListItem[]>([])
  const [isQuickAuthorModalOpen, setIsQuickAuthorModalOpen] = useState<boolean>(false)
  const [quickAuthorFormData, setQuickAuthorFormData] = useState<AuthorFormData>(
    INITIAL_QUICK_AUTHOR_FORM,
  )
  const [quickAuthorErrors, setQuickAuthorErrors] = useState<Record<string, string>>({})
  const [isSavingQuickAuthor, setIsSavingQuickAuthor] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [filters, setFilters] = useState<EbookTableFilters>({
    search: initialSearch ?? '',
    categoryId: '',
    status: 'ALL',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
    limit: 6,
  })
  const [prevSearchTriggerKey, setPrevSearchTriggerKey] = useState(searchTriggerKey)
  if (searchTriggerKey && searchTriggerKey !== prevSearchTriggerKey) {
    setPrevSearchTriggerKey(searchTriggerKey)
    if (typeof initialSearch === 'string') {
      setFilters((prev) => ({ ...prev, search: initialSearch, page: 1 }))
    }
  }
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const [editingEbook, setEditingEbook] = useState<EbookListItem | null>(null)
  const [formData, setFormData] = useState<EbookFormData>(DEFAULT_FORM_DATA)
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null)
  const [pdfInspection, setPdfInspection] =
    useState<PdfInspectionResult | null>(null)
  const [isInspectingPdf, setIsInspectingPdf] = useState<boolean>(false)
  const [pdfInspectionError, setPdfInspectionError] = useState<string | null>(
    null,
  )
  const [isPageCountAutoDetected, setIsPageCountAutoDetected] =
    useState<boolean>(false)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [isFormDirty, setIsFormDirty] = useState<boolean>(false)
  const [showUnsavedConfirm, setShowUnsavedConfirm] = useState<boolean>(false)
  const [ebookToToggleStatus, setEbookToToggleStatus] = useState<EbookListItem | null>(null)
  const [ebookToDelete, setEbookToDelete] = useState<EbookListItem | null>(null)
  const [isDeleting, setIsDeleting] = useState<boolean>(false)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const addToast = useCallback(
    (type: 'success' | 'error' | 'info' | 'warning', text: string) => {
      const id = `toast-${Date.now()}-${Math.random()}`
      setToasts((prev) => [...prev, { id, type, text }])
    },
    [],
  )

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const loadEbooks = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const res = await fetchAdminEbooks(filters)
      setEbooks(res.ebooks)
      setTotalCount(res.total)
      setTotalPages(res.totalPages)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Gagal memuat daftar e-book.'
      setErrorMessage(message)
      setEbooks([])
      setTotalCount(0)
      setTotalPages(1)
    } finally {
      setIsLoading(false)
    }
  }, [filters])

  const loadAuthors = useCallback(async () => {
    try {
      const list = await fetchAdminAuthors({ status: 'ALL', limit: 100 })
      setAuthors(list)
      return list
    } catch (err) {
      console.error('Gagal memuat daftar penulis e-book:', err)
      return []
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([fetchCategories(), fetchAdminAuthors({ status: 'ALL', limit: 100 })])
      .then(([catList, authorList]) => {
        if (!active) return
        setCategories(catList)
        setAuthors(authorList)
        setFormData((prev) => {
          const next = { ...prev }
          if (!next.categoryId) {
            const firstActiveCat = catList.find((c) => c.isActive) ?? catList[0]
            if (firstActiveCat) next.categoryId = firstActiveCat.id
          }
          if (!next.authorId && !next.author) {
            const firstActiveAuthor =
              authorList.find((a) => a.isActive) ?? authorList[0]
            if (firstActiveAuthor) {
              next.authorId = firstActiveAuthor.id
              next.author = firstActiveAuthor.name
            }
          }
          return next
        })
      })
      .catch((err) => {
        if (active) console.error('Gagal memuat kategori/penulis e-book:', err)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchAdminEbooks(filters)
      .then((res) => {
        if (active) {
          setEbooks(res.ebooks)
          setTotalCount(res.total)
          setTotalPages(res.totalPages)
          setErrorMessage(null)
        }
      })
      .catch((err) => {
        if (active) {
          const message =
            err instanceof Error
              ? err.message
              : 'Gagal memuat daftar e-book.'
          setErrorMessage(message)
          setEbooks([])
          setTotalCount(0)
          setTotalPages(1)
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [filters])

  const activeCount = useMemo(() => ebooks.filter((b) => b.isActive).length, [ebooks])
  const archiveCount = useMemo(() => ebooks.filter((b) => !b.isActive).length, [ebooks])

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    ebooks.forEach((b) => {
      counts[b.categoryId] = (counts[b.categoryId] || 0) + 1
    })
    return counts
  }, [ebooks])

  const selectedCategoryObj = useMemo(() => {
    if (!filters.categoryId) return null
    return categories.find((c) => c.id === filters.categoryId)
  }, [categories, filters.categoryId])

  const handleSort = (column: 'title' | 'price' | 'salesCount' | 'createdAt') => {
    setFilters((prev) => {
      if (prev.sortBy === column) {
        return { ...prev, sortOrder: prev.sortOrder === 'asc' ? 'desc' : 'asc', page: 1 }
      }
      return { ...prev, sortBy: column, sortOrder: 'asc', page: 1 }
    })
  }

  const handleApplySynopsisTemplate = () => {
    setIsFormDirty(true)
    setFormData((prev) => ({ ...prev, description: SYNOPSIS_TEMPLATE }))
    addToast('info', 'Contoh ringkasan buku berhasil dimasukkan ke formulir.')
  }

  const clearCoverPreviewUrl = useCallback(() => {
    setCoverPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) {
        URL.revokeObjectURL(prev)
      }
      return null
    })
  }, [])

  useEffect(() => {
    return () => {
      if (coverPreviewUrl && coverPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(coverPreviewUrl)
      }
    }
  }, [coverPreviewUrl])

  const clearPdfInspectionState = useCallback(() => {
    setPdfInspection(null)
    setPdfInspectionError(null)
    setIsInspectingPdf(false)
    setIsPageCountAutoDetected(false)
  }, [])

  const handleOpenAdd = () => {
    const firstActiveCategory = categories.find((c) => c.isActive) ?? categories[0]
    const firstActiveAuthor = authors.find((a) => a.isActive) ?? authors[0]
    clearCoverPreviewUrl()
    clearPdfInspectionState()
    setEditingEbook(null)
    setFormData({
      ...DEFAULT_FORM_DATA,
      categoryId: firstActiveCategory?.id || '',
      authorId: firstActiveAuthor?.id || '',
      author: firstActiveAuthor?.name || '',
    })
    setFormErrors({})
    setIsFormDirty(false)
    setViewMode('FORM')
    onNavigate?.('/admin/katalog/tambah')
    onBreadcrumbChange?.('KATALOG / TAMBAH E-BOOK')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleOpenEdit = useCallback(
    (ebook: EbookListItem) => {
      const matchedAuthor =
        authors.find((a) => a.id === ebook.authorId) ??
        authors.find((a) => a.name.toLowerCase() === ebook.author.trim().toLowerCase())

      clearCoverPreviewUrl()
      clearPdfInspectionState()
      setEditingEbook(ebook)
      setFormData({
        categoryId: ebook.categoryId,
        authorId: ebook.authorId || matchedAuthor?.id || '',
        title: ebook.title,
        author: matchedAuthor?.name || ebook.author,
        description:
          ebook.description ||
          `Deskripsi lengkap untuk e-book ${ebook.title}. Membahas studi kasus praktis dan penerapan teruji.`,
        price: ebook.priceNumeric.toString(),
        pageCount: ebook.pageCount ? ebook.pageCount.toString() : '200',
        publishedYear: ebook.publishedYear ? ebook.publishedYear.toString() : '2025',
        isActive: ebook.isActive,
        coverFileName: ebook.coverUrl ? ebook.coverUrl.split('/').pop() || 'sampul-terpasang.png' : '',
        coverUrl: ebook.coverUrl ?? null,
        pdfFileName: ebook.storagePath
          ? ebook.storagePath.replace('ebooks-private/', '')
          : 'naskah-digital-privat.pdf',
      })
      setFormErrors({})
      setIsFormDirty(false)
      setViewMode('FORM')
      onBreadcrumbChange?.('KATALOG / DAFTAR E-BOOK / UBAH E-BOOK')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [
      authors,
      clearCoverPreviewUrl,
      clearPdfInspectionState,
      onBreadcrumbChange,
    ],
  )

  const handleCancelForm = () => {
    if (isFormDirty) {
      setShowUnsavedConfirm(true)
    } else {
      clearCoverPreviewUrl()
      clearPdfInspectionState()
      setViewMode('LIST')
      setEditingEbook(null)
      onNavigate?.('/admin/katalog/ebook')
      onBreadcrumbChange?.('KATALOG / DAFTAR E-BOOK')
    }
  }

  const handleDiscardForm = () => {
    clearCoverPreviewUrl()
    clearPdfInspectionState()
    setShowUnsavedConfirm(false)
    setIsFormDirty(false)
    setViewMode('LIST')
    setEditingEbook(null)
    onBreadcrumbChange?.('KATALOG / DAFTAR E-BOOK')
  }

  const handleOpenQuickAuthorModal = () => {
    setQuickAuthorFormData(INITIAL_QUICK_AUTHOR_FORM)
    setQuickAuthorErrors({})
    setIsQuickAuthorModalOpen(true)
  }

  const handleSaveQuickAuthor = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSavingQuickAuthor) return

    const parsedAuthor = authorFormSchema.safeParse(quickAuthorFormData)
    if (!parsedAuthor.success) {
      setQuickAuthorErrors(zodIssuesToFieldErrors(parsedAuthor.error.issues))
      return
    }

    setIsSavingQuickAuthor(true)
    try {
      const res = await createAdminAuthor(quickAuthorFormData)
      await loadAuthors()
      setIsFormDirty(true)
      setFormData((prev) => ({
        ...prev,
        authorId: res.author.id,
        author: res.author.name,
      }))
      setFormErrors((prev) => {
        const next = { ...prev }
        delete next.author
        return next
      })
      setIsQuickAuthorModalOpen(false)
      addToast('success', `${res.message} Penulis langsung dipilih di formulir e-book.`)
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal menambahkan penulis baru.'
      addToast('error', msg)
    } finally {
      setIsSavingQuickAuthor(false)
    }
  }

  const handleSaveEbook = async (e: React.FormEvent) => {
    e.preventDefault()

    const parsedEbook = ebookFormSchema.safeParse(formData)
    if (!parsedEbook.success) {
      setFormErrors(zodIssuesToFieldErrors(parsedEbook.error.issues))
      addToast('error', 'Periksa kembali kolom yang masih belum sesuai.')
      return
    }

    setIsSubmitting(true)
    try {
      if (editingEbook) {
        const res = await updateAdminEbook(editingEbook.id, formData)
        addToast('success', res.message)
        recordAdminActivity({
          section: 'katalog',
          moduleLabel: 'Daftar E-Book',
          title: `Mengubah e-book "${formData.title.trim()}"`,
          description: 'Data e-book pada katalog telah diperbarui.',
          targetPath: '/admin/katalog/ebook',
        })
      } else {
        const res = await createAdminEbook(formData)
        addToast('success', res.message)
        recordAdminActivity({
          section: 'katalog',
          moduleLabel: 'Daftar E-Book',
          title: `Menambahkan e-book "${formData.title.trim()}"`,
          description: 'E-book baru berhasil ditambahkan ke daftar katalog.',
          targetPath: '/admin/katalog/ebook',
        })
      }
      await loadEbooks()
      clearCoverPreviewUrl()
      clearPdfInspectionState()
      setIsFormDirty(false)
      setViewMode('LIST')
      setEditingEbook(null)
      onNavigate?.('/admin/katalog/ebook')
      onBreadcrumbChange?.('KATALOG / DAFTAR E-BOOK')
    } catch (saveErr) {
      const msg = saveErr instanceof Error ? saveErr.message : 'Gagal menyimpan e-book'
      addToast('error', msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCoverSelect = async (file: File) => {
    const localUrl = URL.createObjectURL(file)
    setCoverPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev)
      return localUrl
    })
    setIsSubmitting(true)
    try {
      const uploaded = await uploadAdminEbookCover(file)
      setIsFormDirty(true)
      setFormData((prev) => ({
        ...prev,
        coverFileName: uploaded.fileName,
        coverUrl: uploaded.coverUrl,
      }))
      clearCoverPreviewUrl()
      addToast(
        'success',
        `Sampul "${uploaded.fileName}" berhasil diunggah.`,
      )
    } catch (uploadErr) {
      clearCoverPreviewUrl()
      const msg =
        uploadErr instanceof Error
          ? uploadErr.message
          : 'Gagal mengunggah gambar sampul.'
      addToast('error', msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCoverRemove = () => {
    clearCoverPreviewUrl()
    setIsFormDirty(true)
    setFormData((prev) => ({ ...prev, coverFileName: '', coverUrl: null }))
  }

  const handlePdfSelect = async (file: File) => {
    setIsSubmitting(true)
    setIsInspectingPdf(true)
    setPdfInspectionError(null)
    setPdfInspection(null)

    let inspected: PdfInspectionResult
    try {
      inspected = await inspectLocalPdfFile(file, {
        maxPreviewPages: 3,
        maxThumbWidth: 440,
      })
      setPdfInspection(inspected)
      setIsPageCountAutoDetected(true)
      setIsFormDirty(true)
      setFormData((prev) => ({
        ...prev,
        pageCount: String(inspected.pageCount),
      }))
      setFormErrors((prev) => {
        if (!prev.pageCount) return prev
        const next = { ...prev }
        delete next.pageCount
        return next
      })
    } catch (inspectErr) {
      const msg =
        inspectErr instanceof Error
          ? inspectErr.message
          : 'Berkas PDF tidak dapat dibaca.'
      setPdfInspectionError(msg)
      setIsPageCountAutoDetected(false)
      addToast('error', msg)
      setIsInspectingPdf(false)
      setIsSubmitting(false)
      return
    } finally {
      setIsInspectingPdf(false)
    }

    try {
      const uploaded = await uploadAdminEbookPdf(file)
      setIsFormDirty(true)
      setFormData((prev) => ({ ...prev, pdfFileName: uploaded.storagePath }))
      addToast(
        'success',
        `File PDF "${uploaded.fileName}" (${inspected.pageCount} halaman terdeteksi) berhasil diunggah dengan aman.`,
      )
    } catch (uploadErr) {
      const msg =
        uploadErr instanceof Error
          ? uploadErr.message
          : 'Gagal mengunggah file PDF.'
      addToast('error', msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePdfRemove = () => {
    clearPdfInspectionState()
    setIsFormDirty(true)
    setFormData((prev) => ({ ...prev, pdfFileName: '' }))
  }

  const handleConfirmToggleStatus = async () => {
    if (!ebookToToggleStatus) return
    const newStatus = !ebookToToggleStatus.isActive
    try {
      const res = await toggleAdminEbookStatus(ebookToToggleStatus.id, newStatus)
      addToast('success', res.message)
      recordAdminActivity({
        section: 'katalog',
        moduleLabel: 'Daftar E-Book',
        title: `${newStatus ? 'Mengaktifkan' : 'Mengarsipkan'} "${ebookToToggleStatus.title}"`,
        description: newStatus
          ? 'E-book ditampilkan kembali di halaman toko.'
          : 'E-book disembunyikan dari halaman toko.',
        targetPath: '/admin/katalog/ebook',
      })
      await loadEbooks()
    } catch (toggleErr) {
      const msg = toggleErr instanceof Error ? toggleErr.message : 'Gagal mengubah status e-book'
      addToast('error', msg)
    } finally {
      setEbookToToggleStatus(null)
    }
  }

  const handleConfirmDeleteEbook = async () => {
    if (!ebookToDelete || isDeleting) return
    setIsDeleting(true)
    try {
      const res = await deleteAdminEbook(ebookToDelete.id)
      const hasWarnings = Boolean(res.storageCleanup?.warnings?.length)
      addToast(hasWarnings ? 'warning' : 'success', res.message)
      recordAdminActivity({
        section: 'katalog',
        moduleLabel: 'Daftar E-Book',
        title: `Menghapus e-book "${ebookToDelete.title}"`,
        description: 'E-book dan file terkait telah dihapus permanen.',
        targetPath: '/admin/katalog/ebook',
      })
      if (ebooks.length === 1 && filters.page > 1) {
        setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
      } else {
        await loadEbooks()
      }
    } catch (deleteErr) {
      const msg =
        deleteErr instanceof Error ? deleteErr.message : 'Gagal menghapus permanen e-book'
      addToast('error', msg)
    } finally {
      setIsDeleting(false)
      setEbookToDelete(null)
    }
  }

  const handleRefreshList = () => {
    void loadEbooks().then(() => {
      addToast('info', 'Daftar e-book berhasil dimuat ulang.')
    })
  }

  return {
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
  }
}
