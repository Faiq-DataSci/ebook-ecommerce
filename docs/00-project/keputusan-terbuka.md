# Daftar Keputusan Terbuka & Keputusan Terkonfirmasi

**Status:** Sebagian `[ADA]` (keputusan sudah ditetapkan), sebagian `[RENCANA]` (masih terbuka) — diperbarui berdasarkan konfirmasi pemilik proyek.

Dokumen ini berfungsi sebagai *Decision Register* untuk melacak keputusan arsitektur dan bisnis proyek, termasuk dampak teknis serta target waktu penyelesaiannya.

---

## Ringkasan Status Keputusan

| Kategori | Jumlah | Nomor Keputusan | Keterangan |
|---|---|---|---|
| **Sudah Ditetapkan (`[ADA]`)** | 4 | #1, #2, #3, #4 | Menjadi acuan terkunci dalam perancangan database, API, dan klien. |
| **Terimplementasi Sebagian (`[ADA]` sebagian / `[RENCANA]` final)** | 6 | #5, #6, #7, #8, #9, #10 | Implementasi teknis/konfigurasi sudah berjalan di codebase (`admin-only` SAW, `EbookReview`, `ratingAvg = 0`, nama `BUKU KITA` + `assets/logo/*`, `saw_criteria` 5 field dinamis + bukti Excel/Python 11 Des, serta manifest `vercel.json` + telemetri Vercel & `render.yaml`); penguncian kebijakan bisnis/akademik final dan verifikasi produksi live masih `[RENCANA]`. |
| **Masih Terbuka Penuh (`[RENCANA]`)** | 1 | #11 | Model snapshot historis SAW (`SawCalculationSnapshot`) belum ditambahkan ke `schema.prisma`. |

---

## A. Keputusan yang Sudah Ditetapkan (`[ADA]`)

| No | Topik | Keputusan Final | Dampak Teknis & Arsitektur | Dokumen Terkait | Status |
|---|---|---|---|---|---|
| **1** | **Aplikasi Pengunjung Web (`web/pengunjung-web/`)** | Dipertahankan sebagai portal web pelanggan (melengkapi aplikasi mobile `ebook_store`). | Mengonsumsi REST API backend yang sama dengan aplikasi mobile (`CUSTOMER` role); tidak boleh menyimpan secret di `VITE_*`. | `system-scope.md`, `application-architecture.md` | `[ADA]` |
| **2** | **Autentikasi** | Menggunakan **Supabase Auth** dengan verifikasi token Supabase di backend (`Express`). | Backend tidak menyimpan `password_hash`; tabel `users` menyimpan `supabaseUserId` (`@unique`); seluruh endpoint terproteksi memverifikasi JWT Supabase di middleware backend. | `backend/prisma/schema.prisma`, `authentication.md` | `[ADA]` |
| **3** | **Pembayaran** | Menggunakan integrasi **payment gateway nyata** (Xendit Dynamic QRIS) sejak awal. | Memerlukan endpoint webhook terverifikasi signature, pencatatan `externalRef` pada `Payment`, penanganan status `PENDING/VERIFIED/FAILED/EXPIRED`, dan transaksi atomik + idempoten. | `payment-management.md`, `transaction-workflow.md` | `[ADA]` |
| **4** | **Akses PDF** | Hanya dapat dibaca di dalam aplikasi (*in-app PDF reader*) melalui *signed URL* sementara dari bucket privat. | Bucket Supabase Storage wajib **privat**; endpoint akses memverifikasi `EbookAccess` aktif (`!isRevoked`) sebelum menerbitkan signed URL berdurasi pendek; mobile/web memakai PDF viewer internal. | `ebook-access.md`, `security-guidelines.md` | `[ADA]` |

---

## B. Keputusan yang Masih Terbuka (`[RENCANA]`)

