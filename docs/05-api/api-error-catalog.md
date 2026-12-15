# Katalog Kode Error API (`API Error Catalog`)

> **Status Dokumen:** `[ADA]` (Dokumentasi katalog error; sumber kanonik terbaru ada pada [`docs/02-api/error-catalog.md`](../02-api/error-catalog.md))
> **Sumber Utama:** [`docs/02-api/error-catalog.md`](../02-api/error-catalog.md), [`backend/src/middlewares/error.middleware.ts`](../../backend/src/middlewares/error.middleware.ts), dan [`backend/src/middlewares/auth.middleware.ts`](../../backend/src/middlewares/auth.middleware.ts)
> **Prinsip Keamanan:** Pesan error yang dikirim ke klien **tidak boleh** membocorkan email terdaftar, token JWT, query SQL, `storagePath` privat, atau stack trace.

---

## 1. Format Standar Respons Error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input tidak valid",
    "details": [
      {
        "path": "price",
        "message": "Harga e-book minimal 0"
      }
    ]
  }
}
```
*(Catatan: `details` berisi array `{ path, message }` pada `ZodError` (`VALIDATION_ERROR`); error `AppError` mengembalikan `{ success: false, error: { code, message } }`.)*

---

## 2. Tabel Kode Error Lengkap

| Kode | HTTP Status | Kondisi | Pesan Aman untuk Klien | Endpoint Terkait | Status |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **`VALIDATION_ERROR`** | `400` | Payload body, query, params gagal validasi Zod, JSON tidak valid, atau unggahan berkas ditolak `multer` | `"Input tidak valid"` / detail validasi aman | Seluruh endpoint dengan schema Zod / upload | `[ADA]` (`validate.middleware.ts`, `upload.middleware.ts`, `error.middleware.ts`) |
| **`UNAUTHENTICATED`** | `401` | Token Bearer tidak ada, tidak valid, atau kedaluwarsa | `"Token autentikasi diperlukan"` / `"Sesi tidak valid atau kedaluwarsa"` | Seluruh endpoint terproteksi JWT | `[ADA]` (`auth.middleware.ts`) |
| **`FORBIDDEN`** | `403` | Role tidak mencukupi (`CUSTOMER` ke `/admin/*`), akun nonaktif (`isActive = false`), IDOR, atau belum punya `EbookAccess` aktif / `isRevoked = true` | `"Anda tidak memiliki hak akses"` / pesan otorisasi aman | `/admin/*`, `/orders/:id`, `/orders/:id/cancel`, `/ebooks/:id/access-url` | `[ADA]` (`auth.middleware.ts`, `order.service.ts`, `ebook-access.service.ts`) |
| **`DEMO_PAYMENT_DISABLED`** | `403` | Endpoint simulator Demo QRIS dipanggil pada `NODE_ENV=production` | `"Fitur pembayaran demo dinonaktifkan pada lingkungan produksi"` | `/api/v1/payments/demo-qris/*` | `[ADA]` (`payment.service.ts`) |
| **`NOT_FOUND`** | `404` | Resource (user, kategori, penulis, e-book, ulasan, pesanan, akses) tidak ditemukan atau tidak aktif | `"Data yang diminta tidak ditemukan"` | `/ebooks/:id`, `/orders/:id`, `/ebooks/:id/access-url`, `/admin/*` | `[ADA]` |
| **`PAYMENT_NOT_FOUND`** | `404` | `externalRef` pada payload webhook/demo QRIS tidak ditemukan di tabel `payments` | `"Data pembayaran tidak ditemukan"` | `POST /api/v1/payments/webhook`, `/payments/demo-qris/*` | `[ADA]` (`payment.service.ts`) |
| **`CONFLICT`** | `409` | Konflik aturan bisnis / Prisma `P2002`/`P2003` (kategori/penulis/e-book masih direferensikan, e-book sudah dimiliki, pesanan tidak dapat dibatalkan) | `"Data sudah terdaftar atau duplikat"` / pesan konflik aman | `/admin/categories/:id`, `/admin/authors/:id`, `/admin/ebooks/:id`, `/orders` | `[ADA]` (`error.middleware.ts` & service modul) |
| **`PAYMENT_EXPIRED`** / **`PAYMENT_NOT_PENDING`** | `409` | Pembayaran demo/pesanan sudah melewati batas waktu atau status pembayaran bukan `PENDING` | `"Pembayaran telah kedaluwarsa"` / `"Pembayaran sudah tidak berstatus PENDING"` | `/api/v1/payments/demo-qris/pay`, `/admin/orders/:id/simulate-payment` | `[ADA]` (`payment.service.ts`) |
| **`PAYMENT_AMOUNT_MISMATCH`** | `400` | Nominal pada payload webhook berbeda dengan `Payment.amount` di PostgreSQL | `"Nominal webhook tidak sesuai dengan tagihan pesanan"` | `POST /api/v1/payments/webhook` | `[ADA]` (`payment.service.ts`) |
| **`WEBHOOK_SIGNATURE_INVALID`** | `401` | Header `x-callback-token` (Xendit) atau `x-webhook-signature` (HMAC-SHA512) tidak cocok | `"Token callback Xendit tidak valid"` / `"Tanda tangan webhook tidak valid"` | `POST /api/v1/payments/webhook` | `[ADA]` (`payment.controller.ts`) |
| **Replay Webhook (`idempotentReplay: true`)** | `200` | Webhook diterima ulang untuk `Payment` yang sudah berstatus final (`VERIFIED`/`FAILED`/`EXPIRED`) | `"DUPLICATE_WEBHOOK: Notifikasi pembayaran sudah diproses sebelumnya"` | `POST /api/v1/payments/webhook` | `[ADA]` (`payment.service.ts`) |
| **`RATE_LIMITED`** | `429` | Batas jumlah permintaan per IP/jendela waktu terlampaui | `"Terlalu banyak permintaan. Silakan coba beberapa saat lagi."` | Seluruh `/api/v1/*` (`apiRateLimiter`) & `/auth`, `/payments`, `/admin` (`sensitiveEndpointLimiter`) | `[ADA]` (`rate-limit.middleware.ts` di `app.ts`) |
| **`SAW_CONFIGURATION_INVALID`** / **`SAW_DATA_INVALID`** | `400` | Bobot kriteria SAW aktif `<= 0`, total bobot aktif `!= 1.0`, atau nilai numerik kriteria tidak valid | `"Konfigurasi bobot kriteria SAW tidak valid"` | `PUT /admin/saw/weights`, `GET /recommendations/saw` | `[ADA]` (`saw.service.ts`, `admin-saw.repository.ts`) |
| **`STORAGE_ERROR`** / **`STORAGE_UPLOAD_FAILED`** / **`STORAGE_UPLOAD_URL_FAILED`** | `500` | Kegagalan menerbitkan *signed URL* baca (`STORAGE_ERROR`), mengunggah berkas (`STORAGE_UPLOAD_FAILED`), atau menerbitkan *signed upload URL* PDF (`STORAGE_UPLOAD_URL_FAILED`) ke Supabase Storage | `"Gagal menerbitkan signed URL akses file privat"` / `"Gagal mengunggah file"` | `GET /ebooks/:id/access-url`, `POST /admin/ebooks/upload-{cover,pdf,pdf-url}` | `[ADA]` (`ebook-access.service.ts`, `supabase-storage.ts`, `admin-routes.test.ts:1156`) |
| **`INTERNAL_SERVER_ERROR`** | `500` | Kesalahan tak terduga (DB error, runtime exception) | `"Terjadi kesalahan internal pada server"` | Seluruh endpoint | `[ADA]` (`error.middleware.ts`) |

---

## 3. Contoh Respons Error (`DATA SIMULASI`)

```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Anda belum memiliki hak akses atau belum membeli e-book ini"
  }
}
```
