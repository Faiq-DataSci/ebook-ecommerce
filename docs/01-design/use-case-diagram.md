# Use Case Diagram

**Status:** `[ADA]` — Seluruh 15 Use Case bisnis inti (Pengunjung, Pelanggan, Admin, dan SPK SAW) telah terimplementasi pada codebase aktual (`backend/`, `web/pengunjung-web/`, `web/admin-web/`, `mobile/ebook_store/`) dan dimodelkan pada [`docs/diagram/02-uml/uml-diagrams.drawio`](../diagram/02-uml/uml-diagrams.drawio) halaman **`Use Case Diagram`**. Sisa `[RENCANA]`: penyimpanan snapshot historis SAW (Keputusan #11) dan pembatasan ulasan hanya untuk pembeli sah (Keputusan #6; saat ini semua pengguna terautentikasi dapat mengulas dan pembeli sah ditandai `isVerifiedPurchase = true`).

Dokumen ini memodelkan interaksi 3 aktor utama (**Pengunjung**, **Pelanggan**, **Admin**) serta 3 aktor eksternal (**Supabase Auth**, **Xendit Payment Gateway**, **Supabase Storage**) terhadap **Sistem Informasi E-Commerce E-Book (BUKU KITA) dan SPK Metode Simple Additive Weighting (SAW)**.

> **Keterangan Singkatan:** **SPK** = Sistem Pendukung Keputusan; **SAW** = *Simple Additive Weighting*; **RBAC** = *Role-Based Access Control*; **PDF** = *Portable Document Format*; **URL** = *Uniform Resource Locator*.

---

## 1. Diagram Use Case Sistem Keseluruhan (`[ADA]`)

### 1.1 Use Case Aktor Pengunjung & Pelanggan (`[ADA]`)

**Deskripsi:** Menggambarkan pemisahan tegas antara aktor **Pengunjung** (*Guest* / publik tanpa login) dan **Pelanggan** (*Customer* terautentikasi yang mewarisi seluruh kapabilitas publik **Pengunjung** via Generalisasi UML) lintas aplikasi mobile (`mobile/ebook_store`) dan portal web pelanggan (`web/pengunjung-web`).

```mermaid
flowchart LR
    G(["Pengunjung (Guest / Publik)"])
    C(["Pelanggan (CUSTOMER)"])
    C -.->|"Generalisasi (mewarisi publik)"| G

    subgraph SysPublic["Area Publik — Pengunjung & Pelanggan [ADA]"]
        UC01["UC-01: Jelajah Katalog, Filter Kategori & Pencarian (/categories, /ebooks)"]
        UC02["UC-02: Lihat Detail E-Book & Baca Ulasan (/ebooks/:id, /reviews)"]
        UC03["UC-03: Lihat Rekomendasi SPK SAW (/recommendations/saw, Backend-Only)"]
        UC04["UC-04: Registrasi, Verifikasi Email & Login (/auth/verified, /auth/sync)"]
    end

    subgraph SysCustomer["Area Khusus Pelanggan (JWT CUSTOMER) [ADA]"]
        UC05["UC-05: Kelola Profil Akun (GET/PATCH /users/me)"]
        UC06["UC-06: Keranjang, Buat & Batalkan Pesanan (/orders, /cancel, Gratis Rp 0)"]
        UC07["UC-07: Bayar Pesanan via Dynamic QRIS (Xendit / Demo QRIS Test Mode)"]
        UC08["UC-08: Lihat Riwayat Pesanan & Transaksi (/orders/me, /transactions/my)"]
        UC09["UC-09: Akses Pustaka Digital & Baca PDF In-App Reader (/ebooks/:id/access-url)"]
        UC10["UC-10: Tulis, Ubah & Hapus Ulasan E-Book (POST/DELETE /ebooks/:id/reviews)"]
    end

    G --> UC01
    G --> UC02
    G --> UC04
    UC03 -.->|"«extend»"| UC01

    C --> UC05
    C --> UC06
    C --> UC07
    C --> UC08
    C --> UC09
    C --> UC10
```

---

### 1.2 Use Case Aktor Admin (`[ADA]`)

**Deskripsi:** Menggambarkan interaksi aktor **Admin** melalui konsol `web/admin-web` (`/admin/`) dengan penegakan otorisasi `authenticate` + `authorize('ADMIN')` di backend Express.

```mermaid
flowchart LR
    A(["Admin (ADMIN)"])

    subgraph SysAdmin["Konsol Admin Web & Backend Admin (/api/v1/admin/*) [ADA]"]
        UC11["UC-11: Login Admin Web & Lihat Dashboard KPI (/admin/dashboard)"]
        UC12["UC-12: Kelola Kategori, Penulis & Katalog E-Book (+Upload Cover & Signed PDF)"]
        UC13["UC-13: Kelola Bobot Kriteria SPK SAW (GET/PUT /admin/saw/weights, Σw = 1.0)"]
        UC14["UC-14: Pantau Pesanan, Pembayaran, Simulasi Test Mode & Laporan Penjualan"]
        UC15["UC-15: Kelola Status Pelanggan (isActive) & Cabut/Pulihkan Hak Akses (+AuditLog)"]
    end

    A --> UC11
    A --> UC12
    A --> UC13
    A --> UC14
    A --> UC15
```

---

## 2. Daftar Use Case & Keterlacakan Codebase Aktual (`[ADA]`)

| Kode UC | Nama Use Case | Aktor | Ringkasan & Bukti Endpoint Aktual | Status |
|---|---|---|---|---|
| **UC-01** | Jelajah Katalog, Filter Kategori & Pencarian | Pengunjung, Pelanggan | `GET /api/v1/categories`, `GET /api/v1/ebooks` (`catalogCache`, hanya `isActive = true`). | `[ADA]` |
| **UC-02** | Lihat Detail E-Book & Baca Ulasan | Pengunjung, Pelanggan | `GET /api/v1/ebooks/:id`, `GET /api/v1/ebooks/:id/reviews` (tanpa mengekspos `storagePath`). | `[ADA]` |
| **UC-03** | Lihat Rekomendasi SPK SAW | Pengunjung, Pelanggan | `GET /api/v1/recommendations/saw` (`«extend»` opsional dari `UC-01`; `saw.service.ts` backend-only, terisolasi dari transaksi). | `[ADA]` |
| **UC-04** | Registrasi, Verifikasi Email & Login | Pengunjung, Pelanggan | Supabase Auth, halaman callback `GET /` & `GET /auth/verified` (`auth-verification-page.ts`), `POST /api/v1/auth/sync` (`«include»` Verifikasi JWT & Kill-Switch). | `[ADA]` |
| **UC-05** | Kelola Profil Akun | Pelanggan | `GET /api/v1/users/me`, `PATCH /api/v1/users/me` (`fullName`, `phone`; mutasi `role`/`isActive` ditolak). | `[ADA]` |
| **UC-06** | Keranjang, Buat & Batalkan Pesanan | Pelanggan | `POST /api/v1/orders` (kalkulasi harga server-side, anti-duplikasi `409`, jalur e-book gratis `Rp 0` langsung `PAID` + `EbookAccess`), `POST /api/v1/orders/:id/cancel` (`Payment FAILED` & `Order CANCELLED`). | `[ADA]` |
| **UC-07** | Bayar Pesanan via Dynamic QRIS | Pelanggan | Xendit `POST /qr_codes`, `POST /api/v1/payments/webhook` (idempoten, `timingSafeEqual`), sinkronisasi `GET /orders/:id`, & Demo QRIS Test Mode (`/payments/demo-qris/*`). | `[ADA]` |
| **UC-08** | Lihat Riwayat Pesanan & Transaksi | Pelanggan | `GET /api/v1/orders/me`, `GET /api/v1/orders/:id` (anti-IDOR), `GET /api/v1/transactions/my`. | `[ADA]` |
| **UC-09** | Akses Pustaka & Baca PDF In-App Reader | Pelanggan | `GET /api/v1/ebooks/:id/access-url` (`«include»` cek `EbookAccess` & `!isRevoked`, Signed URL 300 dtk dari bucket privat `ebooks-private`; dibaca via `pdfrx`/`pdfjs-dist` tanpa unduhan bebas). | `[ADA]` |
| **UC-10** | Tulis, Ubah & Hapus Ulasan E-Book | Pelanggan | `POST /api/v1/ebooks/:id/reviews`, `DELETE /api/v1/ebooks/:id/reviews/me` (`isVerifiedPurchase`, hitung ulang `ebooks.rating_avg`, clear `catalogCache`/`sawCache`). | `[ADA]` |
| **UC-11** | Login Admin & Lihat Dashboard KPI | Admin | Supabase Auth + `authenticate` & `authorize('ADMIN')`, `GET /api/v1/admin/dashboard`. | `[ADA]` |
| **UC-12** | Kelola Kategori, Penulis & Katalog E-Book | Admin | CRUD `/admin/categories`, `/admin/authors`, `/admin/ebooks`, `POST /admin/ebooks/upload-cover`, `POST /admin/ebooks/upload-pdf-url` (Signed Upload PDF) & `/upload-pdf`. | `[ADA]` |
| **UC-13** | Kelola Bobot Kriteria SPK SAW | Admin | `GET/PUT /api/v1/admin/saw/weights` (validasi `w_j > 0`, `Σw_j = 1.0`, simpan ke `saw_criteria`, clear `sawCache`). | `[ADA]` |
| **UC-14** | Pantau Pesanan, Pembayaran, Simulasi & Laporan | Admin | `GET /admin/orders`, `/admin/payments`, `/admin/transactions`, `/admin/reports/sales`, & `POST /admin/orders/:id/simulate-payment` (Test Mode + `AuditLog`). | `[ADA]` |
| **UC-15** | Kelola Pelanggan & Hak Akses E-Book | Admin | `GET /admin/customers`, `PATCH /admin/customers/:id/status` (Kill-Switch + `invalidateAuthCache`), `PATCH /admin/orders/:id/access`, `PATCH /admin/accesses/:id` (+ `AuditLog`). | `[ADA]` |

---

## 3. Item Terbuka (`[RENCANA]`)
1. **Pembatasan Ulasan Pembeli Sah & Moderasi Admin (Keputusan #6):** Saat ini seluruh pengguna terautentikasi dapat mengulas (pembeli sah ditandai `isVerifiedPurchase = true`).
2. **Snapshot Riwayat Perhitungan SAW (Keputusan #11):** Belum ada tabel persistensi snapshot historis di `schema.prisma`; rekomendasi SAW dihitung secara real-time dengan cache TTL (`sawCache`).