### 5. Pengubahan Bobot SAW — `[ADA]` admin-only / `[RENCANA]` opsi preset pelanggan
- **Terimplementasi (`[ADA]`):** Opsi 1 (hanya Admin melalui `GET/PUT /api/v1/admin/saw/weights` dengan persistensi `saw_criteria`; bobot mentah dari klien publik ditolak).
- **Masih `[RENCANA]`:** Keputusan apakah perlu menyediakan opsi preset bobot tervalidasi bagi pelanggan (Opsi 2).
- **Pertanyaan awal:** Apakah pelanggan diperbolehkan mengubah bobot kriteria SAW atau hanya admin? (Dokumen saat ini: hanya admin).
- **Opsi:**
  1. **Hanya Admin (Terkunci):** Admin menetapkan bobot global; semua pelanggan menerima peringkat yang konsisten dan mudah diaudit.
  2. **Preset oleh Admin, Pilihan Preset oleh Pelanggan:** Admin menyediakan beberapa profil bobot tervalidasi (mis. *Hemat*, *Populer*, *Rating Tertinggi*), pelanggan memilih preset tanpa mengirim angka bobot mentah.
- **Rekomendasi Teknis:** Opsi 1 (atau Opsi 2 jika dibutuhkan personalisasi ringan), dengan tetap mematuhi [ADR-0002](../adr/0002-backend-only-saw.md) bahwa bobot mentah dari klien tidak pernah dipercaya langsung.
- **Dampak:** Parameter endpoint `/api/v1/recommendations/saw` & konfigurasi preset di `saw_criteria`.
- **Target Kunci:** Sebelum rilis produksi final.

### 6. Ulasan & Rating — `[ADA]` sebagian / `[RENCANA]` pembatasan pembeli sah & moderasi
- **Terimplementasi (`[ADA]`):** model `EbookReview` (migrasi `20261203000000_add_ebook_reviews`), `GET/POST /api/v1/ebooks/:id/reviews`, `DELETE /api/v1/ebooks/:id/reviews/me`, penanda `isVerifiedPurchase` dari `EbookAccess` aktif, penghitungan ulang `ratingAvg`, serta UI ulasan pada `web/pengunjung-web` & `mobile/ebook_store`.
- **Masih `[RENCANA]`:** pembatasan hanya pembeli sah (saat ini `CUSTOMER`/`ADMIN` yang login boleh mengulas) dan moderasi admin.
- **Pertanyaan awal (arsip):** Bagaimana cakupan fitur ulasan/rating e-book (siapa yang boleh memberi rating, moderasi, dan pengaruhnya ke SAW)?
- **Opsi:**
  1. **Hanya Pembeli Sah (`EbookAccess` aktif):** Hanya pelanggan yang sudah membeli e-book yang boleh memberi rating `1–5`, otomatis memperbarui `ratingAvg` pada tabel `ebooks`.
  2. **Rating Dikelola Admin / Awal Statis:** `ratingAvg` diinput/dikelola admin pada fase awal, fitur ulasan pelanggan ditunda ke fase berikutnya.
- **Rekomendasi Teknis:** Opsi 1 untuk integritas data bisnis (mencegah rating palsu), dengan validasi kepemilikan `EbookAccess` di backend.
- **Dampak:** Model `EbookReview` sudah ditambahkan pada `prisma/schema.prisma`.
- **Target Kunci:** Sebelum rilis produksi final.

### 7. Kebijakan E-Book Tanpa Rating — `[ADA]` teknis / `[RENCANA]` kebijakan final
- **Terimplementasi (`[ADA]`):** Engine SAW (`backend/src/services/saw.service.ts`) menangani `ratingAvg = 0` secara aman pada kriteria `BENEFIT` (`r_ij = 0 / maxVal = 0`, atau `0` jika semua `maxVal <= 0`, tanpa `NaN`/`Infinity`).
- **Masih `[RENCANA]`:** Konfirmasi kebijakan bisnis/akademik final apakah e-book baru tanpa rating tetap menggunakan nilai aktual `0` atau diberi nilai baseline/penanda khusus.
- **Pertanyaan awal:** Bagaimana perlakuan skor SAW untuk e-book baru yang belum memiliki rating (`ratingAvg = 0`)?
- **Opsi:**
  1. **Nilai Netral / Baseline (mis. `0` atau rata-rata kategori):** Tetap diikutkan dengan nilai aktual `0` atau nilai default tertentu.
  2. **Pengecualian atau Penanda Khusus:** E-book baru tanpa rating diberi penanda *"Baru"* di katalog, dan pada SAW menggunakan nilai minimum aman agar tidak mengganggu pembagi normalisasi.
