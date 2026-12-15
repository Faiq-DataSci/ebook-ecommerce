# Strategi Pengujian (`Testing Strategy`)

> **Status Dokumen:** `[ADA]` (Dokumentasi strategi pengujian — selaras dengan [`docs/09-testing/testing-strategy.md`](../09-testing/testing-strategy.md))
> **Status Implementasi Pengujian:** `[ADA]` (Backend: 21 file / 191 kasus Vitest + `test:cloud` 4/4; Admin Web: lint, build, 19+2 tes; Pengunjung Web: typecheck, lint, build, 18+15 E2E; Mobile: `flutter analyze` & 26 file `*_test.dart`; SAW proof Excel/Jupyter 11/11; `security-check.mjs`) | `[RENCANA]` (re-run pasca-commit 6–13 Des, coverage `@vitest/coverage-v8`, component test UI web, E2E live `admin-web` & perangkat Android fisik, serta otomatisasi CI)
> **Referensi Utama:** [`AGENTS.md`](../../AGENTS.md), [`test-results.md`](../09-testing/test-results.md), [`backend/package.json`](../../backend/package.json), [`vitest.config.ts`](../../backend/vitest.config.ts)

---

## 1. Tujuan & Lingkup Pengujian

Strategi pengujian ini menjadi acuan utama penjaminan mutu bagi seluruh komponen proyek Sistem Informasi E-Commerce E-Book & SPK Metode SAW:
1. **Backend (`backend/`):** Pengujian unit dan integrasi API REST `/api/v1/*` menggunakan **Vitest `^5.1.0`** dan **Supertest `^7.3.2`** dengan **TypeScript `^7.0.2` (ESM)**.
2. **Admin Web (`web/admin-web/`):** Pemeriksaan statis **ESLint**, `tsc --noEmit`, **Vite build**, & **2 skrip `node:test`** (19+2 subtes) (`[ADA]`), serta component test UI & E2E live (`[RENCANA]`).
3. **Portal Pengunjung Web (`web/pengunjung-web/`):** **TypeScript** (`tsc --noEmit`), **ESLint**, **Vite build**, & **18+15 E2E CDP** (`[ADA]`), serta otomatisasi CI (`[RENCANA]`).
4. **Aplikasi Mobile (`mobile/ebook_store/`):** Analisis statis **`flutter analyze`** dan **26 file `*_test.dart`** (`Dart ^3.12.0`, `[ADA]`; re-run & E2E perangkat fisik `[RENCANA]`).
5. **Integrasi Layanan Eksternal (`[ADA]` Test Mode / `[RENCANA]` Live Prod):** Supabase Auth (JWT), Supabase Storage bucket privat (*signed URL*), PostgreSQL Supabase via Prisma 7, serta webhook Xendit Dynamic QRIS (`test:cloud` 4/4 & E2E live 2 Des).
6. **Modul SPK SAW (`[ADA]`):** 28 tes Vitest SAW (`saw.service.test.ts`, `saw-routes.test.ts`, `admin-routes.test.ts`) + pembuktian DB live Excel/Jupyter 11 Des (11/11 PASS).

---

## 2. Piramida & Lapisan Pengujian

| Lapisan | Target Komponen | Alat / Framework | Status |
| :--- | :--- | :--- | :--- |
| **Unit Test** | Logika murni SAW, validasi Zod, kalkulasi total pesanan, payment, akses PDF, ulasan, cache, sanitasi | Vitest `^5.1.0` (`backend/vitest.config.ts`), `node:test` (`admin-web`) | `[ADA]` (13 file unit backend + 2 skrip `admin-web`) |
| **Integration / API Test** | Endpoint REST `/api/v1/*`, otorisasi RBAC (`401`/`403`), transaksi Prisma, webhook idempoten, `EbookAccess`, `upload-pdf-url` | Vitest `^5.1.0` + Supertest `^7.3.2`, `verify-cloud-live.ts` | `[ADA]` (8 file integrasi backend + `test:cloud` / re-run 6–13 Des `[RENCANA]`) |
| **Widget / UI Test** | Komponen UI Flutter (`mobile/ebook_store` 10 modul), komponen React `admin-web` & `pengunjung-web` | `flutter_test` (mobile); component test web `[RENCANA]` | `[ADA]` (26 file mobile) / `[RENCANA]` (component test UI web) |
| **Security & Static Check** | Linting (`eslint`, `flutter analyze`), typecheck (`tsc --noEmit`), `prisma validate`, `security-check.mjs`, SAW Excel/Jupyter | ESLint, TypeScript, Flutter Analyzer, Prisma CLI, `security-check.mjs` | `[ADA]` (ESLint backend & pentest live `[RENCANA]`) |
| **End-to-End (E2E) Test** | Alur lengkap login → katalog → checkout QRIS → webhook → akses & baca PDF di in-app reader | Headless Chrome CDP (`pengunjung-web` 18+15), `smoke-e2e-crud.ts` | `[ADA]` (`pengunjung-web`) / `[RENCANA]` (`admin-web` & perangkat Android fisik) |

