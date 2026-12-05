import { apiClient } from '../../../services/api/apiClient'
import type { AuthorFormData, AuthorListItem } from '../types/authorPublisher'

export interface RawBackendAuthor {
  id: string
  name: string
  email: string | null
  affiliation: string
  bio: string | null
  isActive: boolean
  createdAt: string
  updatedAt?: string
  _count?: {
    ebooks?: number
  }
}

export function mapBackendAuthorToListItem(raw: RawBackendAuthor): AuthorListItem {
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email ?? null,
    affiliation: raw.affiliation || 'Katalog E-Book Resmi',
    bio: raw.bio ?? null,
    ebookCount: raw._count?.ebooks ?? 0,
    isActive: Boolean(raw.isActive),
    createdAt: raw.createdAt,
  }
}

export async function fetchAdminAuthors(params?: {
  status?: 'ALL' | 'AKTIF' | 'NONAKTIF'
  limit?: number
}): Promise<AuthorListItem[]> {
  const qs = new URLSearchParams()
  qs.set('page', '1')
  qs.set('limit', String(params?.limit ?? 100))
  qs.set('status', params?.status ?? 'ALL')
  qs.set('sortBy', 'name')
  qs.set('sortOrder', 'asc')

  const res = await apiClient.get<RawBackendAuthor[]>(`/admin/authors?${qs.toString()}`)
  if (!Array.isArray(res.data)) return []
  return res.data.map(mapBackendAuthorToListItem)
}

export async function createAdminAuthor(
  formData: AuthorFormData,
): Promise<{ author: AuthorListItem; message: string }> {
  const payload = {
    name: formData.name.trim(),
    email: formData.email.trim() || null,
    affiliation: formData.affiliation.trim(),
    bio: formData.bio.trim() || null,
    isActive: formData.isActive,
  }

  const res = await apiClient.post<RawBackendAuthor>('/admin/authors', payload)
  return {
    author: mapBackendAuthorToListItem(res.data),
    message: res.message || `Penulis "${payload.name}" berhasil disimpan ke database.`,
  }
}

export async function updateAdminAuthor(
  id: string,
  formData: Partial<AuthorFormData>,
): Promise<{ author: AuthorListItem; message: string }> {
  const payload: Record<string, unknown> = {}
  if (formData.name !== undefined) payload.name = formData.name.trim()
  if (formData.email !== undefined) payload.email = formData.email.trim() || null
  if (formData.affiliation !== undefined) payload.affiliation = formData.affiliation.trim()
  if (formData.bio !== undefined) payload.bio = formData.bio.trim() || null
  if (formData.isActive !== undefined) payload.isActive = formData.isActive

  const res = await apiClient.patch<RawBackendAuthor>(`/admin/authors/${id}`, payload)
  return {
    author: mapBackendAuthorToListItem(res.data),
    message: res.message || 'Profil penulis berhasil diperbarui.',
  }
}

export async function deleteAdminAuthor(id: string): Promise<{ message: string }> {
  const res = await apiClient.delete<RawBackendAuthor>(`/admin/authors/${id}`)
  return {
    message: res.message || 'Profil penulis berhasil dihapus.',
  }
}
