# Hasil Pengujian Aktual (`Test Results`)

> **Status Dokumen:** `[ADA]` — Ringkasan sinkron hasil pengujian aktual (sumber operasional rinci berada di [`docs/09-testing/test-results.md`](../09-testing/test-results.md), per commit `980c584`, 13 Des 2026).
> **Prinsip Kejujuran:** Hanya pengujian yang benar-benar dijalankan yang ditandai `PASS`; tambahan tes pasca-commit 6–13 Des (6 kasus backend, +2 subtes `admin-web`, +2 file mobile) dan uji live `admin-web`/Android tetap ditandai `[RENCANA]` re-run.

---

## 1. Lingkungan Eksekusi Aktual (`[ADA]`)

- **Sistem Operasi & Shell:** Windows PowerShell 5.1
- **Runtime Node.js:** `v24.15.0` (npm `11.12.1`)
- **Framework Backend Test:** Vitest `^5.1.0` + Supertest `^7.3.2`
- **Flutter / Dart SDK:** Flutter `3.44.0` / Dart `3.12.0`

---

## 2. Tabel Ringkasan Hasil Aktual (`docs/09-testing/test-results.md`)

| Komponen | Perintah | Hasil | Catatan |
| :--- | :--- | :--- | :--- |
| **Backend (`backend/`)** | `npm --prefix backend run typecheck` & `run build` | **PASS** `[ADA]` | `tsc --noEmit` & `build` 0 error (5–6 Des 2026) |
| **Backend (`backend/`)** | `npm --prefix backend test` | **PASS** *(5 Des)* / Re-run `[RENCANA]` | **21 file Vitest (kini 191 kasus):** 185/185 lulus 5 Des + 6 kasus baru 6–7 Des (`+2` `e6e102d`, `+4` `d7b8919`) menunggu re-run |
| **Backend (`backend/`)** | `npm --prefix backend run prisma:validate` | **PASS** `[ADA]` | `schema.prisma` valid (12 model, 4 enum, 4 migrasi SQL di repo; `migrate deploy` live 2 migrasi 3 Des `[RENCANA]`) |
| **Backend Cloud (`backend/`)** | `npm --prefix backend run test:cloud` | **PASS (4/4)** *(27 Nov)* | DB Supabase, Auth Admin, Storage privat `ebooks-private`, & Xendit Dynamic QRIS Test Mode (re-run `[RENCANA]`) |
| **SAW Proof (`datasets/`, `notebooks/`)** | [`dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) & [`index.ipynb`](../../notebooks/saw/index.ipynb) | **PASS (11/11)** `[ADA]` | Verifikasi silang DB live 11 Des 2026 (19 e-book aktif, 4 kriteria aktif `C1..C4` + 1 non-aktif `C5`) |
| **Admin Web (`web/admin-web/`)** | `npm --prefix web/admin-web run lint`, `test`, & `build` | **PASS** *(5–6 Des)* | ESLint & build 0 error; 19/19 skenario `node:test` lulus 5 Des + 2 subtes baru `upload-pdf-url` 7 Des menunggu re-run |
| **Pengunjung Web (`web/pengunjung-web/`)** | `typecheck`, `lint`, `build` & Headless Chrome CDP E2E | **PASS** *(2–6 Des)* | 100% TypeScript (0 `.jsx`), 18/18 E2E simulasi & 15/15 E2E live lulus 2 Des (re-run pasca-7–13 Des `[RENCANA]`) |
| **Mobile (`mobile/ebook_store/`)** | `flutter analyze` & `flutter test` | **PASS (136/136)** *(5–6 Des)* | `flutter analyze` 0 isu; kini **26 file `*_test.dart`** (24 file / 136 lulus 5–6 Des + 2 file `a71bdbc` menunggu re-run) |
| **Repository Security** | `node scripts/security-check.mjs` | **PASS** `[ADA]` | 1028 file tracked diperiksa, 0 kebocoran (6 Des 2026) |

---

## 3. Rincian Lengkap Suite Pengujian (`[ADA]`)

Inventaris per file untuk seluruh **21 file Vitest backend (191 kasus)** dan **26 file `*_test.dart` mobile** dirawat terpusat di [`docs/09-testing/test-results.md`](../09-testing/test-results.md) agar tidak terjadi duplikasi drift.

---

## 4. Cakupan Aktual & Temuan Tindak Lanjut

- **Cakupan Aktual (`[ADA]`):** Seluruh modul inti backend (auth, katalog, penulis, ulasan, order, Xendit QRIS Test Mode & webhook, akses PDF privat, admin CRUD, `upload-pdf-url`, SPK SAW), service `admin-web`, E2E `pengunjung-web`, 10 modul mobile Flutter, serta pembuktian SAW Excel/Jupyter 11 Des telah memiliki suite pengujian otomatis.
- **Temuan & Sisa Pekerjaan (`[RENCANA]`):**
  1. Re-eksekusi suite pasca-commit 6–13 Des (191 kasus backend, +2 subtes `admin-web`, `pengunjung-web`, 26 file mobile, `test:cloud` + apply live 2 migrasi 3 Des).
  2. Perbaikan celah kode `BR-ACC-06` (`ebook-access.service.ts:30`) & drift `payments.provider DEFAULT 'midtrans'`.
  3. Penambahan ESLint backend, `@vitest/coverage-v8`, framework component test UI web, serta otomatisasi `.github/workflows/ci.yml`.
  4. Uji E2E live penuh `admin-web` & perangkat Android fisik, serta uji penetrasi runtime live.
  *(Catatan: konflik lama `UNAUTHORIZED` vs `UNAUTHENTICATED` telah terselesaikan `[ADA]` — seluruh middleware & tes memakai `UNAUTHENTICATED`.)*

---

## 5. Perintah Reproduksi (Dokumentasi Referensi)

```powershell
npm --prefix backend run typecheck
npm --prefix backend test
npm --prefix backend run build
npm --prefix backend run prisma:validate
npm --prefix web/admin-web run lint
npm --prefix web/admin-web run build
npm --prefix web/pengunjung-web run lint
npm --prefix web/pengunjung-web run build
```
*(Untuk `mobile/ebook_store/`: `flutter analyze` dan `flutter test`.)*
