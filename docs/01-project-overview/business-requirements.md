# Kebutuhan Bisnis (`Business Requirements`)

**Status:** `[ADA]` — Mayoritas kebutuhan bisnis (`BR-C01..C04`, `BR-A01..A06`, `BR-O01..O02`, `BR-S01`, `BR-K01..K02`, `BR-T01`, `BR-R01`) telah diimplementasikan (termasuk `upload-pdf-url`, telemetri Vercel, & pembuktian SAW Excel/Python 11 Des) dan lulus pengujian otomatis (per 5–6 Des 2026; re-run pasca-commit 6–13 Des `[RENCANA]`); `BR-C05` (ulasan) `[ADA]` sebagian (pembatasan pembeli sah & moderasi #6 `[RENCANA]`), `BR-S02` `[ADA]` sebagian (kelola/validasi bobot `saw_criteria` `[ADA]`, snapshot historis #11 `[RENCANA]`), serta manifest deployment (`vercel.json`, `render.yaml`) `[ADA]` sementara verifikasi URL live produksi tetap `[RENCANA]`.

Dokumen ini memisahkan kebutuhan bisnis dari detail teknis implementasi (endpoint API maupun skema tabel). Rincian teknis terstruktur mengacu pada [`requirements.md`](../00-project/requirements.md) dan [`docs/01-design/`](../01-design/design-traceability.md).

---

## 1. Kebutuhan Bisnis — Pelanggan (`BR-Cxx`)

| ID | Pernyataan Kebutuhan | Nilai / Masalah yang Diselesaikan | Aktor | Prioritas MoSCoW | Dependensi Utama | Status | Ref. Fungsional |
|---|---|---|---|---|---|---|---|
| **BR-C01** | Pelanggan dapat mendaftar, masuk, dan mengelola profil dasar akunnya. | Memastikan identitas pembeli sah sebelum bertransaksi dan memiliki pustaka pribadi. | Pelanggan | `Must Have` | Keputusan #2 (Supabase Auth) `[ADA]` | `[ADA]` | `FR-C01`, `FR-C02` |
| **BR-C02** | Pelanggan dapat menelusuri katalog, memfilter kategori, mencari judul/penulis, dan melihat detail `e-book`. | Memudahkan penemuan `e-book` yang relevan beserta informasi harga sebelum membeli. | Pelanggan | `Must Have` | Katalog dikelola Admin (`BR-A03`, `BR-A04`) | `[ADA]` | `FR-C03`–`FR-C05` |
| **BR-C03** | Pelanggan dapat membuat pesanan untuk satu atau lebih `e-book` dengan harga yang terkunci saat *checkout*. | Mencegah ketidaksesuaian tagihan apabila harga katalog berubah setelah pesanan dibuat. | Pelanggan | `Must Have` | `BR-C01`, `BR-C02` | `[ADA]` | `FR-C07` |
| **BR-C04** | Pelanggan dapat memantau status pesanan, status pembayaran, dan riwayat pembeliannya. | Memberikan transparansi status transaksi serta bukti kepemilikan `e-book`. | Pelanggan | `Must Have` | `BR-C03`, `BR-T01` | `[ADA]` | `FR-C09`, `FR-C10` |
| **BR-C05** | Pelanggan dapat memberikan ulasan/rating pada `e-book` yang telah dibeli. | Menyediakan umpan balik kualitas `e-book` bagi pembeli lain dan data pendukung rekomendasi. | Pelanggan | `Could Have` | Keputusan #6 & #7 `[RENCANA]` | `[ADA]` sebagian *(#6 `[RENCANA]`)* | `FR-C12` |

---

## 2. Kebutuhan Bisnis — Admin (`BR-Axx`)

| ID | Pernyataan Kebutuhan | Nilai / Masalah yang Diselesaikan | Aktor | Prioritas MoSCoW | Dependensi Utama | Status | Ref. Fungsional |
|---|---|---|---|---|---|---|---|
| **BR-A01** | Admin dapat masuk ke panel administrasi dengan hak akses khusus peran `Admin`. | Membatasi pengelolaan katalog, data pelanggan, dan laporan hanya kepada pengelola resmi. | Admin | `Must Have` | Keputusan #2, `BR-O01` | `[ADA]` | `FR-A01` |
| **BR-A02** | Admin dapat melihat ringkasan aktivitas toko pada dashboard operasional. | Mempercepat pemantauan kinerja penjualan dan status pesanan harian. | Admin | `Must Have` | `BR-A01`, `BR-T01` | `[ADA]` | `FR-A02` |
| **BR-A03** | Admin dapat menambah, mengubah, dan mengarsipkan data `e-book` beserta file PDF-nya. | Menjaga ketersediaan dan akurasi katalog tanpa merusak riwayat pembelian lama. | Admin | `Must Have` | `BR-A01`, `BR-A04`, `BR-K01` | `[ADA]` | `FR-A04` |
| **BR-A04** | Admin dapat mengelola kategori pengelompokan `e-book`. | Menjaga struktur navigasi katalog tetap rapi dan konsisten. | Admin | `Must Have` | `BR-A01` | `[ADA]` | `FR-A03` |
| **BR-A05** | Admin dapat mengelola data penulis secara terpisah sebagai entitas tersendiri (`Author`). | Mendukung standarisasi profil & afiliasi penulis pada katalog e-book. | Admin | `Could Have` | Model `Author` (`20261203120000_add_authors`) & `/api/v1/admin/authors*` `[ADA]` | `[ADA]` | `FR-A04` |
| **BR-A06** | Admin dapat memantau daftar pelanggan serta mengaktifkan/menonaktifkan akun sesuai kewenangan. | Mendukung penanganan kendala akun dan kepatuhan operasional. | Admin | `Must Have` | `BR-A01`, `BR-C01` | `[ADA]` | `FR-A05` |

---

## 3. Kebutuhan Operasional Sistem (`BR-Oxx`)

| ID | Pernyataan Kebutuhan | Nilai / Masalah yang Diselesaikan | Aktor | Prioritas MoSCoW | Dependensi Utama | Status | Ref. Fungsional |
|---|---|---|---|---|---|---|---|
| **BR-O01** | Sistem menegakkan verifikasi token dan peran (`Pelanggan` / `Admin`) secara terpusat di `backend`. | Mencegah penyalahgunaan akses melalui manipulasi antarmuka klien. | Sistem (`backend`) | `Must Have` | Keputusan #2 `[ADA]` | `[ADA]` | `NFR-01` |
| **BR-O02** | Sistem menjaga integritas riwayat pesanan dan hak akses dengan melarang penghapusan permanen `e-book` yang pernah dibeli. | Menjamin pembeli sah tetap memiliki catatan transaksi (`DELETE /admin/ebooks/:id` menolak `409 CONFLICT` jika ada `OrderItem`/`EbookAccess`; pengarsipan memakai `PATCH /admin/ebooks/:id/status`). | Sistem (`backend`) | `Must Have` | `BR-A03` *(catatan gap `BR-ACC-06`: `ebook-access.service.ts` L30 saat ini menolak baca saat `isActive = false`)* | `[ADA]` sebagian *(proteksi hapus `[ADA]`; baca e-book arsip `[RENCANA]`)* | `FR-A04`, `NFR-07` |

---

## 4. Kebutuhan Rekomendasi `SPK SAW` (`BR-Sxx`)

| ID | Pernyataan Kebutuhan | Nilai / Masalah yang Diselesaikan | Aktor | Prioritas MoSCoW | Dependensi Utama | Status | Ref. Fungsional |
|---|---|---|---|---|---|---|---|
| **BR-S01** | Pelanggan dapat memperoleh daftar rekomendasi `e-book` berperingkat dari perhitungan `SPK SAW` di `backend`. | Membantu pelanggan memilih `e-book` secara objektif dan konsisten lintas platform. | Pelanggan, Sistem | `Must Have` | [ADR-0002](../adr/0002-backend-only-saw.md), Keputusan #9 `[RENCANA]` | `[ADA]` | `FR-C06`, `FR-S01`–`FR-S04`, `FR-S06` |
| **BR-S02** | Admin dapat mengatur dan memvalidasi bobot kriteria `SPK SAW` (total bobot = `1,0`) serta meninjau riwayat/audit hasil. | Menjaga relevansi rekomendasi terhadap kebijakan bisnis tanpa mempercayai bobot mentah dari klien. | Admin, Sistem | `Should Have` | `saw_criteria` & `/admin/saw/weights` `[ADA]`; Keputusan #5 (preset) & #11 (snapshot) `[RENCANA]` | `[ADA]` sebagian *(kelola bobot `[ADA]`; snapshot riwayat #11 `[RENCANA]`)* | `FR-A10`, `FR-S02`, `FR-S05` |

---

## 5. Kebutuhan Keamanan & Akses `E-Book` (`BR-Kxx`)

| ID | Pernyataan Kebutuhan | Nilai / Masalah yang Diselesaikan | Aktor | Prioritas MoSCoW | Dependensi Utama | Status | Ref. Fungsional |
|---|---|---|---|---|---|---|---|
| **BR-K01** | File PDF `e-book` disimpan pada **`bucket privat`** dan hanya dapat dibaca di dalam aplikasi via **`signed URL`** sementara setelah kepemilikan terverifikasi. | Melindungi hak cipta dan mencegah distribusi bebas file PDF tanpa pembelian sah. | Pelanggan, Sistem | `Must Have` | Keputusan #4 `[ADA]`, `BR-T01` | `[ADA]` | `FR-C11`, `NFR-02` |
| **BR-K02** | Admin dapat mencabut atau memulihkan hak akses `e-book` milik pelanggan tertentu bila terjadi sengketa atau pelanggaran. | Memberikan kendali operasional atas kasus pembatalan atau penyalahgunaan akses. | Admin | `Should Have` | `BR-K01` | `[ADA]` | `FR-A11` |

---

## 6. Kebutuhan Transaksi & Pembayaran (`BR-Txx`)

| ID | Pernyataan Kebutuhan | Nilai / Masalah yang Diselesaikan | Aktor | Prioritas MoSCoW | Dependensi Utama | Status | Ref. Fungsional |
|---|---|---|---|---|---|---|---|
| **BR-T01** | Pelanggan menyelesaikan pembayaran melalui *payment gateway* nyata, dan `backend` memverifikasi notifikasi *webhook* secara idempoten serta atomik. | Mencegah akses gratis akibat klaim palsu, mencegah pencatatan transaksi ganda, dan memastikan akses aktif begitu pembayaran sah. | Pelanggan, *Payment Gateway*, Sistem | `Must Have` | Keputusan #3 `[ADA]` | `[ADA]` | `FR-C08`, `NFR-06` |

---

## 7. Kebutuhan Pelaporan Administrasi (`BR-Rxx`)

| ID | Pernyataan Kebutuhan | Nilai / Masalah yang Diselesaikan | Aktor | Prioritas MoSCoW | Dependensi Utama | Status | Ref. Fungsional |
|---|---|---|---|---|---|---|---|
| **BR-R01** | Admin dapat memantau daftar pesanan, status pembayaran, catatan transaksi resmi, serta menghasilkan laporan penjualan per periode. | Mendukung audit keuangan, rekonsiliasi pembayaran, dan evaluasi kinerja katalog. | Admin | `Must Have` | `BR-A01`, `BR-T01` | `[ADA]` | `FR-A06`–`FR-A09` |

---

## 8. Kebutuhan di Luar Ruang Lingkup (*Out-of-Scope*)

Hal-hal berikut **tidak** termasuk kebutuhan bisnis sistem ini (lihat [`system-scope.md`](./system-scope.md)):
1. Fitur *marketplace* multi-penjual, komisi vendor, atau pengelolaan toko pihak ketiga ([ADR-0001](../adr/0001-single-seller-b2c.md)).
2. Penjualan buku fisik, manajemen stok gudang, maupun integrasi pengiriman/kurir fisik.
3. Perhitungan skor `SPK SAW` di sisi aplikasi klien (`mobile` maupun `web`).
4. Pengunduhan bebas file PDF ke penyimpanan publik perangkat di luar *in-app reader* (Keputusan #4 `[ADA]`).

---

## 9. Referensi Keputusan Terbuka (`[ADA]` sebagian / `[RENCANA]`)
Rincian status terkini keputusan #5 (admin-only `[ADA]`, opsi preset pelanggan `[RENCANA]`), #6–#7 (ulasan `EbookReview` & penanganan teknis `ratingAvg = 0` `[ADA]`, pembatasan pembeli sah & kebijakan final `[RENCANA]`), #8 (nama `BUKU KITA` & aset logo `assets/logo/*` diterapkan `[ADA]` sebagian, pengesahan/logo final `[RENCANA]`), #9 (`saw_criteria` 5 field dinamis + bukti Excel/Python `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb` `[ADA]`, penguncian final 3 vs 4 vs 5 kriteria `[RENCANA]`), #10 (manifest `vercel.json` + telemetri Vercel & `render.yaml` `[ADA]`, pilihan & verifikasi produksi final `[RENCANA]`), dan #11 (snapshot historis SAW `[RENCANA]`) dicatat di [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md).
