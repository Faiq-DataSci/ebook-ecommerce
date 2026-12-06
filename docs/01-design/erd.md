# Entity Relationship Diagram (`ERD`)

**Status:** `[ADA]` (definisi 12 model & 4 enum pada [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma), 4 migrasi tersedia; model `Author`, `EbookReview`, `AuditLog`, dan `SawCriterion` sudah ada) | `[RENCANA]` (snapshot SAW dan verifikasi ulang migrasi terbaru di Supabase). Diagram di bawah menampilkan inti transaksi + `Author` & `EbookReview`; `AuditLog` dan `SawCriterion` berdiri sendiri.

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

## 3. Diagram ERD (`[ADA]` di `schema.prisma` / Migrasi `[RENCANA]`)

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
        varchar payment_method
        decimal amount
        PaymentStatus status
        varchar external_ref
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
```

---

## 4. Penjelasan Entitas Inti (`schema.prisma` `[ADA]`, Migrasi `[RENCANA]`)

| Entitas (Tabel) | PK & FK / Constraint Utama | Atribut Inti | Status Implementasi |
|---|---|---|---|
| **`User` (`users`)** | `id` (PK), `supabaseUserId` (UK), `email` (UK) | `fullName`, `phone`, `role` (`UserRole`: `CUSTOMER \| ADMIN`), `isActive` | Model `[ADA]` di `schema.prisma`; migrasi & sinkronisasi runtime `[RENCANA]`. |
| **`Category` (`categories`)** | `id` (PK), `name` (UK), `slug` (UK) | `description`, `isActive` | Model `[ADA]` di `schema.prisma`; migrasi & endpoint `[RENCANA]`. |
| **`Ebook` (`ebooks`)** | `id` (PK), `categoryId` (FK -> `categories.id`, `Restrict`) | `title`, `author`, `description`, `price` (`Decimal(12,2)`), `coverUrl`, `storagePath`, `pageCount`, `publishedYear`, `ratingAvg` (`Decimal(3,2)`), `salesCount`, `isActive` | Model `[ADA]` di `schema.prisma`; migrasi & endpoint `[RENCANA]`. |
| **`Order` (`orders`)** | `id` (PK), `userId` (FK -> `users.id`, `Restrict`), `orderNumber` (UK) | `totalAmount` (`Decimal(12,2)`), `status` (`OrderStatus`: `PENDING \| PAID \| FAILED \| EXPIRED \| CANCELLED`), `expiresAt` | Model `[ADA]` di `schema.prisma`; migrasi & endpoint `[RENCANA]`. |
| **`OrderItem` (`order_items`)** | `id` (PK), `orderId` (FK, `Cascade`), `ebookId` (FK, `Restrict`), `@@unique([orderId, ebookId])` | `unitPrice` (`Decimal(12,2)`) — *snapshot* harga saat checkout | Model `[ADA]` di `schema.prisma`; migrasi & endpoint `[RENCANA]`. |
| **`Payment` (`payments`)** | `id` (PK), `orderId` (FK -> `orders.id`, `Cascade`) | `paymentMethod`, `amount` (`Decimal(12,2)`), `status` (`PaymentStatus`: `PENDING \| VERIFIED \| FAILED \| EXPIRED`), `externalRef`, `paidAt` | Model `[ADA]` di `schema.prisma`; migrasi & webhook `[RENCANA]`. |
| **`Transaction` (`transactions`)** | `id` (PK), `orderId` (FK, UK), `paymentId` (FK, UK), `userId` (FK), `transactionCode` (UK) | `amount` (`Decimal(12,2)`), `recordedAt` | Model `[ADA]` di `schema.prisma`; migrasi & pencatatan atomik `[RENCANA]`. |
| **`EbookAccess` (`ebook_accesses`)** | `id` (PK), `userId` (FK), `ebookId` (FK), `orderId` (FK), `@@unique([userId, ebookId])` | `grantedAt`, `isRevoked` | Model `[ADA]` di `schema.prisma`; migrasi & validasi akses `[RENCANA]`. |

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
| **Snapshot Perhitungan / Hasil Rekomendasi SAW** | `[RENCANA]` | Keputusan #11; belum ada di `schema.prisma`. | |
