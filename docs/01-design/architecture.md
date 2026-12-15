# Arsitektur Sistem (`Architecture`)

**Status:** `[ADA]` (arsitektur 4 lapis terimplementasi penuh: monorepo, `backend/` 10 modul + middleware keamanan, `schema.prisma` 12 model & 4 migrasi, `web/admin-web`, `web/pengunjung-web`, `mobile/ebook_store`, Supabase Auth, Storage 2 bucket, Xendit Dynamic QRIS Test Mode, `SPK SAW` backend-only, konfigurasi deploy `vercel.json`/`render.yaml`, 4 keputusan terkunci, dan 7 ADR) | `[RENCANA]` (keputusan terbuka #5–#11 final, produksi Xendit Live, perbaikan celah `BR-ACC-06`, drift default `payments.provider`, `CI` aktual, dan uji beban/live lanjutan)

---

## 1. Tujuan Arsitektur

Dokumen ini menetapkan arsitektur tingkat tinggi **Sistem Informasi E-Commerce E-Book dan SPK Metode SAW** sebagai acuan tunggal bagi tim pengembang `backend`, `web/admin-web`, `web/pengunjung-web`, dan `mobile/ebook_store` agar seluruh komponen memiliki batas tanggung jawab yang tegas, aman, dan konsisten dengan [`docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md).

---

## 2. Prinsip Arsitektur & Batasan Teknis

1. **Single-Seller B2C ([ADR-0001](../adr/0001-single-seller-b2c.md)):** Sistem hanya melayani satu penjual resmi (**Admin**) dan **Pelanggan**; tidak ada fitur *marketplace* multi-vendor.
2. **Backend sebagai *Single Source of Truth*:** Seluruh validasi input (**Zod**), autentikasi token, otorisasi `RBAC`, perhitungan harga transaksi, dan penerbitan hak akses wajib dijalankan di `backend/`.
3. **SPK SAW Hanya di Backend ([ADR-0002](../adr/0002-backend-only-saw.md)):** Klien dilarang menghitung skor akhir SAW atau mengirim bobot mentah yang dipercaya langsung oleh server.
4. **Proteksi Aset PDF Privat (Keputusan #4 `[ADA]`):** File PDF e-book disimpan pada **Supabase Storage `bucket privat`** dan hanya dapat dibaca di dalam aplikasi (*in-app PDF reader*) via `signed URL` sementara dari `backend`.
5. **Otorisasi di Backend:** Penyembunyian menu pada `web/admin-web`, `web/pengunjung-web`, atau `mobile/ebook_store` hanya bersifat kosmetik; setiap endpoint wajib memeriksa token dan `role`.
6. **Urutan Pengembangan Terkunci ([ADR-0003](../adr/0003-admin-web-sebelum-mobile.md)):** `Backend -> Admin Web -> Mobile`, dengan uji konektivitas terlebih dahulu sebelum membangun UI penuh.

---

## 3. Diagram Arsitektur Sistem (`[ADA]` Implementasi 4 Lapis & Integrasi Layanan)

```mermaid
flowchart TB
    Customer["Pengunjung & Pelanggan"]
    Admin["Admin"]

    Mobile["Flutter Mobile App (mobile/ebook_store)"]
    VisitorWeb["Portal Web Pengunjung (web/pengunjung-web)"]
    AdminWeb["Admin Web (web/admin-web)"]

    Backend["Express REST API (backend/)"]
    Auth["Supabase Auth"]
    Database[("PostgreSQL Supabase (Prisma 7)")]
    Storage["Supabase Storage: Bucket Privat PDF & Publik Sampul"]
    Payment["Payment Gateway (Xendit Dynamic QRIS)"]

    Customer --> Mobile
    Customer --> VisitorWeb
    Admin --> AdminWeb

    Mobile -->|"HTTPS REST + Bearer JWT"| Backend
    VisitorWeb -->|"HTTPS REST + Bearer JWT"| Backend
    AdminWeb -->|"HTTPS REST + Bearer JWT (ADMIN)"| Backend

    Mobile -.->|"Login / Refresh Sesi"| Auth
    VisitorWeb -.->|"Login / Refresh Sesi"| Auth
    AdminWeb -.->|"Login / Refresh Sesi"| Auth

    Backend -->|"Verifikasi JWT"| Auth
    Backend -->|"Prisma ORM"| Database
    Backend -->|"Service Role / Signed URL"| Storage
    Backend -->|"Buat Transaksi Bayar"| Payment
    Payment -->|"Webhook + Signature"| Backend

    Mobile -.->|"Baca PDF via Signed URL Sementara"| Storage
    VisitorWeb -.->|"Baca PDF via Signed URL Sementara"| Storage
```

---

## 4. Penjelasan Setiap Komponen

| Komponen | Stack Terkunci (`AGENTS.md`) | Status Aktual | Tanggung Jawab Utama |
|---|---|---|---|
| **`mobile/ebook_store`** | Flutter + Dart + Riverpod + Dio + `pdfrx` (Android) | `[ADA]` (fitur lengkap & 26 file tes `*_test.dart`; 24 file/136 tes lulus 5–6 Des, 2 file baru menunggu re-run) | Autentikasi pelanggan via Supabase Auth, katalog, ulasan, rekomendasi SAW, keranjang, checkout QRIS, riwayat pembelian, dan *in-app PDF reader* (`pdfrx`). |
| **`web/pengunjung-web`** | React + TypeScript + Vite + Tailwind + `gsap` + `pdfjs-dist` + `@vercel/analytics` & `speed-insights` | `[ADA]` (100% TypeScript, 13 rute lengkap; 18/18 simulasi & 15/15 live E2E lulus 2 Des) | Portal e-commerce web pelanggan: katalog, detail & ulasan, rekomendasi SAW, keranjang, checkout QRIS, pustaka digital + *in-app PDF reader* (`pdfjs-dist`), profil, dan unduh APK. |
| **`web/admin-web`** | React + TypeScript + Vite + Tailwind + `@vercel/analytics` & `speed-insights` (Neo-Brutalism) | `[ADA]` (seluruh halaman operasional aktif; 19/19 tes lulus 5–6 Des + 2 subtes baru menunggu re-run) | Antarmuka operasional Admin untuk dashboard KPI, CRUD kategori/penulis/e-book, unggah sampul & signed upload PDF (`upload-pdf-url`), pantau pelanggan/pesanan/pembayaran/transaksi, laporan, cabut akses, dan bobot SAW. |
| **`backend/`** | Node.js + Express + TypeScript + Zod + Prisma 7 (ESM) | `[ADA]` (10 modul REST + keamanan + `audit_logs` + `TtlCache`; 21 file / 191 tes Vitest — 185/185 lulus 5 Des + 6 tes baru menunggu re-run) | Pusat otorisasi JWT & `RBAC`, validasi Zod, sanitasi & *rate limiting*, orkestrasi transaksi DB atomik, jalur gratis Rp 0, verifikasi webhook Xendit (`timingSafeEqual`), kalkulasi SAW, callback `/auth/verified`, dan penerbitan `signed URL`. |
| **Supabase Auth** | Layanan Autentikasi Terkelola | `[ADA]` (keputusan #2 & integrasi aktif) | Mengelola registrasi, verifikasi email (`/auth/verified`), login, dan penerbitan `JWT`; diverifikasi oleh `backend/` (`authCache` 30 dtk + *kill-switch* `isActive`) sebelum akses resource. |
| **PostgreSQL Supabase** | PostgreSQL + Prisma 7 (`prisma.config.ts`) | `[ADA]` (`schema.prisma` 12 model, 4 enum, 4 migrasi SQL, 8 `CHECK` constraint, `seed.ts`; *drift default `payments.provider` `[RENCANA]`*) | Penyimpanan persisten 12 entitas relasional (`users`, `categories`, `authors`, `ebooks`, `orders`, `order_items`, `payments`, `transactions`, `ebook_accesses`, `audit_logs`, `saw_criteria`, `ebook_reviews`). |
| **Supabase Storage** | Object Storage (2 Bucket) | `[ADA]` (keputusan #4 & integrasi aktif) | Menyimpan file PDF e-book pada bucket privat (`ebooks-private`, akses via `signed URL` 300 dtk & signed upload `upload-pdf-url`) serta sampul pada bucket publik (`ebook-covers`). |
| **Payment Gateway** | Xendit Dynamic QRIS | `[ADA]` (Test Mode & Demo QRIS aktif); mode Live produksi `[RENCANA]` | Memproses pembayaran daring Dynamic QRIS dan mengirim notifikasi status ke *webhook* `backend/` dengan verifikasi token/HMAC-SHA512. |

---

## 5. Aliran Utama Sistem (`[ADA]` Inti / `[RENCANA]` Celah & Opsional)

1. **Aliran Autentikasi dan Otorisasi (`[ADA]`):** Klien melakukan registrasi/login ke **Supabase Auth** (verifikasi email kembali melalui halaman `GET /` & `GET /auth/verified` dengan CSP nonce) dan memperoleh `JWT`. Setiap permintaan ke `backend/` menyertakan `Authorization: Bearer <JWT>`. Middleware `authenticate` memverifikasi `JWT`, menyinkronkan `User` (`supabaseUserId` / `POST /api/v1/auth/sync`), memanfaatkan `authCache` (30 detik) sekaligus menegakkan *kill-switch* `isActive` dan `authorize(UserRole)` (`CUSTOMER` atau `ADMIN`).
2. **Aliran Katalog, Ulasan, dan Manajemen E-Book (`[ADA]`):** Permintaan katalog publik (`GET /api/v1/ebooks`, `GET /api/v1/categories`, `GET /api/v1/ebooks/:id/reviews`) hanya mengembalikan `Ebook` aktif (`isActive = true`) tanpa kolom `storagePath` dengan caching `catalogCache`. Pengelolaan CRUD oleh **Admin** (`/api/v1/admin/categories`, `/authors`, `/ebooks`) melewati otorisasi `ADMIN`, validasi Zod, unggah sampul (`POST /admin/ebooks/upload-cover`), serta unggah PDF ke `ebooks-private` melalui *signed upload URL* (`POST /api/v1/admin/ebooks/upload-pdf-url` untuk menghindari batas payload 4,5 MB Vercel) atau `POST /admin/ebooks/upload-pdf`.
3. **Aliran Checkout, Pembayaran, Webhook, Transaksi Atomik, & Idempotensi (`[ADA]`):** Saat *checkout* (`POST /api/v1/orders`), `backend/` mengambil harga langsung dari `Ebook.price` (*snapshot* pada `OrderItem`), membuat `Order` (`PENDING`), dan langsung menginisiasi **Xendit Dynamic QRIS** (serta jalur gratis `Rp 0` melalui `createFreeOrderTransaction` yang otomatis menjadi `PAID` + `EbookAccess`, dan pembatalan via `POST /api/v1/orders/:id/cancel`). Ketika *webhook* masuk ke `POST /api/v1/payments/webhook`, `backend/` memverifikasi `x-callback-token`/HMAC-SHA512 via `timingSafeEqual`, memeriksa *idempotensi* (mengabaikan mutasi ulang jika `Payment` sudah final), lalu menjalankan `prisma.$transaction` untuk memperbarui `Payment -> VERIFIED`, `Order -> PAID`, mencatat `Transaction`, mengaktifkan `EbookAccess`, dan menambah `salesCount`.
4. **Aliran Akses PDF Melalui `Signed URL` (`[ADA]`, celah `BR-ACC-06` `[RENCANA]`):** Klien (*in-app PDF reader* `pdfrx` / `pdfjs-dist`) meminta `GET /api/v1/ebooks/:id/access-url`. `backend/` memvalidasi `JWT`, memastikan terdapat `EbookAccess` aktif (`isRevoked = false`) untuk `(userId, ebookId)`, lalu menerbitkan `signed URL` berumur 300 detik dari bucket privat `ebooks-private`. *(Catatan celah `[RENCANA]` — `BR-ACC-06`: `backend/src/modules/ebook-access/ebook-access.service.ts:30` saat ini masih menolak dengan `404` apabila e-book diarsipkan `!ebook.isActive`.)*
5. **Aliran Rekomendasi `SPK SAW` (`[ADA]`, snapshot #11 `[RENCANA]`):** Klien meminta `GET /api/v1/recommendations/saw`. `backend/` memuat bobot kriteria aktif dari `saw_criteria` (`sawCache`, validasi `Σ bobot = 1.0`) dan kandidat `Ebook` aktif, menjalankan normalisasi *Benefit*/*Cost* (aman pembagi nol), menghitung nilai preferensi $V_i = \sum w_j \cdot r_{ij}$, menerapkan *tie-breaker* judul A–Z, dan mengembalikan peringkat lengkap ke klien (tervalidasi 11/11 PASS terhadap `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb`). Penyimpanan snapshot historis SAW (#11) masih `[RENCANA]`.

---

## 6. Batas Tanggung Jawab Tiap Lapisan

| Lapisan | Boleh Dilakukan | Dilarang Keras |
|---|---|---|
| **Frontend (`mobile`, `pengunjung-web`, `admin-web`)** | Menampilkan UI, validasi UX ringan, memanggil REST API `backend/`, login ke Supabase Auth, dan me-render PDF dari `signed URL` di *in-app reader*. | Menyimpan *service role key* / secret di `VITE_*` atau Dart; mengakses PostgreSQL langsung; menghitung skor SAW; atau menyediakan unduhan bebas PDF. |
| **Backend (`backend/`)** | Memverifikasi `JWT` & `RBAC`, memvalidasi seluruh input via Zod, menghitung harga & SAW, memproses *webhook* gateway, dan menerbitkan `signed URL`. | Mengembalikan `storagePath` privat ke publik, memercayai harga/bobot dari klien, atau membocorkan *stack trace* error. |
| **Database & Storage (PostgreSQL & Supabase Storage)** | Menyimpan data relasional terstruktur dan objek PDF pada `bucket privat`. | Membuka akses baca/tulis langsung dari klien melewati kontrol `backend/` atau membuka bucket PDF menjadi publik. |
| **Layanan Eksternal (Supabase Auth & Payment Gateway)** | Menerbitkan `JWT` sesi dan memproses transaksi pembayaran serta mengirim *webhook* bertanda tangan. | Menentukan otorisasi bisnis internal tanpa verifikasi ulang di `backend/`. |

---

## 7. Keputusan Arsitektur (`[ADA]` vs `[RENCANA]`)

- **Sudah `[ADA]` (Terkunci & Terdokumentasi di ADR):**
  - 7 ADR aktif: *Single-Seller B2C* ([ADR-0001](../adr/0001-single-seller-b2c.md)), SAW *backend-only* ([ADR-0002](../adr/0002-backend-only-saw.md)), urutan `Backend -> Admin Web -> Mobile` ([ADR-0003](../adr/0003-admin-web-sebelum-mobile.md)), Supabase Auth ([ADR-0004](../adr/0004-supabase-auth.md)), Payment Gateway Nyata / Xendit Dynamic QRIS ([ADR-0005](../adr/0005-payment-gateway-nyata.md)), PDF Storage Privat & Signed URL ([ADR-0006](../adr/0006-pdf-storage-privat-signed-url.md)), serta Portal Pengunjung Web Dipertahankan ([ADR-0007](../adr/0007-pengunjung-web-dipertahankan.md)).
  - Keputusan #1–#4 di [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) (`pengunjung-web` dipertahankan, Supabase Auth, Payment Gateway nyata, *in-app PDF reader* via `signed URL` dari `bucket privat`).
- **Sebagian `[ADA]` / Penguncian Formal `[RENCANA]` (lihat [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md)):**
  - Keputusan #5 (admin-only sudah aktif; opsi preset pelanggan `[RENCANA]`), #6–#7 (`ebook_reviews` + `isVerifiedPurchase` sudah aktif; pembatasan pembeli sah/moderasi & kebijakan formal `ratingAvg = 0` `[RENCANA]`), #8 (merek kerja **BUKU KITA** & `assets/logo/*` sudah dipakai; penguncian formal & `applicationId` Android non-`com.example` `[RENCANA]`), #9 (`saw_criteria` 4 kriteria aktif + 1 nonaktif & validasi Excel/Jupyter 11/11 PASS; penguncian akademik final `[RENCANA]`), dan #10 (konfigurasi `vercel.json` Multi-Services & `render.yaml` sudah `[ADA]`; penetapan & verifikasi URL produksi final `[RENCANA]`).
- **Masih `[RENCANA]`:**
  - Keputusan #11 (penyimpanan snapshot riwayat rekomendasi SAW / `SawCalculationSnapshot`).

---

## 8. Risiko Arsitektur & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| **Kebocoran file PDF** jika bucket disetel publik atau `signed URL` berumur terlalu lama | Tinggi | Kunci konfigurasi `bucket privat`, validasi `EbookAccess` (`!isRevoked`) di `backend/`, dan terbitkan `signed URL` dengan TTL singkat. |
| **Duplikasi transaksi / gagal aktif akses** akibat *webhook* berulang atau error tengah proses | Tinggi | Verifikasi *signature webhook*, cek status final sebelum mutasi (idempoten), dan bungkus mutasi dalam `prisma.$transaction`. |
| **Inkonsistensi skor SAW** antara klien dan perhitungan manual | Tinggi | Jalankan SAW hanya di `backend/` sebagai fungsi murni dan wajibkan unit test Vitest terhadap perhitungan manual. |
| **Hosting serverless & batas payload (#10)** mengganggu *connection pool* Prisma, unggah PDF > 4,5 MB, & timeout *webhook* | Sedang | `[ADA]` Mitigasi teknis: `prisma.ts` membatasi pool `max: 3` (`@prisma/adapter-pg`), unggah PDF memakai *signed upload* (`POST /api/v1/admin/ebooks/upload-pdf-url`), dan tersedia konfigurasi `vercel.json` (Multi-Services) serta `render.yaml`; penguncian hosting produksi final tetap `[RENCANA]` (#10). |
