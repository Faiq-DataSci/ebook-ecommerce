# Kamus Data (`Data Dictionary`)

> **Status Dokumen:** `[ADA]` (Diselaraskan penuh dengan [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) — **12 model**, **4 enum**, **4 migrasi SQL**, **8 SQL `CHECK` constraint**, & `seed.ts`)
> **Catatan Sisa `[RENCANA]`:** Model opsional `SawCalculationSnapshot` (#11), perbaikan drift default SQL `payments.provider` (`'midtrans'` pada init SQL vs `'xendit'` di `schema.prisma`), serta verifikasi ulang `prisma migrate deploy` live untuk 2 migrasi 3 Des 2026.

---

## 1. Kamus Data Model Aktif di `schema.prisma` (`[ADA]` — 12 Model & 4 Migrasi SQL)

### 1.1 `users` (Model `User`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` | `PK` | Pengenal unik internal pengguna | Generated UUID | `[ADA]` di schema |
| `supabase_user_id` | `supabaseUserId` | `TEXT` / `String` | Tidak | — | `UNIQUE` | ID subjek (`sub`) dari Supabase Auth | Supabase Auth JWT | `[ADA]` di schema |
| `full_name` | `fullName` | `VARCHAR(120)` / `String` | Tidak | — | `NOT NULL` | Nama lengkap pengguna | Input registrasi / profil | `[ADA]` di schema |
| `email` | `email` | `VARCHAR(150)` / `String` | Tidak | — | `UNIQUE` | Email unik pengguna | Supabase Auth / input | `[ADA]` di schema |
| `phone` | `phone` | `VARCHAR(25)` / `String?` | Ya | `NULL` | — | Nomor telepon opsional pengguna | Input profil | `[ADA]` di schema |
| `role` | `role` | `UserRole` (`CUSTOMER \| ADMIN`) | Tidak | `CUSTOMER` | Enum `UserRole` | Peran otorisasi sistem *(tidak boleh disetel klien publik)* | Backend / seed Admin | `[ADA]` di schema |
| `is_active` | `isActive` | `BOOLEAN` / `Boolean` | Tidak | `true` | `NOT NULL` | Penanda status aktif akun pengguna | Backend / Admin | `[ADA]` di schema |
| `created_at` | `createdAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `NOT NULL` | Waktu akun dibuat | Sistem DB | `[ADA]` di schema |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `@updatedAt` | `NOT NULL` | Waktu pembaruan terakhir | Prisma / Sistem | `[ADA]` di schema |

### 1.2 `categories` (Model `Category`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` | `PK` | Pengenal unik kategori | Generated UUID | `[ADA]` di schema |
| `name` | `name` | `VARCHAR(100)` / `String` | Tidak | — | `UNIQUE` | Nama kategori e-book | Input Admin | `[ADA]` di schema |
| `slug` | `slug` | `VARCHAR(120)` / `String` | Tidak | — | `UNIQUE` | Slug ramah URL untuk filter | Generated / Input Admin | `[ADA]` di schema |
| `description` | `description` | `TEXT` / `String?` | Ya | `NULL` | — | Deskripsi kategori | Input Admin | `[ADA]` di schema |
| `is_active` | `isActive` | `BOOLEAN` / `Boolean` | Tidak | `true` | `NOT NULL` | Penanda kategori aktif di katalog | Input Admin | `[ADA]` di schema |
| `created_at` | `createdAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `NOT NULL` | Waktu dibuat | Sistem DB | `[ADA]` di schema |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `@updatedAt` | `NOT NULL` | Waktu pembaruan terakhir | Prisma / Sistem | `[ADA]` di schema |

### 1.3 `ebooks` (Model `Ebook`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` | `PK` | Pengenal unik e-book | Generated UUID | `[ADA]` di schema |
| `category_id` | `categoryId` | `UUID` / `String` | Tidak | — | `FK -> categories(id)`, `INDEX` | Kategori induk e-book (`onDelete: Restrict`) | Input Admin | `[ADA]` |
| `author_id` | `authorId` | `UUID` / `String?` | Ya | `NULL` | `FK -> authors(id)`, `INDEX` | Referensi master penulis (`onDelete: Restrict`, migrasi `20261203120000_add_authors`) | Input Admin / Backfill | `[ADA]` |
| `title` | `title` | `VARCHAR(200)` / `String` | Tidak | — | `NOT NULL` | Judul e-book | Input Admin | `[ADA]` |
| `author` | `author` | `VARCHAR(150)` / `String` | Tidak | — | `NOT NULL` | Nama penulis e-book (kompatibilitas tampilan) | Input Admin | `[ADA]` |
| `description` | `description` | `TEXT` / `String` | Tidak | — | `NOT NULL` | Sinopsis / deskripsi e-book | Input Admin | `[ADA]` |
| `price` | `price` | `DECIMAL(12,2)` / `Decimal` | Tidak | — | `NOT NULL`, `CHECK (price >= 0)` | Harga jual resmi e-book | Input Admin | `[ADA]` |
| `cover_url` | `coverUrl` | `TEXT` / `String?` | Ya | `NULL` | — | URL sampul e-book (bucket publik `ebook-covers`) | Storage publik / Admin | `[ADA]` |
| `storage_path` | `storagePath` | `TEXT` / `String` | Tidak | — | `NOT NULL` | Path objek PDF di Supabase Storage **bucket privat** `ebooks-private` *(bukan isi PDF)* | Backend Storage Upload | `[ADA]` |
| `page_count` | `pageCount` | `INTEGER` / `Int?` | Ya | `NULL` | — | Jumlah halaman e-book | Input Admin | `[ADA]` |
| `published_year` | `publishedYear` | `INTEGER` / `Int?` | Ya | `NULL` | — | Tahun terbit e-book | Input Admin | `[ADA]` |
| `rating_avg` | `ratingAvg` | `DECIMAL(3,2)` / `Decimal` | Tidak | `0` | `NOT NULL`, `CHECK (0..5)` | Rata-rata rating (`0.00–5.00`) untuk tampilan & SAW | Sistem otomatis dari `ebook_reviews` (`[ADA]`; #6/#7 `[RENCANA]`) | `[ADA]` |
| `sales_count` | `salesCount` | `INTEGER` / `Int` | Tidak | `0` | `NOT NULL`, `CHECK (sales_count >= 0)` | Jumlah penjualan terverifikasi untuk katalog & SAW | Backend atomik saat `PAID` | `[ADA]` |
| `is_active` | `isActive` | `BOOLEAN` / `Boolean` | Tidak | `true` | `INDEX` | Status tampil di katalog & kandidat SAW (`false` = arsip) | Input Admin | `[ADA]` |
| `created_at` | `createdAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `NOT NULL` | Waktu dibuat | Sistem DB | `[ADA]` di schema |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `@updatedAt` | `NOT NULL` | Waktu pembaruan terakhir | Prisma / Sistem | `[ADA]` di schema |

### 1.4 `orders` (Model `Order`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` | `PK` | Pengenal unik pesanan | Generated UUID | `[ADA]` di schema |
| `user_id` | `userId` | `UUID` / `String` | Tidak | — | `FK -> users(id)`, `INDEX` | Pelanggan pembuat pesanan (`onDelete: Restrict`) | Token JWT `User.id` | `[ADA]` di schema |
| `order_number` | `orderNumber` | `VARCHAR(40)` / `String` | Tidak | — | `UNIQUE` | Nomor referensi pesanan | Generated Backend | `[ADA]` di schema |
| `total_amount` | `totalAmount` | `DECIMAL(12,2)` / `Decimal` | Tidak | — | `NOT NULL`, `CHECK (total_amount >= 0)` | Total tagihan pesanan *(dihitung backend, bukan klien)* | Kalkulasi Backend | `[ADA]` |
| `status` | `status` | `OrderStatus` | Tidak | `PENDING` | `INDEX`, Enum `OrderStatus` | Status: `PENDING \| PAID \| FAILED \| EXPIRED \| CANCELLED` | Backend / Webhook | `[ADA]` |
| `expires_at` | `expiresAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | — | `NOT NULL`, `INDEX` | Batas waktu pembayaran pesanan | Backend saat checkout | `[ADA]` |
| `created_at` | `createdAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `NOT NULL` | Waktu pesanan dibuat | Sistem DB | `[ADA]` di schema |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `@updatedAt` | `NOT NULL` | Waktu pembaruan status | Prisma / Sistem | `[ADA]` di schema |

### 1.5 `order_items` (Model `OrderItem`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` | `PK` | Pengenal unik item pesanan | Generated UUID | `[ADA]` di schema |
| `order_id` | `orderId` | `UUID` / `String` | Tidak | — | `FK -> orders(id)`, `UNIQUE(orderId, ebookId)` | Pesanan induk (`onDelete: Cascade`) | Backend | `[ADA]` di schema |
| `ebook_id` | `ebookId` | `UUID` / `String` | Tidak | — | `FK -> ebooks(id)`, `INDEX`, `UNIQUE(orderId, ebookId)` | E-book yang dipesan (`onDelete: Restrict`) | Input `ebookId` | `[ADA]` di schema |
| `unit_price` | `unitPrice` | `DECIMAL(12,2)` / `Decimal` | Tidak | — | `NOT NULL`, `CHECK (unit_price >= 0)` | Snapshot harga e-book saat checkout *(dihitung backend)* | Salinan `Ebook.price` | `[ADA]` |
| `created_at` | `createdAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `NOT NULL` | Waktu dibuat | Sistem DB | `[ADA]` di schema |

### 1.6 `payments` (Model `Payment`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` | `PK` | Pengenal unik pembayaran | Generated UUID | `[ADA]` di schema |
| `order_id` | `orderId` | `UUID` / `String` | Tidak | — | `FK -> orders(id)`, `INDEX` | Pesanan terkait (`onDelete: Cascade`) | Input Pelanggan / Backend | `[ADA]` |
| `provider` | `provider` | `VARCHAR(30)` / `String` | Tidak | `"xendit"` *(drift init SQL: `'midtrans'` `[RENCANA]`)* | `NOT NULL` | Nama penyedia gateway pembayaran | Backend (`xendit` / `demo`) | `[ADA]` *(drift default `[RENCANA]`)* |
| `payment_method` | `paymentMethod` | `VARCHAR(50)` / `String` | Tidak | — | `NOT NULL` | Metode pembayaran (`QRIS`, `FREE`, dll.) | Gateway / Backend | `[ADA]` |
| `amount` | `amount` | `DECIMAL(12,2)` / `Decimal` | Tidak | — | `NOT NULL`, `CHECK (amount > 0)` | Nominal pembayaran | Backend (`Order.totalAmount`) | `[ADA]` |
| `status` | `status` | `PaymentStatus` | Tidak | `PENDING` | `INDEX`, Enum `PaymentStatus` | Status: `PENDING \| VERIFIED \| FAILED \| EXPIRED` | Backend / Webhook Gateway | `[ADA]` |
| `external_ref` | `externalRef` | `VARCHAR(120)` / `String?` | Ya | `NULL` | `UNIQUE` | ID referensi transaksi dari payment gateway | Payment Gateway | `[ADA]` |
| `qr_payload` | `qrPayload` | `JSONB` / `Json?` | Ya | `NULL` | — | Payload string/metadata Dynamic QRIS | Payment Gateway | `[ADA]` |
| `expires_at` | `expiresAt` | `TIMESTAMPTZ` / `DateTime?` | Ya | `NULL` | — | Waktu kedaluwarsa kode pembayaran QRIS | Payment Gateway | `[ADA]` |
| `paid_at` | `paidAt` | `TIMESTAMPTZ` / `DateTime?` | Ya | `NULL` | — | Waktu pembayaran diverifikasi oleh webhook | Webhook Gateway | `[ADA]` |
| `created_at` | `createdAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `NOT NULL` | Waktu dibuat | Sistem DB | `[ADA]` di schema |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `@updatedAt` | `NOT NULL` | Waktu diperbarui | Prisma / Sistem | `[ADA]` di schema |

### 1.7 `transactions` (Model `Transaction`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` | `PK` | Pengenal unik transaksi | Generated UUID | `[ADA]` di schema |
| `order_id` | `orderId` | `UUID` / `String` | Tidak | — | `FK -> orders(id)`, `UNIQUE` | Pesanan yang dilunasi (1-to-1, `onDelete: Restrict`) | Backend Atomik | `[ADA]` di schema |
| `payment_id` | `paymentId` | `UUID` / `String` | Tidak | — | `FK -> payments(id)`, `UNIQUE` | Pembayaran terverifikasi (1-to-1, `onDelete: Restrict`) | Backend Atomik | `[ADA]` di schema |
| `user_id` | `userId` | `UUID` / `String` | Tidak | — | `FK -> users(id)`, `INDEX` | Pemilik transaksi (`onDelete: Restrict`) | `Order.userId` | `[ADA]` di schema |
| `transaction_code` | `transactionCode` | `VARCHAR(50)` / `String` | Tidak | — | `UNIQUE` | Kode transaksi resmi | Generated Backend | `[ADA]` di schema |
| `amount` | `amount` | `DECIMAL(12,2)` / `Decimal` | Tidak | — | `NOT NULL`, `CHECK (amount > 0)` | Nilai transaksi final | `Payment.amount` | `[ADA]` |
| `recorded_at` | `recordedAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `NOT NULL`, `INDEX` | Waktu transaksi dicatat | Sistem DB | `[ADA]` |

### 1.8 `ebook_accesses` (Model `EbookAccess`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` | `PK` | Pengenal unik hak akses e-book | Generated UUID | `[ADA]` di schema |
| `user_id` | `userId` | `UUID` / `String` | Tidak | — | `FK -> users(id)`, `UNIQUE(userId, ebookId)` | Pemilik hak akses (`onDelete: Restrict`) | `Order.userId` | `[ADA]` di schema |
| `ebook_id` | `ebookId` | `UUID` / `String` | Tidak | — | `FK -> ebooks(id)`, `INDEX`, `UNIQUE(userId, ebookId)` | E-book yang berhak diakses (`onDelete: Restrict`) | `OrderItem.ebookId` | `[ADA]` di schema |
| `order_id` | `orderId` | `UUID` / `String` | Tidak | — | `FK -> orders(id)` | Pesanan sumber hak akses (`onDelete: Restrict`) | `Order.id` | `[ADA]` di schema |
| `granted_at` | `grantedAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `NOT NULL` | Waktu hak akses diterbitkan | Sistem DB | `[ADA]` di schema |
| `is_revoked` | `isRevoked` | `BOOLEAN` / `Boolean` | Tidak | `false` | `NOT NULL` | Penanda pencabutan akses (`true` = ditolak saat minta signed URL) | Admin / Sistem | `[ADA]` |

### 1.9 `authors` (Model `Author` — Migrasi `20261203120000_add_authors`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` / `gen_random_uuid()` | `PK` | Pengenal unik penulis | Generated UUID | `[ADA]` |
| `name` | `name` | `VARCHAR(150)` / `String` | Tidak | — | `UNIQUE` | Nama resmi penulis | Input Admin / Backfill | `[ADA]` |
| `email` | `email` | `VARCHAR(150)` / `String?` | Ya | `NULL` | `UNIQUE` | Email opsional penulis | Input Admin | `[ADA]` |
| `affiliation` | `affiliation` | `VARCHAR(150)` / `String` | Tidak | `""` | `NOT NULL` | Afiliasi/institusi penulis | Input Admin | `[ADA]` |
| `bio` | `bio` | `TEXT` / `String?` | Ya | `NULL` | — | Biografi singkat penulis | Input Admin | `[ADA]` |
| `is_active` | `isActive` | `BOOLEAN` / `Boolean` | Tidak | `true` | `INDEX` | Penanda status aktif penulis | Input Admin | `[ADA]` |
| `created_at` | `createdAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `NOT NULL` | Waktu dibuat | Sistem DB | `[ADA]` |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `@updatedAt` | `NOT NULL` | Waktu diperbarui | Prisma / Sistem | `[ADA]` |

### 1.10 `audit_logs` (Model `AuditLog` — Migrasi `20261116000000_init`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` | `PK` | Pengenal unik log audit | Generated UUID | `[ADA]` |
| `actor_id` | `actorId` | `UUID` / `String?` | Ya | `NULL` | `FK -> users(id)` (`SetNull`), `INDEX` | Pengguna/Admin pelaku aksi (null untuk event sistem/webhook) | Backend `recordSecurityEvent` | `[ADA]` |
| `action` | `action` | `VARCHAR(100)` / `String` | Tidak | — | `NOT NULL` | Kode aksi audit/keamanan | Backend | `[ADA]` |
| `entity_type` | `entityType` | `VARCHAR(60)` / `String` | Tidak | — | `INDEX(entityType, entityId)` | Jenis entitas target audit | Backend | `[ADA]` |
| `entity_id` | `entityId` | `VARCHAR(100)` / `String?` | Ya | `NULL` | `INDEX(entityType, entityId)` | ID entitas target audit | Backend | `[ADA]` |
| `metadata` | `metadata` | `JSONB` / `Json?` | Ya | `NULL` | — | Rincian tambahan aman (tanpa secret) | Backend | `[ADA]` |
| `created_at` | `createdAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `INDEX` | Waktu peristiwa audit dicatat | Sistem DB | `[ADA]` |

### 1.11 `saw_criteria` (Model `SawCriterion` — Migrasi `20261126000000_add_saw_criteria`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` | `PK` | Pengenal unik kriteria SAW | Generated UUID | `[ADA]` |
| `code` | `code` | `VARCHAR(20)` / `String` | Tidak | — | `UNIQUE` | Kode kriteria (`C1`, `C2`, dst.) | Admin / Seed | `[ADA]` |
| `name` | `name` | `VARCHAR(100)` / `String` | Tidak | — | `NOT NULL` | Nama kriteria SAW | Admin / Seed | `[ADA]` |
| `field` | `field` | `VARCHAR(50)` / `String` | Tidak | — | `NOT NULL` | Nama field whitelist pada `Ebook` (`price`, `ratingAvg`, `salesCount`, `pageCount`, `publishedYear`) | Admin / Seed | `[ADA]` |
| `type` | `type` | `SawCriterionType` | Tidak | — | Enum (`BENEFIT \| COST`) | Arah normalisasi kriteria | Admin / Seed | `[ADA]` |
| `weight` | `weight` | `DECIMAL(6,4)` / `Decimal` | Tidak | — | `NOT NULL` (`Σ w_j = 1.0`, `w_j > 0` di backend) | Bobot kriteria SAW | Admin / Seed | `[ADA]` *(final #9 `[RENCANA]`)* |
| `is_active` | `isActive` | `BOOLEAN` / `Boolean` | Tidak | `true` | `INDEX(isActive, sortOrder)` | Penanda kriteria dipakai saat kalkulasi | Admin | `[ADA]` |
| `description` | `description` | `VARCHAR(300)` / `String?` | Ya | `NULL` | — | Penjelasan opsional kriteria | Admin | `[ADA]` |
| `sort_order` | `sortOrder` | `INTEGER` / `Int` | Tidak | `0` | `INDEX(isActive, sortOrder)` | Urutan tampilan kriteria | Admin | `[ADA]` |
| `created_at` | `createdAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `NOT NULL` | Waktu dibuat | Sistem DB | `[ADA]` |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `@updatedAt` | `NOT NULL` | Waktu diperbarui | Prisma / Sistem | `[ADA]` |

### 1.12 `ebook_reviews` (Model `EbookReview` — Migrasi `20261203000000_add_ebook_reviews`)

| Kolom | Nama Prisma | Tipe PostgreSQL/Prisma | Nullable | Default | Key/Constraint | Deskripsi | Sumber Data | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `UUID` / `String` | Tidak | `uuid()` | `PK` | Pengenal unik ulasan | Generated UUID | `[ADA]` |
| `ebook_id` | `ebookId` | `UUID` / `String` | Tidak | — | `FK -> ebooks(id)` (`Cascade`), `UNIQUE(userId, ebookId)`, `INDEX` | E-book yang diulas | Input Pelanggan | `[ADA]` |
| `user_id` | `userId` | `UUID` / `String` | Tidak | — | `FK -> users(id)` (`Cascade`), `UNIQUE(userId, ebookId)` | Penulis ulasan | Token JWT | `[ADA]` |
| `rating` | `rating` | `INTEGER` / `Int` | Tidak | — | `NOT NULL`, `CHECK (rating >= 1 AND rating <= 5)`, `INDEX(ebookId, rating)` | Nilai bintang `1..5` | Input Pelanggan | `[ADA]` |
| `title` | `title` | `VARCHAR(120)` / `String` | Tidak | — | `NOT NULL` | Judul singkat ulasan | Input Pelanggan | `[ADA]` |
| `comment` | `comment` | `VARCHAR(2000)` / `String` | Tidak | — | `NOT NULL` | Isi ulasan teks | Input Pelanggan | `[ADA]` |
| `is_verified_purchase` | `isVerifiedPurchase` | `BOOLEAN` / `Boolean` | Tidak | `false` | `NOT NULL` | Penanda otomatis apakah pengulas memiliki `EbookAccess` aktif | Backend | `[ADA]` *(pembatasan wajib pembeli sah #6 `[RENCANA]`)* |
| `created_at` | `createdAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `now()` | `INDEX(ebookId, createdAt)` | Waktu ulasan dibuat | Sistem DB | `[ADA]` |
| `updated_at` | `updatedAt` | `TIMESTAMPTZ` / `DateTime` | Tidak | `@updatedAt` | `NOT NULL` | Waktu ulasan diperbarui | Prisma / Sistem | `[ADA]` |

---

## 2. Kolom & Entitas Rencana (`[RENCANA]`)

Entitas/kolom berikut belum ada di `schema.prisma` dan tetap berstatus `[RENCANA]`:
- `SawCalculationSnapshot` (`criteriaVersion`, `executedAt`, `resultsJson`) — menunggu Keputusan #11 (termasuk opsi versioning historis konfigurasi `SawCriterion`).
- Entitas terpisah `publishers` (opsional, belum diperlukan pada skema saat ini).

---

## 3. Kolom yang Dilarang Diterima dari Klien Publik

Backend wajib mengabaikan atau menolak apabila klien publik (`mobile` / `pengunjung-web`) mengirim nilai langsung untuk kolom berikut:
1. `User.role` & `User.isActive` (mencegah eskalasi hak akses menjadi `ADMIN`).
2. `Order.totalAmount`, `Order.status`, `OrderItem.unitPrice` (harga & total wajib dihitung di backend).
3. `Payment.status`, `Payment.paidAt`, `Transaction.*` (status lunas hanya berasal dari webhook gateway terverifikasi).
4. `EbookAccess.isRevoked` & `EbookAccess.grantedAt` (akses hanya diterbitkan backend setelah lunas atau diubah oleh `ADMIN`).
5. `Ebook.ratingAvg`, `Ebook.salesCount`, serta bobot/skor akhir SAW.
