# Panduan Eksekusi Test (`Test Execution Guide`)

**Status:** `[ADA]` (seluruh perintah test, lint, typecheck, build, `test:cloud`, & `security-check.mjs` lintas 4 aplikasi) | `[RENCANA]` (re-run pasca-commit 6–13 Des, coverage Vitest, & eksekusi otomatis di CI)  
**Shell:** Windows PowerShell

---

## 1. Prasyarat Eksekusi

| Komponen | Prasyarat | Status |
|---|---|---|
| **Backend** | `npm --prefix backend install`, `.env` (dari `.env.example`), `DATABASE_URL` & `DIRECT_URL` untuk `test:cloud` / migrasi | `[ADA]` |
| **Web (`admin-web`, `pengunjung-web`)** | `npm --prefix web/admin-web install`, `npm --prefix web/pengunjung-web install` | `[ADA]` |
| **Mobile (`ebook_store`)** | `flutter pub get`, **Windows Developer Mode aktif** | `[ADA]` |

---

## 2. Perintah Eksekusi per Komponen (PowerShell)

| Komponen | Perintah | Tujuan | Catatan / Skala Aktual | Status |
|---|---|---|---|---|
| **Backend** | `npm --prefix backend run typecheck` | TypeScript check (`tsc --noEmit`) | 0 error (5–6 Des) | `[ADA]` |
| **Backend** | `npm --prefix backend test` | Vitest sekali jalan (`vitest run`) | **21 file / 191 kasus** (185 lulus 5 Des + 6 baru perlu re-run) | `[ADA]` |
| **Backend** | `npm --prefix backend run build` / `build:vercel` | `prisma:generate` + kompilasi `tsc` | 0 error (5–6 Des) | `[ADA]` |
| **Backend** | `npm --prefix backend run prisma:validate` | Validasi `schema.prisma` (12 model, 4 enum) | PASS (5 Des) | `[ADA]` |
| **Backend Cloud** | `npm --prefix backend run test:cloud` | Uji live DB, Auth, Storage privat, & Xendit Test Mode | PASS 4/4 (27 Nov; re-run `[RENCANA]`) | `[ADA]` |
| **Admin Web** | `npm --prefix web/admin-web run lint` & `test` & `build` | ESLint, `node:test` (19+2 subtes), `tsc --noEmit` + `vite build` | PASS (5–6 Des; +2 subtes 7 Des perlu re-run) | `[ADA]` |
| **Pengunjung Web** | `npm --prefix web/pengunjung-web run lint`, `typecheck`, & `build` | ESLint, TypeScript (`0 .jsx`), `vite build` | PASS (6 Des; re-run pasca-7–13 Des `[RENCANA]`) | `[ADA]` |
| **Mobile** | `Push-Location mobile\ebook_store; flutter analyze; flutter test; Pop-Location` | Dart static analyzer & **26 file `*_test.dart`** | 24 file / 136/136 lulus (5–6 Des; +2 file `a71bdbc` perlu re-run) | `[ADA]` |
| **Security Audit** | `node scripts/security-check.mjs` | Pemindaian secret & file sensitif | 1028 file tracked / 0 kebocoran (6 Des) | `[ADA]` |

---

## 3. Konfigurasi Vitest & Eksekusi Selektif

- **Konfigurasi (`backend/vitest.config.ts` `[ADA]`):** `environment: 'node'`, `include: ['tests/**/*.test.ts']`. Belum ada konfigurasi coverage `@vitest/coverage-v8` (`[RENCANA]`), dan skrip `npm test` menjalankan `vitest run` (non-watch).
- **Eksekusi file/nama spesifik (`[ADA]`):**
  - `npx --prefix backend vitest run tests/unit/saw.service.test.ts`
  - `npx --prefix backend vitest run tests/integration/admin-routes.test.ts`
  - `npx --prefix backend vitest run -t "upload-pdf-url"`

---

## 4. Eksekusi Integrasi Cloud & Webhook Test Mode (`[ADA]` Skrip / `[RENCANA]` Re-Run & Produksi Live)

- **Integrasi Cloud Live (`[ADA]` skrip):** Jalankan `npm --prefix backend run test:cloud` (`backend/scripts/verify-cloud-live.ts`) untuk memverifikasi koneksi PostgreSQL Supabase (`6543`/`5432`), Supabase Auth Admin, bucket privat `ebooks-private`, & Xendit Dynamic QRIS Test Mode.
- **Webhook Test Mode & Produksi (`[ADA]` Test Mode / `[RENCANA]` Live):** Gunakan `PAYMENT_GATEWAY_WEBHOOK_SECRET` pada Test Mode (lokal via `smoke-e2e-crud.ts` / CDP E2E); uji webhook produksi live dengan Xendit Production Mode tetap `[RENCANA]`.

---

## 5. Interpretasi Hasil & Tips PowerShell

| Perintah | Hasil PASS | Hasil FAIL | Status |
|---|---|---|---|
| `npm --prefix backend test` | Exit code `0`, seluruh suite PASS | Exit code `1`, rincian diff assertion | `[ADA]` |
| `flutter analyze` | `"No issues found!"` | Warning/error lint Dart atau symlink Windows | `[ADA]` |

- Jalankan perintah Node dari root monorepo memakai `--prefix` (mis. `npm --prefix backend test`).
- Untuk Flutter, masuk ke direktori `mobile\ebook_store` terlebih dahulu.
- Aktifkan Windows Developer Mode agar `flutter analyze` tidak gagal membuat symlink.
