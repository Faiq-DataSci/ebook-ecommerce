# Dokumentasi Proyek — E-Book Store & SPK (Metode SAW)

## A. Pengantar Singkat

- **Apa proyek ini:** Sistem informasi e-commerce penjualan buku elektronik (`e-book`) berbasis *single-seller B2C* yang dilengkapi Sistem Pendukung Keputusan (`SPK SAW`) untuk rekomendasi `e-book`.
- **Tujuan sistem:** Mempermudah **Pelanggan** menemukan, membeli, dan membaca `e-book` secara aman di dalam aplikasi, serta membantu **Admin** mengelola katalog, transaksi, laporan penjualan, dan bobot rekomendasi secara terpusat.
- **Pengguna utama:** **Pelanggan** (`mobile/ebook_store` dan `web/pengunjung-web`) serta **Admin** (`web/admin-web`).
- **Status umum proyek:** Sebagian besar `[ADA]` (fondasi `backend/` dengan adaptasi serverless Vercel/Render, callback verifikasi email `GET /` & `GET /auth/verified`, serta direct signed upload PDF `POST /admin/ebooks/upload-pdf-url`, REST API inti & Admin CRUD lengkap dengan **21 file Vitest / 191 kasus uji aktual** — 185/185 tes lulus pada verifikasi 5 Des 2026 ditambah 2 kasus uji callback `e6e102d` 6 Des & 4 kasus uji `upload-pdf-url` `d7b8919` 7 Des yang perlu dijalankan ulang, skema 12 model & 4 migrasi SQL di PostgreSQL Supabase, ulasan & rating e-book, Admin CRUD penulis, skrip seeding `"DATA SIMULASI"`, Xendit Dynamic QRIS + demo QRIS, 2 bucket Supabase Storage: privat `ebooks-private` TTL default **300 detik** & publik `ebook-covers`, pembuktian SAW data aktual `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb` 11 Des 2026, antarmuka `web/admin-web` Neo-Brutalism `BUKU KITA Admin Console` di subpath `/admin/` tanpa kotak demo login di `LoginForm.tsx` + `@vercel/analytics` & `@vercel/speed-insights` dengan `lint`, `build`, & **19/19 tes lulus** pada 5–6 Des + 2 subtes baru `d7b8919` perlu re-run, etalase `web/pengunjung-web` `BUKU KITA` **13 rute** termasuk `/cart`, `/checkout`, `/recommendations`, `/demo-qris-scanner`, `MobileBottomNav`, ulasan, PDF canvas `pdfjs-dist`, `AppDownloadSection` unduh APK Android + QR, transisi halaman `gsap`, `@vercel/analytics` & `@vercel/speed-insights`, & fix layout auth/pagination katalog, aplikasi `mobile/ebook_store` `BUKU KITA` **10 modul fitur** termasuk `reviews`, `RegisterVerificationDialog`, session recovery, encoder matriks QRIS Dart + Demo QRIS Pay Sheet, & simpan progres baca lokal dengan default remote REST API/Supabase dan **26 file `*_test.dart`** — verifikasi terakhir 5–6 Des: `flutter analyze` 0 isu & 24 file / 136/136 tes lulus sebelum 2 file baru commit `a71bdbc` ditambahkan, manifest deployment `vercel.json` Multi-Services & `render.yaml`, audit keamanan `security-check.mjs` 0 kebocoran pada verifikasi 6 Des, sinkronisasi penuh **5 file `.drawio` (44 halaman)** untuk 12 model & 3 aktor pada 10 Des 2026, aset logo `assets/logo/`, serta **63 halaman** desain visual FigCraft di `design/`). Sebagian `[RENCANA]` (re-eksekusi tes pasca-commit 6–13 Des, uji E2E live lintas platform penuh mencakup `admin-web` & perangkat `mobile`, perbaikan gap `BR-ACC-06`, migrasi perbaikan drift `payments.provider`, CI/CD penuh, audit penetrasi runtime live & RLS detail Supabase, finalisasi Keputusan #5–#11, dan verifikasi runtime URL live produksi).
- **Sumber kebenaran utama:** [`docs-proyek-ebook-ecommerce.md`](./docs-proyek-ebook-ecommerce.md).

---

## B. Mulai dari Sini

| Saya ingin... | Baca dokumen ini |
|---|---|
| Memahami proyek secara umum | [`docs-proyek-ebook-ecommerce.md`](./docs-proyek-ebook-ecommerce.md) |
| Memahami kebutuhan bisnis & fungsional | [`01-project-overview/`](./01-project-overview/project-overview.md) dan [`requirements.md`](./00-project/requirements.md) |
| Memahami desain dan diagram sistem | [`01-design/`](./01-design/use-case-diagram.md) |
| Memahami arsitektur | [`02-architecture/`](./02-architecture/system-architecture.md) |
| Memahami API (OpenAPI 3.1 & rancangan lama) | [`02-api/`](./02-api/api-overview.md) dan [`05-api/`](./05-api/api-overview.md) |
| Memahami metode SAW | [`03-saw/`](./03-saw/saw-method.md) |
| Memahami database | [`erd.md`](./01-design/erd.md) dan [`04-database/`](./04-database/database-design.md) |
| Menjalankan proyek secara lokal | [`08-development/`](./08-development/installation.md) |
| Menguji proyek | [`09-testing/`](./09-testing/testing-strategy.md) |
| Memeriksa keamanan | [`07-security/`](./07-security/security-overview.md) |
| Memahami keputusan teknis & terbuka | [`adr/`](./adr/0001-single-seller-b2c.md) dan [`keputusan-terbuka.md`](./00-project/keputusan-terbuka.md) |

---

## C. Peta Dokumentasi Lengkap

Struktur aktual folder pada `docs/`:

```text
docs/
├── 00-project/
├── 01-project-overview/
├── 01-design/
├── 02-architecture/
├── 02-api/
├── 03-business-process/
├── 03-saw/
├── 04-database/
├── 04-testing/
├── 05-api/
├── 05-deployment/
├── 06-modules/
├── 07-security/
├── 08-development/
├── 09-testing/
├── 10-maintenance/
├── adr/
└── diagram/
```

| Folder | Tujuan | Dokumen Utama | Status Dokumentasi |
|---|---|---|---|
| **`00-project/`** | Rencana kerja, spesifikasi kebutuhan, dan keputusan terbuka | [`project-plan.md`](./00-project/project-plan.md), [`requirements.md`](./00-project/requirements.md), [`keputusan-terbuka.md`](./00-project/keputusan-terbuka.md) | `[ADA]` dokumen & fitur inti / `[RENCANA]` keputusan terbuka & rilis live |
| **`01-project-overview/`** | Ringkasan, kebutuhan bisnis, ruang lingkup, stakeholder, metrik, glosarium | [`project-overview.md`](./01-project-overview/project-overview.md), [`business-requirements.md`](./01-project-overview/business-requirements.md), [`system-scope.md`](./01-project-overview/system-scope.md) | `[ADA]` dokumen & fitur inti / `[RENCANA]` fitur terbuka |
| **`01-design/`** | Diagram UML/Mermaid, arsitektur, ERD terkini, DFD, keterlacakan | [`architecture.md`](./01-design/architecture.md), [`erd.md`](./01-design/erd.md), [`use-cases.md`](./01-design/use-cases.md), [`dfd.md`](./01-design/dfd.md) | `[ADA]` dokumen & implementasi inti / `[RENCANA]` snapshot SAW & gap arsip |
| **`02-architecture/`** | Arsitektur sistem, aplikasi monorepo, perbandingan stack | [`system-architecture.md`](./02-architecture/system-architecture.md), [`technology-stack.md`](./02-architecture/technology-stack.md) | `[ADA]` dokumen & arsitektur inti |
| **`02-api/`** | Spesifikasi OpenAPI 3.1, autentikasi, konvensi, error, kontrak webhook | [`api-spec.yaml`](./02-api/api-spec.yaml), [`api-overview.md`](./02-api/api-overview.md), [`webhook-contract.md`](./02-api/webhook-contract.md) | `[ADA]` spesifikasi, endpoint bisnis inti, ulasan, demo QRIS & Admin CRUD lengkap |
| **`03-business-process/`** | Alur proses Pelanggan, Admin, dan siklus transaksi | [`customer-workflow.md`](./03-business-process/customer-workflow.md), [`transaction-workflow.md`](./03-business-process/transaction-workflow.md) | `[ADA]` dokumen alur & implementasi backend / `[RENCANA]` snapshot SAW #11 |
| **`03-saw/`** | Metodologi SAW dan perhitungan manual dataset uji | [`saw-method.md`](./03-saw/saw-method.md), [`perhitungan-manual.md`](./03-saw/perhitungan-manual.md) | `[ADA]` metode, kalkulator backend, `saw_criteria`, dataset uji, serta bukti Excel (`datasets/saw/dataset_saw.xlsx`) & Python (`notebooks/saw/index.ipynb`) |
| **`04-database/`** | Rancangan konseptual database & kamus data | [`database-design.md`](./04-database/database-design.md), [`data-dictionary.md`](./04-database/data-dictionary.md) | `[ADA]` skema 12 model & 4 migrasi SQL |
| **`04-testing/`** | Laporan pengujian struktur lama (referensi historis) | [`test-report.md`](./04-testing/test-report.md) | `[ADA]` arsip awal |
| **`05-api/`** | Rancangan endpoint API tahap awal (referensi transisi) | [`api-overview.md`](./05-api/api-overview.md), [`api-endpoints.md`](./05-api/api-endpoints.md) | `[ADA]` referensi transisi (acuan kanonik di `02-api/`) |
| **`05-deployment/`** | Panduan deployment sistem (Vercel Multi-Services & Render Blueprint) | [`deployment.md`](./05-deployment/deployment.md), [`render-vercel-deploy.md`](./05-deployment/render-vercel-deploy.md) | `[ADA]` manifest `vercel.json` & `render.yaml` / `[RENCANA]` verifikasi live produksi |
| **`06-modules/`** | Deskripsi tanggung jawab per modul aplikasi | [`authentication.md`](./06-modules/authentication.md), [`ebook-catalog.md`](./06-modules/ebook-catalog.md), [`ebook-access.md`](./06-modules/ebook-access.md) | `[ADA]` modul inti & Admin CRUD lengkap |
| **`07-security/`** | Kebijakan dan pedoman keamanan sistem | [`security-overview.md`](./07-security/security-overview.md), [`security-guidelines.md`](./07-security/security-guidelines.md) | `[ADA]` pedoman & kontrol runtime aplikasi / `[RENCANA]` audit penetrasi live & RLS detail |
| **`08-development/`** | Panduan instalasi, konfigurasi `.env`, dan konvensi kode | [`installation.md`](./08-development/installation.md), [`coding-conventions.md`](./08-development/coding-conventions.md) | `[ADA]` panduan |
| **`09-testing/`** | Strategi uji, skenario uji, dan hasil validasi aktual | [`testing-strategy.md`](./09-testing/testing-strategy.md), [`test-cases.md`](./09-testing/test-cases.md), [`test-results.md`](./09-testing/test-results.md) | `[ADA]` hasil backend, `admin-web`, `pengunjung-web`, & `mobile` / `[RENCANA]` re-run pasca-commit 6–13 Des & E2E live penuh |
| **`10-maintenance/`** | Pemecahan masalah dan panduan pemeliharaan | [`troubleshooting.md`](./10-maintenance/troubleshooting.md), [`maintenance-guide.md`](./10-maintenance/maintenance-guide.md) | `[ADA]` panduan |
| **`adr/`** | *Architecture Decision Records* proyek | [`0001-single-seller-b2c.md`](./adr/0001-single-seller-b2c.md), [`0002-backend-only-saw.md`](./adr/0002-backend-only-saw.md), [`0003-admin-web-sebelum-mobile.md`](./adr/0003-admin-web-sebelum-mobile.md), [`0004-supabase-auth.md`](./adr/0004-supabase-auth.md), [`0005-payment-gateway-nyata.md`](./adr/0005-payment-gateway-nyata.md), [`0006-pdf-storage-privat-signed-url.md`](./adr/0006-pdf-storage-privat-signed-url.md), [`0007-pengunjung-web-dipertahankan.md`](./adr/0007-pengunjung-web-dipertahankan.md) | `[ADA]` 7 keputusan terkunci |
| **`diagram/`** | Diagram Draw.io editable & laporan audit diagram | [`diagram/README.md`](./diagram/README.md), [`diagram-audit-report.md`](./diagram/diagram-audit-report.md) | `[ADA]` 5 file `.drawio` (44 hal, sinkron penuh 12 tabel termasuk `authors` & `ebook_reviews` serta 3 aktor pada 10 Des 2026) / `[RENCANA]` snapshot SAW #11 & keputusan entitas terpisah `publishers` |

---

## D. Aturan Membaca Status

- **`[ADA]`**: Sudah tersedia secara nyata di repository (kode, konfigurasi, skema, dokumen, atau hasil pengujian yang telah dijalankan).
- **`[RENCANA]`**: Belum diimplementasikan di kode sumber, masih berupa rancangan, atau menunggu keputusan final.

> **Catatan Penting:**
> - Dokumen rancangan **bukan** bukti implementasi.
> - Fitur baru hanya boleh dilabeli `[ADA]` setelah kode dan pengujiannya benar-benar tersedia serta dijalankan.
> - Informasi yang masih menunggu konfirmasi pemilik proyek harus tetap berstatus `[RENCANA]`.

---

## E. Ringkasan Stack

| Area | Teknologi | Status Berdasarkan Bukti |
|---|---|---|
| **Backend** | Node.js, Express 5, TypeScript 7, Zod 4, Prisma 7 (ESM), Vitest 5 | `[ADA]` di `backend/package.json`, `src/`, dan **21 file test Vitest / 191 kasus uji aktual** (185/185 lulus pada verifikasi 5 Des 2026; +2 kasus callback `GET /` & `GET /auth/verified` `e6e102d` & +4 kasus `POST /admin/ebooks/upload-pdf-url` `d7b8919` perlu dijalankan ulang); endpoint bisnis inti, callback verifikasi email Supabase (`auth-verification-page.ts`), Xendit Dynamic QRIS + demo QRIS, TTL cache, adaptasi serverless Vercel (`build:vercel`, `src/app.ts`), dan Admin CRUD lengkap `[ADA]` |
| **Database** | PostgreSQL Supabase | `[ADA]` skema **12 model & 4 enum** di `backend/prisma/schema.prisma`, **4 migrasi SQL** ter-commit (`20261116000000_init/`, `20261126000000_add_saw_criteria/`, `20261203000000_add_ebook_reviews/`, `20261203120000_add_authors/`), pool serverless adaptif (`prisma.ts`), serta skrip `seed.ts` & fixtures `seed-data.ts` |
| **Storage** | Supabase Storage privat (`signed URL`) & bucket sampul publik | `[ADA]` helper di `backend/src/integrations/storage/supabase-storage.ts`; bucket privat `ebooks-private` (`public: false`, PDF maks 25 MB, validasi `%PDF-`) dengan signed URL **TTL default 300 detik (5 menit)** + signed upload URL (`upload-pdf-url`) serta bucket publik `ebook-covers` (JPEG/PNG/WebP maks 5 MB) |
| **Admin Web** | React 19, TypeScript 6, Vite 8, `@vercel/analytics`, `@vercel/speed-insights` (Neo-Brutalism) | `[ADA]` konsol `BUKU KITA Admin Console` di `web/admin-web/src/` pada subpath `/admin/` (`vite.config.ts` `base: '/admin/'`, `web/admin-web/vercel.json`, auto same-origin `/api/v1`): Login RBAC (kotak `login-simulation-hint` / tombol 1-klik dihapus pada commit `32bf68e`), Dashboard, Katalog + upload cover/PDF (`upload-pdf-url`) + live preview, Kategori, Penulis (`/admin/authors`), Transaksi/Webhook + simulator pembayaran, Keuangan, Analitik, SPK SAW, Pelanggan, Pengaturan, serta telemetri `@vercel/analytics` & `@vercel/speed-insights` (8 Des); `lint`, `tsc`, `build`, & `npm test` (19/19 per 5–6 Des + 2 subtes `d7b8919` perlu re-run) PASS; fallback `"DATA SIMULASI"` di layanan operasional & `auth.service.ts` masih tersedia saat backend offline |
| **Pengunjung Web** | React 19, TypeScript 6, Vite 8, `gsap`, `motion`, `pdfjs-dist`, `@vercel/analytics`, `@vercel/speed-insights` (Neubrutalism) | `[ADA]` etalase pelanggan `BUKU KITA` **13 rute** di `web/pengunjung-web/src/` (termasuk `/cart`, `/checkout`, `/recommendations`, `/demo-qris-scanner`), `MobileBottomNav`, ulasan/rating (`review.service.ts`), pembaca PDF canvas (`PdfPageCanvas.tsx` + `pdfjs-dist`), seksi unduh APK Android + QR SVG (`AppDownloadSection.tsx`, `VITE_ANDROID_APK_*`), animasi intro & transisi halaman (`src/components/transition/` berbasis `gsap`, menghormati `prefers-reduced-motion`), telemetri `@vercel/analytics` & `@vercel/speed-insights` (8 Des), perbaikan layout Login/Register (7 Des) & pagination katalog (13 Des), timeout API adaptif remote, & `vercel.json`; `typecheck`, `lint`, `build` PASS (6 Des sebelum commit 6–13 Des), 18/18 E2E simulasi & 15/15 E2E live PASS (2 Des 2026) |
| **Mobile** | Flutter, Dart 3.12, Riverpod, Dio, `flutter_secure_storage`, `pdfrx` (Android) | `[ADA]` aplikasi `BUKU KITA` **10 modul fitur** (`splash`, `auth` + guest guard + `RegisterVerificationDialog` + session expiry recovery di `dio_client.dart`, `home`, `catalog`, `recommendations`, `reviews`, `cart`, `checkout` + encoder matriks QRIS Dart & `DemoQrisPaySheet`, `library` + In-App PDF Reader `pdfrx`, simpan progres baca lokal, & wishlist, `profile_transactions`) di `mobile/ebook_store/lib/`; seluruh datasource default terhubung remote REST API & Supabase Auth (`api_config.dart`); kini **26 file `*_test.dart`** (+ `test/helpers/test_fakes.dart`; verifikasi terakhir 5–6 Des: `flutter analyze` 0 isu & 24 file / 136/136 tes lulus sebelum 2 file baru `a71bdbc` ditambahkan) |
| **SPK** | Metode SAW di `backend/` + bukti Excel & Python | `[ADA]` kalkulator SAW (`saw.service.ts`), persistensi kriteria & bobot di tabel `saw_criteria` (default 3 kriteria simulasi dengan dukungan 5 field dinamis; DB live 4 aktif `C1..C4` + 1 non-aktif `C5`), endpoint rekomendasi & bobot admin, dataset uji cocok `perhitungan-manual.md`, serta pembuktian data aktual pada [`datasets/saw/dataset_saw.xlsx`](../datasets/saw/dataset_saw.xlsx) & [`notebooks/saw/index.ipynb`](../notebooks/saw/index.ipynb) (11 Des 2026) |
| **Deployment** | Vercel Multi-Services & Render Blueprint | `[ADA]` konfigurasi di root `vercel.json` (3 service dalam 1 domain: `/api/*`, `/auth/verified`, `/admin/*`, `/((?!_vercel/).*)` + security headers), telemetri `@vercel/analytics` & `@vercel/speed-insights`, `render.yaml`, `web/*/vercel.json`, & panduan [`render-vercel-deploy.md`](./05-deployment/render-vercel-deploy.md) / `[RENCANA]` verifikasi runtime URL live produksi & penguncian final Keputusan #10 |
| **Desain Visual** | FigCraft (`.figcraft`) & Aset Logo | `[ADA]` 3 dokumen native di `design/` (`admin-web`: 21 hal, `pengunjung-web`: **22 hal**, `mobile-app`: 20 hal — total **63 halaman** + snapshot PNG) serta aset logo kerja di `assets/logo/` & infografik di `assets/image/` |

---

## F. Tautan Penting

- **Sumber Kebenaran Proyek:** [`docs-proyek-ebook-ecommerce.md`](./docs-proyek-ebook-ecommerce.md)
- **Rencana Proyek & Requirements:** [`project-plan.md`](./00-project/project-plan.md) | [`requirements.md`](./00-project/requirements.md)
- **Keputusan Terbuka & ADR:** [`keputusan-terbuka.md`](./00-project/keputusan-terbuka.md) | [`adr/`](./adr/0001-single-seller-b2c.md)
- **Desain & API:** [`01-design/`](./01-design/architecture.md) | [`api-spec.yaml`](./02-api/api-spec.yaml) | [`webhook-contract.md`](./02-api/webhook-contract.md)
- **Database & SAW:** [`erd.md`](./01-design/erd.md) | [`saw-method.md`](./03-saw/saw-method.md) | [`perhitungan-manual.md`](./03-saw/perhitungan-manual.md)
- **Pengujian & Keamanan:** [`test-cases.md`](./09-testing/test-cases.md) | [`test-results.md`](./09-testing/test-results.md) | [`security-overview.md`](./07-security/security-overview.md)
- **Setup, Deployment & Pemeliharaan:** [`installation.md`](./08-development/installation.md) | [`deployment.md`](./05-deployment/deployment.md) | [`render-vercel-deploy.md`](./05-deployment/render-vercel-deploy.md) | [`troubleshooting.md`](./10-maintenance/troubleshooting.md)

---

## G. Kontribusi Dokumentasi

1. Perbarui dokumentasi terkait setiap kali ada perubahan fitur atau arsitektur.
2. Selalu gunakan label status `[ADA]` atau `[RENCANA]` secara jujur dan konsisten.
3. Dilarang memasukkan secret, token, API key, URL database, atau isi `.env`.
4. Periksa seluruh tautan Markdown relatif sebelum melakukan *commit*.
5. Sinkronkan dokumentasi dengan kondisi implementasi aktual di `backend/`, `web/`, dan `mobile/`.
6. Catat keputusan arsitektur penting sebagai ADR atau pada [`keputusan-terbuka.md`](./00-project/keputusan-terbuka.md).
7. Dilarang mengklaim hasil pengujian tanpa benar-benar menjalankannya.
