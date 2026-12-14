# Rencana Proyek (`Project Plan`)

**Status:** `[ADA]` (Fase 0, Fase 1 Backend termasuk `upload-pdf-url`, Fase 2 Admin Web, & Fase 3 Pengunjung Web + Mobile remote default telah diimplementasikan beserta manifest deployment `vercel.json` & `render.yaml`, `@vercel/analytics` & `@vercel/speed-insights`, pembuktian SAW Excel/Python 11 Des, sinkronisasi 5 `.drawio` 10 Des, serta guard keamanan `security-check.mjs`; pengujian otomatis diverifikasi 5–6 Des 2026 sebelum penambahan kasus uji commit `a71bdbc`, `e6e102d`, & `d7b8919`) | `[RENCANA]` (Fase 4: re-eksekusi tes pasca-commit 6–13 Des, uji E2E live penuh `admin-web` & perangkat `mobile`, perbaikan gap `BR-ACC-06` & drift `payments.provider`, CI/CD penuh, audit penetrasi runtime live & RLS detail Supabase, finalisasi Keputusan #5–#11, dan verifikasi runtime URL live produksi)

Dokumen ini menjadi panduan eksekusi resmi pengembangan **Sistem Informasi E-Commerce E-Book dan SPK (Metode SAW)** dengan merujuk pada sumber kebenaran utama [`docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md) serta aturan terkunci di [`AGENTS.md`](../../AGENTS.md).

---

## 1. Identitas Proyek & Pembagian Peran Tim (3 Orang)

### 1.1 Identitas Proyek

| Atribut | Keterangan | Status |
|---|---|---|
| **Nama Proyek** | Sistem Informasi E-Commerce E-Book dan SPK Berbasis Mobile (Metode SAW) | `[ADA]` |
| **Nama Aplikasi** | **BUKU KITA** *(diterapkan pada `admin-web`, `pengunjung-web`, `mobile/ebook_store`, & callback auth backend, plus aset logo di `assets/logo/`; pengesahan formal, logo final, & `applicationId` Android menunggu keputusan #8)* | `[ADA]` sebagian / `[RENCANA]` final |
| **Konteks Akademik** | Proyek Sains Data — Sistem Informasi / SPK (Universitas Putra Bangsa, kelas 2DSRA) | `[ADA]` |
| **Model Bisnis** | Single-Seller B2C (lihat [ADR-0001](../adr/0001-single-seller-b2c.md)) | `[ADA]` |
| **Aktor Sistem** | **Pelanggan** (*Customer* — termasuk akses publik **Pengunjung** sebelum login pada pemodelan UML/DFD) dan **Admin** | `[ADA]` |
| **Struktur Monorepo** | `backend/`, `web/admin-web/`, `web/pengunjung-web/`, `mobile/ebook_store/`, `docs/`, `design/`, `assets/`, `datasets/`, `notebooks/`, `scripts/` | `[ADA]` |

### 1.2 Pembagian Peran Tim (3 Orang)

Pembagian tanggung jawab dirancang agar ketergantungan antar-lapisan mengikuti urutan **Backend -> Admin Web -> Mobile & Pengunjung Web** ([ADR-0003](../adr/0003-admin-web-sebelum-mobile.md)):

| Peran Tim | Fokus Utama | Direktori Kepemilikan | Tanggung Jawab Kunci |
|---|---|---|---|
| **Anggota 1 — Backend, Database & SPK SAW Lead** | API, Basis Data, Autentikasi, Payment Gateway, Algoritma SAW | `backend/` | Merancang & memigrasi skema Prisma 7 ke PostgreSQL Supabase; verifikasi token Supabase Auth & RBAC; integrasi Supabase Storage bucket privat (signed URL); integrasi payment gateway & webhook idempoten; implementasi fungsi murni SAW & unit/integration test. |
| **Anggota 2 — Web Frontend Lead (Admin & Pengunjung)** | Antarmuka Administrasi & Portal Web Pelanggan | `web/admin-web/`, `web/pengunjung-web/` | Migrasi `admin-web` ke TypeScript + gaya Neo-Brutalism (3 zona intensitas); membangun dashboard, manajemen katalog/kategori/pelanggan, pemantauan order/payment, dan kontrol SAW; membangun portal pelanggan `pengunjung-web`. |
| **Anggota 3 — Mobile Flutter, QA & Dokumentasi Lead** | Aplikasi Android Pelanggan, Pengujian & Sinkronisasi Dokumen | `mobile/ebook_store/`, `docs/` | Mengimplementasikan `ebook_store` dengan Flutter + Riverpod + Dio; autentikasi, katalog, rekomendasi SAW, checkout, riwayat pembelian, dan *in-app PDF reader*; menyusun skenario uji terpadu serta menjaga sinkronisasi status `[ADA]`/`[RENCANA]` di `docs/`. |

---

## 2. Ruang Lingkup & Batasan Sistem (Single-Seller B2C, 2 Peran Akun / 3 Aktor Pemodelan)

Rincian lengkap ruang lingkup tersedia pada [`system-scope.md`](../01-project-overview/system-scope.md).

### 2.1 Dalam Ruang Lingkup (*In-Scope*)
- **Backend REST API (`backend/`):** Node.js + Express + TypeScript + Zod + Prisma 7 (ESM). Menangani autentikasi (verifikasi token Supabase Auth), otorisasi role (`CUSTOMER`, `ADMIN`), manajemen katalog/kategori, pesanan & pembayaran nyata (payment gateway), pencatatan transaksi, penerbitan hak akses (`EbookAccess`) dan *signed URL* PDF privat, serta perhitungan SPK SAW.
- **Admin Web (`web/admin-web/`):** React + TypeScript + Vite dengan desain Neo-Brutalism untuk pengelolaan katalog e-book, unggah file PDF ke bucket privat melalui backend, kategori, data pelanggan, pemantauan pesanan/pembayaran/transaksi, laporan penjualan, dan manajemen bobot SAW.
- **Klien Pelanggan — Mobile (`mobile/ebook_store/`) & Web (`web/pengunjung-web/`):**
  - Mobile Android berbasis Flutter + Riverpod + Dio untuk penjelajahan katalog, rekomendasi SAW, pembelian, riwayat, dan *in-app PDF reader*.
  - Portal web pelanggan (`web/pengunjung-web/`) dipertahankan sesuai keputusan #1 di [`keputusan-terbuka.md`](./keputusan-terbuka.md).
- **Database & Object Storage:** PostgreSQL Supabase dan Supabase Storage bucket **privat** untuk file PDF e-book.

### 2.2 Di Luar Ruang Lingkup (*Out-of-Scope*)
- Fitur marketplace multi-penjual / multi-vendor, komisi penjual, atau manajemen toko pihak ketiga ([ADR-0001](../adr/0001-single-seller-b2c.md)).
- Penjualan buku fisik, manajemen stok gudang, atau integrasi kurir pengiriman fisik.
- Perhitungan atau modifikasi skor SAW di sisi klien (`mobile` maupun `web`) ([ADR-0002](../adr/0002-backend-only-saw.md)).
- Dukungan resmi platform iOS/Desktop untuk aplikasi mobile pada fase awal (target utama adalah Android).
- Unduhan file PDF mentah secara bebas ke penyimpanan perangkat di luar *in-app reader* (sesuai keputusan #4 di [`keputusan-terbuka.md`](./keputusan-terbuka.md)).

---

## 3. Tahapan Pengembangan (`Backend -> Admin Web -> Mobile`)

```mermaid
flowchart LR
    F0["Fase 0: Fondasi Monorepo (ADA)"] --> F1["Fase 1: Backend API, DB & SAW (ADA)"]
    F1 --> G1{"Gate 1: Uji Konektivitas & Unit Test Backend"}
    G1 --> F2["Fase 2: Admin Web (ADA)"]
    F2 --> G2{"Gate 2: CRUD Data Nyata & Build PASS"}
    G2 --> F3["Fase 3: Mobile & Pengunjung Web (ADA)"]
    F3 --> F4["Fase 4: Pengujian Terpadu, Keamanan & Rilis Live (ADA sebagian / RENCANA)"]
```

### Fase 0 — Fondasi Monorepo & Kerangka Awal (`[ADA]`)
Kondisi aktual yang telah diverifikasi pada repository (lihat [`test-results.md`](../09-testing/test-results.md)):
- **Backend:** Express 5, TypeScript ESM, validasi env Zod, middleware error/rate-limit/auth dasar, helper Supabase Storage, endpoint `/api/v1/health`, `prisma/schema.prisma` (model `User`, `Category`, `Ebook`, `Order`, `OrderItem`, `Payment`, `Transaction`, `EbookAccess`), serta 5 unit test Vitest lulus.
- **Web & Mobile:** Kerangka awal Vite + React di `web/admin-web/` dan `web/pengunjung-web/`, serta kerangka Flutter di `mobile/ebook_store/` sudah tersedia.

### Fase 1 — Backend API, Migrasi DB, Transaksi & SPK SAW (`[ADA]`)
1. **Migrasi & Seed Database (`[ADA]`):** Skema **12 model & 4 enum** (`User`, `Category`, `Author`, `Ebook`, `Order`, `OrderItem`, `Payment`, `Transaction`, `EbookAccess`, `AuditLog`, `SawCriterion`, `EbookReview`), **4 migrasi SQL** ter-commit (`20261116000000_init/`, `20261126000000_add_saw_criteria/`, `20261203000000_add_ebook_reviews/`, `20261203120000_add_authors/`), serta skrip seeding berlabel `"DATA SIMULASI"` (`seed.ts` & `seed-data.ts`).
2. **Autentikasi & Otorisasi (`[ADA]`):** Middleware verifikasi JWT Supabase Auth (`authCache` + kill-switch `isActive`), endpoint publik `/api/v1/auth/public-config`, halaman callback verifikasi email non-API (`GET /`, `GET /auth/verified` via `auth-verification-page.ts` + CSP nonce + auto-sync), sinkronisasi profil `/api/v1/auth/sync`, manajemen profil `GET/PATCH /api/v1/users/me`, serta otorisasi `UserRole` (`CUSTOMER` / `ADMIN`).
3. **Katalog, Kategori, Penulis & Ulasan (`[ADA]`):** Endpoint publik `/api/v1/categories`, `/api/v1/ebooks`, `/api/v1/ebooks/:id` (tanpa bocor `storagePath`), modul ulasan `/api/v1/ebooks/:id/reviews` (`GET/POST`) & `DELETE .../reviews/me` (pembatasan pembeli sah #6 `[RENCANA]`), serta **seluruh endpoint Admin CRUD** (`/api/v1/admin/ebooks*` + `upload-cover` ke bucket publik `ebook-covers`, `upload-pdf` & direct signed upload `upload-pdf-url` ke `ebooks-private`, `/admin/categories*`, `/admin/authors*`).
4. **Pesanan, Pembayaran Webhook, Demo QRIS & Akses E-Book (`[ADA]`):** Endpoint `/api/v1/orders` (inisiasi Xendit Dynamic QRIS & alur gratis Rp 0), `/api/v1/orders/me`, `/api/v1/orders/:id`, pembatalan `POST /api/v1/orders/:id/cancel`, webhook payment gateway terverifikasi `x-callback-token` Xendit + HMAC-SHA512 & idempoten `/api/v1/payments/webhook`, utilitas `/api/v1/payments/demo-qris/*`, transaksi `/api/v1/transactions/my`, serta penerbitan *signed URL* privat **TTL default 300 detik** `/api/v1/ebooks/:id/access-url`.
5. **Modul SPK SAW (`[ADA]` / snapshot #11 `[RENCANA]`):** Implementasi fungsi murni SAW di backend (validasi bobot ketat `w_j > 0` untuk kriteria aktif & `Σ w_j = 1.0`, normalisasi Benefit/Cost tahan `0`, perhitungan preferensi `V_i`, tie-breaker deterministik judul A–Z & ID, persistensi `saw_criteria` 5 field dinamis, & TTL cache) beserta unit/integration test dan pembuktian data aktual pada [`datasets/saw/dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) & [`notebooks/saw/index.ipynb`](../../notebooks/saw/index.ipynb) (11 Des 2026); penyimpanan snapshot historis hasil SAW (`FR-S05` / Keputusan #11) tetap `[RENCANA]`.
6. **Dashboard, Operasional & Adaptasi Cloud Admin (`[ADA]`):** Endpoint agregasi ringkasan penjualan (`/admin/dashboard`, `/admin/reports/sales`), manajemen pelanggan/order/payment/access (`/admin/customers*`, `/admin/orders*` + `simulate-payment` & `access`, `/admin/accesses/:id`), serta adaptasi runtime Vercel (`src/app.ts`, `build:vercel`, pool `prisma.ts` `max:3`) dan Render (`render.yaml`).
- **Gate Keluar Fase 1:** Seluruh endpoint lulus `typecheck`, `build`, `prisma:validate`, unit & integration test (21 file Vitest / 191 kasus aktual; 185 tes lulus 5 Des + 2 tes callback `e6e102d` & 4 tes `upload-pdf-url` `d7b8919` perlu re-run), dan uji konektivitas `test:cloud` ke Supabase & Xendit Test Mode berhasil.

### Fase 2 — Admin Web (`web/admin-web/`) (`[ADA]` / E2E live `[RENCANA]`)
1. **Migrasi ke TypeScript & Desain Neo-Brutalism:** Mengonversi template `.jsx` ke `.tsx` + `tsconfig.json` dan menerapkan sistem desain neo-brutalism (3 zona intensitas).
2. **Autentikasi Admin:** Halaman login Supabase Auth dengan pengecekan role `ADMIN` oleh backend.
3. **Manajemen Katalog & Kategori:** Form CRUD kategori & e-book, unggah sampul & PDF privat, serta pengarsipan (`isActive`).
4. **Operasional Transaksi & Pelanggan:** Daftar pelanggan, pemantauan pesanan, status pembayaran, riwayat transaksi, serta kontrol pencabutan akses (`isRevoked`).
5. **Dashboard, Laporan & Kontrol SAW:** Visualisasi ringkasan penjualan, laporan periodik, dan konfigurasi/audit bobot SAW.
- **Gate Keluar Fase 2:** Admin Web dapat menginput katalog nyata ke database dan seluruh alur admin teruji terhadap backend aktif (`npm run lint` dan `npm run build` PASS).

### Fase 3 — Klien Pelanggan: Mobile (`ebook_store`) & Pengunjung Web (`pengunjung-web`) (`[ADA]` / E2E live perangkat mobile `[RENCANA]`)
1. **Mobile Flutter (`mobile/ebook_store/`):**
   - Menambahkan dan mengonfigurasi dependensi `flutter_riverpod`, `dio`, penyimpanan token aman, serta pembaca PDF *in-app*.
   - Mengimplementasikan alur registrasi/login, beranda & katalog, pencarian & filter kategori, halaman rekomendasi SPK SAW, keranjang & checkout payment gateway, riwayat pesanan/pembelian, dan *in-app PDF reader* via *signed URL*.
2. **Pengunjung Web (`web/pengunjung-web/`):**
   - Menyediakan antarmuka web pelanggan untuk katalog, detail e-book, rekomendasi SAW, alur pembelian, dan akses baca daring sesuai keputusan #1.
- **Gate Keluar Fase 3:** Seluruh skenario pelanggan di mobile dan web berjalan end-to-end dengan data nyata dari backend; `flutter analyze` dan `flutter test` PASS.

### Fase 4 — Pengujian Terpadu, Audit Keamanan & Deployment (`[ADA]` sebagian / `[RENCANA]` rilis live)
1. **Sudah `[ADA]`:** Audit secret repository (`node scripts/security-check.mjs`, 0 kebocoran pada 6 Des 2026) & `.githooks/pre-commit`; manifest deployment **Vercel Multi-Services** (`vercel.json` dengan pengecualian `/((?!_vercel/).*)`, `web/*/vercel.json`), telemetri `@vercel/analytics` & `@vercel/speed-insights` pada kedua web (8 Des), & blueprint alternatif **Render** (`render.yaml`) beserta panduan [`render-vercel-deploy.md`](../05-deployment/render-vercel-deploy.md); sinkronisasi penuh 5 file `.drawio` (10 Des) & pembuktian SAW Excel/Python (11 Des); serta distribusi APK Android melalui `AppDownloadSection` pada `web/pengunjung-web`.
2. **Masih `[RENCANA]`:** Re-eksekusi suite tes pasca-commit 6–13 Des (`e6e102d`, `a71bdbc`, `d7b8919`, `912c55f`, `980c584`), uji E2E live penuh untuk `admin-web` & perangkat `mobile`, perbaikan gap `BR-ACC-06` & drift `payments.provider`, audit penetrasi runtime live & RLS detail Supabase, penguncian final Keputusan #5–#11, CI/CD GitHub Actions penuh (`.github/workflows/ci.yml`), release signing keystore Android, serta verifikasi runtime URL publik produksi.

---

## 4. Jadwal & Milestone Akademik (`[ADA]` M2–M5 / `[ADA]` sebagian M1 & M6)

Jadwal disusun dalam rentang **12 minggu efektif** (dapat disesuaikan dengan kalender akademik semester berjalan):

| Milestone | Target Waktu | Fase Terkait | Keluaran Terukur (*Deliverables*) | Kriteria Penerimaan | Status |
|---|---|---|---|---|---|
| **M1 — Penyelarasan Keputusan & Migrasi DB** | Minggu 1–2 | Fase 1 | Penyelesaian keputusan terbuka (#5–#11), 4 migrasi Prisma SQL, seed `DATA SIMULASI`. | `prisma validate` & `prisma migrate` berhasil di Supabase; seluruh keputusan terkunci di `docs/`. | `[ADA]` sebagian *(migrasi & seed `[ADA]`; Keputusan #5–#11 `[RENCANA]`)* |
| **M2 — Backend Inti (Auth, Katalog, Storage)** | Minggu 3–4 | Fase 1 | Endpoint auth/RBAC, kategori, penulis, e-book, ulasan, dan upload (`upload-pdf`/`upload-pdf-url`)/signed URL bucket privat. | Uji integrasi Supertest PASS; endpoint admin menolak role `CUSTOMER` (`403`). | `[ADA]` |
| **M3 — Backend Transaksi & SPK SAW** | Minggu 5–6 | Fase 1 | Checkout (+ gratis Rp 0), webhook Xendit QRIS, penerbitan `EbookAccess`, fungsi murni SAW + laporan admin + bukti Excel/Python. | Unit test SAW identik dengan perhitungan manual; webhook idempoten & atomik. | `[ADA]` |
| **M4 — Admin Web Fungsional** | Minggu 7–8 | Fase 2 | `web/admin-web` berbasis TypeScript + Neo-Brutalism terhubung penuh ke API backend (`/admin/`). | Admin dapat membuat katalog/PDF nyata; `npm run lint`, `npm test`, & `npm run build` PASS. | `[ADA]` *(E2E live `[RENCANA]`)* |
| **M5 — Mobile `ebook_store` & `pengunjung-web`** | Minggu 9–10 | Fase 3 | Fitur lengkap pelanggan di Flutter (10 modul, Riverpod + Dio + `pdfrx`) & portal web pelanggan (13 rute, `pdfjs-dist`). | Alur registrasi -> beli -> bayar -> baca PDF berjalan dengan backend nyata. | `[ADA]` *(E2E perangkat mobile `[RENCANA]`)* |
| **M6 — Pengujian Terpadu, Audit & Demo** | Minggu 11–12 | Fase 4 | Laporan hasil uji (`test-results.md`), audit keamanan (`security-check.mjs`), manifest deploy, dan paket demo/presentasi. | Seluruh cek otomatis PASS; nol kebocoran kredensial; semua `[RENCANA]` terverifikasi. | `[ADA]` sebagian / `[RENCANA]` *(re-run 6–13 Des & rilis live)* |

---

## 5. Risiko & Mitigasi

| ID | Risiko | Kategori | Dampak | Probabilitas | Rencana Mitigasi |
|---|---|---|---|---|---|
| **R-01** | **Kebocoran file PDF e-book** akibat bucket publik atau signed URL kedaluwarsa terlalu lama | Keamanan | Tinggi | Sedang | Pastikan bucket Supabase Storage disetel **privat**; terbitkan *signed URL* berdurasi pendek hanya setelah verifikasi `EbookAccess` aktif (`!isRevoked`) di backend; gunakan *in-app reader*. |
| **R-02** | **Inkonsistensi hasil SAW** antara perhitungan manual, backend, dan tampilan klien | Teknis / Akademik | Tinggi | Sedang | Kunci perhitungan SAW hanya di backend ([ADR-0002](../adr/0002-backend-only-saw.md)); selesaikan keputusan #9 (3 vs 4 vs 5 kriteria); wajibkan unit test backend (`saw.service.test.ts`) serta validasi silang [`datasets/saw/dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) & [`notebooks/saw/index.ipynb`](../../notebooks/saw/index.ipynb). |
| **R-03** | **Kegagalan sinkronisasi webhook payment gateway** di lingkungan lokal/pengujian | Integrasi | Tinggi | Tinggi | Gunakan mode *sandbox* resmi payment gateway dengan verifikasi signature; sediakan dokumentasi tunneling lokal untuk uji webhook serta mekanisme *idempotency key* pada tabel `payments`/`transactions`. |
| **R-04** | **Ketidaksesuaian stack template** (`admin-web` & `pengunjung-web` dulu `.jsx`, `ebook_store` dulu tanpa Riverpod/Dio/`pdfrx`) | Teknis | Sedang | Rendah *(Termitigasi `[ADA]`)* | **Terselesaikan (`[ADA]`):** `admin-web` & `pengunjung-web` telah menggunakan TypeScript `^6.0.3`, dan `mobile/ebook_store` telah menggunakan `flutter_riverpod`, `dio`, `flutter_secure_storage`, serta `pdfrx`. |
| **R-05** | **Hambatan lingkungan Windows** (mis. symlink Flutter gagal atau command `EPERM` Node.js) | Lingkungan | Rendah | Sedang | Pastikan Windows Developer Mode aktif sebelum menjalankan `flutter analyze`/`build`; dokumentasikan langkah pemulihan di [`troubleshooting.md`](../10-maintenance/troubleshooting.md). |
| **R-06** | **Keterlambatan penentuan keputusan terbuka (#5–#11)** menghambat penguncian konfigurasi rilis final | Manajemen | Sedang | Sedang | Tetapkan penguncian seluruh keputusan terbuka sebelum rilis produksi final dan penyusunan laporan akhir akademik. |

---

## 6. Kriteria Selesai (*Definition of Done*)

Sebuah fitur atau fase baru dinyatakan selesai apabila memenuhi seluruh syarat berikut (selaras [`AGENTS.md`](../../AGENTS.md)):
1. Kode terimplementasi nyata di repository (bukan endpoint palsu, data mock tanpa label `"DATA SIMULASI"`, atau tombol tanpa aksi).
2. Otorisasi dan validasi input berjalan di sisi backend.
3. Pengujian otomatis relevan telah dijalankan dan lulus (`typecheck`, `lint`, `test`, `build`, `flutter analyze`, `flutter test`).
4. Status fitur pada dokumen terkait diperbarui dari `[RENCANA]` menjadi `[ADA]` beserta bukti file dan hasil perintah verifikasi.
