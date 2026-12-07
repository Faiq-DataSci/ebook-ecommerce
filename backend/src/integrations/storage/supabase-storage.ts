import { randomUUID } from 'node:crypto'
import { env } from '../../config/env.js'
import { getSupabaseAdmin } from '../../config/supabase.js'
import { AppError } from '../../utils/app-error.js'

const MAX_PDF_BYTES = 25 * 1024 * 1024 // 25 MB
const MAX_COVER_BYTES = 5 * 1024 * 1024 // 5 MB

const ALLOWED_COVER_MIMES = new Map<string, string>([
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
])

function sanitizeCoverFilename(originalName: string, contentType: string): string {
  const extFromMime = ALLOWED_COVER_MIMES.get(contentType.toLowerCase()) ?? '.png'
  const base = originalName
    .replace(/\.(jpe?g|png|webp)$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)

  return `${base || 'cover'}${extFromMime}`
}

function hasValidImageSignature(buffer: Buffer): boolean {
  if (buffer.length < 12) return false
  // JPEG: FF D8 FF
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  // PNG: 89 50 4E 47
  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47
  // WebP: RIFF....WEBP
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  return isJpeg || isPng || isWebp
}

export interface UploadedPublicCoverResult {
  coverUrl: string
  storagePath: string
  fileName: string
  sizeBytes: number
  bucket: string
}

function sanitizePdfFilename(originalName: string): string {
  const base = originalName
    .replace(/\.pdf$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)

  return `${base || 'ebook'}.pdf`
}

export interface UploadedPrivatePdfResult {
  storagePath: string
  fileName: string
  sizeBytes: number
  bucket: string
}

export interface SignedPrivatePdfUploadUrlResult {
  signedUrl: string
  token: string
  storagePath: string
  fileName: string
  sizeBytes: number
  bucket: string
}

/**
 * Menerbitkan signed upload URL sementara untuk unggah langsung file PDF
 * dari Admin Web ke bucket privat Supabase Storage tanpa melewati batas payload 4,5 MB Vercel.
 */
export async function createPrivatePdfUploadUrl(
  originalName: string,
  sizeBytes: number,
): Promise<SignedPrivatePdfUploadUrlResult> {
  const trimmedName = originalName.trim()
  if (!trimmedName || !trimmedName.toLowerCase().endsWith('.pdf')) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Format file tidak valid. Hanya file PDF (.pdf) yang diizinkan',
    )
  }

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'File PDF tidak boleh kosong')
  }

  if (sizeBytes > MAX_PDF_BYTES) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Ukuran file PDF maksimal 25 MB')
  }

  const safeFileName = sanitizePdfFilename(trimmedName)
  const objectPath = `ebooks/${Date.now()}-${randomUUID()}-${safeFileName}`
  const bucket = env.SUPABASE_EBOOK_BUCKET

  const supabaseAdmin = getSupabaseAdmin()
  const { data, error } = await supabaseAdmin.storage
    .from(bucket)
    .createSignedUploadUrl(objectPath, { upsert: false })

  if (error || !data?.signedUrl || !data?.token || !data?.path) {
    throw new AppError(
      500,
      'STORAGE_UPLOAD_URL_FAILED',
      error?.message ?? 'Gagal membuat signed upload URL untuk Supabase Storage privat',
    )
  }

  return {
    signedUrl: data.signedUrl,
    token: data.token,
    storagePath: data.path,
    fileName: safeFileName,
    sizeBytes,
    bucket,
  }
}

/**
 * Mengunggah file PDF biner ke Supabase Storage bucket privat (`ebooks-private`).
 * Memvalidasi ukuran file dan header biner `%PDF-`.
 */
