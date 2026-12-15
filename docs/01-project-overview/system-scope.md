# Ruang Lingkup Sistem (`System Scope`)

**Status:** `[ADA]` (batasan arsitektur terkunci pada `AGENTS.md`, 7 ADR, 4 keputusan terkonfirmasi, manifest deploy `vercel.json` & `render.yaml`, `@vercel/analytics` & `@vercel/speed-insights`, pembuktian SAW Excel/Python 11 Des, sinkronisasi penuh 5 `.drawio` 10 Des, serta implementasi fitur inti pada `backend/`, `web/admin-web/`, `web/pengunjung-web/`, dan `mobile/ebook_store/`) | `[RENCANA]` (re-run tes pasca-commit 6–13 Des, uji E2E live penuh `admin-web` & perangkat `mobile`, perbaikan gap `BR-ACC-06` & drift `payments.provider`, finalisasi Keputusan #5–#11, dan verifikasi runtime URL produksi live)

Dokumen ini menetapkan batas resmi sistem agar seluruh anggota tim, dosen penilai, dan pemangku kepentingan memiliki pemahaman yang seragam mengenai apa yang dibangun dan apa yang dikecualikan.

---

## 1. Ruang Lingkup *In-Scope*

| Komponen / Domain | Cakupan yang Termasuk | Status |
|---|---|---|
| **Backend REST API (`backend/`)** | Layanan terpusat (Node.js + Express + TypeScript + Zod + Prisma 7 ESM) untuk verifikasi token Supabase Auth, callback verifikasi email (`GET /`, `GET /auth/verified`), `RBAC`, katalog, ulasan, pesanan (+ jalur gratis Rp 0) & pembatalan, integrasi *payment gateway* Xendit Dynamic QRIS + Demo QRIS & *webhook* idempoten, penerbitan `signed URL` (TTL default 300s), direct signed upload PDF (`POST /admin/ebooks/upload-pdf-url`), laporan admin, CRUD penulis, perhitungan `SPK SAW` (+ bukti Excel/Python 11 Des), serta adaptasi serverless Vercel (`src/app.ts`, `build:vercel`) & Render (`render.yaml`). | `[ADA]` (`typecheck`, `build`, `prisma:validate`, 21 file Vitest / 191 kasus aktual — 185 tes lulus 5 Des + 2 tes callback `e6e102d` & 4 tes `upload-pdf-url` `d7b8919` perlu re-run) |
| **Admin Web (`web/admin-web/`)** | Aplikasi web React + TypeScript + Vite (`BUKU KITA Admin Console`, desain Neo-Brutalism) di subpath `/admin/` (`base: '/admin/'`, `vercel.json`, auto same-origin `/api/v1`) dengan Login RBAC tanpa kotak demo `login-simulation-hint`, pengelolaan katalog, kategori, penulis, unggah cover & direct signed upload PDF, pemantauan pelanggan/pesanan/pembayaran/transaksi, simulasi pembayaran, laporan penjualan, konfigurasi `SPK SAW`, serta `@vercel/analytics` & `@vercel/speed-insights` (8 Des). | `[ADA]` (`lint`, `build`, 19/19 tes PASS per 5–6 Des + 2 subtes baru `d7b8919` perlu re-run; uji E2E live penuh `[RENCANA]`) |
| **Mobile Pelanggan (`mobile/ebook_store/`)** | Aplikasi Android `BUKU KITA` (Flutter + Riverpod + Dio + `pdfrx` + `flutter_secure_storage`) untuk registrasi/login + `RegisterVerificationDialog` + session recovery, guest guard, katalog & pencarian, rekomendasi `SPK SAW`, ulasan/rating, keranjang, *checkout* QRIS + encoder matriks QRIS Dart/`DemoQrisPaySheet`, riwayat pembelian, dan *in-app PDF reader* + simpan progres baca lokal. | `[ADA]` (10 modul, default remote REST API/Supabase, 26 file `*_test.dart` — verifikasi terakhir 5–6 Des: `flutter analyze` 0 isu & 24 file / 136/136 tes PASS sebelum +2 file `a71bdbc`; re-run & uji E2E live perangkat `[RENCANA]`) |
| **Portal Web Pelanggan (`web/pengunjung-web/`)** | Portal web pelanggan `BUKU KITA` (React + TypeScript + Vite + `gsap` + `motion` + `pdfjs-dist`) **13 rute** + `MobileBottomNav` + ulasan + PDF canvas + seksi unduh APK Android & QR (`AppDownloadSection.tsx`, `VITE_ANDROID_APK_*`) + sistem animasi intro/transisi halaman (`src/components/transition/`) + `@vercel/analytics` & `@vercel/speed-insights` (8 Des) + perbaikan layout Login/Register (7 Des) & pagination katalog (13 Des) + `vercel.json` (`/((?!_vercel/).*)`) sesuai Keputusan #1 [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md). | `[ADA]` (`typecheck`, `lint`, `build` PASS 6 Des sebelum commit 6–13 Des; 18/18 E2E simulasi & 15/15 E2E live PASS 2 Des 2026) |
| **Database & Storage** | PostgreSQL Supabase (via Prisma 7, pool adaptif serverless `max:3` di Vercel) dan 2 bucket Supabase Storage: **`bucket privat` (`ebooks-private`)** untuk PDF (maks 25 MB, `%PDF-`) serta **`bucket publik` (`ebook-covers`)** untuk sampul (maks 5 MB, JPEG/PNG/WebP). | `[ADA]` (12 model, 4 enum, 4 migrasi SQL ter-commit, bucket live terverifikasi via `test:cloud`; `migrate` 2 migrasi terbaru ke Supabase belum diverifikasi ulang) |

---

## 2. Ruang Lingkup *Out-of-Scope*

Hal-hal berikut **secara eksplisit berada di luar ruang lingkup** proyek:
1. **Marketplace multi-vendor:** Tidak ada pendaftaran penjual pihak ketiga, pembagian komisi, maupun etalase multi-toko ([ADR-0001](../adr/0001-single-seller-b2c.md)).
2. **Penjualan buku fisik dan pengiriman:** Tidak ada manajemen stok gudang, ongkos kirim, maupun integrasi kurir logistik.
3. **Perhitungan `SPK SAW` di klien:** Aplikasi Flutter maupun React dilarang menghitung skor SAW atau mengirim bobot mentah yang dipercaya langsung ([ADR-0002](../adr/0002-backend-only-saw.md)).
4. **Akses PDF publik atau unduhan bebas:** File PDF dilarang diletakkan di bucket publik dan tidak tersedia untuk diunduh bebas tanpa pemeriksaan hak akses (`EbookAccess`) dan `signed URL` sementara (Keputusan #4 `[ADA]`).
5. **Dukungan resmi iOS dan Desktop pada fase awal:** Target rilis mobile fase awal difokuskan pada **Android** (meskipun kerangka bawaan Flutter menyertakan folder platform lain).

---

## 3. Batasan Sistem (*System Boundaries & Constraints*)

| Kategori Batasan | Ketentuan Terkunci |
|---|---|
| **Batasan Aktor** | Terdapat **2 peran akun terautentikasi**: **Pelanggan** (`CUSTOMER`) dan **Admin** (`ADMIN`), disertai akses publik *read-only* **Pengunjung** (tanpa login) pada pemodelan 3 aktor UML/DFD. |
| **Batasan Platform** | Mobile: Android (Flutter + Riverpod + Dio + `pdfrx`); Web Admin: React + TypeScript + Vite (`/admin/`); Portal Pelanggan: React + TypeScript + Vite (`gsap`, `pdfjs-dist`); Backend: Node.js + Express + TypeScript (ESM). |
| **Batasan Bisnis (*Single-Seller B2C*)** | Seluruh katalog dimiliki dan dikelola oleh satu pihak penjual resmi melalui **Admin**. |
| **Batasan Pembayaran** | Wajib menggunakan integrasi *payment gateway* nyata (Keputusan #3 `[ADA]`) dengan verifikasi *signature webhook*, idempotensi, dan transaksi database atomik. |
| **Batasan Akses File PDF** | PDF disimpan di Supabase Storage **`bucket privat`** (`ebooks-private`); akses baca hanya melalui *in-app PDF reader* menggunakan `signed URL` sementara (**TTL default 300 detik**) setelah validasi `EbookAccess` (`!isRevoked`) atau role `ADMIN`. |
| **Batasan `SPK SAW`** | Perhitungan normalisasi (*Benefit*/*Cost*), pembobotan, nilai preferensi, dan *tie-breaker* hanya berjalan di `backend`. |
| **Batasan Keamanan** | Otorisasi ditegakkan di `backend` (token + role); menyembunyikan menu di UI hanya kosmetik. Rahasia (`.env`, *service role key*, kunci gateway) dilarang masuk ke Git, `VITE_*`, maupun kode Flutter. |
| **Batasan Implementasi & Fase** | Urutan pengerjaan dikunci: **`Backend -> Admin Web -> Mobile`** ([ADR-0003](../adr/0003-admin-web-sebelum-mobile.md)) dengan uji konektivitas sebelum UI penuh dibangun. |

---

## 4. Daftar Asumsi yang Masih `[RENCANA]`

Asumsi berikut bergantung pada finalisasi keputusan terbuka di [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md):
1. Pengaturan bobot `SPK SAW` saat ini terkunci hanya untuk **Admin** (`[ADA]`); penambahan opsi preset pelanggan menunggu Keputusan #5.
2. Modul ulasan/rating (`EbookReview`) dan penanganan teknis `ratingAvg = 0 -> 0` sudah `[ADA]`; pembatasan hanya pembeli sah, moderasi admin, serta kebijakan bisnis/akademik final menunggu Keputusan #6 dan #7.
3. Engine SAW & tabel `saw_criteria` sudah `[ADA]` (default 3 kriteria simulasi dengan dukungan 5 field dinamis); penguncian final himpunan kriteria (3 vs 4 vs 5 kriteria) menunggu Keputusan #9.
4. Penyimpanan *snapshot* riwayat rekomendasi per pengguna/sesi menunggu Keputusan #11 (`[RENCANA]`).
5. Manifest deployment (`vercel.json` Multi-Services & `render.yaml`) sudah `[ADA]`; pemilihan platform produksi final & verifikasi URL live menunggu Keputusan #10.

---

## 5. Kriteria Penerimaan Tingkat Sistem (`[ADA]` Pengujian Otomatis / `[RENCANA]` Rilis Produksi)

Sistem dinyatakan memenuhi ruang lingkup rilis apabila seluruh kriteria berikut lulus uji nyata:
1. **Keamanan & Otorisasi:** Permintaan tanpa token ditolak `401`, akses endpoint Admin oleh `Pelanggan` ditolak `403`, dan akses PDF tanpa `EbookAccess` aktif ditolak `403`.
2. **Integritas Transaksi:** Pesanan mengunci harga database, *webhook* pembayaran terverifikasi signature berjalan idempoten, dan `Transaction` + `EbookAccess` terbuat secara atomik.
3. **Konsistensi `SPK SAW`:** Output unit test `backend` cocok 100% dengan perhitungan manual yang disepakati, dan klien hanya menampilkan hasil dari `backend`.
4. **Kepatuhan Kualitas & Build:** Seluruh pemeriksaan `typecheck`, `lint`, `test`, `build`, `flutter analyze`, dan `flutter test` lulus tanpa error serta nol kebocoran kredensial.
