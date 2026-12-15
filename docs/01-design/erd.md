# Entity Relationship Diagram (`ERD`)

**Status:** `[ADA]` (definisi multi-schema `["public", "dw"]` pada [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) mencakup **12 model & 4 enum OLTP** di schema `public` ditambah **8 model & 3 enum Data Warehouse Star Schema** di schema `dw`, dengan **5 migrasi SQL** seluruhnya terdeploy ke PostgreSQL Supabase per 15 Desember 2026) | `[RENCANA]` (snapshot historis SAW #11). Diagram di bawah menampilkan inti transaksional `public`; diagram Star Schema Data Warehouse tersedia pada [`docs/04-database/data-warehouse.md`](../04-database/data-warehouse.md) dan [`docs/diagram/06-business-intelligence/bi-data-warehouse.drawio`](../diagram/06-business-intelligence/bi-data-warehouse.drawio).

---

## 1. Tujuan ERD

Dokumen ini memodelkan struktur basis data relasional pada PostgreSQL Supabase untuk memastikan integritas transaksi e-commerce `e-book`, kontrol hak akses PDF, serta kesiapan data atribut bagi perhitungan `SPK SAW` di `backend/`.

---

## 2. Konvensi Relasi & Cardinality

- **Primary Key (`PK`):** Seluruh entitas inti menggunakan tipe `UUID` (`@default(uuid())`) untuk menghindari enumerasi ID berurutan pada API publik.
- **Notasi `erDiagram` Mermaid:**
  - `||--o{` : satu ke nol atau banyak (`1` ke `0..N`)
  - `||--|{` : satu ke satu atau lebih (`1` ke `1..N`)
  - `||--o|` : satu ke nol atau satu (`1` ke `0..1`)

---

## 3. Diagram ERD (`[ADA]` — 12 Model, 4 Enum, & 4 Migrasi SQL)

```mermaid
erDiagram
    USER ||--o{ ORDER : "membuat (1..0..N)"
    USER ||--o{ TRANSACTION : "memiliki (1..0..N)"
    USER ||--o{ EBOOK_ACCESS : "memperoleh (1..0..N)"

    CATEGORY ||--o{ EBOOK : "mengelompokkan (1..0..N)"

    ORDER ||--|{ ORDER_ITEM : "memiliki (1..1..N)"
    EBOOK ||--o{ ORDER_ITEM : "dipesan_dalam (1..0..N)"

    ORDER ||--o{ PAYMENT : "dibayar_melalui (1..0..N)"
    ORDER ||--o| TRANSACTION : "menghasilkan (1..0..1)"
    PAYMENT ||--o| TRANSACTION : "memvalidasi (1..0..1)"

    ORDER ||--o{ EBOOK_ACCESS : "mengaktifkan (1..0..N)"
    EBOOK ||--o{ EBOOK_ACCESS : "dapat_diakses (1..0..N)"

    AUTHOR |o--o{ EBOOK : "menulis (0..1..0..N)"
    USER ||--o{ EBOOK_REVIEW : "menulis (1..0..N)"
    EBOOK ||--o{ EBOOK_REVIEW : "diulas (1..0..N)"
    USER |o--o{ AUDIT_LOG : "mencatat (0..1..0..N)"

    AUTHOR {
        uuid id PK
        varchar name UK
        varchar email UK
        varchar affiliation
        text bio
        boolean is_active
    }

    EBOOK_REVIEW {
        uuid id PK
        uuid ebook_id FK
        uuid user_id FK
        int rating
        varchar title
        varchar comment
        boolean is_verified_purchase
        timestamptz created_at
        timestamptz updated_at
    }
    USER {
        uuid id PK
        string supabase_user_id UK
        varchar full_name
        varchar email UK
        varchar phone
        UserRole role
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    CATEGORY {
        uuid id PK
        varchar name UK
        varchar slug UK
        text description
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    EBOOK {
        uuid id PK
        uuid category_id FK
        uuid author_id FK
        varchar title
        varchar author
        text description
        decimal price
        text cover_url
        text storage_path
        int page_count
        int published_year
        decimal rating_avg
        int sales_count
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    ORDER {
        uuid id PK
        uuid user_id FK
        varchar order_number UK
        decimal total_amount
        OrderStatus status
        timestamptz expires_at
        timestamptz created_at
        timestamptz updated_at
    }

    ORDER_ITEM {
        uuid id PK
        uuid order_id FK
        uuid ebook_id FK
        decimal unit_price
        timestamptz created_at
    }

    PAYMENT {
        uuid id PK
        uuid order_id FK
        varchar provider
        varchar payment_method
        decimal amount
        PaymentStatus status
        varchar external_ref UK
        jsonb qr_payload
        timestamptz expires_at
        timestamptz paid_at
        timestamptz created_at
        timestamptz updated_at
    }

    TRANSACTION {
        uuid id PK
        uuid order_id FK,UK
        uuid payment_id FK,UK
        uuid user_id FK
        varchar transaction_code UK
        decimal amount
        timestamptz recorded_at
    }

    EBOOK_ACCESS {
        uuid id PK
        uuid user_id FK
        uuid ebook_id FK
        uuid order_id FK
        timestamptz granted_at
        boolean is_revoked
    }

    AUDIT_LOG {
        uuid id PK
        uuid actor_id FK
        varchar action
        varchar entity_type
        varchar entity_id
        jsonb metadata
        timestamptz created_at
    }

    SAW_CRITERION {
        uuid id PK
        varchar code UK
        varchar name
        varchar field
        SawCriterionType type
        decimal weight
        boolean is_active
        varchar description
        int sort_order
        timestamptz created_at
        timestamptz updated_at
    }
```

---

## 4. Penjelasan Entitas Inti (`[ADA]` — `schema.prisma`, 4 Migrasi SQL, & Endpoint Aktual)

| Entitas (Tabel) | PK & FK / Constraint Utama | Atribut Inti | Status Implementasi |
|---|---|---|---|
| **`User` (`users`)** | `id` (PK), `supabaseUserId` (UK), `email` (UK) | `fullName`, `phone`, `role` (`UserRole`: `CUSTOMER \| ADMIN`), `isActive` | `[ADA]` (migrasi `init`, `/auth/sync`, `/users/me`, `/admin/customers*`). |
| **`Category` (`categories`)** | `id` (PK), `name` (UK), `slug` (UK) | `description`, `isActive` | `[ADA]` (migrasi `init`, `/categories`, `/admin/categories*`). |
| **`Ebook` (`ebooks`)** | `id` (PK), `categoryId` (FK -> `categories.id`, `Restrict`), `authorId` (FK opsional -> `authors.id`, `Restrict`) | `title`, `author`, `description`, `price` (`Decimal(12,2)`), `coverUrl`, `storagePath`, `pageCount`, `publishedYear`, `ratingAvg` (`Decimal(3,2)`), `salesCount`, `isActive` | `[ADA]` (migrasi `init` & `add_authors`, `/ebooks*`, `/admin/ebooks*` termasuk `upload-cover`, `upload-pdf`, `upload-pdf-url`). |
| **`Order` (`orders`)** | `id` (PK), `userId` (FK -> `users.id`, `Restrict`), `orderNumber` (UK) | `totalAmount` (`Decimal(12,2)`), `status` (`OrderStatus`: `PENDING \| PAID \| FAILED \| EXPIRED \| CANCELLED`), `expiresAt` | `[ADA]` (migrasi `init`, `/orders*` termasuk jalur gratis Rp 0 & `/cancel`, `/admin/orders*`). |
| **`OrderItem` (`order_items`)** | `id` (PK), `orderId` (FK, `Cascade`), `ebookId` (FK, `Restrict`), `@@unique([orderId, ebookId])` | `unitPrice` (`Decimal(12,2)`) — *snapshot* harga saat checkout | `[ADA]` (migrasi `init`, `order.repository.ts`). |
| **`Payment` (`payments`)** | `id` (PK), `orderId` (FK -> `orders.id`, `Cascade`), `externalRef` (UK), `CHECK (amount > 0)` | `provider` *(drift: SQL `init` `'midtrans'` vs schema `'xendit'`)*, `paymentMethod`, `amount` (`Decimal(12,2)`), `status` (`PaymentStatus`: `PENDING \| VERIFIED \| FAILED \| EXPIRED`), `externalRef`, `qrPayload`, `expiresAt`, `paidAt` | `[ADA]` (migrasi `init`, Xendit Dynamic QRIS, `/payments/webhook`, `/payments/demo-qris/*`, `/admin/payments`). |
| **`Transaction` (`transactions`)** | `id` (PK), `orderId` (FK, UK), `paymentId` (FK, UK), `userId` (FK), `transactionCode` (UK), `CHECK (amount > 0)` | `amount` (`Decimal(12,2)`), `recordedAt` | `[ADA]` (migrasi `init`, `prisma.$transaction`, `/transactions/my`, `/admin/transactions`, `/admin/reports/sales`). |
| **`EbookAccess` (`ebook_accesses`)** | `id` (PK), `userId` (FK), `ebookId` (FK), `orderId` (FK), `@@unique([userId, ebookId])` | `grantedAt`, `isRevoked` | `[ADA]` (migrasi `init`, `/ebooks/:id/access-url` TTL 300s, `/admin/accesses/:id`, `/admin/orders/:id/access`; *gap baca arsip `BR-ACC-06` `[RENCANA]`*). |

### Penegasan Relasi Bisnis Penting
1. Satu **Pelanggan** (`User`) dapat membuat banyak **Pesanan** (`Order`).
2. Satu **Pesanan** (`Order`) memiliki satu atau lebih **Item Pesanan** (`OrderItem`), dan setiap `OrderItem` merujuk tepat satu **E-Book** (`Ebook`).
3. Satu **Pesanan** (`Order`) dapat memiliki catatan **Pembayaran** (`Payment`) sesuai rancangan (mendukung percobaan ulang bila pembayaran sebelumnya gagal/kedaluwarsa), namun hanya satu `Payment` terverifikasi (`VERIFIED`) yang menghasilkan tepat satu **Transaksi** (`Transaction`, `1-to-1`).
4. Pembayaran yang terverifikasi secara atomik mencatat `Transaction` dan menerbitkan **Hak Akses** (`EbookAccess`) untuk pengguna yang memenuhi ketentuan pembayaran (`Order -> PAID`).
5. Satu **Kategori** (`Category`) mengelompokkan banyak **E-Book** (`Ebook`); satu **E-Book** dapat muncul pada banyak `OrderItem` dan banyak `EbookAccess`.

---

## 5. Aturan Integritas Data Penting

1. **Snapshot Harga (`OrderItem.unitPrice`):** Perubahan harga pada `Ebook.price` oleh Admin tidak memengaruhi nilai pesanan yang sudah dibuat.
2. **Non-Hard-Delete:** Relasi `onDelete: Restrict` pada `Category -> Ebook`, `Ebook -> OrderItem`, dan `EbookAccess` mencegah penghapusan permanen data yang memiliki riwayat transaksi; penonaktifan katalog menggunakan `isActive = false`.
3. **Anti-Duplikasi Akses & Transaksi:** `@@unique([userId, ebookId])` pada `EbookAccess` mencegah duplikasi izin per judul, sedangkan `orderId @unique` & `paymentId @unique` pada `Transaction` menjaga idempotensi *webhook*.
4. **Presisi Moneter:** Seluruh nilai uang menggunakan `Decimal(12,2)` pada PostgreSQL.
5. **Sinkronisasi Dokumen Lama:** Dokumen `docs/04-database/` lama masih menyebut tabel `customers`, `admins`, dan `order_details`; ERD ini mengikuti [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) (`users` dan `order_items`) sebagai acuan terkini.

---

## 6. Entitas Lanjutan

| Entitas | Status | Catatan |
|---|---|---|
| **`Author` (`authors`)** | `[ADA]` | Migrasi `20261203120000_add_authors`; `Ebook.authorId` opsional (`Restrict`), kolom teks `Ebook.author` dipertahankan. CRUD via `/api/v1/admin/authors`. |
| **`EbookReview` (`ebook_reviews`)** | `[ADA]` | Migrasi `20261203000000_add_ebook_reviews`; `@@unique([userId, ebookId])` (satu ulasan per pengguna per e-book), `rating` 1–5, `isVerifiedPurchase` diisi dari `EbookAccess` aktif, `ratingAvg` dihitung ulang saat upsert/hapus. Pembatasan hanya-pembeli-sah & moderasi `[RENCANA]` (Keputusan #6). |
| **`SawCriterion` (`saw_criteria`)** | `[ADA]` | Migrasi `20261126000000_add_saw_criteria`; bobot dikelola Admin via `/api/v1/admin/saw/weights`. |
| **`AuditLog` (`audit_logs`)** | `[ADA]` | Ada di `schema.prisma` & migrasi `init`. |
| **Snapshot Perhitungan / Hasil Rekomendasi SAW** | `[RENCANA]` | Keputusan #11; belum ada di `schema.prisma`. |
