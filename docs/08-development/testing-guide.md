# Panduan Pengujian Development (`Testing Guide`)

**Status:** `[ADA]` (21 file / 191 kasus backend Vitest, 2 skrip `admin-web` 19+2, 18+15 E2E `pengunjung-web`, 26 file mobile Flutter, `test:cloud`, `security-check.mjs`, & bukti SAW Excel/Jupyter 11 Des) | `[RENCANA]` (re-run pasca-commit 6–13 Des, coverage `@vitest/coverage-v8`, `backend/tests/fixtures/`, component test UI web, & otomatisasi CI)  
**Referensi Utama:** [`backend/vitest.config.ts`](../../backend/vitest.config.ts), [`docs/09-testing/test-results.md`](../09-testing/test-results.md), [`docs/04-testing/`](../04-testing/testing-strategy.md).

---

## 1. Framework Pengujian per Komponen

| Komponen | Framework / Tool | Versi | File Config | Status |
|---|---|---|---|---|
| **Backend (`backend/`)** | Vitest + Supertest + `verify-cloud-live.ts` | `^5.1.0` / `^7.3.2` | `backend/vitest.config.ts` | `[ADA]` (21 file / 191 kasus; coverage `[RENCANA]`) |
| **Admin Web (`web/admin-web/`)** | ESLint + `tsc` + Vite build + `node:test` | `^10.14.0` / `^8.3.6` | `eslint.config.js`, `tsconfig.json`, `scripts/test-*.mjs` | `[ADA]` (19+2 tes; component test `[RENCANA]`) |
| **Pengunjung Web (`web/pengunjung-web/`)** | ESLint + `tsc` + Vite build + CDP E2E | `^10.14.0` / `^8.3.6` | `eslint.config.js`, `tsconfig.json` | `[ADA]` (18+15 E2E; CI `[RENCANA]`) |
| **Mobile (`mobile/ebook_store/`)** | `flutter_test` + `flutter analyze` | Dart `^3.12.0` | `analysis_options.yaml` | `[ADA]` (26 file `*_test.dart`; E2E fisik `[RENCANA]`) |
| **Security & SAW Proof** | `scripts/security-check.mjs`, Excel/Jupyter | Node / Python | `scripts/security-check.mjs`, `notebooks/saw/index.ipynb` | `[ADA]` (1028 file / 0 bocor & 11/11 SAW PASS) |

---

## 2. Konfigurasi & Ringkasan Suite Aktual Backend (`[ADA]`)

- **Konfigurasi (`backend/vitest.config.ts`):** `environment: 'node'`, `include: ['tests/**/*.test.ts']`. *(Konfigurasi coverage `@vitest/coverage-v8` & `backend/tests/fixtures/` masih `[RENCANA]`.)*
- **Suite Aktual ([`docs/09-testing/test-results.md`](../09-testing/test-results.md)):** **21 file, 191 kasus uji** (185/185 lulus 5 Des + 6 kasus baru 6–7 Des menunggu re-run):

| Kategori Suite | Jumlah File | Contoh File Utama | Cakupan | Status |
|---|---|---|---|---|
| **Fondasi & Keamanan** | 5 | `health.test.ts`, `validate.test.ts`, `error-middleware.test.ts`, `security-hardening.test.ts`, `ttl-cache.test.ts` | Health, 401 `UNAUTHENTICATED`, Zod, Prisma `P2002`/`P2025`, Helmet/no-store/sanitize, TTL cache | `[ADA]` |
| **Unit Layanan Bisnis & SAW** | 9 | `saw.service.test.ts` (14), `order.service.test.ts` (13), `xendit-payment.test.ts` (14), `ebook-access.service.test.ts` (7), `payment.service.test.ts` (6), `user.service.test.ts` (6), `catalog.service.test.ts` (4), `review-service.test.ts` (3), `seed-data.test.ts` (3) | Engine SAW, checkout + gratis `Rp 0`, Xendit QRIS, webhook, akses PDF, ulasan, seed `"DATA SIMULASI"` | `[ADA]` |
| **Integration Routes (Supertest)** | 7 | `admin-routes.test.ts` (60), `order-payment-routes.test.ts` (13), `user-auth-routes.test.ts` (10), `review-routes.test.ts` (9), `saw-routes.test.ts` (6), `catalog-routes.test.ts` (5), `transaction-routes.test.ts` (3) | Seluruh endpoint publik, pelanggan, & `/api/v1/admin/*` (termasuk `upload-pdf-url` & callback `/auth/verified`) | `[ADA]` (re-run +6 kasus `[RENCANA]`) |

---

## 3. Cara Menulis & Menjalankan Test

### Menulis Test Baru (`backend/`)
- **Unit test:** `tests/unit/<nama>.test.ts` (fungsi murni seperti SAW, validasi, layanan).
- **Integration test:** `tests/integration/<nama>-routes.test.ts` (endpoint Express dengan Supertest).
- Gunakan `describe`, `it`, `expect`, dan `vi.fn()`/`vi.spyOn()` dari Vitest; seluruh import relatif wajib memakai ekstensi `.js`.

### Perintah Menjalankan Test (PowerShell)
```powershell
npm --prefix backend test
npm --prefix backend run test:cloud
npm --prefix web/admin-web run lint; npm --prefix web/admin-web test; npm --prefix web/admin-web run build
npm --prefix web/pengunjung-web run lint; npm --prefix web/pengunjung-web run typecheck; npm --prefix web/pengunjung-web run build
Push-Location mobile\ebook_store; flutter analyze; flutter test; Pop-Location
node scripts/security-check.mjs
```

---

## 4. Strategi Mock (`[ADA]`) & Sisa Rencana (`[RENCANA]`)

- **Strategi Mock (`[ADA]`):** 21 file Vitest backend mem-mock Prisma/repository, `supabase.auth.getUser()`, `createPrivatePdfSignedUrl()`, dan adapter Xendit; mobile menggunakan `mobile/ebook_store/test/helpers/test_fakes.dart`.
- **Sisa Rencana (`[RENCANA]`):** Re-run seluruh suite pasca-commit 6–13 Des, tambah `@vitest/coverage-v8` & `backend/tests/fixtures/`, tutup 10 `TC-*` tersisa (`TC-SAW-14`, `TC-SEC-23` 429, `TC-SEC-25` SQLi, perbaikan `BR-ACC-06`), tambah component test UI web, serta aktifkan pipeline otomatis di `.github/workflows/ci.yml`.
