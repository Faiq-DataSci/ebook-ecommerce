# Design Assumptions, Conflicts, and Gaps (`design-assumptions-and-gaps.md`)

**Status:** `[ADA]` (4 keputusan terkunci, 7 ADR aktif, skema Prisma 12 model/4 migrasi, & implementasi inti 4 lapis) | `[RENCANA]` (penguncian formal keputusan terbuka #5–#10, fitur opsional #11, celah kode `BR-ACC-06` & drift migrasi `payments.provider`, serta penyelarasan dokumen lintas folder gelombang berikutnya).

Dokumen ini merangkum asumsi desain, konflik antar dokumen yang ditemukan selama audit `docs/01-design/`, dependensi keputusan terbuka pada [`docs/00-project/keputusan-terbuka.md`](../00-project/keputusan-terbuka.md), serta risiko desain beserta dampak keterlambatannya.

---

## 1. Keputusan Sudah Terkunci (`[ADA]`)

Keputusan berikut telah dikonfirmasi dan menjadi dasar mutlak seluruh desain pada `docs/01-design/`:

| No | Keputusan Terkunci | Referensi | Implikasi Desain |
|---|---|---|---|
| **#1** | **Portal `web/pengunjung-web/` dipertahankan** | `keputusan-terbuka.md` #1 | Seluruh diagram komponen, aliran data, dan keterlacakan pelanggan mencakup baik `mobile/ebook_store` maupun `web/pengunjung-web`. |
| **#2** | **Autentikasi memakai Supabase Auth + verifikasi JWT di backend** | `keputusan-terbuka.md` #2 | Desain memakai model `User` dengan `supabaseUserId` (tanpa `password_hash` di database aplikasi); backend memverifikasi JWT sebelum mengakses database. |
| **#3** | **Pembayaran memakai Payment Gateway nyata sejak awal** | `keputusan-terbuka.md` #3 | Desain wajib mencakup inisiasi pembayaran eksternal dan webhook terverifikasi *signature* yang idempoten. |
| **#4** | **Akses PDF hanya via *In-App Reader* & *Signed URL* privat** | `keputusan-terbuka.md` #4 | Bucket Supabase Storage wajib privat; tidak ada unduhan publik bebas; akses hanya setelah verifikasi `EbookAccess` aktif (`!isRevoked`). |
| **ADR-1** | **Model bisnis Single-Seller (B2C)** | `adr/0001-single-seller-b2c.md` | Tidak ada entitas toko/vendor; aktor manusia terdiri dari **Pengunjung** (publik/guest), **Pelanggan** (`CUSTOMER`), dan **Admin** (`ADMIN`). |
| **ADR-2** | **Perhitungan SAW hanya di backend** | `adr/0002-backend-only-saw.md` | Klien tidak pernah menghitung skor SAW atau mengirim bobot mentah yang langsung dipercaya. |
| **ADR-3** | **Urutan pengembangan: Backend -> Admin Web -> Mobile** | `adr/0003-admin-web-sebelum-mobile.md` | Kontrak API dan skema data distabilkan di backend sebelum UI penuh dibangun. |
| **ADR-4** | **Supabase Auth & Verifikasi JWT di Backend** | `adr/0004-supabase-auth.md` | Middleware `authenticate` memverifikasi JWT (`authCache` 30 dtk) + *kill-switch* `isActive` + callback email `/auth/verified`. |
| **ADR-5** | **Pembayaran Payment Gateway Nyata (Xendit Dynamic QRIS)** | `adr/0005-payment-gateway-nyata.md` | Checkout (`POST /orders`) menginisiasi Dynamic QRIS Test Mode (plus Demo QRIS & jalur gratis `Rp 0`), diverifikasi webhook `timingSafeEqual` idempoten. |
| **ADR-6** | **PDF Storage Privat & Signed URL (*In-App Reader*)** | `adr/0006-pdf-storage-privat-signed-url.md` | Bucket privat `ebooks-private` (TTL 300 dtk via `GET /ebooks/:id/access-url`), dibaca di `pdfrx`/`pdfjs-dist`; unggah PDF via `upload-pdf-url`. |
| **ADR-7** | **Portal Pengunjung Web Dipertahankan** | `adr/0007-pengunjung-web-dipertahankan.md` | Portal `web/pengunjung-web` (100% TypeScript, 13 rute penuh) dan gaya Neo-Brutalism diterapkan lintas 3 klien + 63 halaman FigCraft. |

---

## 2. Keputusan Terbuka (`[ADA]` Implementasi Kerja / `[RENCANA]` Penguncian Final)

Keputusan berikut masih memerlukan penetapan/penguncian formal di [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md); status implementasi kerjanya dicatat secara jujur:

| No | Topik Keputusan Terbuka (`keputusan-terbuka.md`) | Status Implementasi Saat Ini | Dampak pada Desain Sistem (`docs/01-design/`) |
|---|---|---|---|
| **#5** | **Pengubahan Bobot SAW:** Hanya admin atau juga pelanggan (mis. preset)? | `[ADA]` sebagian (admin-only aktif di `GET/PUT /admin/saw/weights`); preset pelanggan `[RENCANA]` | Menentukan apakah endpoint `GET /api/v1/recommendations/saw` menerima parameter preset dan apakah `UC-C06` memiliki alur pemilihan preferensi. |
| **#6** | **Ulasan & Rating:** Cakupan fitur ulasan/rating (siapa boleh memberi rating, moderasi, pengaruh ke SAW). | `[ADA]` sebagian (`EbookReview` + `GET/POST/DELETE /ebooks/:id/reviews` + `isVerifiedPurchase` + update `ratingAvg`); pembatasan pembeli sah & moderasi admin `[RENCANA]` | Menentukan aturan otorisasi tulis ulasan (semua user login vs pembeli sah saja) serta endpoint/UI moderasi admin. |
| **#7** | **Kebijakan E-Book Tanpa Rating:** Perlakuan skor SAW untuk e-book baru (`ratingAvg = 0`). | `[ADA]` sebagian (normalisasi aman pembagi nol -> `0` berjalan di `saw.service.ts`); penguncian kebijakan formal `[RENCANA]` | Menentukan aturan formal normalisasi *edge case* pada Activity Diagram SAW (#3) dan naskah akademik. |
| **#8** | **Identitas Aplikasi:** Nama final aplikasi dan desain logo. | `[ADA]` sebagian (merek kerja **BUKU KITA** & `assets/logo/*` terpasang lintas 3 klien); penguncian formal & `applicationId` Android non-`com.example` `[RENCANA]` | Berdampak pada penamaan rilis final UI `admin-web`, `pengunjung-web`, `ebook_store`, dan identitas paket APK. |
| **#9** | **Konflik Kriteria & Bobot SAW:** 4 kriteria (`0,35 / 0,30 / 0,20 / 0,15`) vs 5 kriteria pada perhitungan manual awal. | `[ADA]` sebagian (`saw_criteria` 4 kriteria aktif `C1..C4` + 1 nonaktif `C5`, terverifikasi 11/11 PASS di `dataset_saw.xlsx` & `index.ipynb`); penguncian akademik final `[RENCANA]` | Menentukan apakah konfigurasi final mengunci 4 kriteria aktif (saat ini) atau mengaktifkan `C5` di laporan akhir. |
| **#10** | **Hosting Backend:** Vercel Functions (serverless) vs layanan Node.js *long-running*. | `[ADA]` sebagian (konfigurasi `vercel.json` Multi-Services, `render.yaml`, pool `max: 3`, & signed upload `upload-pdf-url`); penetapan & verifikasi URL produksi final `[RENCANA]` | Memengaruhi keputusan operasional hosting produksi, manajemen koneksi Prisma/PostgreSQL, dan stabilitas webhook Live. |
| **#11** | **Riwayat Rekomendasi SAW:** Perlu atau tidaknya menyimpan snapshot hasil SAW per pengguna/sesi. | `[RENCANA]` (belum ada model `SawCalculationSnapshot` maupun `/admin/saw/audit`) | Menentukan perlu tidaknya tabel `SawCalculationSnapshot` di `schema.prisma` dan langkah penyimpanan pada Sequence Diagram #5. |

---

## 3. Konflik, Inkonsistensi, & Celah Kode yang Teridentifikasi

| No | Lokasi Konflik / Celah | Uraian | Status & Penanganan |
|---|---|---|---|
| **K-1** | `docs/04-database/*` vs `backend/prisma/schema.prisma` | Dokumen `04-database/` (`data-dictionary.md`, `erd.md`) masih memakai entitas lama (`customers`/`admins`, `order_details`), sedangkan `schema.prisma` (`[ADA]`) sudah memakai 12 model termasuk `users`, `order_items`, `authors`, `audit_logs`, `saw_criteria`, `ebook_reviews`. | `[RENCANA]` (target sinkronisasi Gelombang 3 `docs/04-database/`; seluruh `docs/01-design/` & `.drawio` sudah selaras dengan 12 model aktual). |
| **K-2** | `docs/05-api/api-endpoints.md` vs Keputusan #2 (`Supabase Auth`) | `api-endpoints.md` masih mencantumkan `/auth/register` & `/auth/login` berbasis password lokal, padahal backend memakai Supabase Auth + `POST /api/v1/auth/sync` + `/auth/verified`. | `[RENCANA]` (target sinkronisasi Gelombang 4 `docs/05-api/`; `01-design/` sudah mengikuti implementasi Supabase Auth aktual). |
| **K-3** | Penamaan Endpoint Akses PDF & SAW | Variasi lama `/ebooks/:id/access` vs `/ebooks/:id/access-url` dan `/ebooks/recommendations` vs `/recommendations/saw`. | **`[ADA]` Terselesaikan di codebase & `01-design/`** (`GET /api/v1/ebooks/:id/access-url` TTL 300 dtk & `GET /api/v1/recommendations/saw`; penyelarasan dokumen lama di `05-api/` masuk Gelombang 4). |
| **K-4** | Entitas Penulis (`BR-A05` vs `schema.prisma`) | Sebelumnya penulis hanya berupa string pada `Ebook.author`. | **`[ADA]` Terselesaikan** — model `Author` (`authors`) dan CRUD `/api/v1/admin/authors*` sudah diimplementasikan di `schema.prisma`, backend, `admin-web`, `class-diagram.md`, & `.drawio` (10 Des). |
| **K-5** | Konvensi Visual Diagram Lama vs Mermaid & Draw.io | Catatan font Times New Roman / latar putih lama vs Mermaid portabel. | **`[ADA]` Terselesaikan** — seluruh dokumen Markdown memakai Mermaid dan 5 file `.drawio` (44 halaman) telah diselaraskan pada 10 Des 2026. |
| **K-6** | **Celah Kode `BR-ACC-06`** (`ebook-access.service.ts:30`) | Aturan `BR-ACC-06` mensyaratkan pembeli lama tetap dapat membaca e-book yang diarsipkan (`isActive = false`), tetapi `backend/src/modules/ebook-access/ebook-access.service.ts:30` masih menolak `!ebook.isActive` dengan `404`. | `[RENCANA]` — perlu perbaikan kondisi pengecekan `ebook.isActive` pada `ebook-access.service.ts` dan penambahan unit test regresi. |
| **K-7** | **Drift Default Migrasi `payments.provider`** | Migrasi SQL awal masih memiliki `DEFAULT 'midtrans'`, sedangkan `backend/prisma/schema.prisma:155` menggunakan `@default("xendit")`. | `[RENCANA]` — perlu migrasi SQL penyesuaian default kolom `payments.provider` agar DDL database konsisten dengan `schema.prisma`. |

---

## 4. Asumsi Desain & Risiko Keterlambatan Keputusan

### 4.1 Asumsi Desain yang Digunakan (Sementara)
1. Satu pengguna memiliki tepat satu `role` (`CUSTOMER` atau `ADMIN`) pada tabel `users` sesuai `schema.prisma` (catatan keamanan `[RENCANA]`: `auth.middleware.ts:92` masih membaca `app_metadata.role` alih-alih `dbUser.role`).
2. Satu pesanan dapat berisi beberapa e-book berbeda (`OrderItem` unik per `(orderId, ebookId)`), namun tidak mendukung kuantitas `> 1` untuk judul yang sama.
3. Penghapusan kategori ditolak bila masih dipakai e-book (`Restrict`), dan e-book yang sudah pernah dipesan dinonaktifkan melalui `isActive = false` (non-hard-delete).

### 4.2 Risiko Desain & Dampak Keterlambatan Keputusan

| Risiko | Terkait Keputusan | Dampak Bila Belum Dikunci Sebelum Rilis Produksi / Sidang Akhir |
|---|---|---|
| **Perubahan ulang skema database & migrasi Prisma** | #6, #9, #11 | Mengakibatkan migrasi ulang PostgreSQL, perubahan kontrak DTO API, dan penyesuaian ulang unit test SAW. |
| **Ketidakcocokan perhitungan manual akademik vs unit test backend** | #7, #9 | Risiko nilai/peringkat SAW di laporan akademik tidak identik dengan hasil API `backend/`. |
| **Penyesuaian arsitektur koneksi DB & timeout webhook** | #10 | Jika berpindah ke serverless di akhir proyek, perlu refaktor pooling Prisma dan penanganan *cold start* webhook. |
| **Revisi UI klien sebelum rilis** | #5, #8 | Perubahan nama/logo atau penambahan pemilih preset SAW memaksa pembaruan komponen di `admin-web`, `pengunjung-web`, dan `ebook_store`. |
