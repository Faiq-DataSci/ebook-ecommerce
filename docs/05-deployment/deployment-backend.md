# Panduan Deployment Backend (`Express 5 + TypeScript + Prisma 7`)

**Status:** `[ADA]` (seluruh 30+ endpoint backend, skrip `build` & `build:vercel`, manifest [`vercel.json`](../../vercel.json) & [`render.yaml`](../../render.yaml), `rate-limit.middleware.ts`, `env.ts` `.superRefine`, dan webhook Test Mode) | `[RENCANA]` (penguncian formal Keputusan #10 & verifikasi URL live produksi, `SIGTERM`/`SIGINT` graceful shutdown di `server.ts`, readiness check DB di `/health`, serta Xendit Production Mode live)  
**Target Kode:** `backend/`  
**Referensi Utama:** [`backend/package.json`](../../backend/package.json), [`backend/src/app.ts`](../../backend/src/app.ts), [`backend/src/server.ts`](../../backend/src/server.ts), [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md).

---

## 1. Spesifikasi Build & Runtime Aktual (`[ADA]`)

Berdasarkan `backend/package.json` dan `backend/src/`:

- **Runtime & Module:** Node.js ESM (`"type": "module"`). Semua import relatif di `backend/src/**/*.ts` wajib memakai ekstensi `.js`.
- **Framework & Dependensi Inti:** `express ^5.3.0`, `@prisma/client ^7.10.0`, `@prisma/adapter-pg ^7.10.0`, `@supabase/supabase-js ^2.119.0`, `pg ^8.23.1`, `zod ^4.6.7`, `helmet ^8.3.0`, `express-rate-limit ^8.7.4`, `multer ^2.5.0`, `cors ^2.8.6`, `dotenv ^18.0.10`.
- **Skrip NPM (`backend/package.json`):**
  - `npm run dev`: `tsx watch src/server.ts` (development lokal).
  - `npm run typecheck`: `tsc --noEmit`.
  - `npm run build`: `npm run prisma:generate && tsc && node scripts/write-dist-pkg.mjs` (target PaaS / Node.js).
  - `npm run build:vercel`: `npm run prisma:generate && tsc --noEmit` (target Vercel Multi-Services native `src/app.ts`).
  - `npm run start`: `node dist/server.js`.
  - `npm run test`: `vitest run` (21 file / 191 kasus uji).
  - `npm run prisma:validate`, `prisma:generate`, `prisma:migrate:deploy`, `prisma:seed`, `test:cloud` (`tsx scripts/verify-cloud-live.ts`).
- **Entry Point (`backend/src/server.ts` & `src/app.ts`):** Memanggil `app.listen(env.PORT, '0.0.0.0')` hanya saat `!process.env.VERCEL` (default `PORT=3000`); di Vercel Multi-Services mengekspor `app` langsung dari `src/app.ts`.
- **Endpoint yang Sudah Tersedia (`backend/src/app.ts`):**
  - Non-API: `GET /` dan `GET /auth/verified` (halaman verifikasi email Supabase Auth dengan CSP nonce & auto-sync).
  - Publik & Pelanggan: `GET /api/v1/health`, `/auth/public-config`, `/auth/sync`, `/users/me`, `/categories`, `/ebooks*`, `/ebooks/:id/reviews*`, `/ebooks/:id/access-url`, `/recommendations/saw`, `/orders*` + `/orders/:id/cancel`, `/transactions/my`, `/payments/webhook`, `/payments/demo-qris/*`.
  - Admin (`/api/v1/admin/*`, `authenticate` + `authorize('ADMIN')`): `ping`, `dashboard`, `saw/weights`, `ebooks*` (termasuk `upload-cover`, `upload-pdf`, **`upload-pdf-url`** 7 Des untuk melewati limit payload 4,5 MB Vercel Functions), `categories*`, `authors*`, `customers*`, `orders*`, `payments`, `transactions`, `reports/sales`, `accesses/:id`, `simulate-payment`.

---

## 2. Perbandingan Opsi Hosting Produksi (`[ADA]` Manifest Kedua Opsi / `[RENCANA]` Penguncian Final — Keputusan #10)

Sesuai [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md), manifest konfigurasi untuk kedua opsi sudah tersedia di repo (`render.yaml` & root `vercel.json`), sementara penguncian final & verifikasi URL produksi live masih `[RENCANA]`:

| Kriteria | Opsi A: PaaS Node.js *Long-Running* ([`render.yaml`](../../render.yaml) — Render / Railway / VPS) | Opsi B: Serverless Multi-Services ([`vercel.json`](../../vercel.json) — Vercel Express Native) |
|---|---|---|
| **Kesesuaian Kode Saat Ini** | `[ADA]` Langsung kompatibel dengan `app.listen(env.PORT, '0.0.0.0')` di `server.ts` + `npm run build` | `[ADA]` Kompatibel native via `entrypoint: "src/app.ts"` + `npm run build:vercel` (tidak perlu wrapper `api/index.ts`) |
| **Koneksi Database Prisma (`PrismaPg`)** | `[ADA]` `pg.Pool` memakai `max: 10` di luar Vercel via `DATABASE_URL` | `[ADA]` `prisma.ts` otomatis menyetel `pg.Pool` `max: 3` saat `process.env.VERCEL` dengan Supabase Pooler port `6543` |
| **Batas Upload & Cold Start** | Tidak ada batas 4,5 MB Vercel Functions; free tier Render bisa *spin-down* | Diatasi oleh `POST /api/v1/admin/ebooks/upload-pdf-url` (unggah langsung ke Supabase Storage, 7 Des 2026); perlu pemantauan cold start webhook |
| **Operasional & Biaya** | Blueprint `render.yaml` (`region: singapore`, `healthCheckPath: /api/v1/health`); butuh `SIGTERM`/`SIGINT` (`[RENCANA]`) | Satu domain HTTPS bersama (`/api/*`, `/admin/*`, `/`) + auto-CORS `VERCEL_URL` / `VERCEL_PROJECT_PRODUCTION_URL` |

> **Catatan:** Lihat panduan langkah deploy rinci pada [`render-vercel-deploy.md`](./render-vercel-deploy.md). Penguncian final opsi produksi & verifikasi runtime URL live mengikuti persetujuan Keputusan #10.

---

## 3. Kebutuhan Kesiapan Produksi (`[ADA]` vs `[RENCANA]`)

1. **Graceful Shutdown (`backend/src/server.ts`) — `[RENCANA]`:**
   - `backend/src/config/prisma.ts` sudah menyediakan fungsi `disconnectDatabase()` (`[ADA]`), namun `server.ts` belum menangkap sinyal `SIGTERM` dan `SIGINT` untuk menutup HTTP server dan memanggil `disconnectDatabase()` sebelum proses berhenti (`[RENCANA]`).
2. **Mounting Rate Limiter (`backend/src/app.ts`) — `[ADA]`:**
   - `apiRateLimiter` (`/api/v1`, 120 req/15m prod) dan `sensitiveEndpointLimiter` (`/admin`, `/auth`, `/payments`, 30 req/15m prod) sudah terpasang di `app.ts:101-109` (`[ADA]`; tuning trafik produksi & tes eksplisit 429 `[RENCANA]`).
3. **Readiness Check Database pada Health Endpoint — `[RENCANA]`:**
   - `backend/src/config/prisma.ts` saat ini **hanya mengekspor `prisma` dan `disconnectDatabase()`** (belum ada fungsi `checkDatabaseConnection()`), dan `GET /api/v1/health` masih mengembalikan status proses Express statis tanpa pengecekan konektivitas DB (`[RENCANA]`).
4. **Konfigurasi `CORS_ORIGINS` Produksi — `[ADA]` mekanisme / `[RENCANA]` domain final:**
   - Default di `env.ts` adalah `http://localhost:5173,http://localhost:5174`, dan `app.ts` otomatis menambahkan `VERCEL_URL` / `VERCEL_PROJECT_PRODUCTION_URL` (`[ADA]`). Di produksi wajib dikonfirmasi domain HTTPS resmi `admin-web` dan `pengunjung-web` (`[RENCANA]`).
5. **Endpoint Webhook Payment Gateway (`POST /api/v1/payments/webhook`) — `[ADA]` Test Mode / `[RENCANA]` Live:**
   - Implementasi verifikasi `x-callback-token`/HMAC-SHA512 `timingSafeEqual`, cek nominal, idempotensi, dan `prisma.$transaction` sudah `[ADA]` pada Test Mode; pendaftaran URL HTTPS publik & aktivasi Xendit Production Mode live tetap `[RENCANA]`.

---

## 4. Alur Build & Start Produksi Target (`[RENCANA]`)

Urutan perintah standar untuk target PaaS Node.js `[RENCANA]`:

1. Pasang dependensi bersih: `npm ci`
2. Generate Prisma Client: `npx prisma generate`
3. Jalankan migrasi produksi (menggunakan `DIRECT_URL` port `5432`): `npx prisma migrate deploy`
4. Validasi tipe & kompilasi TypeScript: `npm run typecheck && npm run build`
5. Jalankan server hasil kompilasi: `npm run start` (`node dist/server.js`)
6. Verifikasi kesiapan: `GET https://<domain-backend>/api/v1/health` mengembalikan HTTP `200`.
