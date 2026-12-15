# Strategi Pengujian Operasional (`Testing Strategy`)

**Status:** `[ADA]` (suite unit & integrasi backend 21 file / 191 kasus, 2 skrip uji `admin-web` 19+2 subtes, 18+15 E2E `pengunjung-web`, 26 file tes mobile Flutter, pembuktian SAW Excel/Jupyter 11 Des 11/11 PASS, `test:cloud`, & `security-check.mjs`) | `[RENCANA]` (re-run pasca-commit 6–13 Des, coverage `@vitest/coverage-v8`, framework component test UI web, E2E live `admin-web` & perangkat Android fisik, serta otomatisasi di CI)  
**Referensi Utama:** [`AGENTS.md`](../../AGENTS.md), [`docs/04-testing/testing-strategy.md`](../04-testing/testing-strategy.md), [`test-results.md`](./test-results.md), [`backend/vitest.config.ts`](../../backend/vitest.config.ts).

> **Pemisahan Lingkup:** Folder `docs/04-testing/` memuat strategi perencanaan komprehensif, sedangkan `docs/09-testing/` berfokus pada **eksekusi operasional** (apa yang diuji, bagaimana menjalankannya, dan hasil aktual yang diperoleh).

---

## 1. Tujuan & Lingkup Pengujian Operasional

Menjamin setiap perubahan pada `backend/`, `web/admin-web/`, `web/pengunjung-web/`, dan `mobile/ebook_store/` diverifikasi secara terukur sebelum dinyatakan selesai, mencakup unit logic (termasuk SPK SAW), integrasi API/DB/Storage/Gateway, keamanan, serta static check lint/typecheck/build.

---

## 2. Piramida & Lapisan Pengujian

| Lapisan | Target Komponen | Alat / Framework | Konfigurasi | Status |
|---|---|---|---|---|
| **Unit Test** | Logika murni SAW, validasi Zod, order, payment, akses PDF, ulasan, cache, sanitasi | Vitest `^5.1.0` | `backend/vitest.config.ts` | `[ADA]` (13 file unit backend + 2 skrip `node:test` `admin-web`) |
| **Integration / API Test** | Endpoint REST, otorisasi `401`/`403`, transaksi, webhook, admin CRUD, `upload-pdf-url` | Vitest `^5.1.0` + Supertest `^7.3.2` + `verify-cloud-live.ts` | `backend/vitest.config.ts` | `[ADA]` (8 file integrasi backend + `test:cloud`) / `[RENCANA]` (re-run 6–13 Des) |
| **Widget / UI Test** | Aplikasi mobile (`10 modul`) & web (`admin-web` & `pengunjung-web`) | `flutter_test` (mobile); framework component UI web `[RENCANA]` | `mobile/ebook_store/test/` | `[ADA]` (26 file `*_test.dart` mobile) / `[RENCANA]` (component test web) |
| **Security & Static Check** | Linting, typecheck, validasi skema, audit secret, pembuktian SAW Excel/Python | ESLint, `tsc --noEmit`, `flutter analyze`, `prisma validate`, `security-check.mjs`, Jupyter/Excel | `tsconfig.json`, `eslint.config.js`, `analysis_options.yaml`, `scripts/security-check.mjs` | `[ADA]` (ESLint backend & pentest live `[RENCANA]`) |
| **End-to-End (E2E)** | Alur registrasi -> katalog -> checkout QRIS -> webhook -> baca PDF | Headless Chrome CDP (`pengunjung-web`); `admin-web` & perangkat fisik Android `[RENCANA]` | `smoke-e2e-crud.ts`, `test-results.md` | `[ADA]` (`pengunjung-web` 18+15) / `[RENCANA]` (`admin-web` & perangkat Android) |

---

## 3. Framework & Konfigurasi Aktual (`[ADA]`)

