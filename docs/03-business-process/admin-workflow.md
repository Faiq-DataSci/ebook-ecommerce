# Alur Proses Bisnis Admin (`Admin Workflow`)

**Status:** `[ADA]` — Seluruh proses operasional **Admin** (`BP-A01`–`BP-A14`, `BP-A16`, pratinjau langsung `BP-A15`, CRUD Penulis `/admin/authors*`, signed upload PDF `POST /admin/ebooks/upload-pdf-url`, & simulator pembayaran `/admin/orders/:id/simulate-payment`) telah diimplementasikan pada `backend/` (`admin.routes.ts`, 60 tes integrasi: 56 lulus 5 Des + 4 tes `upload-pdf-url` 7 Des menunggu re-run) dan `web/admin-web` (`lint`, `build`, 19/19 tes lulus 5–6 Des + 2 subtes 7 Des, serta `@vercel/analytics`/`@vercel/speed-insights`). Snapshot historis SAW (`BP-A15` / #11), perbaikan celah baca arsip `BR-ACC-06`, re-run tes 6–13 Des, dan pengujian E2E live penuh konsol admin tetap `[RENCANA]`.

---

## 1. Diagram Alur Admin & Batas Keamanan (`[ADA]`)

```mermaid
flowchart TD
    Start(["Admin buka Admin Web"]) --> Login["Login Supabase Auth"]
    Login --> Req["Kirim Request + Bearer JWT ke Backend"]
    Req --> AuthCheck{"JWT valid?"}
    AuthCheck -->|"Tidak (401)"| Reject401["Tolak 401 Unauthorized"]
    AuthCheck -->|"Ya"| RoleCheck{"Role == ADMIN?"}
    RoleCheck -->|"Tidak (403)"| Reject403["Tolak 403 Forbidden (Akses Ditolak)"]
    RoleCheck -->|"Ya"| Validate["Validasi Input Zod di Backend"]
    Validate --> Action{"Jenis Operasi Admin"}
    Action -->|"Kategori / Katalog / Akses / SAW"| DBWrite["Simpan ke PostgreSQL Supabase"]
    Action -->|"Unggah PDF E-Book"| StorageWrite["Unggah ke Bucket Privat + Simpan storagePath di DB"]
    Action -->|"Pantau Pelanggan / Order / Laporan"| DBRead["Baca & Agregasi dari PostgreSQL"]
    DBWrite --> Done(["Respons Sukses ke Admin Web"])
    StorageWrite --> Done
    DBRead --> Done
```

> **Penegasan Keamanan:** Pembatasan menu di `web/admin-web` hanya bersifat kosmetik; seluruh penegakan role `ADMIN` wajib berjalan di `backend/`.

---

## 2. Spesifikasi Proses Bisnis Admin (`BP-A01` s.d. `BP-A16`)

| ID Proses | Nama Proses | Aktor | Tujuan | Prakondisi | Pemicu | Alur Utama | Alur Alternatif | Alur Gagal | Pascakondisi | Data Utama | Kebutuhan | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **BP-A01** | Login Sebagai Admin | Admin, Supabase Auth, `backend` | Masuk ke `admin-web` dengan role `ADMIN` terverifikasi. | Akun ber-role `ADMIN` & `isActive=true`. | Admin submit login. | Login Supabase -> kirim JWT ke backend -> `authorize('ADMIN')`. | — | Non-admin (`403`), token invalid (`401`). | Sesi Admin aktif. | Email, password, JWT. | `FR-A01` | `[ADA]` |
| **BP-A02** | Mengelola Profil Admin | Admin, `backend` | Memperbarui `fullName` / `phone` admin. | Admin login. | Edit profil di `admin-web`. | `PATCH /api/v1/users/me` + validasi Zod -> update `users`. | — | Input invalid (`400`). | Profil admin terbarui. | `fullName`, `phone`. | `FR-C02` | `[ADA]` |
| **BP-A03** | Mengelola Kategori | Admin, `backend` | CRUD kategori `e-book`. | Role `ADMIN`. | Tambah/ubah/hapus kategori. | Validasi Zod (`name`, `slug`) -> simpan/update `categories`. | Nonaktifkan kategori (`isActive=false`). | Hapus kategori yang masih punya `e-book` (`409`). | Data `Category` tersimpan. | `name`, `slug`, `description`. | `FR-A03` | `[ADA]` |
| **BP-A04** | Membuat E-Book | Admin, `backend` | Menambah entri katalog `e-book` baru. | Role `ADMIN`, kategori ada. | Submit form tambah e-book. | Validasi Zod (`price >= 0`, `categoryId`) -> simpan `ebooks`. | Disertai unggah sampul & PDF (`BP-A07`, `BP-A08`). | `categoryId` tidak ada (`404`), harga negatif (`400`). | `Ebook` baru tersimpan. | Metadata `Ebook`. | `FR-A04` | `[ADA]` |
| **BP-A05** | Memperbarui E-Book | Admin, `backend` | Mengubah metadata atau harga `e-book`. | Role `ADMIN`, `Ebook` ada. | Submit form edit e-book. | Validasi Zod -> update `ebooks` (tidak ubah `OrderItem.unitPrice` lama). | Ganti PDF atau sampul baru. | ID tidak ditemukan (`404`). | Metadata/harga baru aktif. | Field `Ebook` yang diubah. | `FR-A04` | `[ADA]` |
| **BP-A06** | Mengarsipkan / Menghapus E-Book | Admin, `backend` | Menonaktifkan `e-book` dari katalog publik tanpa merusak riwayat (atau hard delete bila belum pernah dibeli). | Role `ADMIN`, `Ebook` ada. | Klik Arsipkan/Nonaktifkan atau Hapus. | Arsip: `PATCH /api/v1/admin/ebooks/{id}/status` (`{ isActive: false }`). Hard delete (+ cleanup Storage): `DELETE /api/v1/admin/ebooks/{id}` (ditolak `409` bila ada `OrderItem`/`EbookAccess`). | Aktifkan kembali (`isActive = true`). | ID tidak ditemukan (`404`) atau masih berelasi (`409`). | `Ebook` hilang dari katalog publik. *(Catatan celah `BR-ACC-06` `[RENCANA]`: `ebook-access.service.ts:30` masih menolak `!isActive` dengan `404`.)* | `ebookId`, `isActive`. | `FR-A04`, `BR-O02` | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
| **BP-A07** | Mengunggah Sampul E-Book | Admin, `backend` | Mengunggah gambar sampul `e-book`. | Role `ADMIN`. | Pilih file gambar di form e-book. | `POST /api/v1/admin/ebooks/upload-cover` validasi tipe/ukuran gambar -> unggah ke bucket publik `ebook-covers` -> simpan URL ke `coverUrl`. | Sampul opsional (`null`). | Format/ukuran file tidak valid (`400`) / `500 STORAGE_UPLOAD_FAILED`. | `coverUrl` tersimpan. | File gambar, `coverUrl`. | `FR-A04` | `[ADA]` |
| **BP-A08** | Mengunggah PDF ke Storage Privat | Admin, `backend`, Supabase Storage | Menyimpan file PDF `e-book` ke bucket privat `ebooks-private`. | Role `ADMIN`. | Pilih file PDF di form e-book. | Via signed upload `POST /api/v1/admin/ebooks/upload-pdf-url` (direct PUT ke `ebooks-private`, bypass batas 4,5 MB Vercel) atau `POST /api/v1/admin/ebooks/upload-pdf` (validasi MIME/`%PDF-` maks 25 MB) -> simpan `storagePath` di `ebooks`. | Ganti file PDF versi revisi. | Bukan PDF (`400`), `500 STORAGE_UPLOAD_URL_FAILED` / `STORAGE_UPLOAD_FAILED`. | PDF aman di `ebooks-private`. | File PDF, `storagePath`. | `FR-A04`, `NFR-02` | `[ADA]` |
| **BP-A09** | Melihat Data Pelanggan | Admin, `backend` | Memantau daftar & detail pelanggan. | Role `ADMIN`. | Buka menu Pelanggan. | `GET /api/v1/admin/customers` & `/{id}` (search & pagination). | Filter pencarian nama/email. | Non-admin (`403`). | Daftar/detail pelanggan tampil. | `search`, `page`, `limit`. | `FR-A05` | `[ADA]` |
| **BP-A10** | Memantau Pesanan | Admin, `backend` | Memeriksa daftar & rincian `Order`. | Role `ADMIN`. | Buka menu Pesanan. | `GET /api/v1/admin/orders` & `/{id}` (filter status/tanggal). | Cek detail `OrderItem`. | Rentang tanggal terbalik (`400`). | Daftar pesanan terpantau. | `status`, `startDate`, `endDate`. | `FR-A06` | `[ADA]` |
| **BP-A11** | Memantau Pembayaran | Admin, `backend` | Memantau status `Payment` & `externalRef`. | Role `ADMIN`. | Buka menu Pembayaran. | `GET /api/v1/admin/payments` terpaginasi. | Telusuri pembayaran gagal/expired. | Non-admin (`403`). | Status pembayaran terpantau. | `page`, `limit`. | `FR-A07` | `[ADA]` |
| **BP-A12** | Memantau Transaksi | Admin, `backend` | Mengaudit catatan `Transaction` resmi. | Role `ADMIN`. | Buka menu Transaksi. | `GET /api/v1/admin/transactions` (filter periode). | Cek `transactionCode` & relasi order. | Rentang tanggal invalid (`400`). | Buku besar transaksi tampil. | `startDate`, `endDate`. | `FR-A08` | `[ADA]` |
| **BP-A13** | Membuat / Melihat Laporan Penjualan | Admin, `backend` | Melihat agregasi pendapatan dan produk terlaris. | Role `ADMIN`. | Buka Dashboard / Laporan Penjualan. | `GET /api/v1/admin/dashboard` & `/admin/reports/sales`. | Kelompokkan per hari/bulan (`groupBy`). | Rentang tanggal invalid (`400`). | Ringkasan & laporan siap ditinjau. | `startDate`, `endDate`, `groupBy`. | `FR-A02`, `FR-A09` | `[ADA]` |
| **BP-A14** | Mengatur Bobot SAW | Admin, `backend` | Memperbarui bobot kriteria SAW pada `saw_criteria` *(penguncian formal #5 & #9 `[RENCANA]`)*. | Role `ADMIN`. | Simpan bobot baru di panel SAW. | `PUT /api/v1/admin/saw/weights` -> validasi bobot `> 0` & `Σ = 1.0` -> simpan ke `saw_criteria` & bersihkan `sawCache`. | Lihat bobot aktif (`GET`). | Total bobot `!= 1.0` (`400 SAW_CONFIGURATION_INVALID`). | Bobot baru berlaku di backend. | Bobot kriteria SAW. | `FR-A10`, `FR-S02` | `[ADA]` *(penguncian #5/#9 `[RENCANA]`)* |
| **BP-A15** | Melihat Audit Hasil SAW | Admin, `backend` | Meninjau matriks & pratinjau langsung (`[ADA]`) serta riwayat/snapshot peringkat historis SAW *(menunggu Keputusan #11 `[RENCANA]`)*. | Role `ADMIN`; untuk riwayat historis, fitur snapshot #11 disetujui. | Buka panel matriks / log audit SAW. | Pratinjau langsung via `GET /api/v1/recommendations/saw` (`[ADA]`); ambil snapshot historis via `GET /api/v1/admin/saw/audit` (`[RENCANA]`). | Pratinjau peringkat langsung. | Snapshot belum diaktifkan (`[RENCANA]`). | Matriks/audit SAW tampil. | Matriks & snapshot bobot/skor. | `FR-S05` | `[ADA]` pratinjau langsung / `[RENCANA]` snapshot historis (#11) |
| **BP-A16** | Mencabut / Memulihkan `EbookAccess` | Admin, `backend` | Mengubah `isRevoked` pada kasus sengketa/refund. | Role `ADMIN`, `EbookAccess` ada. | Klik Cabut/Pulihkan Akses. | `PATCH /api/v1/admin/accesses/{id}` atau `PATCH /api/v1/admin/orders/{id}/access` (`{ isRevoked }`) -> update `ebook_accesses` + catat `audit_logs`. | Pulihkan kembali (`isRevoked = false`). | ID akses tidak ada (`404`). | Permintaan PDF selanjutnya mengikuti status baru. | `accessId`, `isRevoked`. | `FR-A11` | `[ADA]` |
