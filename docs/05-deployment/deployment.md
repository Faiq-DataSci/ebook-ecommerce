# Panduan Deployment (`Deployment Guide`)

**Status:** `[ADA]` (manifest deployment `vercel.json` Multi-Services & `render.yaml`, 4 migrasi SQL Prisma + `seed.ts`, seluruh aplikasi `backend/`, `web/admin-web/`, `web/pengunjung-web/`, & `mobile/ebook_store/`, kontrol keamanan, serta `@vercel/analytics` & `@vercel/speed-insights`) | `[RENCANA]` (penguncian formal Keputusan #10 & verifikasi runtime URL produksi live, pipeline CI/CD penuh, RLS detail & backup/PITR Supabase, serta signing APK/AAB rilis)  
**Cakupan:** Backend (`Express 5 + Prisma 7`), Web (`admin-web` & `pengunjung-web` via Vite), Mobile (`ebook_store` Flutter Android), Database & Storage Supabase, Environment, Keamanan, CI/CD, dan Checklist Rilis.  
**Referensi Utama:** [`AGENTS.md`](../../AGENTS.md), [`deployment-architecture.md`](../02-architecture/deployment-architecture.md), [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md).

---

## 1. Ringkasan Eksekutif & Status Saat Ini

Sistem Informasi E-Commerce E-Book & SPK (SAW) dirancang dengan arsitektur terpisah antara backend API, aplikasi web statis, aplikasi mobile Android, serta layanan terkelola Supabase dan Payment Gateway.

- **Hal yang sudah `[ADA]` di repository (per commit `980c584`, 13 Des 2026):**
  - **Backend (`backend/`):** Express 5 + TypeScript ESM + 30+ endpoint bisnis & admin (termasuk `POST /api/v1/admin/ebooks/upload-pdf-url`, `POST /api/v1/payments/webhook` Test Mode, `GET /api/v1/ebooks/:id/access-url`, SAW backend-only, halaman callback `GET /` & `/auth/verified`), validasi env Zod + `.superRefine` produksi (`env.ts`), Prisma 7 (`prisma.config.ts`, `prisma.ts` pool `max: 3` Vercel / `10` lokal), **4 migrasi SQL** (`backend/prisma/migrations/`) + `seed.ts`, `AuditLog`, & 21 file Vitest (191 kasus).
  - **Web (`web/admin-web/` & `web/pengunjung-web/`):** Keduanya berbasis React 19 + Vite 8 + **TypeScript 6**, `admin-web` dikonfigurasi pada subpath `/admin/`, `pengunjung-web` 13 rute + 4 env APK opsional, serta `@vercel/analytics` & `@vercel/speed-insights` terpasang (8 Des).
  - **Mobile (`mobile/ebook_store/`):** 10 modul fitur lengkap, `api_config.dart` (`--dart-define` default remote), `dio_client.dart`, `flutter_secure_storage`, `pdfrx`, dan 26 file `*_test.dart`.
  - **Manifest & Keamanan Repo:** Root [`vercel.json`](../../vercel.json) Multi-Services (3 service + rewrite `/((?!_vercel/).*)` + security headers), `web/*/vercel.json`, alternatif [`render.yaml`](../../render.yaml), `.env.example`, `.githooks/pre-commit`, dan [`scripts/security-check.mjs`](../../scripts/security-check.mjs).
  - **Placeholder CI:** [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) masih berupa placeholder minimal.
- **Hal yang masih `[RENCANA]`:**
  - Keputusan #10: Penguncian formal platform hosting backend produksi dan verifikasi runtime URL produksi live.
  - Penerapan live 2 migrasi 3 Des + perbaikan drift `payments.provider DEFAULT 'midtrans'`, konfigurasi policy RLS detail, serta backup/PITR & restore drill Supabase.
  - Graceful shutdown `SIGTERM`/`SIGINT` di `server.ts` & readiness DB di `GET /api/v1/health`.
  - Pipeline CI/CD penuh (mengganti placeholder `ci.yml`), re-run uji pasca-commit 6–13 Des, & Xendit Production Mode live.
  - Signing release (`key.properties`/keystore) & distribusi APK/AAB Android (Keputusan #8).

---

## 2. Peta Lingkungan Sistem

| Lingkungan | Tujuan | Artefak / Skrip Terkait | Status Aktual |
|---|---|---|---|
| **Development (Lokal)** | Pengembangan lokal di Windows PowerShell | `npm run dev` (`backend`), `npm run dev` (`web/*`), `flutter run` (`mobile/ebook_store`), `vercel dev` | `[ADA]` (seluruh 4 aplikasi berjalan penuh) |
| **Testing** | Pengujian unit/integrasi/E2E & keamanan statis | `npm test` (`vitest run`, 21 file/191 kasus), `npm test` (`admin-web`, 19+2), E2E `pengunjung-web` (18+15), `flutter test` (26 file), `test:cloud`, `security-check.mjs` | `[ADA]` (re-run pasca-commit 6–13 Des & E2E live perangkat `[RENCANA]`) |
| **Production** | Layanan live terhubung Supabase & Xendit Live | Root `vercel.json` Multi-Services / `render.yaml`, `dist/` Vite, APK/AAB bertanda tangan | `[ADA]` manifest / `[RENCANA]` verifikasi runtime live, Xendit Live, & APK release |

---

## 3. Topologi Deployment Target (`[RENCANA]`)

```mermaid
flowchart TB
    Users["Pelanggan atau Admin"]
    Android["Android App (ebook_store)"]
    WebApp["Browser (Admin Web & Pengunjung Web)"]
    StaticCDN["Hosting Web Statis / CDN [RENCANA]"]
    BackendHost["Hosting Backend Express 5 [RENCANA - Keputusan #10]"]
    SupabaseDB["PostgreSQL Supabase (Pooler 6543 / Direct 5432)"]
    SupabaseAuth["Supabase Auth"]
    SupabaseStorage["Supabase Storage (Bucket Privat ebooks-private)"]
    Gateway["Payment Gateway [RENCANA]"]

    Users --> Android
    Users --> WebApp
    WebApp --> StaticCDN
    Android -->|"HTTPS REST API + Bearer Token"| BackendHost
    StaticCDN -->|"HTTPS REST API + CORS"| BackendHost
    BackendHost -->|"PrismaPg (Port 6543)"| SupabaseDB
    BackendHost -->|"Verifikasi Token"| SupabaseAuth
    BackendHost -->|"Signed URL (Service Role)"| SupabaseStorage
    BackendHost <-->|"Payment API & Webhook HTTPS"| Gateway
```

---

## 4. Urutan Rilis & Ketergantungan (`AGENTS.md`)

Sesuai aturan pada [`AGENTS.md`](../../AGENTS.md), urutan pengembangan dan rilis sistem adalah:

1. **Database & Storage Supabase** (`[RENCANA]` migrasi awal & verifikasi bucket privat).
2. **Backend API (`backend/`)** (`[RENCANA]` deploy & verifikasi `GET /api/v1/health` sebelum UI dihubungkan).
3. **Admin Web & Web Pengunjung (`web/admin-web/`, `web/pengunjung-web/`)** (`[RENCANA]` build dengan `VITE_API_BASE_URL` mengarah ke backend).
4. **Mobile Android (`mobile/ebook_store/`)** (`[RENCANA]` build APK/AAB dengan `baseUrl` produksi HTTPS).

---

## 5. Daftar Dokumen Deployment (`docs/05-deployment/`)

| Dokumen | Fokus Utama | Status |
|---|---|---|
| [`render-vercel-deploy.md`](./render-vercel-deploy.md) | Panduan deploy Vercel Multi-Services (`vercel.json`) & referensi `render.yaml` | `[ADA]` manifest / `[RENCANA]` deploy live final |
| [`deployment-backend.md`](./deployment-backend.md) | Build, start, opsi hosting Keputusan #10, health check, CORS, graceful shutdown | `[ADA]` kode & manifest / `[RENCANA]` hosting live & shutdown |
| [`deployment-web.md`](./deployment-web.md) | Build Vite TypeScript `admin-web` & `pengunjung-web`, `VITE_*`, Analytics, SPA fallback | `[ADA]` kode & manifest / `[RENCANA]` domain prod live |
| [`deployment-mobile.md`](./deployment-mobile.md) | Konfigurasi `baseUrl`, 10 modul + `pdfrx`, signing Android, build APK/AAB | `[ADA]` aplikasi & config / `[RENCANA]` signing & rilis APK/AAB |
| [`deployment-database.md`](./deployment-database.md) | Pooler 6543 vs Direct 5432, Prisma 7 (`PrismaPg`), 4 migrasi, bucket privat, backup | `[ADA]` 4 migrasi & storage / `[RENCANA]` live apply, RLS, & backup |
| [`deployment-environment.md`](./deployment-environment.md) | Matriks variabel lingkungan Backend, Web, Mobile sesuai `env.ts` & `.env.example` | `[ADA]` skema `.superRefine` & template / `[RENCANA]` nilai prod |
| [`deployment-security.md`](./deployment-security.md) | Manajemen secret, TLS, CORS, `helmet`, rate limiting, webhook signature, `security-check.mjs` | `[ADA]` kontrol aplikasi / `[RENCANA]` TLS prod & audit live |
| [`deployment-ci-cd.md`](./deployment-ci-cd.md) | Audit placeholder `.github/workflows/ci.yml` & desain pipeline CI/CD bertahap | `[ADA]` placeholder / `[RENCANA]` pipeline |
| [`deployment-checklist.md`](./deployment-checklist.md) | Checklist Pra-Deployment, Saat Deployment, Pasca-Deployment, & Rollback | `[ADA]` sebagian prasyarat / `[RENCANA]` eksekusi rilis prod |
| [`deployment-traceability.md`](./deployment-traceability.md) | Keterlacakan kebutuhan, keputusan terbuka, & artefak repo | `[ADA]` audit / `[RENCANA]` target live |
| [`deployment-gap-register.md`](./deployment-gap-register.md) | Register kesenjangan kondisi aktual vs kesiapan produksi | `[ADA]` register audit |