- **Rekomendasi Teknis:** Pertahankan nilai aktual `0` pada kriteria `Benefit` (normalisasi `0 / max = 0`, aman dari pembagi nol) sebagaimana telah diimplementasikan dan didokumentasikan eksplisit di [`saw-method.md`](../03-saw/saw-method.md).
- **Dampak:** Konsistensi kebijakan bisnis dan dokumentasi perhitungan manual akademik.
- **Target Kunci:** Finalisasi laporan & rilis produksi.

### 8. Identitas Aplikasi — `[ADA]` sebagian (`BUKU KITA` & `assets/logo/`) / `[RENCANA]` penguncian formal & logo final
- **Terimplementasi (`[ADA]`):** Nama merek **`BUKU KITA`** (serta `BUKUKITA` pada halaman callback verifikasi email backend) telah diterapkan konsisten pada `web/admin-web/index.html`, `web/pengunjung-web/index.html` & `app.constants.ts`, `mobile/ebook_store` (`AndroidManifest.xml`, `Info.plist`, `app.dart`, `web/index.html`, `manifest.json`, `windows/runner/main.cpp`), serta manifest deploy `vercel.json`/`render.yaml` (`bukukita-backend`), disertai aset logo kerja pada `assets/logo/` (`logo-master.png`, `logo-transparent.png`, `logo-192.png`, `logo-512.png`, `favicon.ico`) dan infografik pada `assets/image/`.
- **Masih `[RENCANA]`:** Pengesahan formal nama merek, logo final, dan pembaruan `applicationId` Android (`com.example.ebook_store` pada `build.gradle.kts`).
- **Pertanyaan awal:** Penentuan nama final aplikasi dan desain logo.
- **Dampak:** Aset logo final, `applicationId` rilis Android, dan sampul laporan akademik.
- **Target Kunci:** Sebelum rilis produksi & publikasi APK final.

