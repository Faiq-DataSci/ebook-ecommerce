# Hardening API (`API Hardening`)

**Status:** `[ADA]` (`helmet()` dengan `frameguard: deny` / `no-referrer` / `hsts` prod, CORS whitelist + auto Vercel origins, `validate.middleware.ts` + skema Zod seluruh modul, `sanitizeRequestBody`, `noStoreCacheHeaders`, `errorHandler`, batas JSON `1mb`, `apiRateLimiter` & `sensitiveEndpointLimiter` terpasang di `app.ts`, validasi magic bytes upload cover/PDF, CSP nonce `/auth/verified`, & `security-hardening.test.ts`) | `[RENCANA]` (domain HTTPS produksi final, tuning trafik produksi, & audit penetrasi runtime live)  
**Referensi Utama:** [`backend/src/app.ts`](../../backend/src/app.ts), [`backend/src/middlewares/validate.middleware.ts`](../../backend/src/middlewares/validate.middleware.ts), [`backend/src/middlewares/error.middleware.ts`](../../backend/src/middlewares/error.middleware.ts), [`backend/src/middlewares/rate-limit.middleware.ts`](../../backend/src/middlewares/rate-limit.middleware.ts).

---

## 1. Validasi Input (Zod)

- Middleware `validate(schemas)` (`[ADA]` di `backend/src/middlewares/validate.middleware.ts`) memvalidasi `req.body`, `req.query`, dan `req.params` sebelum menyentuh logika bisnis.
- Jika gagal validasi, `ZodError` diteruskan ke `errorHandler` dan dikembalikan sebagai HTTP `400 VALIDATION_ERROR`.
- Skema Zod spesifik per modul bisnis (UUID, email, rentang angka, batas panjang string, validasi bobot SAW, metadata `upload-pdf-url`) serta middleware `sanitizeRequestBody` (menghapus kunci `__proto__`, `constructor`, `prototype`) telah aktif di seluruh modul (`[ADA]`).

---

## 2. Helmet & Header Keamanan HTTP

- `app.disable('x-powered-by')`, `app.set('trust proxy', 1)`, dan `helmet({ frameguard: { action: 'deny' }, referrerPolicy: { policy: 'no-referrer' }, hsts: env.NODE_ENV === 'production' ? { maxAge: 31536000, includeSubDomains: true } : false })` aktif secara global di `backend/src/app.ts` (`[ADA]`).
- `noStoreCacheHeaders` (`Cache-Control: no-store, no-cache, must-revalidate, private`) dipasang pada rute `/admin`, `/auth`, `/users`, `/categories`, `/ebooks`, `/orders`, dan `/payments` (`[ADA]`).
- Halaman callback `GET /` & `GET /auth/verified` (`auth-verification-page.ts`) menerapkan **CSP nonce** per permintaan + `Cache-Control: no-store` (`[ADA]`), dan root `vercel.json` menambahkan header `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, dan `Referrer-Policy: strict-origin-when-cross-origin` (`[ADA]`).
- Verifikasi & hardening header CSP menyeluruh pada domain HTTPS produksi live tetap `[RENCANA]`.

---

## 3. CORS (`Cross-Origin Resource Sharing`)

- Dikonfigurasi di `app.ts` (`[ADA]`) membaca `env.CORS_ORIGINS` (dipisah koma), otomatis menggabungkan origin Vercel (`VERCEL_URL`, `VERCEL_PROJECT_PRODUCTION_URL`), serta mengizinkan localhost/LAN saat `NODE_ENV=development`.
- **Default lokal (`env.ts`):** `http://localhost:5173,http://localhost:5174` (Admin Web & Pengunjung Web).
- **Produksi (`[RENCANA]`):** Wajib diisi domain HTTPS resmi `admin-web` dan `pengunjung-web` (tanpa wildcard `*`).
- `credentials: true` diaktifkan untuk mendukung pengiriman header autentikasi secara aman.

---

## 4. Rate Limiting

- Berkas `rate-limit.middleware.ts` (`[ADA]`) menyediakan dua pembatas berbasis `express-rate-limit` (keduanya dilewati saat `NODE_ENV=test` dan mengembalikan HTTP `429 RATE_LIMITED`):
  - `apiRateLimiter`: `windowMs: 15 * 60 * 1000`, `max: 120` (produksi) / `2000` (dev), **sudah terpasang** pada seluruh `/api/v1` di `app.ts:101` (`[ADA]`).
  - `sensitiveEndpointLimiter`: `windowMs: 15 * 60 * 1000`, `max: 30` (produksi) / `300` (dev), **sudah terpasang** pada `/api/v1/admin`, `/api/v1/auth`, dan `/api/v1/payments` di `app.ts:102,104,109` (`[ADA]`).
