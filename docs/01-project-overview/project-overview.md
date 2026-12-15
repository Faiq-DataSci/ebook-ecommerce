# Ringkasan Proyek (`Project Overview`)

**Status:** `[ADA]` (sebagian besar solusi bisnis, REST API inti & Admin CRUD lengkap termasuk `upload-pdf-url`, 12 model Prisma & 4 migrasi SQL, Xendit Dynamic QRIS, 2 bucket Storage `ebooks-private` & `ebook-covers`, SPK SAW backend + bukti Excel/Python 11 Des, sinkronisasi penuh 5 file `.drawio` 10 Des, manifest deployment `vercel.json` & `render.yaml` + telemetri `@vercel/analytics` & `@vercel/speed-insights`, serta 3 aplikasi klien `BUKU KITA` `admin-web`, `pengunjung-web`, dan `mobile/ebook_store` default remote telah diimplementasikan dan lulus pengujian otomatis 5–6 Des 2026) | `[RENCANA]` (re-run tes pasca-commit 6–13 Des, uji E2E live penuh `admin-web` & perangkat `mobile`, perbaikan gap `BR-ACC-06` & drift `payments.provider`, CI/CD penuh, audit penetrasi runtime live & RLS detail Supabase, finalisasi Keputusan #5–#11, dan verifikasi runtime URL live produksi)

Dokumen ini menjadi ringkasan eksekutif dan rujukan utama tingkat proyek bagi dosen penilai, anggota tim, pengguna bisnis, serta pengembang `backend`, `web`, dan `mobile`. Pernyataan kondisi aktual merujuk pada sumber kebenaran utama [`docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md).

---

## 1. Identitas Proyek

| Atribut | Keterangan | Status |
|---|---|---|
| **Nama Proyek** | Sistem Informasi E-Commerce E-Book dan SPK (Metode SAW) | `[ADA]` |
| **Nama Aplikasi** | **BUKU KITA** *(diterapkan di `admin-web`, `pengunjung-web`, `mobile/ebook_store`, & callback auth backend, plus aset logo di `assets/logo/`; pengesahan formal, logo final, & `applicationId` Android menunggu Keputusan #8)* | `[ADA]` sebagian / `[RENCANA]` final |
| **Konteks Akademik** | Proyek Sains Data — Sistem Informasi / Sistem Pendukung Keputusan (Universitas Putra Bangsa, kelas 2DSRA) | `[ADA]` |
| **Model Bisnis** | *Single-Seller B2C* (toko tunggal langsung ke pelanggan; lihat [ADR-0001](../adr/0001-single-seller-b2c.md)) | `[ADA]` |
| **Aktor Utama** | **Pelanggan** (*Customer* — termasuk akses publik **Pengunjung** sebelum login pada pemodelan UML/DFD) dan **Admin** | `[ADA]` |
| **Struktur Monorepo** | `backend/`, `web/admin-web/`, `web/pengunjung-web/`, `mobile/ebook_store/`, `docs/`, `design/`, `assets/`, `datasets/`, `notebooks/`, `scripts/` | `[ADA]` |

---

## 2. Latar Belakang & Permasalahan yang Diselesaikan

### 2.1 Latar Belakang Masalah
Penjualan buku elektronik (`e-book`) secara daring membutuhkan pengelolaan katalog digital yang terpusat, mekanisme transaksi yang mampu menjaga integritas harga serta status pembayaran, dan perlindungan konten PDF agar hanya dapat dibaca oleh pembeli yang sah. Selain itu, pelanggan sering kesulitan memilih `e-book` yang paling sesuai di antara banyak pilihan apabila tidak tersedia sistem peringkat berbasis kriteria yang terukur.

### 2.2 Permasalahan yang Diselesaikan
1. **Fragmentasi pengelolaan katalog dan transaksi:** Sistem terpusat untuk mengelola kategori, penulis, metadata `e-book`, pesanan, pembayaran, dan riwayat pembelian secara teraudit (`[ADA]`).
2. **Risiko kebocoran aset digital PDF:** Penyimpanan file PDF pada Supabase Storage bucket privat `ebooks-private` dengan `signed URL` sementara **TTL default 300 detik** (`[ADA]`).
3. **Subjektivitas atau manipulasi rekomendasi:** Perhitungan peringkat rekomendasi dikunci hanya di `backend/` agar bobot tidak dapat dimanipulasi dan hasil antar-platform konsisten ([ADR-0002](../adr/0002-backend-only-saw.md), `[ADA]`).

---

## 3. Tujuan Umum, Tujuan Khusus & Nilai Proyek

### 3.1 Tujuan Umum
Membangun sistem informasi e-commerce `e-book` *single-seller B2C* yang terintegrasi dengan Sistem Pendukung Keputusan (`SPK SAW`) di `backend`, aman dalam pengelolaan pembayaran serta akses konten PDF, dan terdokumentasi secara terstruktur untuk kebutuhan akademik maupun operasional (`[ADA]` implementasi inti / `[RENCANA]` operasional produksi live).

### 3.2 Tujuan Khusus
1. Menyediakan katalog, pencarian, filter kategori, ulasan, dan rekomendasi `SPK SAW` yang dihitung **hanya di `backend`** (`[ADA]`).
2. Mengelola alur pemesanan (*checkout*) dengan *snapshot* harga database serta integrasi *payment gateway* nyata (Xendit Dynamic QRIS) yang terverifikasi via *webhook* idempoten (`[ADA]`).
3. Melindungi file PDF pada **Supabase Storage `bucket privat`** (`ebooks-private`) dan hanya menerbitkan **`signed URL`** sementara (TTL default 300 detik) bagi pemilik hak akses (`EbookAccess`) yang sah atau `ADMIN` untuk dibaca melalui *in-app PDF reader* (`[ADA]`).
4. Menyediakan antarmuka administrasi (`web/admin-web`) untuk manajemen katalog, kategori, penulis, pelanggan, pemantauan pesanan/pembayaran, laporan penjualan, dan konfigurasi bobot `SPK SAW` (`[ADA]`).

### 3.3 Nilai Akademik & Nilai Bisnis
- **Nilai Akademik:** Menerapkan konsep perancangan sistem informasi berlapis, pemodelan basis data relasional (Prisma 7 + PostgreSQL), pengujian otomatis, serta implementasi nyata algoritma *Simple Additive Weighting* (SAW) yang terverifikasi terhadap perhitungan manual (`[ADA]`).
- **Nilai Bisnis:** Menjaga keamanan aset digital `e-book`, memastikan akurasi pencatatan transaksi keuangan, dan membantu **Pelanggan** mengambil keputusan pembelian lebih cepat melalui peringkat rekomendasi berbasis kriteria (`[ADA]`).

---

## 4. Ringkasan Solusi, Aktor & Fitur Inti

### 4.1 Ringkasan Solusi & Stack Terkunci (`[ADA]` pada `AGENTS.md`)
Solusi dibangun dengan arsitektur *Client–Server* terpusat:
- **`backend/`** *(Node.js, Express, TypeScript, Zod, Prisma 7, ESM)*: Pusat logika bisnis, verifikasi token **Supabase Auth**, otorisasi `RBAC`, integrasi *payment gateway*, penerbitan `signed URL` dari `bucket privat`, dan perhitungan `SPK SAW`.
- **`web/admin-web/`** *(React, TypeScript, Vite — desain Neo-Brutalism)*: Antarmuka operasional **Admin**.
- **`mobile/ebook_store/`** *(Flutter, Dart, Riverpod, Dio, `flutter_secure_storage`, `pdfrx` — target Android)* & **`web/pengunjung-web/`** *(React, TypeScript, Vite, `gsap`, `motion`, `pdfjs-dist`)*: Antarmuka **Pelanggan**.

### 4.2 Aktor Utama & Perannya
| Aktor | Peran dalam Sistem | Aplikasi Target |
|---|---|---|
| **Pelanggan** | Registrasi/login, menjelajah katalog, melihat rekomendasi `SPK SAW`, memberi ulasan/rating, membuat pesanan, membayar via *payment gateway* (Xendit Dynamic QRIS), memantau status & riwayat pembelian, serta membaca `e-book` melalui *in-app PDF reader*. | `mobile/ebook_store` (`[ADA]`), `web/pengunjung-web` (`[ADA]`) |
| **Admin** | Mengelola kategori, penulis, dan katalog `e-book` (termasuk unggah cover & PDF ke `bucket privat`), memantau data pelanggan, pesanan, pembayaran, transaksi, laporan penjualan, hak akses, dan bobot `SPK SAW`. | `web/admin-web` (`[ADA]`) |

### 4.3 Ringkasan Fitur Inti (`[ADA]` Implementasi Inti)
1. Autentikasi terintegrasi **Supabase Auth** dengan verifikasi JWT dan kontrol peran (`CUSTOMER` / `ADMIN`) di `backend`.
2. Katalog `e-book`, kategori, pencarian, dan rekomendasi `SPK SAW` (*backend-only*).
3. Pemesanan, pembayaran via *payment gateway* nyata, *webhook* idempoten, transaksi atomik, dan buku besar `Transaction`.
4. Hak akses `EbookAccess` dan pembacaan PDF dalam aplikasi melalui `signed URL` sementara dari `bucket privat`.
5. Dashboard, pelaporan penjualan, dan kontrol operasional **Admin**.

---

## 5. Batasan Utama & Status Implementasi Aktual

- **Batasan Utama:** Model *single-seller B2C* (bukan marketplace), urutan pengembangan terkunci `Backend -> Admin Web -> Mobile` ([ADR-0003](../adr/0003-admin-web-sebelum-mobile.md)), perhitungan `SPK SAW` hanya di `backend`, dan file PDF tidak tersedia untuk unduhan publik bebas. Rincian lengkap tersedia di [`system-scope.md`](./system-scope.md).
- **Status Implementasi Aktual (`[ADA]` vs `[RENCANA]` — mengacu commit `980c584`, 13 Desember 2026):**
  - **`[ADA]`:** Seluruh fondasi dan fitur inti `backend/` (12 model & 4 enum di [`schema.prisma`](../../backend/prisma/schema.prisma) lulus `prisma:validate`, 4 migrasi SQL ter-commit, halaman callback verifikasi email `GET /` & `GET /auth/verified`, seluruh REST API bisnis inti termasuk jalur gratis Rp 0, ulasan/rating, demo QRIS, Xendit Dynamic QRIS, 2 bucket Storage `ebooks-private` TTL default 300s + direct signed upload `POST /admin/ebooks/upload-pdf-url` & `ebook-covers`, engine SPK SAW + tabel `saw_criteria` + bukti data aktual [`datasets/saw/dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) & [`notebooks/saw/index.ipynb`](../../notebooks/saw/index.ipynb) 11 Des, adaptasi serverless Vercel/Render, seluruh rute `/api/v1/admin/*` termasuk penulis `/admin/authors*`, `typecheck`, `build`, & **21 file Vitest / 191 kasus uji aktual** — 185/185 tes lulus 5 Des + 2 tes callback `e6e102d` & 4 tes `upload-pdf-url` `d7b8919` perlu re-run); konsol `web/admin-web/` `BUKU KITA Admin Console` di subpath `/admin/` (kotak `login-simulation-hint` dihapus di `LoginForm.tsx`, direct signed PDF upload, `@vercel/analytics` & `@vercel/speed-insights`, `lint`, `build`, & **19/19 tes lulus** per 5–6 Des + 2 subtes baru `d7b8919` perlu re-run); etalase `web/pengunjung-web/` `BUKU KITA` **13 rute** + `MobileBottomNav` + ulasan + PDF canvas `pdfjs-dist` + `AppDownloadSection` APK/QR + transisi halaman `gsap` + `@vercel/analytics` & `@vercel/speed-insights` + perbaikan layout auth (7 Des) & pagination katalog (13 Des) (`typecheck`/`lint`/`build` PASS 6 Des sebelum commit 6–13 Des, 18/18 E2E simulasi & 15/15 E2E live lulus 2 Des); aplikasi `mobile/ebook_store/` `BUKU KITA` **10 modul fitur** default remote REST API/Supabase + `RegisterVerificationDialog` + session recovery + encoder matriks QRIS Dart/`DemoQrisPaySheet` + simpan progres baca lokal (**26 file `*_test.dart`**; verifikasi terakhir 5–6 Des: `flutter analyze` 0 isu & 24 file / 136/136 tes lulus sebelum +2 file `a71bdbc`); manifest deploy `vercel.json` Multi-Services (`/((?!_vercel/).*)`) & `render.yaml`; sinkronisasi penuh **5 file `.drawio` (44 halaman)** untuk 12 model & 3 aktor pada 10 Des 2026; **63 halaman** desain FigCraft di `design/` & aset logo di `assets/logo/`; serta `scripts/security-check.mjs` (0 kebocoran, 6 Des) & `.githooks/pre-commit`.
  - **`[RENCANA]`:** Re-eksekusi tes pasca-commit 6–13 Des (`e6e102d`, `a71bdbc`, `7d0d49b`, `c57dfb0`, `94ef646`, `d7b8919`, `912c55f`, `980c584`), uji E2E live penuh `admin-web` & perangkat fisik/emulator `mobile`, verifikasi `migrate` ke database Supabase untuk 2 migrasi terbaru & migrasi perbaikan drift `payments.provider`, perbaikan gap `BR-ACC-06`, CI/CD penuh (`.github/workflows/ci.yml`), audit penetrasi runtime live & RLS detail Supabase, finalisasi Keputusan #5/#6 (pembatasan pembeli sah)/#7/#8/#9/#10/#11 (snapshot SAW), dan verifikasi runtime URL live produksi.

---

## 6. Dokumen Rujukan Utama
- [`docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md) — Sumber kebenaran utama & indeks status implementasi
- [`00-project/project-plan.md`](../00-project/project-plan.md) — Rencana proyek, tim, jadwal, dan risiko
- [`00-project/requirements.md`](../00-project/requirements.md) — Spesifikasi kebutuhan fungsional & non-fungsional
- [`00-project/keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) — Daftar keputusan terkunci (`[ADA]`) dan terbuka (`[RENCANA]`)
- [`01-design/`](../01-design/use-case-diagram.md) — Artefak desain sistem (Use Case, Activity, Sequence, Class, Component, Data Flow)
