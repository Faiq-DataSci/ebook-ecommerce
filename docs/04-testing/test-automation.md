# Rencana Automasi Pengujian (`Test Automation`)

> **Status Dokumen:** `[ADA]` (Suite lokal & skrip uji otomatis tersedia pada 4 lapisan — sinkron dengan [`docs/09-testing/test-regression.md`](../09-testing/test-regression.md)) | **Pipeline CI/CD GitHub Actions:** `[RENCANA]` (`.github/workflows/ci.yml` masih placeholder)
> **Referensi:** [`backend/package.json`](../../backend/package.json), [`backend/vitest.config.ts`](../../backend/vitest.config.ts), [`project-plan.md`](../00-project/project-plan.md)

---

## 1. Framework & Struktur Direktori Pengujian

### 1.1 Status Framework Saat Ini
- **Backend:** Vitest `^5.1.0` + Supertest `^7.3.2` (`backend/vitest.config.ts`) dengan **21 file / 191 kasus uji** + `verify-cloud-live.ts` (`[ADA]`); `@vitest/coverage-v8` & ESLint backend masih `[RENCANA]`.
- **Web (`admin-web` & `pengunjung-web`):** ESLint + TypeScript `^6.0.3` + Vite build (`[ADA]`), `admin-web` punya 2 skrip `node:test` (19+2 subtes) & `pengunjung-web` punya 18+15 CDP E2E (`[ADA]`). Framework component test UI web (Vitest + Testing Library) masih `[RENCANA]`.
- **Mobile (`ebook_store`):** `flutter_test` + `flutter analyze` dengan **26 file `*_test.dart`** + `test/helpers/test_fakes.dart` (`[ADA]`); re-run 26 file & E2E perangkat Android fisik masih `[RENCANA]`.
- **Keamanan Statis:** `node scripts/security-check.mjs` & `.githooks/pre-commit` (`[ADA]` lokal / `[RENCANA]` di CI).

### 1.2 Struktur Direktori Backend Aktual vs Rencana
- **Aktual (`[ADA]`):**
  - `backend/tests/health.test.ts` — integration test fondasi (1 file)
  - `backend/tests/unit/*.test.ts` — **13 file** unit test (SAW, validasi, error, seed, user, catalog, order, payment, ebook-access, review, security-hardening, ttl-cache, xendit-payment)
  - `backend/tests/integration/*.test.ts` — **7 file** integration test (admin 60 tes, catalog, order-payment, review, saw, transaction, user-auth 10 tes)
- **Rencana Masa Depan (`[RENCANA]`):**
  - `backend/tests/fixtures/` — factory & dataset `"DATA SIMULASI"` terpusat
  - Konfigurasi `@vitest/coverage-v8` & integrasi penuh di `.github/workflows/ci.yml`

---

## 2. Ringkasan Komponen, Skrip Automasi & Gate

| Komponen | Framework | Skrip Automasi | Gate | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Backend** | Vitest `^5.1.0` + Supertest `^7.3.2` | `npm ci && npm run prisma:validate && npm run typecheck && npm test && npm run build` | **Gate 1:** 21 file / 191 kasus + `test:cloud` PASS | `[ADA]` (lokal) / `[RENCANA]` (re-run 6–13 Des & CI) |
| **Admin Web** | ESLint + `node:test` + Vite (`tsc` + `vite build`) | `npm ci && npm run lint && npm test && npm run build` | **Gate 2:** Lint, 19+2 tes, & build PASS | `[ADA]` (lokal) / `[RENCANA]` (component test & CI) |
| **Pengunjung Web** | ESLint + TypeScript + Vite (`tsc` + `vite build`) | `npm ci && npm run lint && npm run typecheck && npm run build` | **Gate 3:** Lint, typecheck, build, & E2E PASS | `[ADA]` (lokal) / `[RENCANA]` (re-run & CI) |
| **Mobile** | `flutter analyze` + `flutter_test` | `flutter pub get && flutter analyze && flutter test` | **Gate 3 & 4:** Analyze & 26 file tes PASS + E2E fisik | `[ADA]` (lokal) / `[RENCANA]` (re-run 26 file & CI) |
| **Security Hygiene** | `scripts/security-check.mjs` + `.githooks/pre-commit` | `node scripts/security-check.mjs` | **Gate 4:** 0 kebocoran secret & file sensitif | `[ADA]` (lokal) / `[RENCANA]` (CI) |

---

## 3. Strategi Mock, Stub, dan Test Database (`[RENCANA]`)

1. **Strategi Mock & Stub untuk Unit/Integration Terisolasi:**
   - **Mock Prisma Client** pada unit test agar logika bisnis & SAW teruji cepat tanpa menyentuh DB nyata.
   - **Mock Supabase Auth `getUser()`** untuk menguji middleware `authenticate` & `authorize` (`CUSTOMER` vs `ADMIN`).
   - **Mock Supabase Storage `createSignedUrl()`** untuk menguji penerbitan *signed URL* sementara tanpa dependensi jaringan.
   - **Mock HTTP Request Payment Gateway** untuk menguji verifikasi signature dan *idempotency* webhook.
2. **Strategi Test Database (`[RENCANA]`):**
   - Gunakan database Supabase test terpisah dari production.
   - Reset data test sebelum/sesudah suite atau bungkus tiap test case dalam transaksi yang di-rollback.
