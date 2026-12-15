# Spesifikasi Kebutuhan (`Requirements`)

**Status:** `[ADA]` (seluruh kebutuhan fungsional inti Pelanggan, Admin, & SPK SAW serta NFR utama telah diimplementasikan pada `backend/`, `web/admin-web/`, `web/pengunjung-web/`, dan `mobile/ebook_store/` beserta manifest deploy `vercel.json` & `render.yaml`, direct signed upload PDF `upload-pdf-url`, `@vercel/analytics` & `@vercel/speed-insights`, dan pembuktian SAW Excel/Python 11 Des; pengujian otomatis diverifikasi 5–6 Des 2026 sebelum tambahan kasus uji commit `a71bdbc`, `e6e102d`, & `d7b8919`) | `[RENCANA]` (`FR-S05` snapshot historis SAW #11, pembatasan ulasan hanya pembeli sah #6, perbaikan gap baca arsip `BR-ACC-06`, re-eksekusi tes pasca-commit 6–13 Des, load test produksi `NFR-05`, & verifikasi runtime URL live produksi)

Dokumen ini menjabarkan kebutuhan fungsional, kebutuhan non-fungsional, dan matriks keterlacakan kebutuhan (*Requirements Traceability Matrix*) untuk **Sistem Informasi E-Commerce E-Book dan SPK (Metode SAW)**. Setiap baris ditandai secara jujur dengan status `[ADA]` atau `[RENCANA]` berdasarkan bukti implementasi dan verifikasi aktual.

---

## 1. Konvensi Penomoran & Prioritas

- **`FR-Cxx`**: Kebutuhan Fungsional Aktor Pelanggan (*Customer*) — target: `mobile/ebook_store` & `web/pengunjung-web`.
- **`FR-Axx`**: Kebutuhan Fungsional Aktor Admin — target: `web/admin-web`.
- **`FR-Sxx`**: Kebutuhan Fungsional Sistem Pendukung Keputusan (SAW) — target: `backend/`.
- **`NFR-xx`**: Kebutuhan Non-Fungsional lintas sistem.
- **Prioritas (MoSCoW):** `Must Have` (wajib ada untuk rilis inti), `Should Have` (penting namun bisa menyusul setelah inti stabil), `Could Have` (opsional bergantung keputusan terbuka).

---

## 2. Kebutuhan Fungsional — Aktor Pelanggan (`[ADA]`)

| ID | Kebutuhan | Prioritas | Deskripsi & Kriteria Penerimaan | Status |
|---|---|---|---|---|
| **FR-C01** | Registrasi & Login Akun | `Must Have` | Pelanggan dapat mendaftar dan masuk menggunakan **Supabase Auth** (`email` + `password`). Backend memverifikasi token Supabase, menyediakan `/api/v1/auth/public-config`, halaman callback verifikasi email `GET /` & `GET /auth/verified` (`auth-verification-page.ts` + auto-sync), dan menyinkronkan record ke tabel `users` (`POST /api/v1/auth/sync`) dengan role default `CUSTOMER`; mobile dilengkapi `RegisterVerificationDialog` & auto-refresh sesi 401 (`dio_client.dart`). | `[ADA]` |
| **FR-C02** | Manajemen Profil Pengguna | `Must Have` | Pelanggan terautentikasi dapat melihat dan memperbarui profil dasar (`fullName`, `phone`) melalui backend (`GET/PATCH /api/v1/users/me`) tanpa dapat mengubah `role` atau `isActive`. | `[ADA]` |
| **FR-C03** | Penjelajahan Katalog & Filter Kategori | `Must Have` | Pelanggan dapat melihat daftar e-book aktif (`isActive = true`) dengan pagination, serta memfilter berdasarkan kategori aktif (`Category`). | `[ADA]` |
| **FR-C04** | Pencarian E-Book | `Must Have` | Pelanggan dapat mencari e-book berdasarkan kata kunci judul atau penulis (`search` query) dengan hasil terpaginasi. | `[ADA]` |
| **FR-C05** | Detail E-Book | `Must Have` | Pelanggan dapat melihat detail lengkap e-book: judul, penulis, kategori, deskripsi, harga, jumlah halaman, tahun terbit, rata-rata rating (`ratingAvg`), jumlah terjual (`salesCount`), dan gambar sampul. | `[ADA]` |
| **FR-C06** | Rekomendasi E-Book Berbasis SPK (SAW) | `Must Have` | Pelanggan dapat melihat daftar rekomendasi e-book yang diurutkan berdasarkan skor preferensi SAW (`V_i`) hasil perhitungan backend, lengkap dengan peringkat dan informasi kriteria yang digunakan. | `[ADA]` |
| **FR-C07** | Pembuatan Pesanan (*Checkout*) | `Must Have` | Pelanggan terautentikasi dapat membuat pesanan (`Order`) untuk satu atau lebih e-book aktif. Backend menghitung `totalAmount` dari harga database (bukan dari klien), mencegah duplikasi e-book yang sudah dimiliki (`EbookAccess`), dan menetapkan `expiresAt` pesanan. | `[ADA]` |
| **FR-C08** | Pembayaran via Payment Gateway | `Must Have` | Pelanggan dapat melakukan pembayaran untuk pesanan berstatus `PENDING` melalui integrasi *payment gateway* nyata (Xendit QRIS) sesuai metode pembayaran yang tersedia. | `[ADA]` |
| **FR-C09** | Pemantauan & Pembatalan Status Pesanan | `Must Have` | Pelanggan dapat melihat status terkini pesanan (`PENDING`, `PAID`, `FAILED`, `EXPIRED`, `CANCELLED`) melalui `GET /api/v1/orders/me` & `GET /api/v1/orders/:id` (termasuk sinkronisasi otomatis ke Xendit bila `PENDING`) serta membatalkan pesanan `PENDING` melalui `POST /api/v1/orders/:id/cancel`. | `[ADA]` |
| **FR-C10** | Riwayat Pembelian & Transaksi | `Must Have` | Pelanggan dapat melihat daftar riwayat transaksi (`Transaction`) yang telah berhasil beserta kode transaksi (`transactionCode`), jumlah bayar, dan daftar e-book yang dibeli. | `[ADA]` |
| **FR-C11** | Akses & Baca E-Book (*In-App Reader*) | `Must Have` | Pelanggan dapat membaca PDF e-book **hanya di dalam aplikasi** (*in-app PDF reader*) apabila memiliki `EbookAccess` aktif (`isRevoked = false`). Backend menerbitkan *signed URL* sementara dari Supabase Storage bucket privat (TTL default 300 detik). *(Catatan gap `BR-ACC-06`: `ebook-access.service.ts` baris 30 saat ini menolak `ebook.isActive = false` dengan `404` — izin baca e-book terarsip masih `[RENCANA]`).* | `[ADA]` *(gap baca arsip `BR-ACC-06` `[RENCANA]`)* |
| **FR-C12** | Ulasan & Rating E-Book | `Could Have` | Model `EbookReview`, endpoint `GET/POST /api/v1/ebooks/:id/reviews` & `DELETE .../reviews/me`, penanda `isVerifiedPurchase`, penghitungan ulang `ratingAvg`, serta UI ulasan pada `pengunjung-web` & `mobile` sudah `[ADA]`; pembatasan hanya pembeli sah dan moderasi admin menunggu keputusan #6. | `[ADA]` sebagian *(pembatasan pembeli sah & moderasi #6 `[RENCANA]`)* |

---

## 3. Kebutuhan Fungsional — Aktor Admin (`[ADA]`)

Seluruh endpoint dan operasi di bawah ini wajib diverifikasi di backend bahwa pemanggil memiliki token valid **dan** `role = ADMIN` (menolak `CUSTOMER` dengan `403 Forbidden`).

| ID | Kebutuhan | Prioritas | Deskripsi & Kriteria Penerimaan | Status |
|---|---|---|---|---|
| **FR-A01** | Login & Akses Khusus Admin | `Must Have` | Admin masuk melalui Supabase Auth pada `web/admin-web`. Backend memvalidasi role `ADMIN` pada setiap permintaan admin; penyembunyian menu di UI tidak dijadikan kontrol keamanan. | `[ADA]` |
| **FR-A02** | Dashboard Ringkasan Admin | `Must Have` | Admin dapat melihat metrik ringkasan: total pendapatan, jumlah pesanan per status, jumlah e-book aktif, jumlah pelanggan aktif, dan daftar e-book terlaris. | `[ADA]` |
| **FR-A03** | Manajemen Kategori E-Book | `Must Have` | Admin dapat membuat, mengubah, mengaktifkan/menonaktifkan (`isActive`), dan menghapus kategori (`Category`) selama tidak melanggar integritas relasi (`onDelete: Restrict`). | `[ADA]` |
| **FR-A04** | Manajemen Katalog E-Book, Penulis & Upload Aset | `Must Have` | Admin dapat menambah, mengubah, mengarsipkan (`PATCH /admin/ebooks/:id/status`), menghapus e-book belum bertransaksi (`DELETE`), mengelola penulis (`/admin/authors*`, model `Author`), mengunggah sampul ke bucket publik `ebook-covers` (`POST /admin/ebooks/upload-cover`, maks 5 MB, JPEG/PNG/WebP), dan mengunggah file PDF ke bucket **privat** `ebooks-private` (`POST /admin/ebooks/upload-pdf` & direct signed upload `POST /admin/ebooks/upload-pdf-url` untuk bypass limit 4,5 MB Vercel, maks 25 MB, `%PDF-`). | `[ADA]` |
| **FR-A05** | Manajemen Data Pelanggan | `Must Have` | Admin dapat melihat daftar pelanggan, mencari berdasarkan nama/email, melihat ringkasan pembelian pelanggan, serta mengaktifkan/menonaktifkan status akun (`isActive`). | `[ADA]` |
| **FR-A06** | Pemantauan Daftar & Detail Pesanan | `Must Have` | Admin dapat memantau seluruh pesanan pelanggan, memfilter berdasarkan status atau rentang tanggal, dan melihat rincian item pesanan (`OrderItem`). | `[ADA]` |
| **FR-A07** | Pemantauan Status Pembayaran | `Must Have` | Admin dapat memantau seluruh catatan `Payment` (metode, `externalRef`, `paidAt`, status) dan memeriksa kegagalan/kedaluwarsa pembayaran. | `[ADA]` |
| **FR-A08** | Daftar & Audit Transaksi | `Must Have` | Admin dapat melihat daftar `Transaction` resmi yang telah tercatat lengkap dengan `transactionCode`, nominal, dan referensi order/pembayaran. | `[ADA]` |
| **FR-A09** | Laporan Penjualan | `Must Have` | Admin dapat menghasilkan laporan penjualan berdasarkan rentang tanggal/kategori (ringkasan pendapatan, unit terjual) serta mengekspornya (mis. CSV) dari data backend nyata. | `[ADA]` |
| **FR-A10** | Konfigurasi & Audit Bobot SPK SAW | `Should Have` | Admin dapat melihat dan memperbarui bobot kriteria SAW yang tersimpan di backend dengan validasi jumlah bobot `= 1.0`, serta meninjau hasil peringkat SAW. | `[ADA]` |
| **FR-A11** | Kontrol Pencabutan Akses E-Book | `Should Have` | Admin dapat mencabut (`isRevoked = true`) atau memulihkan `EbookAccess` milik pelanggan tertentu untuk kasus penyalahgunaan atau sengketa transaksi. | `[ADA]` |

---

## 4. Kebutuhan Fungsional — Sistem Pendukung Keputusan (SAW) (`[ADA]` / `FR-S05` `[RENCANA]`)

Merujuk pada [`ADR-0002`](../adr/0002-backend-only-saw.md) dan [`saw-method.md`](../03-saw/saw-method.md):

| ID | Kebutuhan | Prioritas | Deskripsi & Kriteria Penerimaan | Status |
|---|---|---|---|---|
| **FR-S01** | Perhitungan Eksklusif di Backend | `Must Have` | Seluruh proses pengambilan matriks keputusan, normalisasi, pembobotan, dan pemeringkatan SAW hanya berjalan di backend sebagai fungsi murni (*pure function*). Klien hanya menerima hasil akhir. | `[ADA]` |
| **FR-S02** | Validasi Ketat Bobot Kriteria | `Must Have` | Backend menolak konfigurasi bobot apabila ada bobot bernilai negatif/nol (sesuai aturan kriteria aktif) atau total bobot tidak sama dengan `1.0` (dalam toleransi floating-point yang ditetapkan). Bobot dari permintaan klien publik tidak dipercaya. | `[ADA]` |
| **FR-S03** | Normalisasi Benefit & Cost + Edge Case | `Must Have` | Kriteria `Benefit` dinormalisasi dengan $r_{ij} = \frac{x_{ij}}{\max_i(x_{ij})}$ dan `Cost` dengan $r_{ij} = \frac{\min_i(x_{ij})}{x_{ij}}$. Sistem wajib menangani pembagi nol (`0`) dan nilai kosong tanpa menghasilkan `NaN`/`Infinity`. | `[ADA]` |
| **FR-S04** | Perhitungan Nilai Preferensi & Tie-Breaker | `Must Have` | Nilai preferensi dihitung dengan $V_i = \sum_{j=1}^{n} w_j \cdot r_{ij}$ dengan presisi penuh sebelum pembulatan tampilan. Jika terdapat skor $V_i$ yang sama persis, pemeringkatan dipecah secara deterministik (tie-breaker alfabetis judul e-book A–Z). | `[ADA]` |
| **FR-S05** | Snapshot & Immutability Hasil Historis | `Should Have` | Hasil kalkulasi SAW (bobot saat eksekusi, nilai matriks, skor `V`, peringkat, dan timestamp) dapat disimpan sebagai snapshot historis yang tidak berubah meskipun harga/rating e-book berubah di kemudian hari *(menunggu finalisasi keputusan #11)*. | `[RENCANA]` |
| **FR-S06** | Verifikasi Kesesuaian Perhitungan Manual | `Must Have` | Unit test backend memverifikasi hasil fungsi SAW terhadap dataset uji manual di [`perhitungan-manual.md`](../03-saw/perhitungan-manual.md) hingga menghasilkan urutan peringkat dan skor yang identik, dilengkapi pembuktian silang pada data aktual DB di [`datasets/saw/dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) & [`notebooks/saw/index.ipynb`](../../notebooks/saw/index.ipynb) (11 Des 2026). | `[ADA]` |

---

## 5. Kebutuhan Non-Fungsional (`[ADA]` / Load Test Produksi `[RENCANA]`)

| ID | Kategori | Kebutuhan & Target Terukur | Status |
|---|---|---|---|
| **NFR-01** | Keamanan — Autentikasi & RBAC | Setiap endpoint non-publik wajib memverifikasi JWT Supabase Auth (`401 UNAUTHENTICATED` jika tidak ada/tidak valid) dan memeriksa `UserRole` + status `isActive` di backend (`403 FORBIDDEN` jika tidak berwenang). Implementasi penuh (`authenticate`, `authorize`, `authCache`, `AuditLog`) sudah `[ADA]` di `backend/src/middlewares/auth.middleware.ts`. | `[ADA]` |
| **NFR-02** | Keamanan — Perlindungan File PDF | File PDF e-book wajib disimpan pada Supabase Storage bucket **privat** (`ebooks-private`). Akses hanya melalui *signed URL* sementara dengan **TTL default 300 detik (5 menit)** setelah verifikasi kepemilikan `EbookAccess` aktif (`!isRevoked`) atau role `ADMIN`. | `[ADA]` |
| **NFR-03** | Keamanan — Kredensial & Secret | Tidak ada secret (`SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, kunci payment gateway) yang boleh di-commit ke Git, diekspos ke variabel `VITE_*`, atau ditanamkan pada kode Flutter. Diaudit otomatis via `scripts/security-check.mjs` (1028 file tracked, 0 kebocoran PASS pada 6 Des 2026) & `.githooks/pre-commit`. | `[ADA]` (`.gitignore`, `.githooks/pre-commit`, & `security-check.mjs` PASS) |
| **NFR-04** | Keamanan — Validasi Input & Rate Limiting | Seluruh payload request (body, query, params) divalidasi dengan skema **Zod** (`[ADA]` di `backend/src/middlewares/validate.middleware.ts`), dilengkapi `helmet`, `sanitizeRequestBody`, `noStoreCacheHeaders`, dan `express-rate-limit` (`apiRateLimiter` & `sensitiveEndpointLimiter` terpasang di `app.ts`). | `[ADA]` |
| **NFR-05** | Kinerja — Latensi API & SAW | Endpoint katalog dan perhitungan SAW untuk katalog aktif diharapkan merespons < 500 ms pada kondisi normal; daftar katalog dan order wajib menggunakan pagination (`page`, `limit`). | `[ADA]` pagination & TTL cache / `[RENCANA]` load test produksi |
| **NFR-06** | Keandalan — Atomisitas & Idempotensi Pembayaran | Pembaruan status `Payment` -> `Order` -> pembuatan `Transaction` -> penerbitan `EbookAccess` dari webhook payment gateway wajib berjalan dalam satu transaksi database Prisma (`prisma.$transaction`) dan bersifat idempoten terhadap pengiriman ulang webhook. | `[ADA]` |
| **NFR-07** | Integritas Data — Presisi Numerik | Nilai moneter menggunakan tipe `Decimal(12, 2)` pada PostgreSQL/Prisma (`[ADA]` di `schema.prisma`). Perhitungan SAW menjaga presisi penuh selama normalisasi dan agregasi sebelum pembulatan tampilan (`displayScore.toFixed(3)`). | `[ADA]` |
| **NFR-08** | Kepatuhan Kode & Maintainability | Backend wajib menggunakan ESM (`"type": "module"`) dengan ekstensi `.js` pada seluruh import relatif `.ts`, lolos `tsc --noEmit`, dan memiliki cakupan unit/integration test untuk seluruh modul bisnis & SAW. | `[ADA]` (21 file Vitest / 191 kasus aktual; 185 tes lulus 5 Des + 2 tes callback `e6e102d` & 4 tes `upload-pdf-url` `d7b8919` perlu re-run) |

---

## 6. Matriks Keterlacakan Kebutuhan (*Requirements Traceability Matrix*)

| ID | Referensi `business-requirements.md` | Entitas Prisma (`schema.prisma`) | Endpoint Aktual (`02-api/api-spec.yaml` & `backend/src/modules/`) | Aplikasi Target | Kasus Uji (`test-cases.md`) | Status |
|---|---|---|---|---|---|---|
| **FR-C01, FR-C02** | `BR-C01` | `User` | Supabase Auth + `GET /auth/public-config`, `GET /`, `GET /auth/verified`, `POST /auth/sync`, `GET/PATCH /users/me` | Mobile, Pengunjung Web, Backend | `user-auth-routes.test.ts`, `user.service.test.ts`, `register_verification_flow_test.dart`, `session_expiry_recovery_test.dart` | `[ADA]` |
| **FR-C03, FR-C04, FR-C05** | `BR-C02` | `Category`, `Ebook`, `Author` | `GET /categories`, `GET /ebooks`, `GET /ebooks/:id` | Mobile, Pengunjung Web, Backend | `catalog-routes.test.ts`, `catalog.service.test.ts` | `[ADA]` |
| **FR-C06, FR-S01..S06** | `BR-S01` | `Ebook`, `Category`, `SawCriterion` *(snapshot #11 `[RENCANA]`)* | `GET /recommendations/saw` | Mobile, Pengunjung Web, Backend | `saw.service.test.ts` (14), `saw-routes.test.ts` (6), `dataset_saw.xlsx`, `index.ipynb` | `[ADA]` *(`FR-S05` `[RENCANA]`)* |
| **FR-C07, FR-C08, FR-C09** | `BR-C03`, `BR-T01` | `Order`, `OrderItem`, `Payment` | `POST /orders` *(+ QRIS / gratis Rp 0)*, `/orders/:id/cancel`, `POST /payments/webhook` | Mobile, Pengunjung Web, Backend | `order.service.test.ts`, `payment.service.test.ts`, `xendit-payment.test.ts` | `[ADA]` |
| **FR-C10, FR-C11** | `BR-C04`, `BR-K01` | `Transaction`, `EbookAccess` | `GET /orders/me`, `GET /transactions/my`, `GET /ebooks/:id/access-url` | Mobile, Pengunjung Web, Backend | `transaction-routes.test.ts`, `ebook-access.service.test.ts`, `in_app_pdf_reader_test.dart` | `[ADA]` *(gap `BR-ACC-06` `[RENCANA]`)* |
| **FR-C12** | `BR-C05` | `EbookReview`, `Ebook` | `GET/POST /ebooks/:id/reviews`, `DELETE .../reviews/me` | Mobile, Pengunjung Web, Backend | `review-routes.test.ts`, `review-service.test.ts`, `reviews_feature_test.dart` | `[ADA]` *(pembatasan pembeli sah #6 `[RENCANA]`)* |
| **FR-A01, FR-A02** | `BR-A01`, `BR-A02` | `User`, `Order`, `Transaction`, `Ebook` | `GET /admin/ping`, `GET /admin/dashboard` | Admin Web, Backend | `admin-routes.test.ts`, `test-auth.mjs` | `[ADA]` |
| **FR-A03, FR-A04** | `BR-A03`, `BR-A04` | `Category`, `Author`, `Ebook` | `/admin/categories*`, `/admin/authors*`, `/admin/ebooks*` (+ `upload-cover`, `upload-pdf`, `upload-pdf-url`) | Admin Web, Backend | `admin-routes.test.ts` (60), `test-catalog-service.mjs` | `[ADA]` |
| **FR-A05..A09** | `BR-A06`, `BR-R01` | `User`, `Order`, `Payment`, `Transaction` | `/admin/customers*`, `/admin/orders*`, `/admin/payments`, `/admin/transactions`, `/admin/reports/sales` | Admin Web, Backend | `admin-routes.test.ts` (60) | `[ADA]` |
| **FR-A10, FR-A11** | `BR-S02`, `BR-K02` | `EbookAccess`, `SawCriterion` | `GET/PUT /admin/saw/weights`, `PATCH /admin/accesses/:id`, `/admin/orders/:id/access` | Admin Web, Backend | `saw-routes.test.ts`, `admin-routes.test.ts` | `[ADA]` |
