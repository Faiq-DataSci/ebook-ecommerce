import { useCallback, useEffect, useMemo, useState } from 'react'
import { recordAdminActivity } from '../../../app/services/adminActivityBus'
import type { ToastMessage } from '../../../shared/components/ui'
import {
  createAdminAuthor,
  deleteAdminAuthor,
  fetchAdminAuthors,
  updateAdminAuthor,
} from '../services/author.service'
import type {
  AuthorFormData,
  AuthorListItem,
  AuthorTableFilters,
} from '../types/authorPublisher'

const INITIAL_AUTHOR_FORM: AuthorFormData = {
  name: '',
  email: '',
  affiliation: '',
  bio: '',
  isActive: true,
}

interface UseAuthorPublisherOptions {
  initialSearch?: string
  searchTriggerKey?: number
}

export function useAuthorPublisher(options?: UseAuthorPublisherOptions) {
  const initialSearch = options?.initialSearch
  const searchTriggerKey = options?.searchTriggerKey
  const [authors, setAuthors] = useState<AuthorListItem[]>([])
  const [authorFilters, setAuthorFilters] = useState<AuthorTableFilters>({
    search: initialSearch ?? '',
    status: 'ALL',
    sortBy: 'name',
    sortOrder: 'asc',
    page: 1,
    limit: 5,
  })
  const [prevSearchTriggerKey, setPrevSearchTriggerKey] = useState(searchTriggerKey)
  if (searchTriggerKey && searchTriggerKey !== prevSearchTriggerKey) {
    setPrevSearchTriggerKey(searchTriggerKey)
    if (typeof initialSearch === 'string') {
      setAuthorFilters((prev) => ({ ...prev, search: initialSearch, page: 1 }))
    }
  }

  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isLiveFromDb, setIsLiveFromDb] = useState<boolean>(true)
  const [authorErrorMessage, setAuthorErrorMessage] = useState<string | null>(null)
  const [isSavingAuthor, setIsSavingAuthor] = useState<boolean>(false)
  const [isDeletingAuthor, setIsDeletingAuthor] = useState<boolean>(false)

  const loadAuthorsFromDatabase = useCallback(async (): Promise<boolean> => {
    setIsLoading(true)
    setAuthorErrorMessage(null)
    try {
      const dbAuthors = await fetchAdminAuthors({ status: 'ALL', limit: 100 })
      setAuthors(dbAuthors)
      setIsLiveFromDb(true)
      return true
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Gagal memuat daftar penulis.'
      setAuthorErrorMessage(message)
      setIsLiveFromDb(false)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchAdminAuthors({ status: 'ALL', limit: 100 })
      .then((dbAuthors) => {
        if (cancelled) return
        setAuthors(dbAuthors)
        setAuthorErrorMessage(null)
        setIsLiveFromDb(true)
      })
      .catch((err) => {
        if (cancelled) return
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal memuat daftar penulis.'
        setAuthorErrorMessage(message)
        setIsLiveFromDb(false)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const [isAuthorModalOpen, setIsAuthorModalOpen] = useState<boolean>(false)
  const [editingAuthor, setEditingAuthor] = useState<AuthorListItem | null>(null)
  const [authorFormData, setAuthorFormData] = useState<AuthorFormData>(INITIAL_AUTHOR_FORM)
  const [authorErrors, setAuthorErrors] = useState<Record<string, string>>({})
  const [authorToDelete, setAuthorToDelete] = useState<AuthorListItem | null>(null)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const addToast = (type: 'success' | 'error' | 'info' | 'warning', text: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`
    setToasts((prev) => [...prev, { id, type, text }])
  }

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  const filteredAuthors = useMemo(() => {
    let result = [...authors]

    if (authorFilters.search.trim()) {
      const q = authorFilters.search.toLowerCase()
      result = result.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          (a.email && a.email.toLowerCase().includes(q)) ||
          a.affiliation.toLowerCase().includes(q),
      )
    }

    if (authorFilters.status !== 'ALL') {
      const activeBool = authorFilters.status === 'AKTIF'
      result = result.filter((a) => a.isActive === activeBool)
    }

    result.sort((a, b) => {
      let cmp = 0
      if (authorFilters.sortBy === 'name') {
        cmp = a.name.localeCompare(b.name)
      } else if (authorFilters.sortBy === 'ebookCount') {
        cmp = a.ebookCount - b.ebookCount
      } else if (authorFilters.sortBy === 'createdAt') {
        cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      }
      return authorFilters.sortOrder === 'asc' ? cmp : -cmp
    })

    return result
  }, [authors, authorFilters])

  const totalAuthorPages = Math.max(1, Math.ceil(filteredAuthors.length / authorFilters.limit))
  const paginatedAuthors = useMemo(() => {
    const start = (authorFilters.page - 1) * authorFilters.limit
    return filteredAuthors.slice(start, start + authorFilters.limit)
  }, [filteredAuthors, authorFilters.page, authorFilters.limit])

  const handleAuthorSort = (column: 'name' | 'ebookCount' | 'createdAt') => {
    setAuthorFilters((prev) => ({
      ...prev,
      sortBy: column,
      sortOrder: prev.sortBy === column && prev.sortOrder === 'asc' ? 'desc' : 'asc',
    }))
  }

  const handleOpenAddAuthor = () => {
    setEditingAuthor(null)
    setAuthorFormData({
      ...INITIAL_AUTHOR_FORM,
      name: '',
    })
    setAuthorErrors({})
    setIsAuthorModalOpen(true)
  }

  const handleOpenEditAuthor = (author: AuthorListItem) => {
    setEditingAuthor(author)
    setAuthorFormData({
      name: author.name,
      email: author.email || '',
      affiliation: author.affiliation,
      bio: author.bio || '',
      isActive: author.isActive,
    })
    setAuthorErrors({})
    setIsAuthorModalOpen(true)
  }

  const handleSaveAuthor = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSavingAuthor) return

    const errors: Record<string, string> = {}
    if (!authorFormData.name.trim()) errors.name = 'Nama penulis wajib diisi.'
    if (
      authorFormData.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authorFormData.email.trim())
    ) {
      errors.email = 'Format alamat email tidak valid.'
    }
    if (!authorFormData.affiliation.trim()) {
      errors.affiliation = 'Instansi atau bidang keahlian wajib diisi.'
    }

    if (Object.keys(errors).length > 0) {
      setAuthorErrors(errors)
      return
    }

    setIsSavingAuthor(true)
    try {
      if (editingAuthor) {
        const res = await updateAdminAuthor(editingAuthor.id, authorFormData)
        addToast('success', res.message)
        recordAdminActivity({
          section: 'katalog',
          moduleLabel: 'Penulis',
          title: `Memperbarui penulis "${authorFormData.name.trim()}"`,
          description: 'Profil penulis berhasil diperbarui.',
          targetPath: '/admin/katalog/penulis',
        })
      } else {
        const res = await createAdminAuthor(authorFormData)
        addToast('success', res.message)
        recordAdminActivity({
          section: 'katalog',
          moduleLabel: 'Penulis',
          title: `Menambahkan penulis "${authorFormData.name.trim()}"`,
          description: 'Profil penulis baru berhasil disimpan.',
          targetPath: '/admin/katalog/penulis',
        })
      }
      setIsAuthorModalOpen(false)
      await loadAuthorsFromDatabase()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan data penulis.'
      addToast('error', msg)
    } finally {
      setIsSavingAuthor(false)
    }
  }

  const handleConfirmDeleteAuthor = async () => {
    if (!authorToDelete || isDeletingAuthor) return
    if (authorToDelete.ebookCount > 0) {
      addToast(
        'error',
        `Penulis tidak dapat dihapus karena memiliki ${authorToDelete.ebookCount} e-book terkait.`,
      )
      setAuthorToDelete(null)
      return
    }

    setIsDeletingAuthor(true)
    try {
      const res = await deleteAdminAuthor(authorToDelete.id)
      addToast('success', res.message)
      recordAdminActivity({
        section: 'katalog',
        moduleLabel: 'Penulis',
        title: `Menghapus penulis "${authorToDelete.name}"`,
        description: 'Profil penulis telah dihapus dari daftar.',
        targetPath: '/admin/katalog/penulis',
      })
      await loadAuthorsFromDatabase()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghapus profil penulis.'
      addToast('error', msg)
    } finally {
      setIsDeletingAuthor(false)
      setAuthorToDelete(null)
    }
  }

  const handleRefreshDirectory = (message: string) => {
    void loadAuthorsFromDatabase().then((ok) => {
      if (ok) addToast('info', message)
    })
  }

  const summaryMetrics = useMemo(() => {
    const activeAuthors = authors.filter((a) => a.isActive).length
    const totalAuthorEbooks = authors.reduce((sum, a) => sum + a.ebookCount, 0)

    return {
      totalAuthors: authors.length,
      activeAuthors,
      inactiveAuthors: authors.length - activeAuthors,
      totalAuthorEbooks,
    }
  }, [authors])

  return {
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
  }
}
