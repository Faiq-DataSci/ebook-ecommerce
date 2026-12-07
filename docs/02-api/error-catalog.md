# Katalog Error API (`Error Catalog`)

**Status:** `[ADA]` (seluruh kode error inti, rate limiting, webhook, pembayaran, penyimpanan privat, dan SPK SAW terimplementasi di `backend/src/` dan teruji di Vitest) | `[RENCANA]` (penyeragaman nama kode alias rancangan lama bila diperlukan pada versi API berikutnya)

Seluruh pesan error yang dikirim ke klien **dilarang** membocorkan keberadaan email, detail token, query SQL, `storagePath`, maupun *stack trace*.

---

## Daftar Kode Error Standar

| Kode | HTTP Status | Kondisi | Pesan Aman untuk Klien | Endpoint Terkait | Status |
|---|---:|---|---|---|---|
| **`VALIDATION_ERROR`** | `400` | Payload `body`, `query`, atau `params` gagal validasi skema **Zod** atau validasi file PDF/cover. | `"Input tidak valid."` | Seluruh endpoint | `[ADA]` (`error.middleware.ts`, `upload.middleware.ts`) |
| **`UNAUTHENTICATED`** | `401` | Token Bearer tidak ada, format salah, tidak valid, atau kedaluwarsa. | `"Token autentikasi diperlukan"` / `"Sesi tidak valid atau kedaluwarsa"` | Seluruh endpoint terproteksi | `[ADA]` (`auth.middleware.ts`) |
| **`FORBIDDEN`** | `403` | Peran tidak mencukupi (`CUSTOMER` ke `/admin/*`), akun nonaktif (`isActive = false`), bukan pemilik resource, atau belum memiliki / dicabut `EbookAccess`. | `"Anda tidak memiliki hak akses"` / pesan akses spesifik | `/admin/*`, `/orders/{id}`, `/ebooks/{id}/access-url` | `[ADA]` (`auth.middleware.ts`, `ebook-access.service.ts`) |
| **`NOT_FOUND`** / **`PAYMENT_NOT_FOUND`** | `404` | ID e-book, kategori, penulis, pelanggan, pesanan, ulasan, atau pembayaran tidak ditemukan. | `"Data yang diminta tidak ditemukan."` | `/ebooks/{id}`, `/orders/{id}`, `/payments/webhook`, `/admin/*` | `[ADA]` (`not-found.middleware.ts`, seluruh repository/service) |
| **`CONFLICT`** | `409` | Konflik aturan bisnis (e-book sudah dimiliki, kategori/penulis masih dipakai e-book, duplikasi unik DB). | `"Permintaan tidak dapat diproses karena konflik status data."` | `/orders`, `/admin/categories/{id}`, `/admin/authors/{id}` | `[ADA]` (`error.middleware.ts`, `order.service.ts`, repository admin) |
| **`RATE_LIMITED`** | `429` | Jumlah permintaan melebihi batas *rate limiter*. | `"Terlalu banyak permintaan. Silakan coba beberapa saat lagi."` | `/api/v1/*`, `/auth/*`, `/payments/*`, `/admin/*` | `[ADA]` (`rate-limit.middleware.ts` terpasang di `app.ts`) |
| **`PAYMENT_EXPIRED`** / **`PAYMENT_NOT_PENDING`** | `409` | Tagihan melewati batas waktu (`expiresAt`) atau status pembayaran/pesanan bukan `PENDING`. *(Alias rancangan awal: `ORDER_EXPIRED`, `PAYMENT_PENDING`.)* | `"Tagihan sudah kedaluwarsa / tidak dalam status menunggu."` | `/payments/demo-qris/*`, `/orders/{id}/cancel` | `[ADA]` (`payment.service.ts`) |
| **`PAYMENT_AMOUNT_MISMATCH`** | `400` | Nominal pembayaran pada *webhook* tidak cocok dengan nilai `Payment`/`Order`. *(Alias rancangan awal: `PAYMENT_VERIFICATION_FAILED`.)* | `"Nominal pembayaran tidak sesuai."` | `/payments/webhook` | `[ADA]` (`payment.service.ts`) |
| **`WEBHOOK_SIGNATURE_INVALID`** | `401` | Header `x-callback-token` Xendit atau `x-webhook-signature` HMAC-SHA512 tidak cocok. | `"Token callback Xendit / tanda tangan webhook tidak valid."` | `POST /api/v1/payments/webhook` | `[ADA]` (`payment.controller.ts`) |
| **Idempotent Replay** *(rancangan: `DUPLICATE_WEBHOOK`)* | `200` | *Webhook* dikirim ulang untuk `Payment` yang sudah berstatus final; dikembalikan `200 OK` dengan `idempotentReplay: true`. | `"Notifikasi pembayaran sudah diproses sebelumnya."` | `POST /api/v1/payments/webhook` | `[ADA]` (`payment.service.ts`) |
| **`DEMO_PAYMENT_DISABLED`** | `403` | Endpoint utilitas demo QRIS dipanggil saat mode demo tidak aktif. | `"Mode demo QRIS tidak aktif."` | `/payments/demo-qris/*` | `[ADA]` (`payment.service.ts`) |
| **Akses PDF ditolak (`FORBIDDEN`)** *(rancangan: `EBOOK_ACCESS_DENIED`)* | `403` | Pelanggan belum membeli `e-book` atau `EbookAccess.isRevoked == true` (mengembalikan kode `403 FORBIDDEN`). | `"Anda belum memiliki hak akses / hak akses telah dicabut."` | `GET /api/v1/ebooks/{id}/access-url` | `[ADA]` (`ebook-access.service.ts`) |
| **`STORAGE_ERROR`** / **`STORAGE_UPLOAD_FAILED`** *(rancangan: `SIGNED_URL_GENERATION_FAILED`)* | `500` | `STORAGE_ERROR` saat gagal menerbitkan *signed URL* sementara (`ebook-access.service.ts`); `STORAGE_UPLOAD_FAILED` saat gagal mengunggah PDF atau gambar sampul ke Supabase Storage (`supabase-storage.ts`). | `"Gagal menerbitkan signed URL / mengunggah berkas ke Supabase Storage."` | `GET /api/v1/ebooks/{id}/access-url`, `/admin/ebooks/upload-*`, `POST /admin/ebooks` | `[ADA]` (`ebook-access.service.ts`, `supabase-storage.ts`) |
| **`SAW_CONFIGURATION_INVALID`** / **`SAW_DATA_INVALID`** | `400` | `SAW_CONFIGURATION_INVALID` saat bobot SAW negatif/nol, kriteria kosong/duplikat, atau total bobot != `1.0`; `SAW_DATA_INVALID` saat nilai atribut kriteria pada kandidat negatif atau non-finit. | `"Konfigurasi kriteria/bobot atau nilai data SAW tidak valid."` | `/admin/saw/weights`, `/recommendations/saw` | `[ADA]` (`saw.service.ts`, `admin-saw.repository.ts`) |
| **`INTERNAL_SERVER_ERROR`** | `500` | Kesalahan internal tak terduga pada server atau database. | `"Terjadi kesalahan internal pada server."` | Seluruh endpoint | `[ADA]` (`error.middleware.ts`) |
