# Class Diagram & Model Data

**Status:** `[ADA]` (definisi **12 model & 4 enum** pada [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) lulus `prisma validate`, **4 migrasi SQL** ter-commit di `backend/prisma/migrations/`, serta sinkron dengan [`uml-diagrams.drawio`](../diagram/02-uml/uml-diagrams.drawio) halaman `Class Diagram` per 10 Des 2026) | `[RENCANA]` (model `SawCalculationSnapshot` Keputusan #11, migrasi perbaikan drift `payments.provider DEFAULT 'midtrans'` -> `'xendit'`, serta verifikasi deploy ulang 2 migrasi terbaru di Supabase live).

Dokumen ini memodelkan struktur kelas entitas domain beserta relasi, kardinalitas, tipe data, enum status, dan aturan integritas data.

> **Keterangan Singkatan:** **PK** = *Primary Key*; **FK** = *Foreign Key*; **UK** = *Unique Key*; **UUID** = *Universally Unique Identifier*; **SAW** = *Simple Additive Weighting*; **ERD** = *Entity Relationship Diagram*.

---

## 1. Diagram Kelas Entitas Aktual (`[ADA]` — 12 Model, 4 Enum, & 4 Migrasi SQL)

**Deskripsi:** Merepresentasikan seluruh **12 model domain** dan **4 enum** aktual yang telah didefinisikan pada `backend/prisma/schema.prisma` serta dimigrasikan melalui 4 migrasi SQL (`20261116000000_init`, `20261126000000_add_saw_criteria`, `20261203000000_add_ebook_reviews`, `20261203120000_add_authors`).

```mermaid
classDiagram
    class UserRole {
        <<enumeration>>
        CUSTOMER
        ADMIN
    }

    class OrderStatus {
        <<enumeration>>
        PENDING
        PAID
        FAILED
        EXPIRED
        CANCELLED
    }

    class PaymentStatus {
        <<enumeration>>
        PENDING
        VERIFIED
        FAILED
        EXPIRED
    }

    class SawCriterionType {
        <<enumeration>>
        BENEFIT
        COST
    }

    class User {
        +UUID id PK
        +String supabaseUserId UK
        +String fullName
        +String email UK
        +String? phone
        +UserRole role
        +Boolean isActive
        +DateTime createdAt
        +DateTime updatedAt
    }

    class Category {
        +UUID id PK
        +String name UK
        +String slug UK
        +String? description
        +Boolean isActive
        +DateTime createdAt
        +DateTime updatedAt
    }

    class Author {
        +UUID id PK
        +String name UK
        +String? email UK
        +String affiliation
        +String? bio
        +Boolean isActive
        +DateTime createdAt
        +DateTime updatedAt
    }

    class Ebook {
        +UUID id PK
        +UUID categoryId FK
        +UUID? authorId FK
        +String title
        +String author
        +String description
        +Decimal price
        +String? coverUrl
        +String storagePath
        +Int? pageCount
        +Int? publishedYear
        +Decimal ratingAvg
        +Int salesCount
        +Boolean isActive
        +DateTime createdAt
        +DateTime updatedAt
    }

    class EbookReview {
        +UUID id PK
        +UUID ebookId FK
        +UUID userId FK
        +Int rating "1..5"
        +String title
        +String comment
        +Boolean isVerifiedPurchase
        +DateTime createdAt
        +DateTime updatedAt
    }

    class Order {
        +UUID id PK
        +UUID userId FK
        +String orderNumber UK
        +Decimal totalAmount
        +OrderStatus status
        +DateTime expiresAt
        +DateTime createdAt
        +DateTime updatedAt
    }

    class OrderItem {
        +UUID id PK
        +UUID orderId FK
        +UUID ebookId FK
        +Decimal unitPrice
        +DateTime createdAt
    }

    class Payment {
        +UUID id PK
        +UUID orderId FK
        +String provider
        +String paymentMethod
        +Decimal amount
        +PaymentStatus status
        +String? externalRef UK
        +Json? qrPayload
        +DateTime? expiresAt
        +DateTime? paidAt
        +DateTime createdAt
        +DateTime updatedAt
    }

    class Transaction {
        +UUID id PK
        +UUID orderId FK,UK
        +UUID paymentId FK,UK
        +UUID userId FK
        +String transactionCode UK
        +Decimal amount
        +DateTime recordedAt
    }

    class EbookAccess {
        +UUID id PK
        +UUID userId FK
        +UUID ebookId FK
        +UUID orderId FK
        +DateTime grantedAt
        +Boolean isRevoked
    }

    class AuditLog {
        +UUID id PK
        +UUID? actorId FK
        +String action
        +String entityType
        +String? entityId
        +Json? metadata
        +DateTime createdAt
    }

    class SawCriterion {
        +UUID id PK
        +String code UK
        +String name
        +String field
        +SawCriterionType type
        +Decimal weight
        +Boolean isActive
        +String? description
        +Int sortOrder
        +DateTime createdAt
        +DateTime updatedAt
    }

    Category "1" --> "0..*" Ebook : mengelompokkan
    Author "0..1" --> "0..*" Ebook : menulis
    User "1" --> "0..*" Order : membuat
    User "1" --> "0..*" Transaction : memiliki
    User "1" --> "0..*" EbookAccess : memperoleh
    User "1" --> "0..*" EbookReview : menulis
    User "0..1" --> "0..*" AuditLog : mencatat
    Ebook "1" --> "0..*" EbookReview : diulas
    Order "1" *-- "1..*" OrderItem : berisi
    Ebook "1" --> "0..*" OrderItem : dipesan pada
    Order "1" --> "0..*" Payment : dibayar melalui
    Order "1" --> "0..1" Transaction : menghasilkan
    Payment "1" --> "0..1" Transaction : memvalidasi
    Order "1" --> "0..*" EbookAccess : mengaktifkan
    Ebook "1" --> "0..*" EbookAccess : diakses melalui
```

---

## 2. Entitas Lanjutan yang Masih `[RENCANA]` (Belum Ada di `schema.prisma`)

Entitas berikut **belum** didefinisikan di `backend/prisma/schema.prisma` dan **tidak boleh** diklaim sebagai implementasi aktif sebelum Keputusan #11 ditetapkan:

```mermaid
classDiagram
    class SawCalculationSnapshot {
        <<[RENCANA] - Keputusan #11>>
        +UUID id PK
        +UUID? requestedByUserId FK
        +Json weightsSnapshot
        +Json resultsSnapshot
        +DateTime createdAt
    }
```

*(Catatan: `SawCriterion` — sebelumnya disebut `SawCriterionConfig` — dan `EbookReview` telah diimplementasikan penuh di `schema.prisma` dan dipindahkan ke Bagian 1.)*

---

## 3. Ringkasan Relasi, Kardinalitas, & Aturan Integritas Data

| Relasi / Entitas | Kardinalitas & Constraint | Aturan Integritas (`schema.prisma` `[ADA]`) |
|---|---|---|
| **User (`users`)** | `supabaseUserId` (`UNIQUE`), `email` (`UNIQUE`) | Autentikasi dikelola Supabase Auth (Keputusan #2 `[ADA]`); tidak menyimpan `password_hash` di database aplikasi. |
| **Category -> Ebook** | `1` ke `0..*` (`onDelete: Restrict`) | Kategori yang masih memiliki e-book tidak dapat dihapus permanen. |
| **Author -> Ebook** | `0..1` ke `0..*` (`onDelete: Restrict`), `Author.name` & `email` (`UNIQUE`) | Penulis terpisah pada tabel `authors` (`20261203120000_add_authors`); penulis yang masih dirujuk e-book tidak dapat dihapus permanen. |
| **User & Ebook -> EbookReview** | `@@unique([userId, ebookId])`, `onDelete: Cascade`, `CHECK (rating 1..5)` | Satu ulasan per pengguna per e-book (`20261203000000_add_ebook_reviews`); memperbarui `Ebook.ratingAvg` otomatis. |
| **Order -> OrderItem** | `1` ke `1..*` (`onDelete: Cascade`), `@@unique([orderId, ebookId])` | Satu e-book hanya muncul sekali per pesanan; `unitPrice` (`Decimal(12,2)`) menyimpan *snapshot* harga saat checkout. |
| **Ebook -> OrderItem** | `1` ke `0..*` (`onDelete: Restrict`) | Ebook yang pernah dipesan tidak boleh di-hard-delete; gunakan arsip (`isActive = false`). |
| **Order -> Payment** | `1` ke `0..*` (`onDelete: Cascade`), `externalRef` (`UNIQUE`), `CHECK (amount > 0)` | Satu pesanan dapat memiliki beberapa percobaan pembayaran; menyimpan `provider`, `qrPayload`, `expiresAt`. *(Drift migrasi: init SQL `DEFAULT 'midtrans'` vs schema `@default("xendit")`).* |
| **Order / Payment -> Transaction** | `1` ke `0..1` (`orderId @unique`, `paymentId @unique`, `onDelete: Restrict`) | Menjamin satu pesanan lunas hanya menghasilkan tepat satu `Transaction` resmi (anti-duplikasi webhook). |
| **User & Ebook -> EbookAccess** | `@@unique([userId, ebookId])` (`onDelete: Restrict`) | Satu pelanggan hanya memiliki satu catatan izin aktif per judul; pencabutan akses memakai `isRevoked = true`. |
| **User -> AuditLog** | `0..1` ke `0..*` (`onDelete: SetNull`) | Mencatat kejadian keamanan dan mutasi administratif sensitif (`audit-logger.ts`) tanpa kehilangan log bila aktor dihapus. |
| **SawCriterion (`saw_criteria`)** | `code` (`UNIQUE`), `@@index([isActive, sortOrder])`, `weight` `Decimal(6,4)` | Menyimpan kriteria & bobot dinamis SAW (`20261126000000_add_saw_criteria`); validasi `w_j > 0` & `Σw_j = 1.0` di backend. |
| **Presisi Moneter & SAW** | `price`, `totalAmount`, `unitPrice`, `amount` -> `Decimal(12,2)`; `ratingAvg` -> `Decimal(3,2)` | Menghindari galat pembulatan *floating-point* pada transaksi keuangan; 8 SQL `CHECK` constraints aktif. |

> **Catatan Sinkronisasi Dokumen:** Dokumen lama pada `docs/04-database/` (`data-dictionary.md`, `erd.md`) masih menyebut tabel `customers`, `admins`, dan `order_details`. Desain pada dokumen ini mengikuti [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) (`users` dan `order_items`) sebagai acuan terkini.