- Tuning ambang batas trafik produksi & uji integrasi eksplisit HTTP `429` (`TC-SEC-23`) masih `[RENCANA]`.

---

## 5. Sanitasi Error (`errorHandler`)

- `errorHandler` di `error.middleware.ts` (`[ADA]` di `app.ts`) menyembunyikan *stack trace* dan detail error database pada respons HTTP `500 INTERNAL_SERVER_ERROR`.
- Format error standar:
  ```json
  {
    "success": false,
    "error": {
      "code": "INTERNAL_SERVER_ERROR",
      "message": "Terjadi kesalahan internal pada server"
    }
  }
  ```
- Pesan error ke klien dilarang membocorkan query SQL, `storagePath`, email terdaftar, maupun token.

---

## 6. Pencegahan Injection

- **SQL Injection:** Dicegah dengan Prisma ORM *parameterized queries* (`[ADA]` arsitektur Prisma).
- **XSS:** Dicegah melalui `helmet()` CSP, validasi input Zod, dan escaping output standar di React & Flutter.
- **Command Injection:** Tidak menggunakan `exec()` atau `spawn()` dengan input klien.
- **NoSQL Injection:** Tidak relevan (memakai PostgreSQL + Prisma type-safe queries).

---

## 7. Request Size Limit & HTTPS/TLS

- **Batas Payload JSON (`[ADA]`):** `app.use(express.json({ limit: '1mb', verify: ... }))` di `app.ts` sekaligus menangkap `req.rawBody` untuk verifikasi webhook.
- **Upload Sampul & PDF (`[ADA]`):** Khusus `ADMIN` — sampul via `POST /api/v1/admin/ebooks/upload-cover` (maks 5 MB, validasi magic bytes JPEG/PNG/WebP), PDF via `POST /api/v1/admin/ebooks/upload-pdf` (maks 25 MB, validasi magic bytes `%PDF-`), dan `POST /api/v1/admin/ebooks/upload-pdf-url` (validasi metadata JSON maks 25 MB & `application/pdf`, menerbitkan signed upload URL langsung ke bucket privat Supabase Storage).
- **HTTPS / TLS (`[RENCANA]`):** Wajib aktif di lingkungan produksi live untuk seluruh API, static web, dan webhook callback Payment Gateway.

---

## 8. Matriks Kontrol Hardening API

| Kontrol | Mekanisme | Status Bukti | Status |
|---|---|---|---|
| **HTTP Security Headers** | `helmet()` (`frameguard: deny`, `no-referrer`, `hsts` prod), `noStoreCacheHeaders`, CSP nonce `/auth/verified`, header `vercel.json` | Ada di `app.ts`, `auth-verification-page.ts`, `vercel.json` | `[ADA]` (verifikasi domain prod `[RENCANA]`) |
| **CORS Whitelist** | `cors({ origin, credentials: true })` + auto Vercel origins | Ada di `app.ts` & `env.ts` | `[ADA]` mekanisme / `[RENCANA]` prod origin final |
| **Input Validation & Sanitization** | `validate.middleware.ts` (Zod seluruh modul) + `sanitizeRequestBody` | Ada di `backend/src/middlewares/` & `modules/*/*.schema.ts` | `[ADA]` |
| **Rate Limiting** | `apiRateLimiter` (`/api/v1`) & `sensitiveEndpointLimiter` (`/admin`, `/auth`, `/payments`) | Terpasang di `app.ts:101-109` & `rate-limit.middleware.ts` | `[ADA]` (tuning prod & uji 429 `[RENCANA]`) |
| **Error Sanitization** | `errorHandler` | Ada di `error.middleware.ts` | `[ADA]` |
| **Body & Upload Validation** | `express.json({ limit: '1mb' })`, magic bytes cover (5 MB) & PDF (25 MB), `upload-pdf-url` | Ada di `app.ts`, `admin.routes.ts`, `supabase-storage.ts` | `[ADA]` |
| **HTTPS / TLS Produksi** | Reverse proxy / hosting TLS (Vercel / Render) | Manifest `vercel.json`/`render.yaml` `[ADA]`; verifikasi domain live belum final | `[RENCANA]` |