export async function uploadPrivatePdf(
  buffer: Buffer,
  originalName: string,
  contentType = 'application/pdf',
): Promise<UploadedPrivatePdfResult> {
  if (!buffer || buffer.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'File PDF tidak boleh kosong')
  }

  if (buffer.length > MAX_PDF_BYTES) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Ukuran file PDF maksimal 25 MB')
  }

  const pdfMagic = buffer.subarray(0, 5).toString('ascii')
  if (pdfMagic !== '%PDF-') {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Konten file bukan dokumen PDF yang valid (header %PDF- tidak ditemukan)',
    )
  }

  const safeFileName = sanitizePdfFilename(originalName)
  const objectPath = `ebooks/${Date.now()}-${randomUUID()}-${safeFileName}`
  const bucket = env.SUPABASE_EBOOK_BUCKET

  const supabaseAdmin = getSupabaseAdmin()
  const { data, error } = await supabaseAdmin.storage
    .from(bucket)
    .upload(objectPath, buffer, {
      contentType: contentType || 'application/pdf',
      upsert: false,
    })

  if (error || !data?.path) {
    throw new AppError(
      500,
      'STORAGE_UPLOAD_FAILED',
      error?.message ?? 'Gagal mengunggah file PDF ke Supabase Storage privat',
    )
  }

  return {
    storagePath: data.path,
    fileName: safeFileName,
    sizeBytes: buffer.length,
    bucket,
  }
}

/**
 * Membuat signed URL sementara untuk file PDF di bucket privat.
 */
export async function createPrivatePdfSignedUrl(
  objectPath: string,
  expiresInSeconds = 300,
): Promise<string> {
  const supabaseAdmin = getSupabaseAdmin()
  const { data, error } = await supabaseAdmin.storage
    .from(env.SUPABASE_EBOOK_BUCKET)
    .createSignedUrl(objectPath, expiresInSeconds)

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? 'Gagal membuat signed URL dari Supabase Storage')
  }

  return data.signedUrl
}

/**
 * Mengunggah gambar sampul e-book ke bucket publik Supabase Storage (`ebook-covers`)
 * dan mengembalikan public HTTPS URL untuk ditampilkan di Admin Web, Web Pengunjung, dan Mobile.
 */
export async function uploadPublicCoverImage(
  buffer: Buffer,
  originalName: string,
  contentType = 'image/png',
): Promise<UploadedPublicCoverResult> {
  if (!buffer || buffer.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'File gambar sampul tidak boleh kosong')
  }

  if (buffer.length > MAX_COVER_BYTES) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Ukuran gambar sampul maksimal 5 MB')
  }

  const normalizedMime = contentType.toLowerCase()
  if (!ALLOWED_COVER_MIMES.has(normalizedMime) || !hasValidImageSignature(buffer)) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Format gambar sampul tidak valid. Hanya JPEG, PNG, atau WebP yang diizinkan',
    )
  }

  const safeFileName = sanitizeCoverFilename(originalName, normalizedMime)
  const objectPath = `covers/${Date.now()}-${randomUUID()}-${safeFileName}`
  const bucket = env.SUPABASE_COVER_BUCKET
  const supabaseAdmin = getSupabaseAdmin()

  let uploadRes = await supabaseAdmin.storage.from(bucket).upload(objectPath, buffer, {
    contentType: normalizedMime,
    upsert: false,
  })

  // Jika bucket publik belum dibuat di Supabase Storage, buat otomatis lalu ulangi upload sekali
  if (
    uploadRes.error &&
    uploadRes.error.message.toLowerCase().includes('bucket not found')
  ) {
    await supabaseAdmin.storage.createBucket(bucket, { public: true })
    uploadRes = await supabaseAdmin.storage.from(bucket).upload(objectPath, buffer, {
      contentType: normalizedMime,
      upsert: false,
    })
  }

  if (uploadRes.error || !uploadRes.data?.path) {
    throw new AppError(
      500,
      'STORAGE_UPLOAD_FAILED',
      uploadRes.error?.message ?? 'Gagal mengunggah gambar sampul ke Supabase Storage',
    )
  }

  const { data: publicData } = supabaseAdmin.storage
    .from(bucket)
    .getPublicUrl(uploadRes.data.path)

  return {
    coverUrl: publicData.publicUrl,
    storagePath: uploadRes.data.path,
    fileName: safeFileName,
    sizeBytes: buffer.length,
    bucket,
  }
}

export interface EbookStorageCleanupResult {
  pdfDeleted: boolean
  coverDeleted: boolean
  warnings: string[]
}

/**
 * Menormalkan path objek PDF pada bucket privat Supabase Storage.
 * Mengabaikan placeholder bawaan (`default.pdf`) atau URL eksternal.
 */
