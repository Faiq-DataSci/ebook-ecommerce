# Rancangan Basis Data (`Database Design`)

> **Status Dokumen:** `[ADA]` (Dokumentasi desain & audit terhadap `schema.prisma`)
> **Status Fondasi Skema, Migrasi, & Seed:** `[ADA]` (`backend/prisma/schema.prisma` multi-schema `["public", "dw"]` dengan **20 model / 7 enum**: 12 model OLTP `public` + 8 model Data Warehouse Star Schema `dw`, `backend/prisma.config.ts`, `backend/src/config/prisma.ts`, **5 migrasi SQL** di `backend/prisma/migrations/` seluruhnya terdeploy live ke PostgreSQL Supabase pada 15 Des 2026, SQL `CHECK` constraints, serta `prisma/seed.ts` + `seed-data.ts`)
> **Status Sisa `[RENCANA]`:** Model opsional `SawCalculationSnapshot` (#11), perbaikan drift default SQL `payments.provider` (`'midtrans'` -> `'xendit'`), serta kebijakan RLS & backup/PITR formal Supabase.
> **Sumber Kebenaran Utama:** [`docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md) & [`schema.prisma`](../../backend/prisma/schema.prisma)

---

## 1. Tujuan & Teknologi Basis Data

Basis data ini dirancang untuk mengelola seluruh data transaksional, katalog, autentikasi pengguna berbasis peran, hak akses `e-book`, dan atribut pendukung SPK metode SAW pada proyek E-Book E-Commerce.

- **Database Relasional:** PostgreSQL pada **Supabase**.
- **ORM & Konfigurasi:** **Prisma 7** menggunakan [`prisma.config.ts`](../../backend/prisma.config.ts) dan adapter `@prisma/adapter-pg` pada [`prisma.ts`](../../backend/src/config/prisma.ts).
- **Akses Terpusat:** Seluruh pembacaan dan penulisan database hanya dilakukan oleh **backend Express + TypeScript** melalui Prisma Client. Aplikasi klien (`mobile/ebook_store`, `web/admin-web`, `web/pengunjung-web`) dilarang terhubung langsung ke PostgreSQL.

---

## 2. Batasan Data Transaksional & File Storage

1. **Pemisahan Database dan Storage:** PostgreSQL hanya menyimpan metadata `e-book` dan path referensi file (`Ebook.storagePath` dan `Ebook.coverUrl`). **File PDF tidak pernah disimpan sebagai BLOB di dalam PostgreSQL.**
2. **Bucket Privat PDF:** Seluruh file PDF `e-book` wajib disimpan di Supabase Storage **bucket privat** dan hanya dapat diakses melalui *signed URL* berumur pendek yang diterbitkan backend setelah memvalidasi `EbookAccess`.
3. **Presisi Moneter:** Seluruh kolom uang (`Ebook.price`, `Order.totalAmount`, `OrderItem.unitPrice`, `Payment.amount`, `Transaction.amount`) menggunakan `Decimal(12,2)`.
4. **SAW Hanya di Backend:** Basis data menyediakan data mentah kandidat (`Ebook`), sedangkan perhitungan normalisasi dan skor akhir SAW selalu dijalankan di backend.

---

## 3. Daftar Domain Data (`[ADA]` di `schema.prisma` vs `[RENCANA]`)

### 3.1 Domain Model Aktif pada `schema.prisma` & 4 Migrasi SQL (`[ADA]` — 12 Model)

| Domain Data | Model Prisma | Nama Tabel (`@@map`) | Peran Utama |
| :--- | :--- | :--- | :--- |
| **Pengguna** | `User` | `users` | Menyimpan identitas pengguna (`CUSTOMER` / `ADMIN`) yang tertaut ke `supabaseUserId`. Tidak menyimpan `password_hash`. |
| **Kategori** | `Category` | `categories` | Mengelompokkan `e-book` berdasarkan `name` dan `slug` unik serta status `isActive`. |
| **Penulis** | `Author` | `authors` | Menyimpan master penulis (`name`, `email`, `affiliation`, `bio`, `isActive`) yang berelasi opsional ke `Ebook.authorId` (migrasi `20261203120000_add_authors`). |
| **E-Book** | `Ebook` | `ebooks` | Menyimpan metadata katalog, `authorId` & `author`, `price`, `coverUrl` (`ebook-covers`), `storagePath` (`ebooks-private`), atribut pendukung SAW (`ratingAvg`, `salesCount`, `pageCount`, `publishedYear`), dan `isActive`. |
| **Pesanan** | `Order` | `orders` | Menyimpan header pesanan (`orderNumber`, `totalAmount`, `OrderStatus`, `expiresAt`). |
| **Item Pesanan** | `OrderItem` | `order_items` | Menyimpan rincian `e-book` per pesanan beserta *snapshot* `unitPrice` saat checkout. |
| **Pembayaran** | `Payment` | `payments` | Menyimpan upaya/metode pembayaran, `provider`, nominal, `PaymentStatus`, `externalRef` unik gateway, `qrPayload`, `expiresAt`, dan `paidAt`. |
| **Transaksi** | `Transaction` | `transactions` | Mencatat buku besar transaksi resmi 1-to-1 terhadap `Order` dan `Payment` yang telah terverifikasi. |
| **Hak Akses E-Book** | `EbookAccess` | `ebook_accesses` | Menyimpan izin akses Pelanggan terhadap `e-book` tertentu beserta status pencabutan (`isRevoked`). |
| **Log Audit** | `AuditLog` | `audit_logs` | Mencatat peristiwa keamanan dan mutasi sensitif Admin/webhook (`recordSecurityEvent`). |
| **Kriteria SAW** | `SawCriterion` | `saw_criteria` | Menyimpan konfigurasi dinamis kriteria SAW (`code`, `name`, `field`, `SawCriterionType`, `weight`, `isActive`, `sortOrder`; migrasi `20261126000000_add_saw_criteria`). |
| **Ulasan E-Book** | `EbookReview` | `ebook_reviews` | Menyimpan rating (`1..5`), judul, komentar, dan `isVerifiedPurchase` sebagai sumber perhitungan ulang `Ebook.ratingAvg` (migrasi `20261203000000_add_ebook_reviews`). |

### 3.2 Domain Model Data Warehouse (`schema: dw` — `[ADA]` 8 Model, 3 Enum, Migrasi `20261215000000_add_dw_star_schema`)

Selain 12 tabel OLTP pada schema `public`, basis data PostgreSQL Supabase kini menyediakan schema terpisah **`dw`** bergaya **Star Schema** untuk mendukung Business Intelligence & OLAP (`5 Dimensi`: `DimDate`, `DimCategory`, `DimEbook`, `DimCustomer`, `DimPaymentMethod`; `2 Fakta`: `FactSales`, `FactOrderFunnel`; `1 Metadata`: `EtlRunLog`; serta 3 enum: `RfmSegment`, `EtlRunType`, `EtlRunStatus`). Rincian kamus kolom, diagram Star Schema, dan alur ETL terdokumentasi lengkap pada [`data-warehouse.md`](./data-warehouse.md) dan [`bi-data-warehouse.drawio`](../diagram/06-business-intelligence/bi-data-warehouse.drawio).

### 3.3 Domain Model Rencana (`[RENCANA]` — Belum Ada di `schema.prisma`)

Model berikut **belum tersedia** pada `schema.prisma` dan baru akan ditambahkan apabila keputusan terbuka terkait disahkan:
- **Snapshot & Audit Hasil SAW (`SawCalculationSnapshot` — `[RENCANA]`):** Menyimpan rekam jejak matriks keputusan, skor, dan ranking historis (menunggu Keputusan #11; mencakup opsi versioning historis konfigurasi kriteria SAW).
- **Penerbit Terpisah (`publishers` — `[RENCANA]` opsional):** Belum diperlukan pada model B2C saat ini.

---

## 4. Penjelasan Relasi Utama (`schema.prisma` — 15 Foreign Key)

1. `Category (1) -> (0..N) Ebook` (`onDelete: Restrict`): Kategori yang masih memiliki `e-book` tidak dapat dihapus permanen.
2. `Author (0..1) -> (0..N) Ebook` (`onDelete: Restrict`): Master penulis opsional (`authorId`) yang masih dipakai `e-book` terlindungi dari penghapusan keras.
3. `User (1) -> (0..N) Order`, `Transaction`, `EbookAccess` (`onDelete: Restrict`): Riwayat finansial dan hak akses pengguna tetap terjaga.
4. `Order (1) -> (1..N) OrderItem` (`onDelete: Cascade`) & `Ebook (1) -> (0..N) OrderItem` (`onDelete: Restrict`): Item pesanan ikut terhapus hanya jika draft pesanan dihapus, namun `e-book` yang pernah dipesan tidak dapat dihapus keras (`isActive = false` dipakai untuk arsip).
5. `Order (1) -> (0..N) Payment` (`onDelete: Cascade`): Satu pesanan dapat memiliki lebih dari satu upaya pembayaran jika sebelumnya gagal/kedaluwarsa.
6. `Order (1) -> (0..1) Transaction` & `Payment (1) -> (0..1) Transaction` (`onDelete: Restrict`): Satu pesanan dan satu pembayaran terverifikasi hanya menghasilkan **satu** `Transaction` resmi.
7. `User + Ebook -> EbookAccess` (`@@unique([userId, ebookId])`): Mencegah duplikasi kepemilikan `e-book` yang sama untuk satu Pelanggan.
8. `User (0..1) -> (0..N) AuditLog` (`onDelete: SetNull`): Jejak audit tetap utuh meski aktor sistem bernilai `null` atau dihapus.
9. `User (1) -> (0..N) EbookReview` & `Ebook (1) -> (0..N) EbookReview` (`onDelete: Cascade`, `@@unique([userId, ebookId])`): Setiap pengguna hanya dapat menulis satu ulasan per e-book.

---

## 5. Aturan Integritas Data Inti

- **Harga & Total Backend-Only (`[ADA]`):** `OrderItem.unitPrice` dan `Order.totalAmount` selalu dihitung ulang oleh backend dari `Ebook.price` (termasuk jalur gratis `Rp 0`).
- **Idempotency Webhook & Transaksi Atomik (`[ADA]`):** Pembaruan `Payment.status = VERIFIED`, `Order.status = PAID`, pembuatan `Transaction`, penerbitan `EbookAccess`, dan penambahan `salesCount` dijalankan dalam satu `prisma.$transaction`.
- **Non-Hard-Delete Katalog (`[ADA]`, celah `BR-ACC-06` `[RENCANA]`):** `Ebook` yang sudah memiliki riwayat transaksi diarsipkan dengan `isActive = false` agar `OrderItem` dan `EbookAccess` milik pembeli sebelumnya tetap sah. *(Catatan celah kode `[RENCANA]`: `ebook-access.service.ts:30` masih menolak `!ebook.isActive` dengan `404`.)*
- **Catatan Drift Skema vs Migrasi Awal (`[RENCANA]`):** `20261116000000_init/migration.sql:91` masih menulis `payments.provider DEFAULT 'midtrans'`, sedangkan `schema.prisma:155` menggunakan `@default("xendit")`.
