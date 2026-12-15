# Konvensi API (`API Conventions`)

> **Status Dokumen:** `[ADA]` (Dokumentasi standar konvensi API; sumber kanonik terbaru ada pada [`docs/02-api/api-conventions.md`](../02-api/api-conventions.md) dan [`docs/02-api/api-spec.yaml`](../02-api/api-spec.yaml))
> **Referensi:** [`docs/02-api/api-conventions.md`](../02-api/api-conventions.md), [`api-spec.yaml`](../02-api/api-spec.yaml), [`schema.prisma`](../../backend/prisma/schema.prisma)

---

## 1. Base Path, Versioning & Format Pertukaran Data

- **Base Path & Versioning:** Seluruh endpoint REST API berada di bawah prefix `/api/v1` (ditambah dua rute HTML non-API `GET /` dan `GET /auth/verified` untuk callback verifikasi email).
- **Format Data:** `application/json` (UTF-8, batas payload `1mb`) untuk seluruh request/response standar (termasuk `POST /api/v1/admin/ebooks/upload-pdf-url`); `multipart/form-data` khusus untuk unggah berkas langsung melalui backend (`pdfFile` untuk PDF e-book dan `coverFile` untuk gambar sampul).

---

## 2. Format Standar Respons

- **Sukses Tunggal:** `{ "success": true, "message": "string", "data": {} }`
- **Sukses Daftar (Paginasi):** `{ "success": true, "message": "string", "data": [], "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }`
- **Error:** `{ "success": false, "error": { "code": "ERROR_CODE", "message": "string", "details": [{ "path": "field", "message": "string" }] } }` *(field `details` disertakan khusus pada `VALIDATION_ERROR` dari Zod)*.

---

## 3. Konvensi Penamaan, Paginasi & Filtering

- **Penamaan Field JSON:** Menggunakan `camelCase` selaras dengan model Prisma (mis. `fullName`, `isActive`, `totalAmount`, `unitPrice`).
- **Path & Query Parameter:** Path menggunakan `kebab-case` atau `camelCase` sesuai `api-spec.yaml` (`/access-url`, `/upload-cover`, `/upload-pdf-url`, `/upload-pdf`, `/reports/sales`); query parameter menggunakan `camelCase` (`categoryId`, `startDate`, `endDate`, `sortBy`, `sortOrder`).
- **Pagination:**
  - `page`: integer `>= 1`, default `1`.
  - `limit`: batas per modul divalidasi Zod (`GET /ebooks`, `GET /orders/me`, `GET /admin/ebooks`, `GET /admin/customers`: `1–50` default `10`; `GET /transactions/my` & `GET /admin/categories`: `1–50` default `20`; `GET /recommendations/saw`: `1–20` default `5`; `GET /admin/orders`, `GET /admin/payments`, `GET /admin/authors`: `1–100` default `50`; `GET /admin/transactions`: `1–100` default `20`).
  - `meta`: `{ "page": 1, "limit": 10, "total": 0, "totalPages": 0 }` (atau `{ "total", "limit", "activeCriteria" }` khusus pada `GET /recommendations/saw`).
- **Filtering:**
  - `search`: string untuk pencarian teks (trimmed via Zod).
  - `categoryId`: UUID v4.
  - `status`: enum sesuai modul (`OrderStatus`, `PaymentStatus`, atau filter status admin `ALL|AKTIF|ARSIP` / `ALL|ACTIVE|INACTIVE` / `ALL|AKTIF|NONAKTIF`).
  - `startDate` / `endDate`: ISO 8601 date / date-time UTC (pada `/transactions/my`, `/admin/transactions`, `/admin/reports/sales`).

---

## 4. Konvensi Tipe Data, Enum & Upload Berkas

- **ID:** UUID v4 (`@db.Uuid`).
- **Nilai Moneter:** String representasi `Decimal(12,2)` pada JSON (mis. `"75000.00"`) agar presisi nominal rupiah terjaga.
- **Timestamp:** Format ISO 8601 UTC (mis. `"2026-11-14T04:30:00.000Z"`).
- **Enum (`schema.prisma` — 4 enum `[ADA]`):**
  - `UserRole`: `CUSTOMER`, `ADMIN`.
  - `OrderStatus`: `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `CANCELLED`.
  - `PaymentStatus`: `PENDING`, `VERIFIED`, `FAILED`, `EXPIRED`.
  - `SawCriterionType`: `BENEFIT`, `COST`.
- **Upload File (`[ADA]` di `upload.middleware.ts` & `supabase-storage.ts`):**
  - *Signed Upload PDF (Direct-to-Storage, bypass limit 4,5 MB Vercel):* `POST /api/v1/admin/ebooks/upload-pdf-url` (`application/json`) menerbitkan signed upload URL & `storagePath` ke bucket privat `ebooks-private`.
  - *Multipart Upload (`multipart/form-data`):* `pdfFile` (binary, maks 25 MB, validasi MIME/ekstensi & header biner `%PDF-`) ke bucket privat `ebooks-private` melalui `POST /api/v1/admin/ebooks/upload-pdf` atau langsung pada `POST /api/v1/admin/ebooks`; `coverFile` (binary, maks 5 MB, JPG/JPEG/PNG/WebP) ke bucket sampul `ebook-covers` melalui `POST /api/v1/admin/ebooks/upload-cover`.

---

## 5. Konvensi Keamanan & Pembatasan Field

- **Header Keamanan & Autentikasi (`[ADA]` di `app.ts`):**
  - `Authorization: Bearer <token>` untuk endpoint terproteksi.
  - `x-callback-token` (Xendit QRIS) atau `x-webhook-signature` (HMAC-SHA512 terhadap *raw body*) dengan `crypto.timingSafeEqual` untuk verifikasi callback `POST /api/v1/payments/webhook`.
  - Middleware `helmet` (`frameguard: deny`, `referrerPolicy: no-referrer`, `hsts` di production), `apiRateLimiter` & `sensitiveEndpointLimiter` (`express-rate-limit`), `sanitizeRequestBody`, dan `noStoreCacheHeaders` seluruhnya sudah terpasang di `backend/src/app.ts`.
- **Field yang Tidak Boleh Muncul di Respons Publik:**
  - `storagePath` (referensi lokasi PDF di bucket privat).
  - `password_hash` (tidak disimpan di backend, tetap dilarang diekspos).
  - `supabaseUserId` (identitas internal auth).
  - *(Catatan fakta kode: `publicEbookSelect` pada `catalog.repository.ts:16` menyertakan `isActive: true` pada katalog publik karena query sudah memfilter hanya e-book aktif; field yang wajib disembunyikan dari publik adalah `storagePath`.)*
- **Field yang Tidak Boleh Diterima dari Klien Publik:**
  - `role` (ditetapkan backend, default `CUSTOMER`), `isActive` (dikontrol Admin).
  - `totalAmount`, `unitPrice` (dihitung backend dari `Ebook.price`).
  - `status` pesanan/pembayaran (diperbarui sistem/webhook).
  - `ratingAvg`, `salesCount`, `isVerifiedPurchase` (dikelola sistem), serta bobot mentah SAW.
