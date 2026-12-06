# Ringkasan Proyek (`Project Overview`)

**Status:** `[ADA]` (sebagian besar solusi bisnis, REST API inti & Admin CRUD lengkap, 12 model Prisma & 4 migrasi, Xendit Dynamic QRIS, bucket PDF privat, SPK SAW backend, serta 3 aplikasi klien `admin-web`, `pengunjung-web`, dan `mobile/ebook_store` default remote telah diimplementasikan dan lulus pengujian otomatis) | `[RENCANA]` (uji E2E live penuh `admin-web` & perangkat `mobile`, audit penetrasi runtime live, penguncian Keputusan #5–#11, dan deployment hosting)

Dokumen ini menjadi ringkasan eksekutif dan rujukan utama tingkat proyek bagi dosen penilai, anggota tim, pengguna bisnis, serta pengembang `backend`, `web`, dan `mobile`. Pernyataan kondisi aktual merujuk pada sumber kebenaran utama [`docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md).

---

## 1. Identitas Proyek

| Atribut | Keterangan | Status |
|---|---|---|
| **Nama Proyek** | Sistem Informasi E-Commerce E-Book dan SPK (Metode SAW) | `[ADA]` |
| **Nama Aplikasi** | E-Book Store *(nama final dan logo menunggu Keputusan #8)* | `[RENCANA]` |
| **Konteks Akademik** | Proyek Sains Data — Sistem Informasi / Sistem Pendukung Keputusan (Universitas Putra Bangsa, kelas 2DSRA) | `[ADA]` |
| **Model Bisnis** | *Single-Seller B2C* (toko tunggal langsung ke pelanggan; lihat [ADR-0001](../adr/0001-single-seller-b2c.md)) | `[ADA]` |
| **Aktor Utama** | **Pelanggan** (*Customer*) dan **Admin** | `[ADA]` |
| **Struktur Monorepo** | `backend/`, `web/admin-web/`, `web/pengunjung-web/`, `mobile/ebook_store/`, `docs/` | `[ADA]` |

---

## 2. Latar Belakang & Permasalahan yang Diselesaikan

### 2.1 Latar Belakang Masalah
Penjualan buku elektronik (`e-book`) secara daring membutuhkan pengelolaan katalog digital yang terpusat, mekanisme transaksi yang mampu menjaga integritas harga serta status pembayaran, dan perlindungan konten PDF agar hanya dapat dibaca oleh pembeli yang sah. Selain itu, pelanggan sering kesulitan memilih `e-book` yang paling sesuai di antara banyak pilihan apabila tidak tersedia sistem peringkat berbasis kriteria yang terukur.

### 2.2 Permasalahan yang Ingin Diselesaikan
1. **Fragmentasi pengelolaan katalog dan transaksi:** Ketiadaan sistem terpusat untuk mengelola kategori, metadata `e-book`, pesanan, pembayaran, dan riwayat pembelian secara teraudit (`[RENCANA]`).
2. **Risiko kebocoran aset digital PDF:** Penyimpanan file PDF pada tautan publik berisiko memungkinkan akses tanpa pembelian (`[RENCANA]`).
3. **Subjektivitas atau manipulasi rekomendasi:** Jika peringkat rekomendasi dihitung di sisi klien, bobot dapat dimanipulasi dan hasil antar-platform menjadi tidak konsisten ([ADR-0002](../adr/0002-backend-only-saw.md)).

---

## 3. Tujuan Umum, Tujuan Khusus & Nilai Proyek

### 3.1 Tujuan Umum
Membangun sistem informasi e-commerce `e-book` *single-seller B2C* yang terintegrasi dengan Sistem Pendukung Keputusan (`SPK SAW`) di `backend`, aman dalam pengelolaan pembayaran serta akses konten PDF, dan terdokumentasi secara terstruktur untuk kebutuhan akademik maupun operasional (`[RENCANA]`).

### 3.2 Tujuan Khusus
1. Menyediakan katalog, pencarian, filter kategori, dan rekomendasi `SPK SAW` yang dihitung **hanya di `backend`** (`[RENCANA]`).
2. Mengelola alur pemesanan (*checkout*) dengan *snapshot* harga database serta integrasi *payment gateway* nyata yang terverifikasi via *webhook* idempoten (`[RENCANA]`).
3. Melindungi file PDF pada **Supabase Storage `bucket privat`** dan hanya menerbitkan **`signed URL`** sementara bagi pemilik hak akses (`EbookAccess`) yang sah untuk dibaca melalui *in-app PDF reader* (`[RENCANA]`).
4. Menyediakan antarmuka administrasi (`web/admin-web`) untuk manajemen katalog, kategori, pelanggan, pemantauan pesanan/pembayaran, laporan penjualan, dan konfigurasi bobot `SPK SAW` (`[RENCANA]`).

### 3.3 Nilai Akademik & Nilai Bisnis
- **Nilai Akademik:** Menerapkan konsep perancangan sistem informasi berlapis, pemodelan basis data relasional (Prisma 7 + PostgreSQL), pengujian otomatis, serta implementasi nyata algoritma *Simple Additive Weighting* (SAW) yang terverifikasi terhadap perhitungan manual (`[RENCANA]`).
- **Nilai Bisnis:** Menjaga keamanan aset digital `e-book`, memastikan akurasi pencatatan transaksi keuangan, dan membantu **Pelanggan** mengambil keputusan pembelian lebih cepat melalui peringkat rekomendasi berbasis kriteria (`[RENCANA]`).

---

## 4. Ringkasan Solusi, Aktor & Fitur Inti

### 4.1 Ringkasan Solusi & Stack Terkunci (`[ADA]` pada `AGENTS.md`)
Solusi dibangun dengan arsitektur *Client–Server* terpusat:
- **`backend/`** *(Node.js, Express, TypeScript, Zod, Prisma 7, ESM)*: Pusat logika bisnis, verifikasi token **Supabase Auth**, otorisasi `RBAC`, integrasi *payment gateway*, penerbitan `signed URL` dari `bucket privat`, dan perhitungan `SPK SAW`.
- **`web/admin-web/`** *(React, TypeScript, Vite — desain Neo-Brutalism)*: Antarmuka operasional **Admin**.
- **`mobile/ebook_store/`** *(Flutter, Dart, Riverpod, Dio — target Android)* & **`web/pengunjung-web/`** *(React, Vite)*: Antarmuka **Pelanggan**.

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
- **Status Implementasi Aktual (`[ADA]` vs `[RENCANA]` — diverifikasi 5–6 Desember 2026):**
  - **`[ADA]`:** Seluruh fondasi dan fitur inti `backend/` (12 model & 4 enum di [`schema.prisma`](../../backend/prisma/schema.prisma) lulus `prisma:validate`, 4 migrasi SQL, seluruh REST API bisnis inti, ulasan/rating, demo QRIS, Xendit Dynamic QRIS, bucket privat `ebooks-private` + signed URL, engine SPK SAW + tabel `saw_criteria`, seluruh rute `/api/v1/admin/*` termasuk penulis `/admin/authors*`, `typecheck`, `build`, & **21 file / 185 tes Vitest lulus**); konsol `web/admin-web/` Neo-Brutalism (`lint`, `build`, & **19/19 tes lulus**); etalase `web/pengunjung-web/` **13 rute** + layout mobile + ulasan + PDF canvas `pdfjs-dist` (`typecheck`, `lint`, `build`, 18/18 E2E simulasi, & 15/15 E2E live lulus); aplikasi `mobile/ebook_store/` **10 modul fitur** default terhubung remote REST API/Supabase (`flutter analyze` 0 isu & **24 file / 136/136 tes lulus**); serta `scripts/security-check.mjs` (**1028 file tracked, 0 kebocoran**).
  - **`[RENCANA]`:** Uji E2E live penuh `admin-web` & perangkat fisik/emulator `mobile`, verifikasi `migrate` ke database Supabase untuk 2 migrasi terbaru, audit penetrasi runtime live, penguncian Keputusan #5/#6 (pembatasan pembeli sah)/#7/#8/#9/#10/#11 (snapshot SAW), pembaruan `.drawio` untuk `Author`/`EbookReview`, dan deployment cloud.

---

## 6. Dokumen Rujukan Utama
- [`docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md) — Sumber kebenaran utama & indeks status implementasi
- [`00-project/project-plan.md`](../00-project/project-plan.md) — Rencana proyek, tim, jadwal, dan risiko
- [`00-project/requirements.md`](../00-project/requirements.md) — Spesifikasi kebutuhan fungsional & non-fungsional
- [`00-project/keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) — Daftar keputusan terkunci (`[ADA]`) dan terbuka (`[RENCANA]`)
- [`01-design/`](../01-design/use-case-diagram.md) — Artefak desain sistem (Use Case, Activity, Sequence, Class, Component, Data Flow)
