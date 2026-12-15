# Lingkungan Pengujian (`Test Environment`)

> **Status Dokumen:** `[ADA]` (Prasyarat & lingkungan aktual lintas 4 aplikasi — sinkron dengan [`docs/09-testing/test-execution.md`](../09-testing/test-execution.md)) | **Lingkungan CI & Staging Terisolasi:** `[RENCANA]`
> **Referensi:** [`docs/09-testing/test-results.md`](../09-testing/test-results.md), [`backend/vitest.config.ts`](../../backend/vitest.config.ts), [`AGENTS.md`](../../AGENTS.md)

---

## 1. Lingkungan Eksekusi Aktual (`[ADA]`)

- **Sistem Operasi & Shell:** Windows PowerShell 5.1
- **Runtime Node.js & npm:** Node.js `v24.15.0`, npm `11.12.1`
- **Flutter & Dart SDK:** Flutter `3.44.0`, Dart `3.12.0`
- **Konfigurasi Test Backend (`backend/vitest.config.ts`):** `environment: 'node'`, `include: ['tests/**/*.test.ts']`

---

## 2. Matriks Prasyarat & Konfigurasi per Komponen

| Komponen | Prasyarat | Konfigurasi | Catatan | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Backend (`backend/`)** | `npm --prefix backend install`, `backend/.env` (dari `.env.example`), `DATABASE_URL` & `DIRECT_URL` untuk `test:cloud` / migrasi | `vitest.config.ts` (`node`, `tests/**/*.test.ts`), ESM `.js` import | **21 file / 191 kasus** Vitest (mock repo/service) + `verify-cloud-live.ts` (`test:cloud`) | `[ADA]` (re-run 6–13 Des & DB test CI `[RENCANA]`) |
| **Admin Web (`web/admin-web/`)** | `npm --prefix web/admin-web install`, `web/admin-web/.env` | `package.json` (`eslint`, `npm test` 2 skrip `node:test`, `tsc --noEmit`, `vite build`) | Variabel `VITE_*` hanya boleh berisi konfigurasi publik | `[ADA]` (component test UI `[RENCANA]`) |
| **Pengunjung Web (`web/pengunjung-web/`)** | `npm --prefix web/pengunjung-web install`, `web/pengunjung-web/.env` | `package.json` (`eslint`, `typecheck`, `tsc --noEmit` + `vite build`, 100% TypeScript) | 18+15 E2E CDP lulus 2 Des; tidak ada secret di bundle frontend | `[ADA]` (otomatisasi CI `[RENCANA]`) |
| **Mobile (`mobile/ebook_store/`)** | `flutter pub get` pada `mobile/ebook_store` | `pubspec.yaml` (`flutter_test`, `flutter_lints`, `pdfrx`, `Dart ^3.12.0`) | **26 file `*_test.dart`** + `test_fakes.dart`; Windows Developer Mode diperlukan | `[ADA]` (re-run 26 file & perangkat fisik `[RENCANA]`) |
| **Integrasi Eksternal (Test Mode vs Prod)** | Xendit Dynamic QRIS Test Mode, Supabase DB/Auth/Storage privat | `verify-cloud-live.ts` (`test:cloud` PASS 4/4) & `smoke-e2e-crud.ts` | `.env.test` terisolasi khusus CI & Xendit Production Mode live masih terbuka | `[ADA]` Test Mode / `[RENCANA]` CI & Live Prod |

---

## 3. Pemisahan Lingkungan & Larangan Mutlak

1. **Dilarang menggunakan secret production di lingkungan test.** Gunakan kredensial sandbox dan file `.env.test` lokal yang tidak di-commit.
2. **Dilarang menjalankan tes integrasi terhadap database production.** Gunakan instance PostgreSQL Supabase test/staging terpisah.
3. **Dilarang menggunakan akun nyata atau email nyata** dalam data uji; gunakan identitas simulasi berlabel `"DATA SIMULASI"`.
