# Entity Relationship Diagram (ERD)

> **Status Dokumen:** `[ADA]` (Diselaraskan penuh dengan [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) — **12 model**, **4 enum**, **4 migrasi SQL**, **15 FK**, **3 composite unique**, **19 `@@index`**, & **8 SQL `CHECK` constraint**, serta sinkron dengan [`01-design/erd.md`](../01-design/erd.md) & `docs/diagram/03-database/erd-diagrams.drawio`)
> **Catatan Sisa `[RENCANA]`:** Model opsional `SawCalculationSnapshot` (#11), tabel terpisah `publishers`, serta perbaikan drift default SQL `payments.provider` (`'midtrans'` pada init SQL vs `'xendit'` di `schema.prisma:155`).

---

## 1. Diagram ERD (`schema.prisma` — 12 Model `[ADA]`)

```mermaid
erDiagram
    USER ||--o{ ORDER : membuat
    USER ||--o{ TRANSACTION : memiliki
    USER ||--o{ EBOOK_ACCESS : menerima
    USER ||--o{ EBOOK_REVIEW : menulis
    USER |o--o{ AUDIT_LOG : memicu

    CATEGORY ||--o{ EBOOK : mengelompokkan
    AUTHOR |o--o{ EBOOK : menulis_karya

    ORDER ||--|{ ORDER_ITEM : memiliki
    ORDER ||--o{ PAYMENT : memiliki
    ORDER ||--o| TRANSACTION : menghasilkan
    ORDER ||--o{ EBOOK_ACCESS : menerbitkan

    EBOOK ||--o{ ORDER_ITEM : dipesan_dalam
    EBOOK ||--o{ EBOOK_ACCESS : dapat_diakses
    EBOOK ||--o{ EBOOK_REVIEW : menerima_ulasan

    PAYMENT ||--o| TRANSACTION : dikonfirmasi_melalui

    USER {
        uuid id PK
        string supabase_user_id UK
        varchar full_name
        varchar email UK
        varchar phone
        enum role
        boolean is_active
    }

    CATEGORY {
        uuid id PK
        varchar name UK
        varchar slug UK
        boolean is_active
    }

    AUTHOR {
        uuid id PK
        varchar name UK
        varchar email UK
        varchar affiliation
        text bio
        boolean is_active
    }

    EBOOK {
        uuid id PK
        uuid category_id FK
        uuid author_id FK
        varchar title
        varchar author
        decimal price
        text cover_url
        text storage_path
        int page_count
        int published_year
        decimal rating_avg
        int sales_count
        boolean is_active
    }

    ORDER {
        uuid id PK
        uuid user_id FK
        varchar order_number UK
        decimal total_amount
        enum status
        timestamptz expires_at
    }

    ORDER_ITEM {
        uuid id PK
        uuid order_id FK
        uuid ebook_id FK
        decimal unit_price
    }

    PAYMENT {
        uuid id PK
        uuid order_id FK
        varchar provider
        varchar payment_method
        decimal amount
        enum status
        varchar external_ref UK
        jsonb qr_payload
        timestamptz expires_at
        timestamptz paid_at
    }

    TRANSACTION {
        uuid id PK
        uuid order_id FK, UK
        uuid payment_id FK, UK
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
        boolean is_revoked
        timestamptz granted_at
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
        enum type
        decimal weight
        boolean is_active
        int sort_order
    }

    EBOOK_REVIEW {
        uuid id PK
        uuid ebook_id FK
        uuid user_id FK
        int rating
        varchar title
        varchar comment
        boolean is_verified_purchase
    }
```

> **Catatan Storage Privat:** Kolom `EBOOK.storage_path` hanya menyimpan referensi path objek PDF di Supabase Storage **bucket privat** (`ebooks-private`), bukan isi biner/BLOB file PDF; sampul disimpan pada bucket publik (`ebook-covers`).

---

## 2. Ringkasan Primary Key, Foreign Key, Unique Constraint, Indeks & `CHECK` (`[ADA]`)

- **Primary Key (`@id @default(uuid())`):** Seluruh **12 model** menggunakan `UUID` (`@db.Uuid`).
- **Foreign Key (15 relasi):** `Category -> Ebook`, `Author -> Ebook`, `User -> Order/Transaction/EbookAccess/EbookReview/AuditLog`, `Order -> OrderItem/Payment/Transaction/EbookAccess`, `Ebook -> OrderItem/EbookAccess/EbookReview`, `Payment -> Transaction`.
- **Unique Constraint (termasuk 3 Composite Unique):**
  - `User`: `supabaseUserId`, `email`
  - `Category`: `name`, `slug`
  - `Author`: `name`, `email`
  - `Order`: `orderNumber`
  - `OrderItem`: `@@unique([orderId, ebookId])`
  - `Payment`: `externalRef`
  - `Transaction`: `orderId`, `paymentId`, `transactionCode`
  - `EbookAccess`: `@@unique([userId, ebookId])`
  - `SawCriterion`: `code`
  - `EbookReview`: `@@unique([userId, ebookId])`
- **Indeks Eksplisit (19 `@@index`):** `Author(isActive)`, `Ebook(categoryId, authorId, isActive)`, `Order(userId, status, expiresAt)`, `OrderItem(ebookId)`, `Payment(orderId, status)`, `Transaction(userId, recordedAt)`, `EbookAccess(ebookId)`, `AuditLog(actorId, (entityType, entityId), createdAt)`, `SawCriterion(isActive, sortOrder)`, `EbookReview((ebookId, createdAt), (ebookId, rating))`.
- **SQL `CHECK` Constraint (8 constraint di 4 migrasi SQL):** `ebooks.price >= 0`, `ebooks.rating_avg BETWEEN 0 AND 5`, `ebooks.sales_count >= 0`, `orders.total_amount >= 0`, `order_items.unit_price >= 0`, `payments.amount > 0`, `transactions.amount > 0`, `ebook_reviews.rating BETWEEN 1 AND 5`.

---

## 3. Entitas Rencana yang Terpisah (`[RENCANA]`)

Entitas berikut belum ada di `schema.prisma` dan tidak dimasukkan ke diagram aktif di atas:
- `SawCalculationSnapshot` (`[RENCANA]` — Keputusan #11 untuk snapshot historis rekomendasi SAW; model `SawCriterion` sudah `[ADA]` pada diagram di atas).
- Tabel terpisah `publishers` (opsional `[RENCANA]`).
