# Use Cases

**Status:** `[ADA]` (seluruh spesifikasi use case inti Pelanggan, Admin, dan Sistem telah terimplementasi pada codebase aktual, selaras dengan 15 Use Case ringkas `UC-01..UC-15` di [`use-case-diagram.md`](./use-case-diagram.md)) | `[RENCANA]` (perbaikan celah `BR-ACC-06` pada `UC-C10`/`UC-SYS05`, penguncian keputusan terbuka #5/#6/#7/#9, mode produksi Xendit Live, serta penyimpanan snapshot SAW #11).

Dokumen ini melengkapi [`use-case-diagram.md`](./use-case-diagram.md) (`UC-01..UC-15`) dengan spesifikasi rinci setiap use case bagi **Pengunjung**, **Pelanggan**, **Admin**, dan **Sistem**.

---

## 1. Daftar Aktor & Batas Sistem

### 1.1 Daftar Aktor
| Aktor / Layanan | Tipe | Peran |
|---|---|---|
| **Pengunjung** (*Guest* / Publik) | Aktor Utama | Menjelajah katalog publik, memfilter kategori/pencarian, melihat detail & ulasan e-book, melihat rekomendasi `SPK SAW`, serta melakukan registrasi/login. |
| **Pelanggan** (`CUSTOMER`) | Aktor Utama | Mewarisi seluruh kapabilitas **Pengunjung**, ditambah kelola profil, keranjang, membuat/membatalkan pesanan (termasuk e-book gratis `Rp 0`), membayar QRIS, melihat riwayat, menulis/menghapus ulasan, dan membaca `e-book` melalui *in-app PDF reader*. |
| **Admin** (`ADMIN`) | Aktor Utama | Mengelola kategori, penulis (`authors`), katalog `e-book`, sampul & file PDF privat (`upload-pdf-url`), data pelanggan (*kill-switch* `isActive`), memantau pesanan/pembayaran/transaksi, simulasi Test Mode, melihat laporan penjualan, mencabut/memulihkan akses, dan mengatur bobot `SPK SAW`. |
| **Payment Gateway (Xendit QRIS)** | Aktor Eksternal | Memproses pembayaran daring Dynamic QRIS (Test Mode aktif; Live `[RENCANA]`) dan mengirim notifikasi status via *webhook* bertanda tangan ke `backend/` (Keputusan #3 `[ADA]`). |
| **Supabase Auth** | Layanan Eksternal | Mengelola registrasi, verifikasi email (`/auth/verified`), login, dan penerbitan `JWT` sesi pengguna untuk diverifikasi oleh `backend/` (Keputusan #2 `[ADA]`). |

### 1.2 Batas Sistem (*System Boundary*)
- **Di dalam batas sistem:** Aplikasi klien (`mobile/ebook_store`, `web/pengunjung-web`, `web/admin-web`), layanan `backend/` (Express REST API + `SPK SAW`), serta persistensi internal PostgreSQL Supabase & `bucket privat` Supabase Storage.
- **Di luar batas sistem:** Pengguna manusia (**Pelanggan**, **Admin**) serta layanan eksternal (**Payment Gateway** dan **Supabase Auth**).

---

## 2. Diagram Use Case Ringkas (`[ADA]`)

```mermaid
flowchart LR
    G(["Pengunjung (Publik)"])
    P(["Pelanggan (CUSTOMER)"])
    A(["Admin (ADMIN)"])
    SA(["Supabase Auth"])
    PG(["Payment Gateway (Xendit QRIS)"])

    subgraph Sys["Sistem Informasi E-Commerce E-Book & SPK SAW [ADA]"]
        UC_P["Use Case Pengunjung & Pelanggan (UC-C01..UC-C11 / UC-01..UC-10)"]
        UC_A["Use Case Admin (UC-A01..UC-A10 / UC-11..UC-15)"]
        UC_S["Use Case Sistem (UC-SYS01..UC-SYS05)"]
    end

    G --> UC_P
    P -.->|"Generalisasi"| G
    P --> UC_P
    A --> UC_A
    UC_P -.->|"Auth JWT"| SA
    UC_A -.->|"Auth JWT"| SA
    UC_P -->|"«include»"| UC_S
    UC_A -->|"«include»"| UC_S
    UC_S <-->|"Dynamic QRIS & Webhook"| PG
```

---

## 3. Tabel Pemetaan Use Case ke Kebutuhan (`requirements.md`) & `use-case-diagram.md`

| ID Use Case | Padanan `use-case-diagram.md` | Nama Use Case | Aktor | ID Kebutuhan (`requirements.md`) | Status |
|---|---|---|---|---|---|
| **UC-C01** | `UC-04` | Registrasi, Verifikasi Email (`/auth/verified`) & Login | Pengunjung, Pelanggan, Supabase Auth | `FR-C01`, `NFR-01` | `[ADA]` |
| **UC-C02** | `UC-05` | Mengelola Profil | Pelanggan | `FR-C02` | `[ADA]` |
| **UC-C03** | `UC-01` | Melihat Katalog E-Book | Pengunjung, Pelanggan | `FR-C03` | `[ADA]` |
| **UC-C04** | `UC-01` | Mencari & Memfilter E-Book | Pengunjung, Pelanggan | `FR-C03`, `FR-C04` | `[ADA]` |
| **UC-C05** | `UC-02` | Melihat Detail & Ulasan E-Book | Pengunjung, Pelanggan | `FR-C05` | `[ADA]` |
| **UC-C06** | `UC-03` | Mendapatkan Rekomendasi SAW | Pengunjung, Pelanggan | `FR-C06`, `FR-S01` | `[ADA]` |
| **UC-C07** | `UC-06` | Membuat & Membatalkan Pesanan (*Checkout*, termasuk Gratis `Rp 0`) | Pelanggan | `FR-C07`, `NFR-07` | `[ADA]` |
| **UC-C08** | `UC-07` | Melakukan Pembayaran Dynamic QRIS (Xendit / Demo QRIS Test Mode) | Pelanggan, Payment Gateway | `FR-C08` | `[ADA]` *(Test Mode; Live `[RENCANA]`)* |
| **UC-C09** | `UC-08` | Melihat Riwayat Pesanan & Transaksi | Pelanggan | `FR-C09`, `FR-C10` | `[ADA]` |
| **UC-C10** | `UC-09` | Membaca E-Book via Signed URL (`GET /ebooks/:id/access-url`) | Pelanggan | `FR-C11`, `NFR-02` | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
| **UC-C11** | `UC-10` | Tulis, Ubah & Hapus Ulasan E-Book (`POST/DELETE /ebooks/:id/reviews`) | Pelanggan | `FR-C12` | `[ADA]` sebagian *(pembatasan pembeli sah/moderasi #6 `[RENCANA]`)* |
| **UC-A01** | `UC-11` | Login Sebagai Admin | Admin, Supabase Auth | `FR-A01`, `NFR-01` | `[ADA]` |
| **UC-A02** | `UC-12` | Mengelola Kategori & Penulis (`/admin/categories`, `/admin/authors`) | Admin | `FR-A03` | `[ADA]` |
| **UC-A03** | `UC-12` | Mengelola Katalog E-Book | Admin | `FR-A04` | `[ADA]` |
| **UC-A04** | `UC-12` | Mengunggah Sampul (`upload-cover`) & PDF (`upload-pdf-url` / `upload-pdf`) | Admin | `FR-A04`, `NFR-02` | `[ADA]` |
| **UC-A05** | `UC-15` | Memantau & Mengelola Status Pelanggan (*Kill-Switch* `isActive`) | Admin | `FR-A05` | `[ADA]` |
| **UC-A06** | `UC-14` | Memantau Pesanan, Pembayaran & Simulasi Test Mode | Admin | `FR-A06`, `FR-A07` | `[ADA]` |
| **UC-A07** | `UC-14` | Melihat Transaksi | Admin | `FR-A08` | `[ADA]` |
| **UC-A08** | `UC-11`, `UC-14` | Melihat Dashboard KPI & Laporan Penjualan | Admin | `FR-A02`, `FR-A09` | `[ADA]` |
| **UC-A09** | `UC-13` | Mengatur Bobot SAW (`GET/PUT /admin/saw/weights`) | Admin | `FR-A10`, `FR-S02` | `[ADA]` *(penguncian #5/#9 `[RENCANA]`)* |
| **UC-A10** | `UC-15` | Mencabut / Memulihkan Akses E-Book (`+ AuditLog`) | Admin | `FR-A11` | `[ADA]` |
| **UC-SYS01** | — (`«include»`) | Memverifikasi JWT & Role (`authCache` + `isActive`) | Sistem (`backend`) | `NFR-01` | `[ADA]` |
| **UC-SYS02** | — (`«include»`) | Memvalidasi Pembayaran via Webhook (`timingSafeEqual`, Idempoten) | Sistem, Payment Gateway | `FR-C08`, `NFR-06` | `[ADA]` |
| **UC-SYS03** | — (`«include»`) | Membuat Transaksi & `EbookAccess` Atomik (`prisma.$transaction`) | Sistem (`backend`) | `FR-C10`, `NFR-06` | `[ADA]` |
| **UC-SYS04** | — (`«include»`) | Menghitung SAW di Backend (`saw_criteria`, `sawCache`) | Sistem (`backend`) | `FR-S01`–`FR-S04`, `FR-S06` | `[ADA]` *(snapshot #11 `[RENCANA]`)* |
| **UC-SYS05** | — (`«include»`) | Menerbitkan Signed URL (TTL 300 dtk) Setelah Cek Akses | Sistem (`backend`) | `FR-C11`, `NFR-02` | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |

---

## 4. Spesifikasi Use Case Pengunjung & Pelanggan (`[ADA]` Inti)

### UC-C01: Registrasi dan Login
- **Aktor:** Pelanggan, Supabase Auth.
- **Tujuan:** Mengautentikasi Pelanggan ke sistem dengan sesi `JWT` terverifikasi.
- **Prakondisi:** Pelanggan berada pada layar registrasi/login di `mobile/ebook_store` atau `web/pengunjung-web`.
- **Pemicu:** Pelanggan mengirim email dan password.
- **Alur Utama:** (1) Klien mengirim kredensial ke Supabase Auth (registrasi menyertakan verifikasi email melalui callback `GET /` & `GET /auth/verified`). (2) Supabase Auth mengembalikan `JWT`. (3) Klien memanggil `POST /api/v1/auth/sync` atau `GET /api/v1/users/me` dengan *Bearer token*. (4) `backend/` memverifikasi `JWT` (`UC-SYS01`) dan menyinkronkan record `User` (`role = CUSTOMER`). (5) Sesi aktif dimulai.
- **Alur Alternatif / Gagal:** Kredensial salah -> tampilkan pesan error generik; akun `isActive = false` -> `backend/` menolak `403 Forbidden`.
- **Pascakondisi:** Token sesi tersimpan di klien dan profil `User` tersinkron di PostgreSQL.
- **Kebutuhan Terkait & Status:** `FR-C01`, `NFR-01` | `[ADA]`.

### UC-C02: Mengelola Profil
- **Aktor:** Pelanggan.
- **Tujuan:** Melihat dan memperbarui data profil dasar (`fullName`, `phone`).
- **Prakondisi:** Pelanggan sudah login (`JWT` valid).
- **Pemicu:** Pelanggan membuka halaman profil dan menyimpan perubahan.
- **Alur Utama:** (1) Klien mengirim `PATCH` profil + *Bearer token*. (2) `backend/` memvalidasi payload via Zod (menolak perubahan `role`/`isActive`). (3) Data `User` diperbarui.
- **Alur Alternatif / Gagal:** Input tidak valid -> `400 Bad Request`; token kedaluwarsa -> `401 Unauthorized`.
- **Pascakondisi:** Data profil terbaru tersimpan di `users`.
- **Kebutuhan Terkait & Status:** `FR-C02` | `[ADA]`.

### UC-C03 & UC-C04: Melihat, Mencari, dan Memfilter Katalog E-Book
- **Aktor:** Pelanggan.
- **Tujuan:** Menemukan `e-book` aktif berdasarkan kategori atau kata kunci judul/penulis.
- **Prakondisi:** Tersedia data `Category` dan `Ebook` aktif (`isActive = true`).
- **Pemicu:** Pelanggan membuka katalog, memilih kategori, atau mengetik kata kunci pencarian.
- **Alur Utama:** (1) Klien memanggil `GET /api/v1/ebooks` dengan query `search`, `categoryId`, `page`, `limit`. (2) `backend/` memvalidasi query via Zod dan mengambil metadata `Ebook` aktif (tanpa `storagePath`). (3) Klien menampilkan daftar hasil.
- **Alur Alternatif / Gagal:** Tidak ada hasil -> tampilkan *empty state*; parameter tidak valid -> `400 Bad Request`.
- **Pascakondisi:** Daftar `e-book` terpaginasi tampil di klien.
- **Kebutuhan Terkait & Status:** `FR-C03`, `FR-C04` | `[ADA]`.

### UC-C05: Melihat Detail E-Book
- **Aktor:** Pelanggan.
- **Tujuan:** Meninjau deskripsi, penulis, kategori, harga, halaman, tahun terbit, `ratingAvg`, dan `salesCount`.
- **Prakondisi:** `e-book` berstatus `isActive = true`.
- **Pemicu:** Pelanggan memilih salah satu `e-book` dari katalog atau rekomendasi.
- **Alur Utama:** (1) Klien memanggil `GET /api/v1/ebooks/:id` dan `GET /api/v1/ebooks/:id/reviews`. (2) `backend/` mengembalikan detail lengkap dan ulasan tanpa `storagePath` privat.
- **Alur Alternatif / Gagal:** ID tidak ditemukan atau nonaktif -> `404 Not Found`.
- **Pascakondisi:** Pelanggan melihat informasi lengkap untuk memutuskan pembelian.
- **Kebutuhan Terkait & Status:** `FR-C05` | `[ADA]`.

### UC-C06: Mendapatkan Rekomendasi SAW
- **Aktor:** Pelanggan.
- **Tujuan:** Memperoleh peringkat rekomendasi `e-book` yang objektif dari `SPK SAW`.
- **Prakondisi:** Konfigurasi bobot SAW valid (`Σ bobot = 1.0`) tersedia di `backend/`.
- **Pemicu:** Pelanggan membuka fitur Rekomendasi SAW.
- **Alur Utama:** (1) Klien mengirim `GET /api/v1/recommendations/saw` ke `backend/`. (2) `backend/` menjalankan `UC-SYS04` (mengabaikan/menolak bobot liar dari klien). (3) Klien menampilkan daftar `e-book` berperingkat beserta skor SAW dan rincian normalisasi.
- **Alur Alternatif / Gagal:** Tidak ada kandidat aktif -> kembalikan array kosong `[]`.
- **Pascakondisi:** Pelanggan melihat daftar rekomendasi terurut dari skor tertinggi.
- **Kebutuhan Terkait & Status:** `FR-C06`, `FR-S01` | `[ADA]`.

### UC-C07: Membuat & Membatalkan Pesanan (*Checkout*)
- **Aktor:** Pelanggan.
- **Tujuan:** Membuat `Order` (`PENDING` + Dynamic QRIS untuk berbayar, atau langsung `PAID` + `EbookAccess` untuk e-book gratis `Rp 0`) dengan *snapshot* harga dari database, serta membatalkan pesanan tertunda.
- **Prakondisi:** Pelanggan login (`CUSTOMER`), `e-book` aktif dan belum dimiliki di `EbookAccess`.
- **Pemicu:** Pelanggan menekan tombol Checkout atau Batalkan Pesanan.
- **Alur Utama:** (1) Klien mengirim `POST /api/v1/orders` berisi `ebookIds`. (2) `backend/` memvalidasi token, cek kepemilikan `EbookAccess`, menghitung `totalAmount` dari `Ebook.price`. (3) Jika `totalAmount == 0`, jalankan `createFreeOrderTransaction` (`Order PAID` + `EbookAccess`); jika berbayar, buat `Order` (`PENDING`) + `OrderItem` (`unitPrice`) + inisiasi Xendit Dynamic QRIS (`Payment PENDING`). Pesanan tertunda dapat dibatalkan via `POST /api/v1/orders/:id/cancel`.
- **Alur Alternatif / Gagal:** `e-book` sudah dimiliki -> `409 Conflict`; daftar kosong -> `400 Bad Request`.
- **Pascakondisi:** `Order` tercatat di PostgreSQL (beserta instruksi QRIS atau akses aktif bila gratis `Rp 0`).
- **Kebutuhan Terkait & Status:** `FR-C07`, `NFR-07` | `[ADA]`.

### UC-C08: Melakukan Pembayaran
- **Aktor:** Pelanggan, Payment Gateway (Xendit Dynamic QRIS).
- **Tujuan:** Membayar pesanan `PENDING` melalui Dynamic QRIS Xendit Test Mode (atau *Demo QRIS* Test Mode `/api/v1/payments/demo-qris/*`).
- **Prakondisi:** `Order` milik Pelanggan berstatus `PENDING`, memiliki `Payment` Dynamic QRIS, dan belum melewati `expiresAt`.
- **Pemicu:** Pelanggan memindai/menyelesaikan kode QRIS hasil `POST /api/v1/orders` atau menekan cek status.
- **Alur Utama:** (1) Kode QRIS (`qrString`, `externalRef`) diterima dari respons `POST /api/v1/orders`. (2) Pelanggan menyelesaikan pembayaran melalui Xendit Dynamic QRIS atau Demo QRIS Test Mode. (3) Gateway mengirim *webhook* `POST /api/v1/payments/webhook` ke `backend/` (`UC-SYS02`, `UC-SYS03`), dan klien juga dapat menyinkronkan status via `GET /api/v1/orders/:id`.
- **Alur Alternatif / Gagal:** Pesanan sudah `PAID`/`EXPIRED`/`CANCELLED` -> `409 Conflict`; gateway gagal merespons -> `502/503`.
- **Pascakondisi:** `Payment` terverifikasi, `Order` menjadi `PAID`, `Transaction` dan `EbookAccess` aktif.
- **Kebutuhan Terkait & Status:** `FR-C08` | `[ADA]` *(Test Mode; Live `[RENCANA]`)* .

### UC-C09: Melihat Riwayat Pesanan & Transaksi
- **Aktor:** Pelanggan.
- **Tujuan:** Memantau status `Order`/`Payment` dan daftar `Transaction` milik sendiri.
- **Prakondisi:** Pelanggan sudah login.
- **Pemicu:** Pelanggan membuka menu Pesanan atau Riwayat Pembelian.
- **Alur Utama:** (1) Klien meminta `GET /api/v1/orders/me`, `GET /api/v1/orders/:id`, dan `GET /api/v1/transactions/my` + *Bearer token*. (2) `backend/` memfilter ketat berdasarkan `userId` dari `JWT`. (3) Daftar riwayat ditampilkan.
- **Alur Alternatif / Gagal:** Token tidak valid -> `401 Unauthorized`; akses order milik orang lain -> `403/404`.
- **Pascakondisi:** Pelanggan melihat status terkini dan daftar `e-book` yang sudah dibeli.
- **Kebutuhan Terkait & Status:** `FR-C09`, `FR-C10` | `[ADA]`.

### UC-C10: Membaca E-Book via Signed URL
- **Aktor:** Pelanggan.
- **Tujuan:** Membaca file PDF `e-book` yang telah dibeli di dalam *in-app PDF reader* (`pdfrx` mobile / `pdfjs-dist` web).
- **Prakondisi:** Pelanggan memiliki `EbookAccess` aktif (`isRevoked = false`).
- **Pemicu:** Pelanggan menekan tombol Baca pada pustaka pribadi.
- **Alur Utama:** (1) Klien memanggil `GET /api/v1/ebooks/:id/access-url`. (2) `backend/` menjalankan `UC-SYS05` dan mengembalikan `signedUrl` sementara (TTL 300 detik). (3) *In-app PDF reader* memuat stream PDF dari `signedUrl`.
- **Alur Alternatif / Gagal:** Belum membeli atau `isRevoked = true` -> `403 Forbidden`; `signedUrl` kedaluwarsa -> klien meminta ulang ke `backend/`. *(Catatan celah `BR-ACC-06` `[RENCANA]`: `ebook-access.service.ts:30` masih menolak `!ebook.isActive` dengan `404`.)*
- **Pascakondisi:** PDF tampil aman di dalam aplikasi tanpa tautan unduhan publik.
- **Kebutuhan Terkait & Status:** `FR-C11`, `NFR-02` | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)*.

### UC-C11 (`UC-10`): Tulis, Ubah & Hapus Ulasan E-Book
- **Aktor:** Pelanggan.
- **Tujuan:** Memberikan rating (1–5) dan ulasan teks untuk suatu e-book serta memperbarui rata-rata rating `Ebook.ratingAvg`.
- **Prakondisi:** Pelanggan login (`JWT` valid) dan e-book aktif.
- **Pemicu:** Pelanggan mengirim atau menghapus ulasan pada halaman detail e-book.
- **Alur Utama:** (1) Klien mengirim `POST /api/v1/ebooks/:id/reviews` atau `DELETE /api/v1/ebooks/:id/reviews/me`. (2) `backend/` memvalidasi input via Zod, menandai `isVerifiedPurchase` berdasarkan kepemilikan `EbookAccess`, menyimpan/menghapus `EbookReview`, menghitung ulang `Ebook.ratingAvg`, dan membersihkan `catalogCache`/`sawCache`.
- **Alur Alternatif / Gagal:** Rating di luar 1–5 -> `400 Bad Request`.
- **Pascakondisi:** Ulasan tersimpan di `ebook_reviews` dan `Ebook.ratingAvg` terbarui.
- **Kebutuhan Terkait & Status:** `FR-C12` | `[ADA]` sebagian *(pembatasan pembeli sah & moderasi admin #6 masih `[RENCANA]`)*.

---

## 5. Spesifikasi Use Case Admin (`[ADA]` Inti)

### UC-A01: Login Sebagai Admin
- **Aktor:** Admin, Supabase Auth.
- **Tujuan:** Mengakses `web/admin-web` dengan otorisasi peran `ADMIN` terverifikasi di `backend/`.
- **Prakondisi:** Akun terdaftar dengan `role = ADMIN` dan `isActive = true`.
- **Pemicu:** Admin masuk melalui halaman login `admin-web`.
- **Alur Utama:** (1) Login ke Supabase Auth. (2) `backend/` memverifikasi `JWT` dan memastikan `role == ADMIN` (`UC-SYS01`).
- **Alur Alternatif / Gagal:** Akun ber-role `CUSTOMER` mencoba akses endpoint admin -> `403 Forbidden`.
- **Pascakondisi:** Admin masuk ke dashboard operasional.
- **Kebutuhan Terkait & Status:** `FR-A01`, `NFR-01` | `[ADA]`.

### UC-A02, UC-A03, & UC-A04: Mengelola Kategori, Penulis, Katalog E-Book, & Unggah Sampul/PDF
- **Aktor:** Admin.
- **Tujuan:** Menambah, mengubah, mengarsipkan kategori, penulis (`authors`), dan `e-book`, serta mengunggah sampul (`ebook-covers`) dan file PDF ke `ebooks-private`.
- **Prakondisi:** Admin terautentikasi (`ADMIN`).
- **Pemicu:** Admin mengirim formulir CRUD di `admin-web`.
- **Alur Utama:** (1) `admin-web` mengirim data/file ke endpoint `/api/v1/admin/categories`, `/authors`, `/ebooks`, `/ebooks/upload-cover`, serta `POST /api/v1/admin/ebooks/upload-pdf-url` (signed upload bypass batas 4,5 MB Vercel) atau `/upload-pdf`. (2) `backend/` memverifikasi `ADMIN`, validasi Zod & tipe file. (3) File PDF tersimpan di Supabase Storage `ebooks-private` dan `storagePath` disimpan ke `ebooks`.
- **Alur Alternatif / Gagal:** Hapus kategori yang masih punya `e-book` atau `e-book` yang sudah pernah dibeli -> tolak `409` / gunakan *soft-archive* (`isActive = false`).
- **Pascakondisi:** Master data katalog & file PDF privat tersimpan aman.
- **Kebutuhan Terkait & Status:** `FR-A03`, `FR-A04`, `NFR-02` | `[ADA]`.

### UC-A05, UC-A06, UC-A07, & UC-A08: Memantau Pelanggan, Pesanan, Pembayaran, Transaksi, Simulasi & Laporan Penjualan
- **Aktor:** Admin.
- **Tujuan:** Memantau operasional toko, mengaktifkan/menonaktifkan akun pelanggan (*kill-switch* `isActive`), menjalankan simulasi pembayaran Test Mode, dan menghasilkan laporan penjualan per periode.
- **Prakondisi:** Admin terautentikasi (`ADMIN`).
- **Pemicu:** Admin membuka menu Dashboard, Pelanggan, Pesanan, Pembayaran, Transaksi, atau Laporan di `admin-web`.
- **Alur Utama:** (1) `admin-web` memanggil endpoint `/api/v1/admin/dashboard`, `/customers`, `/orders`, `/payments`, `/transactions`, `/reports/sales`, serta `POST /api/v1/admin/orders/:id/simulate-payment` (Test Mode) & `PATCH /api/v1/admin/customers/:id/status`. (2) `backend/` mengagregasi dan mengembalikan data nyata dari PostgreSQL (+ mencatat `audit_logs`).
- **Alur Alternatif / Gagal:** Rentang tanggal terbalik -> `400 Bad Request`; non-admin -> `403 Forbidden`.
- **Pascakondisi:** Admin memperoleh visibilitas operasional dan laporan teraudit.
- **Kebutuhan Terkait & Status:** `FR-A02`, `FR-A05`–`FR-A09` | `[ADA]`.

### UC-A09: Mengatur Bobot SAW *(Implementasi `[ADA]`; Penguncian Final #5 & #9 `[RENCANA]`)*
- **Aktor:** Admin.
- **Tujuan:** Memperbarui bobot kriteria `SPK SAW` di `backend/` (`GET/PUT /api/v1/admin/saw/weights`).
- **Prakondisi:** Admin terautentikasi (`ADMIN`); tabel `saw_criteria` tersedia.
- **Pemicu:** Admin mengubah nilai bobot pada panel konfigurasi SAW dan menyimpan.
- **Alur Utama:** (1) `backend/` memvalidasi setiap bobot `> 0` dan `Σ bobot == 1.0`. (2) Konfigurasi baru disimpan ke `saw_criteria`, `sawCache` dibersihkan, `audit_logs` dicatat, dan bobot langsung dipakai pada kalkulasi SAW berikutnya.
- **Alur Alternatif / Gagal:** Jumlah bobot `!= 1.0` -> `400 Bad Request`.
- **Pascakondisi:** Bobot SAW terbaru tersimpan di database.
- **Kebutuhan Terkait & Status:** `FR-A10`, `FR-S02` | `[ADA]` *(penguncian keputusan #5 & #9 `[RENCANA]`)*.

### UC-A10: Mencabut / Memulihkan Akses E-Book
- **Aktor:** Admin.
- **Tujuan:** Mengubah status `EbookAccess.isRevoked` milik pelanggan tertentu pada kasus sengketa/refund (`PATCH /api/v1/admin/orders/:id/access` & `PATCH /api/v1/admin/accesses/:id`).
- **Prakondisi:** Admin terautentikasi (`ADMIN`); record `EbookAccess` ada.
- **Pemicu:** Admin menekan tombol Cabut/Pulihkan Akses.
- **Alur Utama:** (1) `backend/` memperbarui `isRevoked` pada `ebook_accesses` dan mencatat jejak di `audit_logs`.
- **Alur Alternatif / Gagal:** Record tidak ditemukan -> `404 Not Found`.
- **Pascakondisi:** Permintaan `signed URL` berikutnya mengikuti status `isRevoked` terbaru.
- **Kebutuhan Terkait & Status:** `FR-A11` | `[ADA]`.

---

## 6. Spesifikasi Use Case Sistem (`[ADA]` Inti)

| ID | Nama Use Case Sistem | Pemicu | Alur Utama & Kontrol | Alur Gagal | Pascakondisi | Status |
|---|---|---|---|---|---|---|
| **UC-SYS01** | **Memverifikasi JWT & Role** | Setiap request endpoint terproteksi | Verifikasi `JWT` ke Supabase Auth (`authCache` 30 dtk) -> muat `User` (`isActive`) -> cek `UserRole` (`CUSTOMER`/`ADMIN`). | Token invalid -> `401`; role/status tidak cocok -> `403`. | Identitas `req.user` valid tersedia di controller. | `[ADA]` |
| **UC-SYS02** | **Memvalidasi Pembayaran via Webhook** | Callback HTTP dari Xendit Payment Gateway | Verifikasi `x-callback-token`/HMAC-SHA512 (`timingSafeEqual`) -> cocokkan `Payment` & nominal -> cek apakah status sudah final (idempoten). | Token/*signature* salah -> `401/403` + `audit_logs`; duplikat final -> `200 OK` tanpa mutasi ulang. | Status pembayaran sah terkonfirmasi. | `[ADA]` |
| **UC-SYS03** | **Membuat Transaksi & `EbookAccess` Atomik** | `UC-SYS02` menerima status `VERIFIED` (atau jalur gratis `Rp 0`) | Jalankan `prisma.$transaction`: update `Payment -> VERIFIED`, `Order -> PAID`, insert `Transaction`, upsert `EbookAccess`, increment `salesCount`. | Error DB di tengah proses -> *rollback* penuh. | `Transaction` dan `EbookAccess` aktif secara konsisten. | `[ADA]` |
| **UC-SYS04** | **Menghitung SAW di Backend** | Permintaan `GET /recommendations/saw` / pratinjau Admin | Baca bobot aktif dari `saw_criteria` (`Σ = 1.0`, `sawCache`) & `Ebook` aktif -> normalisasi *Benefit*/*Cost* (pembagi nol -> `0`) -> hitung $V_i = \sum w_j r_{ij}$ -> urutkan + *tie-breaker* judul A–Z. | Bobot tidak valid -> `400 SAW_CONFIGURATION_INVALID`. | Daftar peringkat skor SAW siap dikembalikan. | `[ADA]` *(snapshot #11 `[RENCANA]`)* |
| **UC-SYS05** | **Menerbitkan Signed URL Setelah Cek Akses** | Permintaan `GET /ebooks/:id/access-url` Pelanggan | Cek `EbookAccess` untuk `(userId, ebookId)` dengan `isRevoked = false` -> ambil `storagePath` -> panggil Supabase Storage API (*service role*) buat `signed URL` TTL 300 dtk dari `ebooks-private`. | Tidak ada akses / dicabut -> `403 Forbidden`. *(Celah `BR-ACC-06` `[RENCANA]`: `!ebook.isActive` masih `404`.)* | `signedUrl` sementara dikembalikan hanya ke pemilik sah. | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
