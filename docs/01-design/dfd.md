# Data Flow Diagram (`DFD`)

**Status:** `[ADA]` — Seluruh arus data bisnis inti, integrasi **Supabase Auth**, **Supabase Storage** (privat & publik), **Xendit Dynamic QRIS**, **Ulasan (`ebook_reviews`)**, **Penulis (`authors`)**, dan **SPK SAW** telah terimplementasi di `backend/src/` serta dimodelkan lengkap dengan notasi **Yourdon & DeMarco** pada [`docs/diagram/04-system-architecture/architecture-diagrams.drawio`](../diagram/04-system-architecture/architecture-diagrams.drawio) (`DFD Context`, `DFD Level 0`, `DFD Level 1`) dan [`docs/diagram/05-spk/spk-saw.drawio`](../diagram/05-spk/spk-saw.drawio) (`SAW Data Flow`). Sisa `[RENCANA]`: tabel snapshot historis SAW (Keputusan #11).

---

## 1. Tujuan DFD & Notasi

Dokumen ini memodelkan **arus data** (*data flow*) pada **Sistem Informasi E-Commerce E-Book (BUKU KITA) dan SPK Metode SAW** dengan notasi **Yourdon & DeMarco**:
- **Entitas Eksternal:** Persegi panjang (`Pengunjung`, `Pelanggan`, `Admin`, `Supabase Auth`, `Xendit Payment Gateway`, `Supabase Storage`).
- **Proses:** Lingkaran bernomor (`0.0`, `1.0` s.d. `8.0`, sub-proses `3.1`–`3.4`, `4.1`–`6.2`).
- **Data Store:** Dua garis paralel horizontal terbuka kiri dan kanan (`D1` s.d. `D9` yang memetakan seluruh **12 tabel PostgreSQL aktual**).

---

## 2. Daftar Entitas Eksternal, Proses & Data Store (12 Tabel Aktual)

- **Entitas Eksternal (6):** `Pengunjung`, `Pelanggan`, `Admin`, `Supabase Auth`, `Xendit Payment Gateway`, `Supabase Storage` (Bucket Privat `ebooks-private` & Bucket Publik `ebook-covers`).
- **Proses Utama — DFD Level 0 (8):**
  1. `1.0` Autentikasi & Profil
  2. `2.0` Katalog, Kategori & Penulis
  3. `3.0` Rekomendasi SPK SAW *(Backend-Only, Terisolasi dari Transaksi)*
  4. `4.0` Manajemen Pesanan *(Berbayar, Gratis Rp 0 & Pembatalan)*
  5. `5.0` Pembayaran & Webhook *(Webhook Idempoten, Sync Xendit & Demo Test Mode)*
  6. `6.0` Hak Akses & Signed URL PDF *(TTL 300 dtk & Kontrol Admin)*
  7. `7.0` Ulasan & Rating E-Book
  8. `8.0` Dashboard KPI & Pelaporan
- **Data Store (D1 s.d. D9 — 12 Tabel Aktual):**
  - `D1`: `users`
  - `D2`: `categories` & `authors`
  - `D3`: `ebooks`
  - `D4`: `saw_criteria`
  - `D5`: `orders` & `order_items`
  - `D6`: `payments`
  - `D7`: `transactions` & `ebook_accesses`
  - `D8`: `ebook_reviews`
  - `D9`: `audit_logs`

---

## 3. DFD Context (Level Konteks — Proses `0.0`) (`[ADA]`)

```mermaid
flowchart LR
    Guest["Pengunjung (Web & Mobile)"]
    Customer["Pelanggan (CUSTOMER)"]
    Admin["Admin (Admin Web)"]
    Auth["Supabase Auth"]
    PG["Xendit Payment Gateway"]
    Storage["Supabase Storage (Privat & Publik)"]

    System(("0.0 Sistem Informasi E-Commerce E-Book & SPK SAW"))

    Guest -->|"Kueri Katalog, Ulasan & SAW, Data Registrasi"| System
    System -->|"Katalog Aktif, Detail, Ulasan & Peringkat SAW"| Guest

    Customer -->|"JWT, Profil, Order/Batal, Ulasan & Minta Akses PDF"| System
    System -->|"Detail Order & QRIS, Riwayat Transaksi, Signed URL PDF"| Customer

    Admin -->|"Login Admin, CRUD Katalog/Kategori/Penulis, Bobot SAW, Cabut Akses"| System
    System -->|"Dashboard KPI, Monitoring Order/Bayar & Laporan Penjualan"| Admin

    System -->|"Validasi JWT & Verifikasi Email"| Auth
    Auth -->|"Identitas User & Role Terverifikasi"| System

    System -->|"Request Dynamic QRIS, Sync Status & ACK HTTP 200"| PG
    PG -->|"Payload QRIS & Callback Webhook Status"| System

    System -->|"Upload Cover, Signed PDF Privat & Request Signed URL"| Storage
    Storage -->|"Cover URL, Storage Path & Signed URL (300 dtk)"| System
```

---

## 4. Ringkasan Arus Data & Kontrol Keamanan per Proses (DFD Level 0) (`[ADA]`)

| Proses | Masukan Utama | Keluaran Utama | Data Store | Kontrol Keamanan Aktual | Status |
|---|---|---|---|---|---|
| **1.0 Autentikasi & Profil** | Registrasi/Login (`Pengunjung`), JWT & update `fullName`/`phone` (`Pelanggan`), Login & status user (`Admin`). | Profil `User`, peran (`CUSTOMER`/`ADMIN`), callback `/auth/verified`. | `D1 (users)` | Verifikasi `JWT` ke Supabase Auth + `authCache`; cek kill-switch `isActive`; tolak mutasi `role` klien. | `[ADA]` |
| **2.0 Katalog, Kategori & Penulis** | Query katalog (`Pengunjung`/`Pelanggan`), CRUD & upload cover/PDF (`Admin`). | Metadata katalog aktif (tanpa `storagePath`), URL sampul & path PDF. | `D2 (categories, authors)`, `D3 (ebooks)` | Publik hanya baca `isActive = true`; tulis wajib `ADMIN` + validasi Zod, magic bytes `%PDF-` / gambar, dan Signed Upload PDF. | `[ADA]` |
| **3.0 Rekomendasi SPK SAW** | Query `categoryId`/`limit` (`Pengunjung`/`Pelanggan`), bobot kriteria (`Admin`). | Peringkat e-book terurut + `sawScore` & `displayScore`. | `D3 (ebooks)` *(read-only)*, `D4 (saw_criteria)` | Hitung **100% di backend** (`saw.service.ts`); bobot klien ditolak; validasi `w_j > 0` & `Σw_j = 1.0`; **terisolasi penuh dari `D5/D6/D7`**. | `[ADA]` |
| **4.0 Manajemen Pesanan** | `{ ebookIds }` / pembatalan (`Pelanggan`). | `Order` (`PENDING` + QRIS, `PAID` langsung jika `Rp 0`, atau `CANCELLED`). | `D3`, `D5 (orders, order_items)`, `D6 (payments)`, `D7` | Wajib JWT + `isActive`; harga strictly dari DB; anti-duplikasi `409`; anti-IDOR; jalur gratis `Rp 0` tanpa baris `Payment`/`Transaction`. | `[ADA]` |
| **5.0 Pembayaran & Webhook** | Callback Webhook `Xendit`, Sync `GET /orders/:id`, Demo QRIS / Admin Simulator (Test Mode). | `HTTP 200 OK`, `Payment VERIFIED/FAILED/EXPIRED`, `Transaction`, `EbookAccess`. | `D3`, `D5`, `D6`, `D7 (transactions, ebook_accesses)`, `D9 (audit_logs)` | Verifikasi `x-callback-token` / HMAC-SHA512 (`timingSafeEqual`), cek nominal, idempotent replay, `prisma.$transaction`, dan clear `catalogCache`/`sawCache`. | `[ADA]` |
| **6.0 Hak Akses & Signed URL PDF** | `GET /ebooks/:id/access-url` (`Pelanggan`), perintah revoke/restore (`Admin`). | `signedUrl` sementara (TTL **300 dtk**), status `isRevoked`, `AuditLog`. | `D3`, `D7`, `D9` | Wajib `EbookAccess` aktif & `!isRevoked` (atau inspeksi `ADMIN`); file PDF di bucket privat `ebooks-private` tanpa unduhan publik bebas. *(Catatan gap `BR-ACC-06`: `ebook-access.service.ts:30` saat ini menolak `!ebook.isActive` dengan `404` — `[RENCANA]`).* | `[ADA]` *(gap `BR-ACC-06` `[RENCANA]`)* |
| **7.0 Ulasan & Rating E-Book** | `GET /reviews` (`Pengunjung`/`Pelanggan`), `POST`/`DELETE /reviews` (`Pelanggan`). | Daftar ulasan, ringkasan rating, pembaruan `ebooks.rating_avg`. | `D3`, `D7` *(cek verified)*, `D8 (ebook_reviews)` | Unik 1 ulasan per `(user_id, ebook_id)`; `rating CHECK (1..5)`; penanda `isVerifiedPurchase`; hitung ulang `rating_avg` & clear `catalogCache`/`sawCache`. | `[ADA]` |
| **8.0 Dashboard KPI & Pelaporan** | Filter periode/status (`Admin`). | Ringkasan KPI dashboard, monitoring order/bayar/transaksi, laporan penjualan. | `D1`, `D3`, `D5`, `D6`, `D7` | Wajib `authenticate` + `authorize('ADMIN')` pada seluruh `/api/v1/admin/*`; validasi parameter query via Zod. | `[ADA]` |

---

## 5. Dekomposisi Level 1 & Balancing (`[ADA]`)

1. **Dekomposisi Transaksi, Pembayaran & Akses (`4.1`–`4.3`, `5.1`–`5.2`, `6.1`–`6.2`):** Tersedia dalam notasi Yourdon & DeMarco pada halaman **`DFD Level 1`** di [`architecture-diagrams.drawio`](../diagram/04-system-architecture/architecture-diagrams.drawio), balanced penuh terhadap Proses `4.0`, `5.0`, dan `6.0` pada `DFD Level 0`.
2. **Dekomposisi SPK SAW (`3.1`–`3.4`):** Tersedia dalam notasi Yourdon & DeMarco pada halaman **`SAW Data Flow`** di [`spk-saw.drawio`](../diagram/05-spk/spk-saw.drawio), balanced penuh terhadap Proses `3.0` pada `DFD Level 0` termasuk `C1: sawCache` dan batas isolasi `D5/D6/D7`.

---

## 6. Klasifikasi Data Sensitif & Aturan Perlindungan

| Kategori Data | Contoh | Aturan Perlindungan |
|---|---|---|
| **Rahasia Server & Gateway** | `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `PAYMENT_GATEWAY_WEBHOOK_SECRET` | Disimpan hanya di `.env` / Env Vars `backend/` (diabaikan Git; diaudit `security-check.mjs`); dilarang masuk ke `VITE_*` atau kode Flutter. |
| **File PDF & `storagePath`** | File PDF `e-book`, kolom `ebooks.storage_path` | Disimpan di bucket privat `ebooks-private`; `storagePath` disaring dari respons publik; baca hanya via `signed URL` TTL **300 dtk**. |
| **Data Finansial & Token** | `JWT`, `Order`, `Payment`, `Transaction` | Transmisi via HTTPS; isolasi kepemilikan berbasis `userId` dari JWT terverifikasi (anti-IDOR) dan `no-store` cache headers. |
