# Matriks Keterlacakan Deployment (`Deployment Traceability`)

**Status:** `[ADA]` (pemetaan audit aktual) | `[RENCANA]` (keterlacakan target produksi)  
**Tujuan:** Memastikan setiap kebutuhan arsitektur deployment, aturan keamanan, dan keputusan terbuka terhubung langsung ke dokumen `docs/05-deployment/` dan artefak kode di repository.

---

## 1. Matriks Keterlacakan Kebutuhan & Artefak

| ID / Sumber | Topik / Kebutuhan | Artefak Repo Aktual (`[ADA]` / `[RENCANA]`) | Dokumen Deployment Terkait | Status |
|---|---|---|---|---|
| **DEP-01** | Peta 3 lingkungan, arsitektur & panduan Vercel Multi-Services / Render | [`deployment-architecture.md`](../02-architecture/deployment-architecture.md), [`vercel.json`](../../vercel.json), [`render.yaml`](../../render.yaml) | [`deployment.md`](./deployment.md), [`render-vercel-deploy.md`](./render-vercel-deploy.md) | `[ADA]` manifest / `[RENCANA]` runtime live |
| **DEP-02** | Build, runtime ESM, health check, `upload-pdf-url`, & hosting backend (Keputusan #10) | `backend/package.json`, `backend/src/app.ts`, `backend/src/server.ts`, `vercel.json`, `render.yaml` (`[ADA]`) | [`deployment-backend.md`](./deployment-backend.md), [`render-vercel-deploy.md`](./render-vercel-deploy.md) | `[ADA]` kode & manifest / `[RENCANA]` live & shutdown |
| **DEP-03** | Build statis Vite TypeScript `admin-web` (`/admin/`) & `pengunjung-web` (`/((?!_vercel/).*)`), `VITE_*`, Analytics | `web/admin-web/package.json`, `web/pengunjung-web/package.json`, `vercel.json` (`[ADA]`) | [`deployment-web.md`](./deployment-web.md) | `[ADA]` kode & manifest / `[RENCANA]` domain prod live |
| **DEP-04** | Build Android Flutter, 10 modul + `pdfrx`, `baseUrl` `--dart-define`, signing | `mobile/AGENTS.md`, `mobile/ebook_store/pubspec.yaml`, `api_config.dart` (`[ADA]`) | [`deployment-mobile.md`](./deployment-mobile.md) | `[ADA]` aplikasi / `[RENCANA]` signing & rilis APK/AAB |
| **DEP-05** | Supabase PostgreSQL (`6543`/`5432`), Prisma 7, 4 migrasi SQL, `seed.ts`, bucket privat | `backend/prisma.config.ts`, `backend/prisma/migrations/`, `prisma.ts`, `supabase-storage.ts` (`[ADA]`) | [`deployment-database.md`](./deployment-database.md) | `[ADA]` 4 migrasi & storage / `[RENCANA]` live apply, RLS, & backup |
| **DEP-06** | Skema env Zod `.superRefine` prod, template `.env.example`, & `--dart-define` | `backend/src/config/env.ts`, `backend/.env.example`, `web/*/.env.example`, `api_config.dart` (`[ADA]`) | [`deployment-environment.md`](./deployment-environment.md) | `[ADA]` skema & template / `[RENCANA]` nilai prod |
| **DEP-07** | Hardening (`helmet`, CORS, rate limit, webhook signature, signed URL, `AuditLog`, `security-check.mjs`) | `backend/src/app.ts`, `rate-limit.middleware.ts`, `scripts/security-check.mjs`, `.githooks/pre-commit` (`[ADA]`) | [`deployment-security.md`](./deployment-security.md) | `[ADA]` kontrol aplikasi / `[RENCANA]` TLS prod & audit live |
| **DEP-08** | Pipeline CI/CD otomatis lintas modul | `.github/workflows/ci.yml` (`[ADA]` placeholder) | [`deployment-ci-cd.md`](./deployment-ci-cd.md) | `[ADA]` placeholder / `[RENCANA]` penuh |
| **DEP-09** | Urutan rilis `Backend -> Admin Web -> Mobile`, smoke test, & rollback | `AGENTS.md`, `backend/scripts/verify-cloud-live.ts` (`[ADA]`) | [`deployment-checklist.md`](./deployment-checklist.md) | `[ADA]` skrip verifikasi / `[RENCANA]` eksekusi rilis prod |
| **DEP-10** | Pencatatan seluruh kesenjangan deployment aktual vs target | Seluruh audit `backend/`, `web/`, `mobile/`, `.github/` | [`deployment-gap-register.md`](./deployment-gap-register.md) | `[ADA]` register audit |

---

## 2. Keterlacakan Keputusan Terbuka Terkait Deployment

| No. Keputusan (`keputusan-terbuka.md`) | Topik | Dampak pada Deployment | Dokumen yang Mencatat |
|---|---|---|---|
| **#8** | Nama resmi aplikasi & logo (`[ADA]` sebagian `BUKU KITA` & `assets/logo/*` / `[RENCANA]` pengesahan final) | Penamaan `applicationId` non-`com.example`, launcher label, dan aset ikon APK/AAB | [`deployment-mobile.md`](./deployment-mobile.md), [`deployment-checklist.md`](./deployment-checklist.md) |
| **#10** | Platform hosting backend (`[ADA]` manifest `vercel.json` & `render.yaml` / `[RENCANA]` penguncian final & verifikasi URL live) | Menentukan PaaS Node.js (`render.yaml`) vs Serverless Vercel Multi-Services (`vercel.json`) dan konfigurasi CD | [`deployment.md`](./deployment.md), [`deployment-backend.md`](./deployment-backend.md), [`render-vercel-deploy.md`](./render-vercel-deploy.md), [`deployment-ci-cd.md`](./deployment-ci-cd.md) |