export function normalizePrivatePdfObjectPath(
  storagePath: string | null | undefined,
): string | null {
  if (!storagePath) return null
  const trimmed = storagePath.trim().replace(/^\/+/, '')
  if (!trimmed || /^https?:\/\//i.test(trimmed)) return null

  const bucketPrefix = `${env.SUPABASE_EBOOK_BUCKET}/`
  let normalized = trimmed
  if (normalized.startsWith(bucketPrefix)) {
    normalized = normalized.slice(bucketPrefix.length)
  } else if (normalized.startsWith('ebooks-private/')) {
    normalized = normalized.slice('ebooks-private/'.length)
  }

  normalized = normalized.replace(/^\/+/, '')
  if (!normalized || normalized === 'default.pdf') {
    return null
  }
  return normalized
}

/**
 * Mengekstrak path objek sampul dari public URL bucket sampul Supabase Storage.
 * Mengembalikan null bila URL berasal dari domain eksternal non-Supabase.
 */
export function extractCoverObjectPath(coverUrl: string | null | undefined): string | null {
  if (!coverUrl) return null
  const trimmed = coverUrl.trim()
  if (!trimmed) return null

  try {
    const parsed = new URL(trimmed)
    if (env.SUPABASE_URL) {
      const supabaseOrigin = new URL(env.SUPABASE_URL).origin
      if (parsed.origin !== supabaseOrigin) {
        return null
      }
    }

    const bucket = env.SUPABASE_COVER_BUCKET
    const markers = [
      `/storage/v1/object/public/${bucket}/`,
      `/storage/v1/object/sign/${bucket}/`,
    ]

    for (const marker of markers) {
      const idx = parsed.pathname.indexOf(marker)
      if (idx !== -1) {
        const rawPath = parsed.pathname.slice(idx + marker.length).replace(/^\/+/, '')
        if (!rawPath) return null
        return decodeURIComponent(rawPath)
      }
    }
  } catch {
    return null
  }

  return null
}

/**
 * Menghapus berkas PDF privat dan sampul publik milik e-book dari Supabase Storage.
 * Bersifat best-effort setelah baris database terhapus agar tidak menggagalkan transaksi hapus DB,
 * namun melaporkan warning secara transparan jika ada berkas yang gagal dihapus.
 */
export async function deleteEbookStorageAssets(params: {
  storagePath?: string | null
  coverUrl?: string | null
}): Promise<EbookStorageCleanupResult> {
  const result: EbookStorageCleanupResult = {
    pdfDeleted: false,
    coverDeleted: false,
    warnings: [],
  }

  const pdfObjectPath = normalizePrivatePdfObjectPath(params.storagePath)
  const coverObjectPath = extractCoverObjectPath(params.coverUrl)

  if (!pdfObjectPath && !coverObjectPath) {
    return result
  }

  let supabaseAdmin: ReturnType<typeof getSupabaseAdmin>
  try {
    supabaseAdmin = getSupabaseAdmin()
  } catch (err) {
    result.warnings.push(
      err instanceof Error
        ? err.message
        : 'Klien Supabase Storage tidak tersedia untuk membersihkan berkas',
    )
    return result
  }

  if (pdfObjectPath) {
    try {
      const { error } = await supabaseAdmin.storage
        .from(env.SUPABASE_EBOOK_BUCKET)
        .remove([pdfObjectPath])

      if (error) {
        result.warnings.push(`Gagal menghapus file PDF di Supabase Storage: ${error.message}`)
      } else {
        result.pdfDeleted = true
      }
    } catch (err) {
      result.warnings.push(
        `Gagal menghapus file PDF di Supabase Storage: ${
          err instanceof Error ? err.message : 'kesalahan tidak diketahui'
        }`,
      )
    }
  }

  if (coverObjectPath) {
    try {
      const { error } = await supabaseAdmin.storage
        .from(env.SUPABASE_COVER_BUCKET)
        .remove([coverObjectPath])

      if (error) {
        result.warnings.push(`Gagal menghapus sampul di Supabase Storage: ${error.message}`)
      } else {
        result.coverDeleted = true
      }
    } catch (err) {
      result.warnings.push(
        `Gagal menghapus sampul di Supabase Storage: ${
          err instanceof Error ? err.message : 'kesalahan tidak diketahui'
        }`,
      )
    }
  }

  return result
}
