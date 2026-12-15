# Strategi Indeks Basis Data (`Database Indexing`)

> **Status Dokumen:** `[ADA]` (Dokumentasi verifikasi indeks)
> **Sumber Verifikasi:** [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma)

---

## 1. Indeks yang Sudah Terdefinisi pada `schema.prisma` & 4 Migrasi SQL (`[ADA]` — 19 `@@index` + Indeks Unik)

Selain indeks otomatis dari Primary Key (`@id`) dan Unique Constraint lainnya, berikut seluruh **19 `@@index` eksplisit** (serta indeks unik `payments.external_ref`) yang telah didefinisikan pada `schema.prisma` dan 4 migrasi SQL di `backend/prisma/migrations/`:

| Tabel | Kolom Indeks | Jenis | Tujuan Query | Bukti Schema | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `authors` | `is_active` (`isActive`) | B-Tree Index (`@@index`) | Mempercepat filter daftar penulis aktif di Admin & katalog | `@@index([isActive])` pada model `Author` | `[ADA]` |
| `ebooks` | `category_id` (`categoryId`) | B-Tree Index (`@@index`) | Mempercepat filter katalog berdasarkan kategori | `@@index([categoryId])` pada model `Ebook` | `[ADA]` |
| `ebooks` | `author_id` (`authorId`) | B-Tree Index (`@@index`) | Mempercepat relasi/filter e-book berdasarkan master penulis | `@@index([authorId])` pada model `Ebook` | `[ADA]` |
| `ebooks` | `is_active` (`isActive`) | B-Tree Index (`@@index`) | Mempercepat pengambilan e-book aktif untuk katalog publik & kandidat SAW | `@@index([isActive])` pada model `Ebook` | `[ADA]` |
| `orders` | `user_id` (`userId`) | B-Tree Index (`@@index`) | Mempercepat riwayat pesanan milik Pelanggan | `@@index([userId])` pada model `Order` | `[ADA]` |
| `orders` | `status` | B-Tree Index (`@@index`) | Mempercepat filter pesanan (`PENDING`, `PAID`, dll.) di Admin Web | `@@index([status])` pada model `Order` | `[ADA]` |
| `orders` | `expires_at` (`expiresAt`) | B-Tree Index (`@@index`) | Mempercepat pengecekan pesanan `PENDING` kedaluwarsa | `@@index([expiresAt])` pada model `Order` | `[ADA]` |
| `order_items` | `ebook_id` (`ebookId`) | B-Tree Index (`@@index`) | Mempercepat agregasi penjualan per e-book dan cek ketergantungan FK | `@@index([ebookId])` pada model `OrderItem` | `[ADA]` |
| `payments` | `order_id` (`orderId`) | B-Tree Index (`@@index`) | Mempercepat pencarian riwayat pembayaran suatu pesanan | `@@index([orderId])` pada model `Payment` | `[ADA]` |
| `payments` | `status` | B-Tree Index (`@@index`) | Mempercepat filter status pembayaran di Admin & sinkronisasi | `@@index([status])` pada model `Payment` | `[ADA]` |
| `payments` | `external_ref` (`externalRef`) | Unique B-Tree Index (`@unique`) | Pencarian cepat & idempotensi webhook berdasarkan referensi gateway | `@unique` pada `Payment.externalRef` | `[ADA]` |
| `transactions` | `user_id` (`userId`) | B-Tree Index (`@@index`) | Mempercepat riwayat transaksi keuangan Pelanggan | `@@index([userId])` pada model `Transaction` | `[ADA]` |
| `transactions` | `recorded_at` (`recordedAt`) | B-Tree Index (`@@index`) | Mempercepat filter rentang tanggal laporan penjualan Admin | `@@index([recordedAt])` pada model `Transaction` | `[ADA]` |
| `ebook_accesses` | `ebook_id` (`ebookId`) | B-Tree Index (`@@index`) | Mempercepat pengecekan kepemilikan & audit akses per e-book | `@@index([ebookId])` pada model `EbookAccess` | `[ADA]` |
| `audit_logs` | `actor_id` (`actorId`) | B-Tree Index (`@@index`) | Mempercepat penelusuran audit berdasarkan aktor | `@@index([actorId])` pada model `AuditLog` | `[ADA]` |
| `audit_logs` | `(entity_type, entity_id)` | Composite B-Tree Index (`@@index`) | Mempercepat pencarian riwayat audit untuk entitas spesifik | `@@index([entityType, entityId])` pada model `AuditLog` | `[ADA]` |
| `audit_logs` | `created_at` (`createdAt`) | B-Tree Index (`@@index`) | Mempercepat pengurutan/filter log audit kronologis | `@@index([createdAt])` pada model `AuditLog` | `[ADA]` |
| `saw_criteria` | `(is_active, sort_order)` | Composite B-Tree Index (`@@index`) | Mempercepat pengambilan kriteria SAW aktif terurut | `@@index([isActive, sortOrder])` pada model `SawCriterion` | `[ADA]` |
| `ebook_reviews` | `(ebook_id, created_at)` | Composite B-Tree Index (`@@index`) | Mempercepat daftar ulasan terbaru per e-book | `@@index([ebookId, createdAt])` pada model `EbookReview` | `[ADA]` |
| `ebook_reviews` | `(ebook_id, rating)` | Composite B-Tree Index (`@@index`) | Mempercepat agregasi distribusi & rata-rata rating per e-book | `@@index([ebookId, rating])` pada model `EbookReview` | `[ADA]` |

---

## 2. Rencana Indeks Tambahan di Masa Depan (`[RENCANA]`)

Indeks berikut **belum ada** di `schema.prisma` dan baru dipertimbangkan bila volume data atau pola query membutuhkannya:

| Tabel | Kolom Indeks Usulan | Jenis | Tujuan Query | Bukti Schema | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ebooks` | `(is_active, category_id)` | Composite Index | Filter kategori pada katalog aktif dalam satu indeks gabungan | Belum ada | `[RENCANA]` |
| `ebooks` | `title` / GIN trigram (`pg_trgm`) | Text / Search Index | Pencarian teks judul/penulis pada katalog besar | Belum ada | `[RENCANA]` |
| `saw_calculation_snapshots` `[RENCANA]` | `executed_at` | B-Tree Index | Audit riwayat perhitungan SAW terbaru di Admin Web | Model belum ada (#11) | `[RENCANA]` |
