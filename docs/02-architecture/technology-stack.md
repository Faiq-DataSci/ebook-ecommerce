# Technology Stack

**Status:** `[ADA]` (stack terkunci di `AGENTS.md`, seluruh paket & fitur runtime pada `backend/`, `web/admin-web/`, `web/pengunjung-web/`, & `mobile/ebook_store/`, `@vercel/analytics`/`@vercel/speed-insights`, 4 migrasi SQL, Xendit Dynamic QRIS Test Mode, bukti SAW Excel/Python 11 Des, serta manifest deploy `vercel.json` & `render.yaml`) | `[RENCANA]` (ESLint `backend/`, aktivasi Xendit produksi live, & re-run tes pasca-commit 6–13 Des)

---

## 1. Daftar Teknologi Terkunci & Status Aktual

| Area | Teknologi | Fungsi | Status | Bukti atau Dokumen Referensi |
|---|---|---|---|---|
| **Runtime Backend** | **Node.js** | Lingkungan eksekusi server JavaScript/TypeScript ESM | `[ADA]` | `backend/package.json` (`"type": "module"`) |
| **Framework & Keamanan API** | **Express** (`^5.3.0`), `helmet` (`^8.3.0`), `cors` (`^2.8.6`), `express-rate-limit` (`^8.7.4`), `multer` (`^2.5.0`) | Routing REST API, hardening HTTP, rate limiting, dan upload multipart PDF/sampul | `[ADA]` | `backend/package.json`, `backend/src/app.ts`, `middlewares/` |
| **Bahasa Backend** | **TypeScript** (`^7.0.2`) | Pengetikan statis & kompilasi `dist/` (`build` & `build:vercel`) | `[ADA]` | `backend/tsconfig.json`, `npm run typecheck` PASS |
| **Validasi Input** | **Zod** (`^4.6.7`) | Validasi environment (`env.ts`) dan payload API (`body`, `query`, `params`) | `[ADA]` | `backend/src/config/env.ts`, `backend/src/middlewares/validate.middleware.ts` |
| **ORM & Migrasi** | **Prisma 7** (`^7.10.x` + `@prisma/adapter-pg` + `pg ^8.23.1`) | Pemodelan 12 model, 4 enum, 4 migrasi SQL, & akses database *type-safe* | `[ADA]` | `backend/prisma.config.ts`, `prisma/schema.prisma`, `prisma/migrations/` |
| **Database** | **PostgreSQL Supabase** | Penyimpanan relasional transaksional (pool adaptif `max:3` di Vercel) | `[ADA]` | `backend/src/config/prisma.ts`, `test:cloud` PASS (27 Nov 2026) |
| **Autentikasi** | **Supabase Auth** (`@supabase/supabase-js ^2.119.0`) | Registrasi, login, verifikasi email (`GET /`, `/auth/verified`), & verifikasi JWT di backend | `[ADA]` | `keputusan-terbuka.md` (#2), `auth.middleware.ts`, `auth-verification-page.ts` |
| **Object Storage** | **Supabase Storage** (`ebooks-private` & `ebook-covers`) | Penyimpanan PDF privat (25 MB, `%PDF-`, signed URL TTL 300s) & sampul publik (5 MB) | `[ADA]` | `backend/src/integrations/storage/supabase-storage.ts` |
| **Frontend Admin Web** | **React** (`^19.3.1`), **TypeScript** (`^6.0.3`), **Vite** (`^8.3.6`), `@supabase/supabase-js` (`^2.119.2`), **`@vercel/analytics` (`^2.0.1`)**, **`@vercel/speed-insights` (`^2.1.1`)** | Konsol `BUKU KITA Admin Console` (Neo-Brutalism, CSS tokens kustom, subpath `/admin/`, telemetri Vercel) | `[ADA]` | `web/admin-web/package.json`, `web/admin-web/vite.config.ts` |
| **Frontend Pengunjung Web** | **React** (`^19.3.1`), **TypeScript** (`^6.0.3`), **Vite** (`^8.3.6`), `react-router-dom` (`^7.18.5`), `lucide-react` (`^1.73.0`), `motion` (`^14.14.0`), **`gsap` (`^3.15.1`)**, **`pdfjs-dist` (`^6.5.438`)**, **`qrcode` (`^1.5.4`)**, **`jsqr` (`^1.4.0`)**, **`@vercel/analytics` (`^2.0.1`)**, **`@vercel/speed-insights` (`^2.1.1`)** | Etalase `BUKU KITA` 13 rute, PDF canvas, QRIS scanner, `AppDownloadSection`, transisi GSAP, & telemetri Vercel | `[ADA]` | `web/pengunjung-web/package.json`, `web/pengunjung-web/src/` |
| **Mobile Framework & Paket** | **Flutter** (Dart `^3.12.0`, target Android), `flutter_riverpod` (`^2.6.1`), `dio` (`^5.8.0+1`), **`flutter_secure_storage` (`^9.2.4`)**, **`pdfrx` (`^2.4.8`)**, **`device_preview` (`^1.3.1`)** | Aplikasi `BUKU KITA` 10 modul fitur, default remote API, *in-app PDF reader*, & QRIS encoder Dart | `[ADA]` | `mobile/ebook_store/pubspec.yaml`, `mobile/ebook_store/lib/` |
| **Pembayaran** | **Xendit Dynamic QRIS** (native `fetch` API + webhook) | Pemrosesan transaksi QRIS dinamis, webhook `x-callback-token`/HMAC-SHA512, & demo QRIS | `[ADA]` Test Mode / `[RENCANA]` produksi live | `backend/src/integrations/payment/xendit.client.ts`, `webhook-contract.md` |
| **Deployment** | **Vercel Multi-Services** & **Render Blueprint** | Orkestrasi 1 domain (`vercel.json` + pengecualian `/_vercel/` + `web/*/vercel.json`) & alternatif PaaS (`render.yaml`) | `[ADA]` manifest / `[RENCANA]` live | `vercel.json`, `render.yaml`, `docs/05-deployment/render-vercel-deploy.md` |
| **Pengujian & Verifikasi SAW** | **Vitest** (`^5.1.0`), **Supertest**, Node test scripts, CDP E2E, **Flutter Test**, **Python/Jupyter** (`pandas`, `numpy`, `matplotlib`, `seaborn`, `openpyxl`) & **Excel** | Pengujian unit/integrasi/E2E lintas aplikasi & pembuktian silang SAW DB live 11 Des (11/11 PASS) | `[ADA]` (21 file / 191 kasus backend: 185 lulus 5 Des + 6 baru 6–7 Des; `admin-web` 19+2 subtes; 18+15 E2E `pengunjung-web`; 26 file mobile: 24 file/136 lulus 5–6 Des) | `backend/vitest.config.ts`, `test-results.md`, `datasets/saw/dataset_saw.xlsx`, `notebooks/saw/index.ipynb` |
| **Diagram & Desain Visual** | **Mermaid**, **Draw.io** (`.drawio`), **FigCraft** (`.figcraft`) | Diagram teknis/akademik (5 file / 44 hal `.drawio` sinkron 10 Des) & desain UI lintas platform (**63 hal FigCraft**: admin 21, pengunjung 22, mobile 20) + `assets/logo/*` | `[ADA]` | `docs/01-design/`, `docs/diagram/`, `design/`, `assets/logo/` |

---

## 2. Stack yang Dilarang Diganti Tanpa Persetujuan
Sesuai [`AGENTS.md`](../../AGENTS.md), seluruh komponen stack inti berikut **terkunci**: Flutter + Riverpod + Dio (Android), React + TypeScript + Vite (Admin Web Neo-Brutalism), Node.js + Express + TypeScript + Zod + Prisma 7 (ESM), PostgreSQL Supabase, Supabase Storage bucket privat, serta `SPK SAW` hanya di backend.

---

## 3. Ketergantungan Eksternal, Kesenjangan `[RENCANA]`, & Catatan ESM / Prisma 7
- **Ketergantungan Eksternal:** Ketersediaan layanan **Supabase** (Auth, PostgreSQL, Storage) dan **Payment Gateway** (Xendit Dynamic QRIS — diintegrasikan langsung via native `fetch` di `xendit.client.ts` tanpa SDK pihak ketiga).
- **Kesenjangan `[RENCANA]`:** Belum ada konfigurasi ESLint di `backend/`, belum ada `@vitest/coverage-v8` maupun `backend/tests/fixtures/`, serta workflow `.github/workflows/ci.yml` masih berupa placeholder.
- **Kompatibilitas ESM & Prisma 7:**
  - `backend/package.json` menggunakan `"type": "module"`; seluruh import relatif di file `.ts` **wajib** memakai ekstensi `.js` (`AGENTS.md`).
  - Prisma 7 memakai `prisma.config.ts` dan `@prisma/adapter-pg` dengan `pg` (*driver adapter*) alih-alih URL koneksi langsung di `schema.prisma`.
