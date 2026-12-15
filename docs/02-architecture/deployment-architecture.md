# Arsitektur Deployment (`Deployment Architecture`)

**Status:** `[ADA]` (manifest & artefak deployment siap pakai di repository: root [`vercel.json`](../../vercel.json) Multi-Services, `web/admin-web/vercel.json`, `web/pengunjung-web/vercel.json`, [`render.yaml`](../../render.yaml), `backend/scripts/write-dist-pkg.mjs`, & panduan [`render-vercel-deploy.md`](../05-deployment/render-vercel-deploy.md)) | `[RENCANA]` (verifikasi operasional runtime URL live produksi, CI/CD GitHub Actions penuh, release signing keystore Android, & penguncian final Keputusan #10)

---

## 1. Lingkungan Sistem

| Lingkungan | Tujuan | Status Aktual |
|---|---|---|
| **Development (Lokal)** | Pengembangan lokal di Windows PowerShell (`npm run dev`, Vite dev server, `flutter run`, `vercel dev`). | `[ADA]` seluruh skrip lokal & koneksi cloud dev (Supabase + Xendit Test Mode terverifikasi via `test:cloud` 4/4, 27 Nov 2026). |
| **Testing** | Eksekusi otomatis Vitest (`backend`), `npm test` (`admin-web`), `typecheck`/`lint`/`build`/E2E (`pengunjung-web`), `flutter analyze`/`test`, & `security-check.mjs`. | `[ADA]` 21 file / 191 kasus Vitest (185 lulus 5 Des + 6 baru 6–7 Des), `admin-web` 19 tes (+2 subtes `upload-pdf-url` 7 Des), 18+15 E2E `pengunjung-web` (2 Des), 26 file tes Flutter (24 file/136 lulus 5–6 Des); re-run pasca-commit 6–13 Des `[RENCANA]`. |
| **Production** | Rilis operasional terhubung ke Supabase & Payment Gateway live. | `[ADA]` manifest Vercel Multi-Services (`vercel.json`) & Render Blueprint (`render.yaml`) / `[RENCANA]` verifikasi runtime URL publik & aktivasi mode produksi Xendit. |

---

## 2. Komponen Infrastruktur (`[ADA]` Konfigurasi / `[RENCANA]` Operasional Live)

- **Backend Hosting (`[ADA]` manifest):**
  - **Opsi 1 — Vercel Multi-Services (`vercel.json`):** service `bukukita-backend` memakai `framework: "express"`, `entrypoint: "src/app.ts"` (native ESM `@vercel/backends`), `buildCommand: "npm run build:vercel"`, `export default app`, `trust proxy = 1`, auto-CORS `VERCEL_URL` & `VERCEL_PROJECT_PRODUCTION_URL`, serta `prisma.ts` pool `max: process.env.VERCEL ? 3 : 10`.
  - **Opsi 2 — Render Blueprint (`render.yaml`):** alternatif PaaS Node.js (`region: singapore`, `buildCommand: npm ci --include=dev && npm run build`, `startCommand: npm start`, `healthCheckPath: /api/v1/health`, `src/server.ts` listen `0.0.0.0` saat `!process.env.VERCEL`).
- **Database & Storage Supabase (`[ADA]`):** PostgreSQL Supabase (port `6543` pooler untuk runtime, port `5432` direct untuk migrasi Prisma) serta 2 bucket Supabase Storage: **`ebooks-private`** (privat, PDF maks 25 MB) dan **`ebook-covers`** (publik, sampul maks 5 MB).
- **Admin Web & Web Pengunjung Hosting (`[ADA]` manifest):** Berjalan dalam 1 domain bersama di root `vercel.json` — `admin-web` pada subpath **`/admin`** (`vite.config.ts` `base: '/admin/'`, `outDir: 'dist/admin'`, SPA rewrite `/admin/(.*)` -> `/admin/index.html`, auto same-origin `/api/v1`), dan `pengunjung-web` pada root **`/`** (`outputDirectory: 'dist'`, pengecualian rewrite **`/((?!_vercel/).*)`** untuk telemetri `@vercel/analytics ^2.0.1` & `@vercel/speed-insights ^2.1.1`, timeout API adaptif remote `25s`/`30s`), lengkap dengan security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`). Dilarang menaruh secret di `VITE_*`.
- **Aplikasi Flutter Android (`[ADA]` remote config & kanal distribusi / `[RENCANA]` signing release):** Default terhubung remote REST API & Supabase Auth (`api_config.dart`, `--dart-define=API_BASE_URL=...`); distribusi APK tersedia langsung di `pengunjung-web` melalui `AppDownloadSection.tsx` (QR SVG + tautan GitHub Release, configurable via `VITE_ANDROID_APK_*`).
- **Pengelolaan Environment & Secret (`[ADA]`):** `.env` diabaikan Git (`.gitignore` + `.githooks/pre-commit` + `scripts/security-check.mjs`), validasi ketat produksi `.superRefine` pada `backend/src/config/env.ts`; secret produksi diisi melalui *environment variable manager* Vercel/Render.
- **Health Check, Auth Callback & Webhook (`[ADA]`):** `GET /api/v1/health`, callback verifikasi email Supabase (`GET /`, `GET /auth/verified`), serta `POST /api/v1/payments/webhook` sudah tersedia dan dirutekan pada `vercel.json`.
- **Logging, Backup, & Monitoring:** `AuditLog` (`audit-logger.ts`), `error.middleware.ts`, serta telemetri web `@vercel/analytics` & `@vercel/speed-insights` pada kedua frontend (`[ADA]`); APM/Sentry, log aggregation, backup/PITR DR drill produksi, dan uptime alerting (`[RENCANA]`).

---

## 3. Diagram Deployment (`[ADA]` Manifest Vercel Multi-Services & Render / `[RENCANA]` Live Produksi)

```mermaid
flowchart TB
    Users["Pelanggan atau Admin"]
    Android["Android App BUKU KITA (ebook_store)"]
    WebApp["Browser (Admin Web /admin & Pengunjung Web /)"]
    VercelEdge["Vercel Multi-Services — 1 Domain (vercel.json) [ADA Manifest]"]
    FrontendSpa["admin-web (/admin) & pengunjung-web (/) [ADA]"]
    BackendHost["bukukita-backend (/api/*, /auth/verified) — Vercel / Render Blueprint [ADA Manifest]"]
    Supabase["Supabase (Auth, PostgreSQL, Storage ebooks-private & ebook-covers) [ADA]"]
    Gateway["Xendit Dynamic QRIS (Test Mode [ADA] / Live [RENCANA])"]

    Users --> Android
    Users --> WebApp
    WebApp --> VercelEdge
    VercelEdge --> FrontendSpa
    VercelEdge --> BackendHost
    FrontendSpa -->|"Same-origin /api/v1"| BackendHost
    Android -->|"HTTPS REST API"| BackendHost
    BackendHost -->|"Auth, Prisma DB, Signed URL 300s"| Supabase
    BackendHost <-->|"Xendit QR API & Webhook"| Gateway
```
