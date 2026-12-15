# Panduan Instalasi (`Installation Guide`)

**Status:** `[ADA]` (instalasi dependensi, 4 migrasi SQL Prisma + `seed.ts`, integrasi Supabase & Xendit Test Mode, serta skrip build/test seluruh 4 aplikasi) | `[RENCANA]` (re-run uji pasca-commit 6–13 Des, apply live 2 migrasi 3 Des pada target produksi, & Xendit Production Mode live)  
**Shell:** Windows PowerShell  
**Referensi Utama:** [`AGENTS.md`](../../AGENTS.md), [`CONTRIBUTING.md`](../../CONTRIBUTING.md), [`docs/09-testing/test-results.md`](../09-testing/test-results.md).

---

## 1. Prasyarat Lingkungan

| Prasyarat | Versi Teruji | Status | Catatan |
|---|---|---|---|
| **Windows PowerShell** | 5.1+ | `[ADA]` | Shell standar proyek sesuai `AGENTS.md` |
| **Node.js & npm** | Node `v24.15.0` & npm `11.12.1` | `[ADA]` | Untuk `backend/`, `web/admin-web/`, dan `web/pengunjung-web/` |
| **Flutter SDK & Dart** | Flutter `3.44.0` / Dart `^3.12.0` | `[ADA]` | Untuk `mobile/ebook_store/` |
| **Windows Developer Mode** | Aktif | `[ADA]` | Wajib aktif agar `flutter analyze` berjalan tanpa error symlink |
| **Git** | Terpasang | `[ADA]` | Kontrol versi dan alur PR |
| **Proyek Supabase** | PostgreSQL + Auth + Storage Privat (`ebooks-private`, `ebook-covers`) | `[ADA]` (Test/Dev) / `[RENCANA]` (Prod Live) | Terverifikasi lewat `npm --prefix backend run test:cloud` |
| **Akun Payment Gateway** | Xendit Dynamic QRIS (Test Mode / Live) | `[ADA]` (Test Mode) / `[RENCANA]` (Live) | Terverifikasi di `test:cloud` & E2E live 2 Des |

---

## 2. Urutan Instalasi yang Direkomendasikan

Mengacu pada urutan pengerjaan di `AGENTS.md`: **`backend/` -> `web/admin-web/` -> `web/pengunjung-web/` -> `mobile/ebook_store/`**.

### A. Backend (`backend/`)

```powershell
npm --prefix backend install
Copy-Item backend\.env.example backend\.env
```
- `npm --prefix backend run prisma:validate` (`[ADA]` — terbukti PASS).
- `npm --prefix backend run prisma:generate` (`[ADA]` — generate Prisma Client ke `src/generated/prisma/`).
- `npm --prefix backend run prisma:migrate:deploy` (`[ADA]` — 4 migrasi SQL di `backend/prisma/migrations/`, membutuhkan `DIRECT_URL` port `5432`).
- `npm --prefix backend run prisma:seed` (`[ADA]` — mengisi 9 model data `"DATA SIMULASI"` di development).
- Menjalankan server lokal: `npm --prefix backend run dev` (`[ADA]` — `tsx watch src/server.ts`).

> **Catatan Prisma 7 (`AGENTS.md`):** Sebelum menginstal atau memperbarui Prisma secara manual, jalankan `npm view prisma dist-tags` untuk menghindari pemasangan versi RC yang bertag `latest`.

> **Catatan ESM (`AGENTS.md`):** `backend/` memakai `"type": "module"`. Seluruh import relatif di `backend/src/**/*.ts` wajib memakai ekstensi `.js`.

### B. Admin Web (`web/admin-web/`)

```powershell
npm --prefix web/admin-web install
Copy-Item web\admin-web\.env.example web\admin-web\.env
npm --prefix web/admin-web run dev
```
- Lint & Test: `npm --prefix web/admin-web run lint` & `npm --prefix web/admin-web test` (`[ADA]` — 19+2 skenario).
- Build: `npm --prefix web/admin-web run build` (`[ADA]` — `tsc --noEmit` + `vite build`, subpath `/admin/`).

### C. Pengunjung Web (`web/pengunjung-web/`)

```powershell
npm --prefix web/pengunjung-web install
Copy-Item web\pengunjung-web\.env.example web\pengunjung-web\.env
npm --prefix web/pengunjung-web run dev
```
- Lint & Typecheck: `npm --prefix web/pengunjung-web run lint` & `npm --prefix web/pengunjung-web run typecheck` (`[ADA]` — 100% TypeScript).
- Build: `npm --prefix web/pengunjung-web run build` (`[ADA]` — `tsc --noEmit` + `vite build`).

### D. Mobile (`mobile/ebook_store/`)

```powershell
cd mobile\ebook_store
flutter pub get
flutter run
```
- Analisis statis: `flutter analyze` (`[ADA]` — PASS setelah Windows Developer Mode aktif).
- Unit & Widget test: `flutter test` (`[ADA]` — **26 file `*_test.dart`**: 24 file / 136 lulus 5–6 Des + 2 file `a71bdbc` perlu re-run).

---

## 3. Verifikasi Pasca-Instalasi (`test-results.md`)

| Komponen | Perintah Verifikasi (PowerShell) | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **Backend** | `npm --prefix backend run typecheck` | `tsc --noEmit` PASS tanpa error | `[ADA]` |
| **Backend** | `npm --prefix backend test` | **21 file / 191 kasus** Vitest PASS (185 lulus 5 Des + 6 baru perlu re-run) | `[ADA]` (re-run `[RENCANA]`) |
| **Backend** | `npm --prefix backend run build` | `prisma:generate` + `tsc` menghasilkan `dist/` PASS | `[ADA]` |
| **Backend** | `npm --prefix backend run prisma:validate` | Skema `schema.prisma` (12 model, 4 enum) valid PASS | `[ADA]` |
| **Admin Web** | `npm --prefix web/admin-web run lint; npm --prefix web/admin-web test; npm --prefix web/admin-web run build` | ESLint, 19+2 tes, & Vite build PASS | `[ADA]` (re-run `[RENCANA]`) |
| **Pengunjung Web** | `npm --prefix web/pengunjung-web run lint; npm --prefix web/pengunjung-web run typecheck; npm --prefix web/pengunjung-web run build` | ESLint, TypeScript, & Vite build PASS | `[ADA]` (re-run `[RENCANA]`) |
| **Mobile** | `Push-Location mobile\ebook_store; flutter analyze; flutter test; Pop-Location` | `No issues found!` & 26 file `*_test.dart` PASS | `[ADA]` (re-run `[RENCANA]`) |
| **Keamanan Repo** | `node scripts/security-check.mjs` | 0 kebocoran secret / file sensitif | `[ADA]` |