- **Backend:** Vitest `^5.1.0` + Supertest `^7.3.2` dengan `backend/vitest.config.ts` (`environment: 'node'`, `include: ['tests/**/*.test.ts']`, **21 file / 191 kasus**); coverage `@vitest/coverage-v8` & `tests/fixtures/` masih `[RENCANA]`.
- **Web:** ESLint `^10.14.0` + TypeScript `^6.0.3` + Vite `^8.3.6` (`tsc --noEmit` + `vite build` pada **kedua** aplikasi web); `admin-web` memiliki 2 skrip uji `node:test` (`scripts/test-auth.mjs` & `test-catalog-service.mjs`), sementara framework component test UI (Vitest/Testing Library) masih `[RENCANA]`.
- **Mobile:** `flutter_test` (**26 file `*_test.dart`** + `test/helpers/test_fakes.dart`) + `flutter analyze` (memerlukan Windows Developer Mode aktif).
- **Pembuktian SAW:** [`datasets/saw/dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) & [`notebooks/saw/index.ipynb`](../../notebooks/saw/index.ipynb) (11/11 PASS pada 11 Des 2026).

---

## 4. Prinsip Pengujian Wajib (`AGENTS.md`)

1. Tidak ada klaim fitur selesai tanpa implementasi **dan** pengujian yang benar-benar dijalankan.
2. Tidak ada endpoint palsu atau tombol tanpa aksi.
3. Data placeholder/uji wajib berlabel **`"DATA SIMULASI"`**.
4. SPK SAW hanya dihitung dan diuji di backend (`ADR-0002`).
5. Otorisasi ditegakkan di backend (token JWT + role).

---

## 5. Skenario Kritis Wajib Otomatis Sebelum Rilis (`[ADA]` Teruji di Suite / `[RENCANA]` Re-Run & Live)

1. Otorisasi admin vs pelanggan (`401 UNAUTHENTICATED` tanpa token, `403 FORBIDDEN` role `CUSTOMER` ke `/admin/*`) (`[ADA]`).
2. Snapshot harga (total pesanan & `unitPrice` dari DB, abaikan harga klien, + jalur gratis `Rp 0`) (`[ADA]`).
3. Idempotensi verifikasi pembayaran (`idempotentReplay: true` tanpa mutasi ganda) (`[ADA]`).
4. Penolakan akses PDF tanpa `EbookAccess` aktif (`403 FORBIDDEN`) (`[ADA]`; perbaikan celah arsip `BR-ACC-06` `[RENCANA]`).
5. Perhitungan SAW backend-only (tolak/abaikan bobot klien publik, identik perhitungan manual & 11/11 check Excel/Jupyter) (`[ADA]`).
6. Transaksi atomik `prisma.$transaction` (rollback penuh bila salah satu langkah gagal — diuji mock `[ADA]`, uji rollback DB nyata `[RENCANA]`).

---

## 6. Status Pengujian Aktual & Gate Keluar per Fase

| Komponen | Tes & Verifikasi | Hasil | Cakupan | Status |
|---|---|---|---|---|
| **Backend** | 21 file / **191 kasus** Vitest (185 lulus 5 Des + 6 baru 6–7 Des) + `test:cloud` 4/4 | **185/185 PASS** (5 Des) / Re-run `[RENCANA]` | Seluruh modul bisnis, SAW, auth, webhook, storage, admin CRUD | `[ADA]` (re-run 6–13 Des `[RENCANA]`) |
| **Admin Web** | `lint`, `build`, & `npm test` (2 skrip: 19 lulus 5 Des + 2 subtes 7 Des) | **19/19 PASS** (5–6 Des) / Re-run `[RENCANA]` | Auth RBAC, catalog service, `upload-pdf-url` | `[ADA]` (component test & E2E live `[RENCANA]`) |
| **Pengunjung Web** | `typecheck`, `lint`, `build` (6 Des) + E2E 18/18 simulasi & 15/15 live (2 Des) | **PASS** (2–6 Des) / Re-run `[RENCANA]` | 13 rute TS, checkout QRIS, webhook, PDF signed URL | `[ADA]` (otomatisasi CI `[RENCANA]`) |
| **Mobile** | `flutter analyze` & **26 file** `*_test.dart` (24 file/136 lulus 5–6 Des + 2 baru) | **136/136 PASS** (5–6 Des) / Re-run `[RENCANA]` | 10 modul fitur, `pdfrx`, checkout auto-polling, session recovery | `[ADA]` (re-run 26 file & E2E perangkat `[RENCANA]`) |
| **Keamanan & SAW Proof** | `security-check.mjs` (1028 file) & SAW Excel/Jupyter (11 Des) | **0 kebocoran & 11/11 PASS** | Secret hygiene & verifikasi silang SAW DB live | `[ADA]` |

- **Gate 1 (Backend):** Unit & integration test backend PASS + uji konektivitas DB.
- **Gate 2 (Admin Web):** Lint & build PASS + verifikasi alur admin.
- **Gate 3 (Mobile & Web Pengunjung):** Analyze & test PASS + alur E2E transaksi dan *in-app reader*.
- **Gate 4 (Pra-Rilis):** Seluruh skenario [`test-cases.md`](./test-cases.md) dan [`test-security.md`](./test-security.md) lulus.
