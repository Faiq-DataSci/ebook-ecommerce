# Analisis Cakupan Pengujian (`Test Coverage`)

**Status:** `[ADA]` (cakupan suite aktual: 21 file / 191 kasus Vitest backend, 2 skrip `admin-web` 19+2 subtes, 18+15 E2E `pengunjung-web`, 26 file tes mobile Flutter, `test:cloud` 4/4, `security-check.mjs`, & SAW proof 11/11 PASS) | `[RENCANA]` (re-run pasca-commit 6–13 Des, laporan line/branch coverage `@vitest/coverage-v8`, component test UI web, & E2E live `admin-web`/Android)  
**Referensi Utama:** [`test-results.md`](./test-results.md), [`test-cases.md`](./test-cases.md), [`project-plan.md`](../00-project/project-plan.md).

---

## 1. Metrik Cakupan Aktual (`[ADA]` vs `[RENCANA]`)

| Metrik | Nilai Aktual | Status |
|---|---|---|
| Total file & kasus uji backend (`backend/tests/`) | **21 file / 191 kasus** (185/185 lulus 5 Des + 6 baru 6–7 Des menunggu re-run) | `[ADA]` (re-run `[RENCANA]`) |
| Cakupan `admin-web` | Lint, build, & **2 skrip uji `node:test`** (19/19 lulus 5 Des + 2 subtes `upload-pdf-url` 7 Des); component test UI belum ada | `[ADA]` (service/build) / `[RENCANA]` (UI component & E2E live) |
| Cakupan `pengunjung-web` | Typecheck, lint, build (6 Des) + **18/18 E2E simulasi & 15/15 E2E live** (2 Des); belum terotomasi di CI | `[ADA]` (E2E/build) / `[RENCANA]` (re-run & CI) |
| Cakupan Mobile (`ebook_store`) | `flutter analyze` 0 isu & **26 file `*_test.dart`** (24 file / 136/136 lulus 5–6 Des + 2 file `a71bdbc`) | `[ADA]` (re-run 26 file & E2E fisik `[RENCANA]`) |
| Cakupan SAW | **28 tes Vitest SAW** (`saw.service`: 14, `saw-routes`: 6, `admin-routes`: 8) + bukti DB live Excel/Jupyter **11/11 PASS** (11 Des) | `[ADA]` (`TC-SAW-14` & `#11` `[RENCANA]`) |
| Cakupan Keamanan | **20 dari 26 `TC-SEC-*` penuh** + 5 parsial + `security-check.mjs` (1028 file, 0 kebocoran) | `[ADA]` (`TC-SEC-23`/`25` & pentest live `[RENCANA]`) |
| Laporan line/branch coverage (`@vitest/coverage-v8`) | Belum terkonfigurasi di `backend/vitest.config.ts` | `[RENCANA]` |

---

## 2. Matriks Cakupan per Modul

| Modul / Area | Kebutuhan (`FR`/`NFR`) | Suite / Artefak Aktual | Status Eksekusi Terakhir | Status |
|---|---|---|---|---|
| **Fondasi Backend** | `NFR-01`, `NFR-04`, `NFR-08` | `health.test.ts` (3), `validate.test.ts` (3), `error-middleware.test.ts` (3), `ttl-cache.test.ts` (3), `seed-data.test.ts` (3) | 15/15 PASS (5 Des) | `[ADA]` |
| **Authentication & Users** | `FR-C01..02`, `FR-A01` | `user.service.test.ts` (6), `user-auth-routes.test.ts` (10: 8 PASS 5 Des + 2 callback `e6e102d`) | 14 PASS / +2 re-run `[RENCANA]` | `[ADA]` (re-run `[RENCANA]`) |
| **Catalog, Category, Authors, & Reviews** | `FR-C03..05`, `FR-C12`, `FR-A03..04` | `catalog.service.test.ts` (4), `catalog-routes.test.ts` (5), `review-service.test.ts` (3), `review-routes.test.ts` (9) | 21/21 PASS (5 Des) | `[ADA]` |
| **Order & Payment / Webhook** | `FR-C07..10`, `NFR-06` | `order.service.test.ts` (13), `payment.service.test.ts` (6), `xendit-payment.test.ts` (14), `order-payment-routes.test.ts` (13), `transaction-routes.test.ts` (3) | 49/49 PASS (5 Des) | `[ADA]` (Xendit Live `[RENCANA]`) |
| **E-Book Access** | `FR-C11`, `FR-A11`, `NFR-02` | `ebook-access.service.test.ts` (7), `order-payment-routes.test.ts`, `verify-cloud-live.ts` | PASS (5 Des / 27 Nov) | `[ADA]` (celah `BR-ACC-06` `[RENCANA]`) |
| **Admin Dashboard & CRUD** | `FR-A02..11` | `admin-routes.test.ts` (60: 56 PASS 5 Des + 4 `upload-pdf-url` `d7b8919`) | 56 PASS / +4 re-run `[RENCANA]` | `[ADA]` (re-run `[RENCANA]`) |
| **SPK SAW** | `FR-S01..06`, `FR-C06` | `saw.service.test.ts` (14), `saw-routes.test.ts` (6), `admin-routes.test.ts` (8 SAW), Excel/Jupyter 11 Des (11/11) | PASS (5 & 11 Des) | `[ADA]` (`TC-SAW-14` & `#11` `[RENCANA]`) |
| **Security Suite** | `NFR-01..04` | `security-hardening.test.ts` (3), `scripts/security-check.mjs` (1028 file), guard RBAC/IDOR/webhook | PASS (5–6 Des) | `[ADA]` (`TC-SEC-23`/`25` & pentest `[RENCANA]`) |
| **Web (`admin` & `pengunjung`)** | `NFR-08`, `FR-A*`, `FR-C*` | `admin-web` 19+2 subtes + lint/build; `pengunjung-web` typecheck/lint/build + 18+15 E2E | PASS (2–6 Des) | `[ADA]` (component test & re-run `[RENCANA]`) |
| **Mobile (`ebook_store`)** | `NFR-08`, `FR-C*` | `flutter analyze` + **26 file `*_test.dart`** (24 file / 136 lulus 5–6 Des + 2 file `a71bdbc`) | 136/136 PASS (5–6 Des) | `[ADA]` (re-run 26 file & E2E fisik `[RENCANA]`) |

---

## 3. Faktor Penghambat & Prioritas Sisa Cakupan (`[RENCANA]`)

- **Sisa gap cakupan:** Belum adanya konfigurasi `@vitest/coverage-v8` di `backend/vitest.config.ts`, `backend/tests/fixtures/`, ESLint backend, framework component test UI web, `.github/workflows/ci.yml` (masih placeholder), perbaikan celah `BR-ACC-06`, keputusan terbuka (#5, #6, #7, #9, #11), serta re-eksekusi suite pasca-commit 6–13 Des.
- **Prioritas Lanjutan (`[RENCANA]`):**
  1. Re-run seluruh suite (`backend` 191 kasus, `admin-web` 19+2, `pengunjung-web` lint/typecheck/build, `mobile` 26 file, `test:cloud` + apply 2 migrasi 3 Des).
  2. Tutup 10 skenario `TC-*` spesifik, `TC-SAW-14`, `TC-SEC-23` (429), `TC-SEC-25` (SQLi), dan celah `BR-ACC-06`.
  3. Tambahkan `@vitest/coverage-v8`, aktifkan job CI di `.github/workflows/ci.yml`, dan jalankan E2E live `admin-web` & perangkat Android fisik.
