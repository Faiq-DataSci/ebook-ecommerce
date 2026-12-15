export interface PdfPreviewPage {
  pageNumber: number
  dataUrl: string
  width: number
  height: number
}

export interface PdfInspectionResult {
  pageCount: number
  fileSizeBytes: number
  fileName: string
  title: string | null
  author: string | null
  previewPages: PdfPreviewPage[]
}

export interface InspectPdfOptions {
  maxPreviewPages?: number
  maxThumbWidth?: number
}

const PDF_MAGIC_BYTES = [0x25, 0x50, 0x44, 0x46, 0x2d] // %PDF-

export function hasPdfMagicHeader(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_MAGIC_BYTES.length) return false
  // Izinkan sedikit byte awal (maks 1024 byte sesuai spesifikasi PDF)
  const limit = Math.min(bytes.length - PDF_MAGIC_BYTES.length, 1024)
  for (let offset = 0; offset <= limit; offset += 1) {
    let matched = true
    for (let i = 0; i < PDF_MAGIC_BYTES.length; i += 1) {
      if (bytes[offset + i] !== PDF_MAGIC_BYTES[i]) {
        matched = false
        break
      }
    }
    if (matched) return true
  }
  return false
}

export function formatPdfFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(0)} KB`
  const mb = kb / 1024
  return `${mb.toFixed(mb >= 10 ? 1 : 2).replace('.', ',')} MB`
}

let workerConfigured = false

async function loadPdfJs() {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs')
  if (!workerConfigured && typeof window !== 'undefined') {
    const workerModule = await import(
      'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
    )
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default
    workerConfigured = true
  }
  return pdfjsLib
}

function normalizeMetadataField(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  return trimmed.length > 0 ? trimmed : null
}

/**
 * Memeriksa dokumen PDF dari byte mentah (lazy-loaded pdfjs-dist):
 * - Memvalidasi header %PDF-
 * - Menghitung jumlah halaman aktual
 * - Membaca metadata judul/penulis (jika ada)
 * - Merender hingga `maxPreviewPages` halaman pertama menjadi thumbnail JPEG (khusus lingkungan browser)
 */
export async function inspectPdfBytes(
  bytes: Uint8Array,
  fileName: string,
  options?: InspectPdfOptions,
): Promise<PdfInspectionResult> {
  if (!hasPdfMagicHeader(bytes)) {
    throw new Error(
      'Berkas tidak memiliki struktur PDF yang valid (%PDF-). Pastikan berkas tidak rusak atau salah ekstensi.',
    )
  }

  const maxPreviewPages = Math.max(0, options?.maxPreviewPages ?? 3)
  const maxThumbWidth = Math.max(120, options?.maxThumbWidth ?? 440)
  const pdfjsLib = await loadPdfJs()

  const loadingTask = pdfjsLib.getDocument({
    data: bytes.slice(),
    useWorkerFetch: false,
  })

  let pdfDoc: Awaited<typeof loadingTask.promise> | null = null
  try {
    pdfDoc = await loadingTask.promise
    const pageCount = pdfDoc.numPages
    if (!Number.isInteger(pageCount) || pageCount < 1) {
      throw new Error('Dokumen PDF tidak memiliki halaman yang dapat dibaca.')
    }

    const meta = await pdfDoc.getMetadata().catch(() => null)
    const info = (meta?.info ?? {}) as Record<string, unknown>
    const title = normalizeMetadataField(info.Title)
    const author = normalizeMetadataField(info.Author)

    const previewPages: PdfPreviewPage[] = []
    const canRenderCanvas =
      typeof document !== 'undefined' && typeof HTMLCanvasElement !== 'undefined'

    if (canRenderCanvas && maxPreviewPages > 0) {
      const renderLimit = Math.min(pageCount, maxPreviewPages)
      for (let pageNumber = 1; pageNumber <= renderLimit; pageNumber += 1) {
        const page = await pdfDoc.getPage(pageNumber)
        try {
          const baseViewport = page.getViewport({ scale: 1 })
          const scale =
            baseViewport.width > 0
              ? Math.min(1.5, maxThumbWidth / baseViewport.width)
              : 1
          const viewport = page.getViewport({ scale })

          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, Math.floor(viewport.width))
          canvas.height = Math.max(1, Math.floor(viewport.height))

          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.fillStyle = '#FFFFFF'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            await page.render({
              canvas,
              canvasContext: ctx,
              viewport,
            }).promise

            previewPages.push({
              pageNumber,
              dataUrl: canvas.toDataURL('image/jpeg', 0.85),
              width: canvas.width,
              height: canvas.height,
            })
          }
        } finally {
          page.cleanup()
        }
      }
    }

    return {
      pageCount,
      fileSizeBytes: bytes.byteLength,
      fileName,
      title,
      author,
      previewPages,
    }
  } catch (err: unknown) {
    const errName =
      err && typeof err === 'object' && 'name' in err
        ? String((err as { name: unknown }).name)
        : ''
    if (errName === 'PasswordException') {
      throw new Error(
        'File PDF dilindungi kata sandi. Hapus kunci kata sandi terlebih dahulu sebelum diunggah.',
        { cause: err },
      )
    }
    if (err instanceof Error) {
      throw err
    }
    throw new Error(
      'Gagal membaca berkas PDF. Pastikan dokumen tidak rusak dan berformat PDF standar.',
      { cause: err },
    )
  } finally {
    if (pdfDoc) {
      await pdfDoc.cleanup().catch(() => {})
    }
    await loadingTask.destroy().catch(() => {})
  }
}

export async function inspectLocalPdfFile(
  file: File,
  options?: InspectPdfOptions,
): Promise<PdfInspectionResult> {
  const buffer = await file.arrayBuffer()
  return inspectPdfBytes(new Uint8Array(buffer), file.name, options)
}
