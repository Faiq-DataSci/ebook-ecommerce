# Analisis Cakupan Pengujian & Gap (`Test Coverage`)

> **Status Dokumen:** `[ADA]` (Analisis cakupan sinkron dengan acuan operasional [`docs/09-testing/test-coverage.md`](../09-testing/test-coverage.md))
> **Sumber Data Aktual:** [`test-results.md`](./test-results.md) & [`docs/09-testing/test-results.md`](../09-testing/test-results.md)

---

## 1. Ringkasan Metrik Cakupan Aktual

- **Backend (`Vitest`):** **21 file / 191 kasus uji** (185/185 lulus 5 Des + 6 kasus baru 6–7 Des menunggu re-run) + `test:cloud` 4/4 (27 Nov) `[ADA]`. Laporan line/branch coverage `@vitest/coverage-v8` masih `[RENCANA]`.
- **Admin Web (`web/admin-web`):** ESLint, `tsc --noEmit`, Vite build, & **2 skrip `node:test`** (19/19 lulus 5 Des + 2 subtes `upload-pdf-url` 7 Des menunggu re-run) `[ADA]`; component test UI & E2E live `[RENCANA]`.
- **Pengunjung Web (`web/pengunjung-web`):** TypeScript (`0 .jsx`), ESLint, Vite build (6 Des) + **18/18 E2E simulasi & 15/15 E2E live** (2 Des) `[ADA]`; re-run pasca-7–13 Des & CI `[RENCANA]`.
- **Mobile (`ebook_store`):** `flutter analyze` 0 isu & **26 file `*_test.dart`** (24 file / 136/136 lulus 5–6 Des + 2 file `a71bdbc` menunggu re-run) `[ADA]`; E2E perangkat Android fisik `[RENCANA]`.
- **SPK SAW:** **28 tes Vitest SAW** (`saw.service`: 14, `saw-routes`: 6, `admin-routes`: 8) + bukti DB live Excel/Jupyter **11/11 PASS** (11 Des) `[ADA]`; `TC-SAW-14` & snapshot #11 `[RENCANA]`.
- **Keamanan:** **20/26 `TC-SEC-*` penuh** + 5 parsial + `security-check.mjs` (1028 file, 0 kebocoran) `[ADA]`; `TC-SEC-23` (429), `TC-SEC-25` (SQLi), & pentest live `[RENCANA]`.

---

## 2. Matriks Cakupan per Modul

| Modul | Kebutuhan (FR/NFR) | Suite Aktual | Status Eksekusi Terakhir | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Fondasi Backend** | `NFR-01`, `NFR-04`, `NFR-07`, `NFR-08` | `health`, `validate`, `error-middleware`, `ttl-cache`, `seed-data` (15 tes) | 15/15 PASS (5 Des) | `[ADA]` |
| **Autentikasi & RBAC Penuh** | `FR-C01`, `FR-C02`, `FR-A01`, `NFR-01` | `user.service` (6), `user-auth-routes` (10: 8 PASS + 2 `e6e102d`), `admin-routes` guard | PASS (5 Des) / +2 re-run | `[ADA]` (re-run `[RENCANA]`) |
| **Katalog, Kategori, Penulis, & Ulasan** | `FR-C03`–`C05`, `FR-C12`, `FR-A03` | `catalog.service` (4), `catalog-routes` (5), `review-service` (3), `review-routes` (9) | 21/21 PASS (5 Des) | `[ADA]` |
| **Pesanan, Pembayaran & Webhook** | `FR-C07`–`C10`, `NFR-06` | `order.service` (13), `payment.service` (6), `xendit-payment` (14), `order-payment-routes` (13), `transaction-routes` (3) | 49/49 PASS (5 Des) | `[ADA]` (Xendit Live `[RENCANA]`) |
| **Akses E-Book & Signed URL** | `FR-C11`, `FR-A11`, `NFR-02` | `ebook-access.service` (7), `order-payment-routes`, `verify-cloud-live.ts` | PASS (5 Des / 27 Nov) | `[ADA]` (celah `BR-ACC-06` `[RENCANA]`) |
| **Admin & Laporan** | `FR-A02`–`A11` | `admin-routes.test.ts` (60: 56 PASS + 4 `upload-pdf-url` `d7b8919`) | 56 PASS / +4 re-run | `[ADA]` (re-run `[RENCANA]`) |
| **SPK SAW** | `FR-C06`, `FR-S01`–`S06` | `saw.service` (14), `saw-routes` (6), `admin-routes` SAW (8), Excel/Jupyter (11/11) | PASS (5 & 11 Des) | `[ADA]` (`TC-SAW-14` & `#11` `[RENCANA]`) |
| **Web (`admin-web` & `pengunjung-web`)** | `NFR-08`, UI Admin/Publik | `admin-web` 19+2 + lint/build; `pengunjung-web` typecheck/lint/build + 18+15 E2E | PASS (2–6 Des) | `[ADA]` (component test & re-run `[RENCANA]`) |
| **Mobile (`ebook_store`)** | `FR-C01`–`C12`, `NFR-08` | `flutter analyze` + **26 file `*_test.dart`** (24 file / 136 PASS + 2 `a71bdbc`) | 136/136 PASS (5–6 Des) | `[ADA]` (re-run 26 file & E2E fisik `[RENCANA]`) |

---

## 3. Target Cakupan Lanjutan (`[RENCANA]`) & Sisa Gap

### 3.1 Target Cakupan (`[RENCANA]`)
- Memasang `@vitest/coverage-v8` untuk pelaporan metrik line/branch coverage backend.
- Menutup 10 skenario `TC-*` spesifik, `TC-SAW-14`, `TC-SEC-23` (429), `TC-SEC-25` (SQLi), serta celah `BR-ACC-06`.

### 3.2 Faktor Sisa Saat Ini (`[RENCANA]`)
1. Re-run seluruh suite pasca-commit 6–13 Des (191 kasus backend, +2 subtes `admin-web`, `pengunjung-web`, 26 file mobile, `test:cloud` + apply 2 migrasi 3 Des).
2. Belum adanya ESLint backend, `@vitest/coverage-v8`, framework component test UI web, serta otomatisasi `.github/workflows/ci.yml`.
3. Belum adanya uji E2E live penuh `admin-web` & perangkat Android fisik, serta Xendit Production Mode live.
4. Penguncian formal Keputusan Terbuka #5, #6, #7, #9, #10, dan #11.

### 3.3 Rekomendasi Prioritas Pengujian (`project-plan.md`)
1. **Prioritas 1 (Gate 1 — Backend):** Unit test engine SAW (`perhitungan-manual.md`), integrasi Auth/RBAC, Katalog, Order, Webhook atomik, dan `EbookAccess`.
2. **Prioritas 2 (Gate 2 — Admin Web):** Pengujian alur manajemen katalog, unggah PDF privat, dan pengaturan bobot SAW.
3. **Prioritas 3 (Gate 3 — Mobile & Pengunjung Web):** Pengujian widget/UI mobile, alur E2E transaksi, dan in-app PDF reader.
