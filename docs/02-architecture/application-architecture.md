# Arsitektur Aplikasi (`Application Architecture`)

**Status:** `[ADA]` (struktur monorepo serta implementasi fitur bisnis lengkap pada keempat aplikasi: `backend/`, `web/admin-web`, `web/pengunjung-web`, `mobile/ebook_store`, `@vercel/analytics`/`@vercel/speed-insights`, `POST /admin/ebooks/upload-pdf-url`, dan manifest deploy `vercel.json` & `render.yaml`) | `[RENCANA]` (pembatasan ulasan pembeli sah #6, kebijakan formal `ratingAvg = 0` #7, snapshot historis SAW #11, re-run tes pasca-commit 6–13 Des, audit penetrasi live, & verifikasi runtime URL produksi)

---

## 1. Backend (`backend/` — Node.js + Express + TypeScript + Zod + Prisma 7 ESM)

### Lapisan Arsitektur Backend
- **Router & App (`src/app.ts` & `src/server.ts` `[ADA]`):** `app.ts` (`export default app`, `trust proxy = 1`, `disable('x-powered-by')`) mendaftarkan `helmet` (`frameguard: deny`, `referrerPolicy: no-referrer`, `hsts` di production), `cors` (whitelist `CORS_ORIGINS` + auto-origin `VERCEL_URL` & `VERCEL_PROJECT_PRODUCTION_URL`), parser JSON (`1mb` dengan `req.rawBody`), halaman callback verifikasi email non-API (`GET /` & `GET /auth/verified` via `auth-verification-page.ts` dengan CSP nonce, `no-store`, XSS escaping, & auto-sync `POST /api/v1/auth/sync`), `GET /api/v1/health`, serta seluruh router modul bisnis `/api/v1/{auth,users,categories,ebooks,orders,payments,transactions,recommendations,admin}`. `server.ts` menjalankan `app.listen(env.PORT, '0.0.0.0')` hanya saat `!process.env.VERCEL` (mendukung Vercel serverless via `build:vercel` maupun PaaS Render `render.yaml`).
- **Middleware (`[ADA]` aktif di `backend/src/middlewares/`):**
  - `auth.middleware.ts`: `authenticate` (verifikasi JWT Supabase dengan SHA-256 `authCache`, kill-switch `User.isActive`, & `AuditLog`) dan `authorize` (`RBAC`).
  - `validate.middleware.ts`: validasi `body`, `query`, dan `params` dengan **Zod** (`^4.6.7`).
  - `security.middleware.ts`: `sanitizeRequestBody` (mencegah prototype pollution) & `noStoreCacheHeaders`.
  - `rate-limit.middleware.ts`: `apiRateLimiter` & `sensitiveEndpointLimiter` terpasang aktif di `app.ts`.
  - `upload.middleware.ts`: `multer` untuk `pdfFile` (maks 25 MB) & `coverFile` (maks 5 MB).
  - `not-found.middleware.ts` & `error.middleware.ts`: penangan 404 & format JSON error seragam (satu-satunya error handler aktif).
- **Controller, Service & Repository (`[ADA]`):** 10 modul di `backend/src/modules/` (`auth`, `users`, `catalog`, `reviews`, `ebook-access`, `orders`, `payments`, `transactions`, `recommendations`, `admin` termasuk 7 sub-repository termasuk `authors` & `saw`), TTL cache (`utils/ttl-cache.ts`), `utils/audit-logger.ts`, serta engine murni **SAW Service** (`services/saw.service.ts` *backend-only*).
- **Database & Prisma Client (`config/prisma.ts` `[ADA]`):** Akses *type-safe* ke PostgreSQL Supabase melalui Prisma 7 (`@prisma/adapter-pg`, `pg` pool adaptif `max: process.env.VERCEL ? 3 : 10`), **12 model & 4 enum** di `schema.prisma`, **4 migrasi SQL** ter-commit (`init`, `add_saw_criteria`, `add_ebook_reviews`, `add_authors`), dan seeder `seed.ts`/`seed-data.ts`.
- **Integrasi Eksternal (`[ADA]`):** Supabase Auth (`config/supabase.ts`), Storage (`integrations/storage/supabase-storage.ts` mengelola 2 bucket: privat `ebooks-private` PDF `%PDF-` TTL signed URL **300 detik** + *signed upload* via `POST /api/v1/admin/ebooks/upload-pdf-url` untuk bypass batas payload 4,5 MB Vercel & publik `ebook-covers` JPEG/PNG/WebP + `deleteEbookStorageAssets`), dan **Xendit Dynamic QRIS** (`integrations/payment/xendit.client.ts`).
- **Logging, Observabilitas, & Testing:** `AuditLog` (`audit-logger.ts`), `error.middleware.ts`, serta telemetri web dasar `@vercel/analytics ^2.0.1` & `@vercel/speed-insights ^2.1.1` pada `admin-web` dan `pengunjung-web` (`[ADA]`); APM/Sentry, log aggregation, & uptime alerting produksi terpusat (`[RENCANA]`). **Vitest:** **21 berkas / 191 kasus uji** (185/185 lulus 5 Des + 2 tes callback `e6e102d` 6 Des + 4 tes `upload-pdf-url` `d7b8919` 7 Des yang menunggu re-run).

```mermaid
flowchart LR
    Router["Router (app.ts) [ADA]"] --> Middleware["Middleware (Auth, Zod, RateLimit, Security, Upload) [ADA]"]
    Middleware --> Controller["Controller (10 Modul) [ADA]"]
    Controller --> Service["Service + TTL Cache [ADA]"]
    Service --> Repository["Repository [ADA]"]
    Repository --> Prisma["Prisma 7 Client (12 Model, 4 Migrasi) [ADA]"]
    Prisma --> Database[("PostgreSQL Supabase")]

    Service --> AuthService["Supabase Auth + Callback [ADA]"]
    Service --> StorageService["Supabase Storage (ebooks-private & ebook-covers) [ADA]"]
    Service --> PaymentService["Xendit Dynamic QRIS + Webhook [ADA]"]
    Service --> SawService["SAW Service + saw_criteria [ADA]"]
```

---

## 2. Admin Web (`web/admin-web/`)

- **Stack (`[ADA]` di `package.json`):** React `^19.3.1`, TypeScript `^6.0.3`, Vite `^8.3.6`, `@supabase/supabase-js ^2.119.2`, **`@vercel/analytics ^2.0.1`**, **`@vercel/speed-insights ^2.1.1`**, ESLint (`lint`, `tsc --noEmit`, `build`, & `npm test` 19/19 PASS per 5–6 Des + 2 subtes baru `upload-pdf-url` 7 Des menunggu re-run). Gaya desain: **Neo-Brutalism** (3 zona intensitas, CSS tokens kustom tanpa Tailwind), brand **`BUKU KITA Admin Console`**.
- **Routing & Deployment (`[ADA]`):** Berjalan pada subpath **`/admin/`** (`vite.config.ts` `base: '/admin/'`, `outDir: 'dist/admin'`, `web/admin-web/vercel.json`, auto same-origin `/api/v1` pada domain non-localhost).
- **Modul Terimplementasi (`[ADA]`):** Halaman Login Supabase Auth + RBAC backend (kotak `login-simulation-hint` / tombol 1-klik dihapus pada `LoginForm.tsx` commit `32bf68e`), Dashboard KPI, Manajemen Katalog E-Book (live preview, upload cover & unggah PDF via signed upload URL `POST /admin/ebooks/upload-pdf-url`), Kategori, Penulis/Penerbit (`/admin/authors`), Pelanggan, Transaksi/Verifikasi + simulator pembayaran, Keuangan, Analitik, SPK SAW (kriteria, bobot, matriks), dan Pengaturan; fallback pratinjau `"DATA SIMULASI"` di layanan operasional & `auth.service.ts` masih tersedia saat backend offline.

---

## 3. Portal Web Pengunjung (`web/pengunjung-web/`)

- **Stack (`[ADA]` di `package.json`):** React `^19.3.1`, **TypeScript `^6.0.3`**, Vite `^8.3.6`, `react-router-dom ^7.18.5`, `lucide-react ^1.73.0`, `motion ^14.14.0`, **`gsap ^3.15.1`**, **`pdfjs-dist ^6.5.438`**, **`qrcode ^1.5.4`**, **`jsqr ^1.4.0`**, **`@vercel/analytics ^2.0.1`**, **`@vercel/speed-insights ^2.1.1`**, & `vercel.json`. Dipertahankan sebagai portal web pelanggan **`BUKU KITA`** sesuai Keputusan #1 (`[ADA]`).
- **Fitur Terimplementasi (`[ADA]`):** **13 rute** penuh (Beranda, Katalog dengan perbaikan pagination 13 Des, Rekomendasi SPK SAW, Detail E-Book + Ulasan/Rating, Keranjang `/cart`, Checkout Xendit QRIS `/checkout`, `/demo-qris-scanner`, Login & Register dengan perbaikan layout 7 Des, Pustaka Saya `/library` + pembaca PDF canvas `pdfjs-dist`, Akun, Riwayat Pesanan, Detail Transaksi), `MobileBottomNav`, seksi unduh APK Android + QR SVG (`AppDownloadSection.tsx`), sistem animasi intro & transisi halaman (`src/components/transition/` berbasis `gsap`, menghormati `prefers-reduced-motion`), serta timeout API adaptif remote (`25s`/`30s`).

---

## 4. Mobile Flutter (`mobile/ebook_store/`)

- **Stack (`[ADA]` di `pubspec.yaml`):** Flutter (Dart `^3.12.0`), `flutter_riverpod ^2.6.1`, `dio ^5.8.0+1`, `flutter_secure_storage ^9.2.4`, **`pdfrx ^2.4.8`**, dan **`device_preview ^1.3.1`**. Brand **`BUKU KITA`** diterapkan lintas manifest/platform.
- **Target Platform:** **Android** sebagai target utama fase awal (iOS/Desktop *out-of-scope* fase awal).
- **Fitur Terimplementasi (`[ADA]`):** **10 modul fitur** berarsitektur 3 lapis (`splash`, `auth` + guest guard + `RegisterVerificationDialog` + session expiry auto-refresh di `dio_client.dart`, `home`, `catalog`, `recommendations`, `reviews`, `cart`, `checkout` + encoder matriks QRIS murni Dart & `DemoQrisPaySheet`, `library` + *in-app PDF reader* `pdfrx` & persistensi progres baca lokal `reader_local_datasource.dart`, `profile_transactions`). Seluruh datasource default terhubung ke backend REST API & Supabase Auth (`api_config.dart`).
- **Status Pengujian:** Kini **26 file `*_test.dart`** (+ `test/helpers/test_fakes.dart`; verifikasi terakhir 5–6 Des: `flutter analyze` 0 isu & 24 file / 136/136 tes lulus sebelum +2 file `a71bdbc` ditambahkan; re-run 26 file & E2E live perangkat `[RENCANA]`).
