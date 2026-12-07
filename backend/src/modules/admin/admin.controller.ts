import type { NextFunction, Request, Response } from 'express'
import {
  createPrivatePdfUploadUrl,
  uploadPrivatePdf,
  uploadPublicCoverImage,
} from '../../integrations/storage/supabase-storage.js'
import { AppError } from '../../utils/app-error.js'
import { sendSuccess } from '../../utils/response.js'
import { adminService } from './admin.service.js'
import type {
  CreatePdfUploadUrlInput,
  GetAdminAuthorsQuery,
  GetAdminCategoriesQuery,
  GetAdminCustomersQuery,
  GetAdminEbooksQuery,
  GetAdminOrdersQuery,
  GetAdminPaymentsQuery,
  GetAdminSalesReportQuery,
  GetAdminTransactionsQuery,
} from './admin.schema.js'

export async function getDashboard(_req: Request, res: Response, next: NextFunction) {
  try {
    const summary = await adminService.getDashboardSummary()
    sendSuccess(res, summary, 200, undefined, 'Ringkasan statistik dashboard berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function getSawWeights(_req: Request, res: Response, next: NextFunction) {
  try {
    const result = await adminService.getActiveSawWeights()
    sendSuccess(res, result, 200, undefined, 'Konfigurasi bobot SAW aktif berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function updateSawWeights(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await adminService.updateSawWeights(req.body)
    sendSuccess(res, result, 200, undefined, 'Bobot kriteria SAW berhasil diperbarui')
  } catch (err) {
    next(err)
  }
}

export async function getAdminEbooks(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as GetAdminEbooksQuery
    const { items, meta } = await adminService.getAdminEbooks(query)
    sendSuccess(res, items, 200, meta, 'Daftar e-book admin berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function createEbookPdfUploadUrl(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { fileName, sizeBytes } = req.body as CreatePdfUploadUrlInput
    const signedUpload = await createPrivatePdfUploadUrl(fileName, sizeBytes)

    sendSuccess(
      res,
      signedUpload,
      201,
      undefined,
      'Signed upload URL untuk berkas PDF privat berhasil dibuat',
    )
  } catch (err) {
    next(err)
  }
}

export async function uploadEbookPdf(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'File PDF (field pdfFile) wajib dilampirkan',
      )
    }

    const uploaded = await uploadPrivatePdf(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
    )

    sendSuccess(
      res,
      uploaded,
      201,
      undefined,
      'File PDF berhasil diunggah ke bucket privat Supabase Storage',
    )
  } catch (err) {
    next(err)
  }
}

export async function uploadEbookCover(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Gambar sampul wajib dilampirkan pada field coverFile',
      )
    }

    const uploaded = await uploadPublicCoverImage(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
    )

    sendSuccess(
      res,
      uploaded,
      201,
      undefined,
      'Gambar sampul berhasil diunggah ke Supabase Storage',
    )
  } catch (err) {
    next(err)
  }
}

export async function createEbook(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = { ...req.body }
    if (req.file) {
      const uploaded = await uploadPrivatePdf(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype,
      )
      payload.storagePath = uploaded.storagePath
    }

    const created = await adminService.createEbook(payload)
    sendSuccess(res, created, 201, undefined, 'E-book baru berhasil disimpan ke katalog')
  } catch (err) {
    next(err)
  }
}

export async function updateEbook(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const updated = await adminService.updateEbook(id, req.body)
    sendSuccess(res, updated, 200, undefined, 'Data e-book berhasil diperbarui')
  } catch (err) {
    next(err)
  }
}

export async function toggleEbookStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { isActive } = req.body as { isActive: boolean }
    const updated = await adminService.toggleEbookStatus(id, isActive)
    const msg = isActive
      ? 'E-book berhasil diaktifkan kembali ke katalog toko publik'
      : 'E-book berhasil diarsipkan dari katalog toko publik'
    sendSuccess(res, updated, 200, undefined, msg)
  } catch (err) {
    next(err)
  }
}

export async function archiveEbook(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const archived = await adminService.archiveEbook(id)
    sendSuccess(
      res,
      archived,
      200,
      undefined,
      'E-book berhasil diarsipkan dari katalog toko publik',
    )
  } catch (err) {
    next(err)
  }
}

export async function deleteEbook(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const deleted = await adminService.deleteEbook(id)
    const hasWarnings =
      Array.isArray(deleted.storageCleanup?.warnings) &&
      deleted.storageCleanup.warnings.length > 0
    const msg = hasWarnings
      ? 'E-book dihapus permanen dari database, tetapi sebagian berkas di Supabase Storage tidak dapat dibersihkan otomatis'
      : 'E-book beserta berkas terkait di Supabase berhasil dihapus permanen'
    sendSuccess(res, deleted, 200, undefined, msg)
  } catch (err) {
    next(err)
  }
}

export async function getAdminCategories(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as GetAdminCategoriesQuery
    const { items, meta } = await adminService.getAdminCategories(query)
    sendSuccess(res, items, 200, meta, 'Daftar kategori admin berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function createCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const created = await adminService.createCategory(req.body)
    sendSuccess(res, created, 201, undefined, 'Kategori baru berhasil ditambahkan')
  } catch (err) {
    next(err)
  }
}

export async function updateCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const updated = await adminService.updateCategory(id, req.body)
    sendSuccess(res, updated, 200, undefined, 'Data kategori berhasil diperbarui')
  } catch (err) {
    next(err)
  }
}