---

## 3. Konfigurasi & Prinsip Pengujian Wajib

### 3.1 Konfigurasi Aktual Backend (`[ADA]`)
Berdasarkan [`backend/vitest.config.ts`](../../backend/vitest.config.ts):
- `environment: 'node'`
- `include: ['tests/**/*.test.ts']`
- Seluruh import relatif di file `.ts` (termasuk file tes) wajib memakai ekstensi `.js` (konvensi ESM `"type": "module"`).

### 3.2 Lima Prinsip Pengujian Wajib (`AGENTS.md`)
1. Tidak ada klaim fitur selesai tanpa implementasi **dan** pengujian yang benar-benar dijalankan.
2. Tidak ada endpoint palsu atau tombol tanpa aksi.
3. Data placeholder/uji wajib berlabel **`"DATA SIMULASI"`**.
4. SPK SAW hanya dihitung di backend; bobot mentah dari klien publik tidak dipercaya.
5. Otorisasi ditegakkan di backend (verifikasi token JWT + role); menyembunyikan menu di UI hanya kosmetik.

---

## 4. Strategi Pengujian per Modul Bisnis & Gate Keluar

### 4.1 Strategi per Modul (`[RENCANA]`)
- **Autentikasi & RBAC:** Verifikasi token Supabase Auth, penolakan `401` tanpa/kedaluwarsa token, penolakan `403` untuk non-`ADMIN` pada `/api/v1/admin/*`, serta pencegahan eskalasi `role`.
- **Katalog & Kategori:** Filter `isActive = true`, paginasi, penolakan hapus kategori ber-e-book (`onDelete: Restrict`), serta memastikan `storagePath` PDF privat tidak terekspos.
- **Pesanan & Checkout:** Perhitungan `totalAmount` dan `unitPrice` murni dari `Ebook.price` di database, pencegahan duplikasi item (`@@unique([orderId, ebookId])`), dan pencegahan pembelian ulang `EbookAccess` aktif.
- **Pembayaran & Webhook:** Verifikasi signature webhook (`401`), kecocokan nominal (`400`), *idempotency* pengiriman ganda (`200`), dan atomisitas `prisma.$transaction` (`Payment -> VERIFIED`, `Order -> PAID`, `Transaction`, `EbookAccess`).
- **Akses E-Book & Signed URL:** Verifikasi `EbookAccess` dan `!isRevoked` sebelum menerbitkan *signed URL* sementara, serta blokir akses bila dicabut Admin (`403`).
- **SPK SAW:** Pengujian fungsi murni terhadap [`perhitungan-manual.md`](../03-saw/perhitungan-manual.md) dengan toleransi $10^{-6}$, *tie-breaker* judul A–Z, serta pencegahan `NaN`/`Infinity`.
- **Dashboard & Laporan Admin:** Konsistensi agregasi penjualan dari `Transaction`/`Order` berstatus `PAID` dan validasi konfigurasi bobot (`Σ = 1.0`).

### 4.2 Kriteria Penerimaan per Fase (`project-plan.md`)
- **Gate 1 (Backend):** Unit test SAW & modul bisnis + integration test Supertest PASS + uji konektivitas DB & migrasi Prisma.
- **Gate 2 (Admin Web):** `npm run lint` & `npm run build` PASS + verifikasi alur manajemen katalog, PDF privat, bobot SAW, dan pencabutan akses.
- **Gate 3 (Mobile & Pengunjung Web):** `flutter analyze` & `flutter test` PASS + `pengunjung-web` lint/build PASS + verifikasi alur E2E transaksi dan in-app reader.
- **Gate 4 (Pra-Rilis):** Seluruh skenario pada [`test-cases.md`](./test-cases.md) dan [`security-testing.md`](./security-testing.md) lulus tanpa temuan kritis.

---

## 5. Status Pengujian Aktual (`docs/09-testing/test-results.md`)

- **Backend:** **21 file / 191 kasus** Vitest (185/185 lulus 5 Des + 6 kasus baru 6–7 Des menunggu re-run) + `test:cloud` 4/4 (27 Nov) `[ADA]`.
- **Admin Web:** `eslint`, `tsc --noEmit`, `vite build`, & `npm test` (19/19 lulus 5 Des + 2 subtes `upload-pdf-url` 7 Des menunggu re-run) `[ADA]`; component test & E2E live `[RENCANA]`.
- **Pengunjung Web:** `eslint`, `typecheck`, `vite build` (6 Des) + 18/18 E2E simulasi & 15/15 E2E live (2 Des) `[ADA]`; re-run 7–13 Des & CI `[RENCANA]`.
- **Mobile:** `flutter analyze` PASS & **26 file `*_test.dart`** (24 file / 136/136 lulus 5–6 Des + 2 file `a71bdbc` menunggu re-run) `[ADA]`; E2E fisik `[RENCANA]`.
- **SAW Proof & Security:** Excel/Jupyter 11 Des (11/11 PASS) & `security-check.mjs` (1028 file, 0 kebocoran) `[ADA]`.