### 9. Konflik Kriteria & Bobot SAW — `[ADA]` engine, `saw_criteria` & bukti Excel/Python / `[RENCANA]` penguncian final
- **Terimplementasi (`[ADA]`):** Model `SawCriterion` (`saw_criteria`, migrasi `20261126000000_add_saw_criteria`) dan `backend/src/services/saw.service.ts` berjalan dengan default **3 kriteria simulasi** (`C1 price` COST `0.40`, `C2 ratingAvg` BENEFIT `0.35`, `C3 salesCount` BENEFIT `0.25`) serta mendukung hingga **5 kolom valid `Ebook`** secara dinamis (`price`, `ratingAvg`, `salesCount`, `pageCount`, `publishedYear`). Pembuktian perhitungan terhadap data aktual database PostgreSQL (`4` kriteria aktif `C1..C4` + `1` non-aktif `C5`) telah tersedia di [`datasets/saw/dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) dan [`notebooks/saw/index.ipynb`](../../notebooks/saw/index.ipynb) (11 Des 2026).
- **Masih `[RENCANA]`:** Penguncian final apakah bobot produksi & dokumen akademik menetapkan 3 kriteria default, 4 kriteria (`0,35 / 0,30 / 0,20 / 0,15`), atau 5 kriteria.
- **Opsi:**
  1. **Gunakan 3–4 Kriteria** yang seluruh kolom datanya sudah tersedia nyata di `Ebook` (`price`, `ratingAvg`, `salesCount`, `pageCount`/`publishedYear`).
  2. **Gunakan 5 Kriteria** memanfaatkan kelima kolom dinamis yang telah didukung `recommendation.service.ts`.
- **Rekomendasi Teknis:** Kunci himpunan kriteria final yang 100% datanya tersedia di tabel `ebooks` tanpa data rekayasa, lalu selaraskan [`saw-method.md`](../03-saw/saw-method.md) dan [`perhitungan-manual.md`](../03-saw/perhitungan-manual.md).
- **Dampak:** Konfigurasi awal produksi `saw_criteria` dan perhitungan manual akademik.
- **Target Kunci:** Finalisasi laporan & rilis produksi.

### 10. Hosting Backend — `[ADA]` konfigurasi (`vercel.json` & `render.yaml`) / `[RENCANA]` keputusan & verifikasi produksi final
- **Terimplementasi (`[ADA]`):** Konfigurasi kedua platform sudah tersedia di repository:
  1. **Vercel Multi-Services (`vercel.json`):** 1 proyek, 1 domain untuk `bukukita-backend` (native ESM `entrypoint: src/app.ts`, `buildCommand: npm run build:vercel`, auto-CORS `VERCEL_URL` & `VERCEL_PROJECT_PRODUCTION_URL`, pool `prisma.ts` `max: process.env.VERCEL ? 3 : 10`, direct signed upload PDF `POST /api/v1/admin/ebooks/upload-pdf-url` untuk bypass batas payload 4,5 MB Vercel), `admin-web` (`/admin`), dan `pengunjung-web` (`/((?!_vercel/).*)`), dilengkapi `@vercel/analytics` & `@vercel/speed-insights` pada kedua web (8 Des 2026); lihat [`render-vercel-deploy.md`](../05-deployment/render-vercel-deploy.md).
  2. **Render Blueprint (`render.yaml`):** Alternatif PaaS Node.js long-running untuk `bukukita-backend` (region `singapore`, `healthCheckPath: /api/v1/health`, `src/server.ts` listen `0.0.0.0` saat `!process.env.VERCEL`).
- **Masih `[RENCANA]`:** Penetapan platform hosting produksi final, aktivasi kunci produksi Xendit, serta verifikasi runtime URL publik produksi.
- **Dampak:** Pengaturan env produksi, URL webhook Xendit, Site URL Supabase Auth, dan konfigurasi `API_BASE_URL` APK rilis mobile.
- **Target Kunci:** Sebelum go-live produksi penuh.

### 11. Riwayat Rekomendasi — `[RENCANA]`
- **Pertanyaan:** Perlu atau tidaknya menyimpan riwayat hasil rekomendasi SAW per pengguna/sesi.
- **Opsi:**
  1. **Simpan Snapshot Audit (`SawCalculationRun` / `SawResult`):** Menyimpan snapshot setiap kalkulasi atau perubahan bobot untuk keperluan audit akademik dan *immutability* hasil historis ([ADR-0002](../adr/0002-backend-only-saw.md)).
  2. **Hitung On-Demand Tanpa Penyimpanan Per Sesi:** Hanya menyimpan konfigurasi bobot aktif, sementara skor dihitung saat request.
- **Rekomendasi Teknis:** Opsi 1 (menyimpan snapshot run/audit di database) agar selaras dengan ADR-0002 (*"penyimpanan snapshot hasil"*).
- **Dampak:** Penambahan model snapshot SAW di `prisma/schema.prisma` dan migrasi database.
- **Target Kunci:** Sebelum rilis produksi final / pasca-Fase 3.

---

## C. Referensi Silang ADR & Dokumen Terkait
- [`docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md) — Indeks & sumber kebenaran utama
- [`0001-single-seller-b2c.md`](../adr/0001-single-seller-b2c.md) — ADR-0001 Model Bisnis Single-Seller
- [`0002-backend-only-saw.md`](../adr/0002-backend-only-saw.md) — ADR-0002 Perhitungan SAW Hanya di Backend
- [`0003-admin-web-sebelum-mobile.md`](../adr/0003-admin-web-sebelum-mobile.md) — ADR-0003 Urutan Pengembangan
- [`0004-supabase-auth.md`](../adr/0004-supabase-auth.md) — ADR-0004 Autentikasi Supabase Auth
- [`0005-payment-gateway-nyata.md`](../adr/0005-payment-gateway-nyata.md) — ADR-0005 Payment Gateway Nyata (Xendit Dynamic QRIS)
- [`0006-pdf-storage-privat-signed-url.md`](../adr/0006-pdf-storage-privat-signed-url.md) — ADR-0006 Storage PDF Privat & Signed URL
- [`0007-pengunjung-web-dipertahankan.md`](../adr/0007-pengunjung-web-dipertahankan.md) — ADR-0007 Portal Pengunjung Web Dipertahankan