export async function toggleCategoryStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { isActive } = req.body as { isActive: boolean }
    const updated = await adminService.toggleCategoryStatus(id, isActive)
    const msg = isActive
      ? 'Kategori berhasil diaktifkan kembali ke katalog publik'
      : 'Kategori berhasil diarsipkan dari katalog publik'
    sendSuccess(res, updated, 200, undefined, msg)
  } catch (err) {
    next(err)
  }
}

export async function deleteCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const deleted = await adminService.deleteCategory(id)
    sendSuccess(res, deleted, 200, undefined, 'Kategori berhasil dihapus')
  } catch (err) {
    next(err)
  }
}

export async function getAdminAuthors(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as GetAdminAuthorsQuery
    const { items, meta } = await adminService.getAdminAuthors(query)
    sendSuccess(res, items, 200, meta, 'Daftar penulis berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function createAuthor(req: Request, res: Response, next: NextFunction) {
  try {
    const created = await adminService.createAuthor(req.body)
    sendSuccess(res, created, 201, undefined, 'Penulis baru berhasil disimpan ke database')
  } catch (err) {
    next(err)
  }
}

export async function updateAuthor(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const updated = await adminService.updateAuthor(id, req.body)
    sendSuccess(res, updated, 200, undefined, 'Profil penulis berhasil diperbarui')
  } catch (err) {
    next(err)
  }
}

export async function toggleAuthorStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { isActive } = req.body as { isActive: boolean }
    const updated = await adminService.toggleAuthorStatus(id, isActive)
    const msg = isActive
      ? 'Profil penulis berhasil diaktifkan kembali'
      : 'Profil penulis berhasil dinonaktifkan'
    sendSuccess(res, updated, 200, undefined, msg)
  } catch (err) {
    next(err)
  }
}

export async function deleteAuthor(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const deleted = await adminService.deleteAuthor(id)
    sendSuccess(res, deleted, 200, undefined, 'Profil penulis berhasil dihapus')
  } catch (err) {
    next(err)
  }
}

export async function getAdminCustomers(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as GetAdminCustomersQuery
    const { data, meta } = await adminService.getAdminCustomers(query)
    sendSuccess(res, data, 200, meta, 'Daftar pelanggan berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function getAdminCustomerById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const customer = await adminService.getAdminCustomerById(id)
    sendSuccess(res, customer, 200, undefined, 'Detail pelanggan berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function toggleCustomerStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { isActive } = req.body as { isActive: boolean }
    const updated = await adminService.toggleCustomerStatus(id, isActive)
    const msg = isActive
      ? 'Akun pelanggan berhasil diaktifkan kembali'
      : 'Akun pelanggan berhasil dinonaktifkan'
    sendSuccess(res, updated, 200, undefined, msg)
  } catch (err) {
    next(err)
  }
}

export async function getAdminOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as GetAdminOrdersQuery
    const { items, meta } = await adminService.getAdminOrders(query)
    sendSuccess(res, items, 200, meta, 'Daftar pesanan admin berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function getAdminPayments(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as GetAdminPaymentsQuery
    const { items, meta } = await adminService.getAdminPayments(query)
    sendSuccess(res, items, 200, meta, 'Daftar audit pembayaran berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function toggleOrderAccess(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { isRevoked } = req.body as { isRevoked: boolean }
    const actorSupabaseId = req.user?.id
    const updated = await adminService.toggleOrderAccess(id, isRevoked, actorSupabaseId)
    const msg = isRevoked
      ? 'Hak akses e-book pada pesanan berhasil dicabut'
      : 'Hak akses e-book pada pesanan berhasil dipulihkan'
    sendSuccess(res, updated, 200, undefined, msg)
  } catch (err) {
    next(err)
  }
}

export async function getAdminOrderById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const order = await adminService.getAdminOrderById(id)
    sendSuccess(res, order, 200, undefined, 'Detail pesanan admin berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function getAdminTransactions(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as GetAdminTransactionsQuery
    const { items, meta } = await adminService.getAdminTransactions(query)
    sendSuccess(res, items, 200, meta, 'Daftar transaksi resmi berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function getAdminSalesReport(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as GetAdminSalesReportQuery
    const report = await adminService.getAdminSalesReport(query)
    sendSuccess(res, report, 200, undefined, 'Laporan penjualan periodik berhasil dimuat')
  } catch (err) {
    next(err)
  }
}

export async function toggleAccessById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { isRevoked } = req.body as { isRevoked: boolean }
    const actorSupabaseId = req.user?.id
    const updated = await adminService.toggleAccessById(id, isRevoked, actorSupabaseId)
    const msg = isRevoked
      ? 'Hak akses e-book pelanggan berhasil dicabut'
      : 'Hak akses e-book pelanggan berhasil dipulihkan'
    sendSuccess(res, updated, 200, undefined, msg)
  } catch (err) {
    next(err)
  }
}

export async function simulateOrderPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { eventType } = req.body as { eventType: 'settlement' | 'expire' | 'cancel' }
    const actorSupabaseId = req.user?.id
    const result = await adminService.simulateOrderPayment(id, eventType, actorSupabaseId)
    const msg =
      eventType === 'settlement'
        ? 'Simulasi pembayaran lunas (Xendit Test Mode) berhasil diproses ke database'
        : eventType === 'expire'
          ? 'Simulasi kedaluwarsa pembayaran berhasil diproses ke database'
          : 'Simulasi pembatalan pembayaran berhasil diproses ke database'
    sendSuccess(res, result, 200, undefined, msg)
  } catch (err) {
    next(err)
  }
}

