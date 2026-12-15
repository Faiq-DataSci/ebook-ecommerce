# Constraint Basis Data (`Database Constraints`)

> **Status Dokumen:** `[ADA]` (Dokumentasi audit constraint pada **12 model**, **4 enum**, **15 FK**, **3 composite unique**, dan **8 SQL `CHECK` constraint**)
> **Sumber Verifikasi:** [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) & 4 migrasi SQL di `backend/prisma/migrations/`
> **Catatan Sisa `[RENCANA]`:** Drift default SQL `payments.provider` (`'midtrans'` di `20261116000000_init` vs `'xendit'` di `schema.prisma:155`), `CHECK` SQL opsional untuk `page_count > 0` / `published_year > 0` (saat ini dijaga Zod), serta verifikasi ulang `prisma migrate deploy` live 2 migrasi 3 Des 2026.

---

## 1. Daftar Constraint Terstruktur

| Entitas | Constraint | Jenis | Implementasi Saat Ini | Alasan | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Semua 12 Model** | `id` (`@id @default(uuid()) @db.Uuid`) | Primary Key | Ada di `schema.prisma` & 4 migrasi SQL | Pengenal unik UUID yang tidak mudah ditebak pada API publik | `[ADA]` |
| **`User`** | `supabaseUserId` (`@unique`), `email` (`@unique`) | Unique Constraint | Ada di `schema.prisma` & init SQL | Mencegah duplikasi akun dan subjek Supabase Auth | `[ADA]` |
| **`User`** | `role` (`UserRole`, default `CUSTOMER`), `isActive` (default `true`) | Enum & Default Value | Ada di `schema.prisma` & init SQL | Membatasi nilai peran hanya `CUSTOMER` atau `ADMIN` | `[ADA]` |
| **`Category`** | `name` (`@unique`), `slug` (`@unique`), `isActive` (default `true`) | Unique & Default Value | Ada di `schema.prisma` & init SQL | Mencegah kategori/slug ganda dan mendukung status aktif | `[ADA]` |
| **`Author`** | `name` (`@unique`), `email` (`@unique`, nullable), `isActive` (default `true`) | Unique & Default Value | Ada di `schema.prisma` & migrasi `20261203120000_add_authors` | Menjaga master penulis unik tanpa duplikasi | `[ADA]` |
| **`Ebook`** | `categoryId -> Category.id` & `authorId -> Author.id` (`onDelete: Restrict`) | Foreign Key & Referential Action | Ada di `schema.prisma` & migrasi SQL | Mencegah hapus kategori/penulis yang masih berelasi dengan e-book | `[ADA]` |
| **`Ebook`** | `ratingAvg` (default `0`), `salesCount` (default `0`), `isActive` (default `true`) | Default & Not-Null | Ada di `schema.prisma` & init SQL | Menjamin atribut numerik SAW memiliki nilai awal aman | `[ADA]` |
| **`Order`** | `orderNumber` (`@unique`), `status` (`OrderStatus`, default `PENDING`), `userId -> User.id` (`Restrict`) | Unique, Enum, Default, FK | Ada di `schema.prisma` & init SQL | Nomor pesanan unik, status terkontrol enum, riwayat user terlindungi | `[ADA]` |
| **`OrderItem`** | `@@unique([orderId, ebookId])` | Composite Unique | Ada di `schema.prisma` & init SQL | Satu e-book tidak boleh muncul dua kali dalam satu pesanan | `[ADA]` |
| **`OrderItem`** | `orderId -> Order.id` (`Cascade`), `ebookId -> Ebook.id` (`Restrict`) | FK & Referential Action | Ada di `schema.prisma` & init SQL | Item ikut terhapus bila draft pesanan dihapus, tetapi e-book bertransaksi terlindungi | `[ADA]` |
| **`Payment`** | `status` (`PaymentStatus`, default `PENDING`), `externalRef` (`@unique`), `provider` (`@default("xendit")`), `orderId -> Order.id` (`Cascade`) | Enum, Unique, Default, FK | Ada di `schema.prisma` & init SQL *(catatan drift: init SQL masih `DEFAULT 'midtrans'`)* | Membatasi status pembayaran, menjamin idempotensi referensi eksternal, dan menautkan ke pesanan | `[ADA]` *(drift default `provider` `[RENCANA]`)* |
| **`Transaction`** | `orderId` (`@unique`), `paymentId` (`@unique`), `transactionCode` (`@unique`) | Unique Constraint (1-to-1) | Ada di `schema.prisma` & init SQL | Menjamin 1 pesanan & 1 pembayaran hanya menghasilkan 1 transaksi resmi | `[ADA]` |
| **`Transaction`** | `orderId`, `paymentId`, `userId` (`onDelete: Restrict`) | FK & Referential Action | Ada di `schema.prisma` & init SQL | Melindungi buku besar transaksi keuangan dari penghapusan | `[ADA]` |
| **`EbookAccess`** | `@@unique([userId, ebookId])` | Composite Unique | Ada di `schema.prisma` & init SQL | Satu Pelanggan hanya memiliki satu rekaman hak akses per e-book | `[ADA]` |
| **`EbookAccess`** | `userId`, `ebookId`, `orderId` (`onDelete: Restrict`), `isRevoked` (default `false`) | FK, Referential Action, Default | Ada di `schema.prisma` & init SQL | Menjaga jejak kepemilikan dan mendukung pencabutan akses | `[ADA]` |
| **`AuditLog`** | `actorId -> User.id` (`onDelete: SetNull`) | Foreign Key & Referential Action | Ada di `schema.prisma` & init SQL | Mempertahankan log audit walaupun akun aktor dihapus/tidak ada | `[ADA]` |
| **`SawCriterion`** | `code` (`@unique`), `type` (`SawCriterionType`), `weight` (`Decimal(6,4)`), `Σ weight = 1.0`, `weight > 0` | Unique, Enum, & Validasi Backend | Ada di `schema.prisma`, migrasi `20261126000000_add_saw_criteria`, Zod, & `saw.service.ts` | Menjamin konfigurasi kriteria SAW unik dan skor preferensi valid pada `[0, 1]` | `[ADA]` *(penguncian final #9 `[RENCANA]`)* |
| **`EbookReview`** | `@@unique([userId, ebookId])`, `ebookId`/`userId` (`Cascade`), `CHECK ("rating" >= 1 AND "rating" <= 5)` | Composite Unique, FK, & SQL `CHECK` (#8) | Ada di `schema.prisma` & migrasi `20261203000000_add_ebook_reviews` | Satu ulasan per user per e-book dengan rating bintang `1..5` valid | `[ADA]` |
| **`Ebook`, `Order`, `OrderItem`, `Payment`, `Transaction`** | `ebooks.price >= 0`, `orders.total_amount >= 0`, `order_items.unit_price >= 0`, `payments.amount > 0`, `transactions.amount > 0` | **5 SQL `CHECK` Constraint Moneter** (#1, #4–#7) | Ada di `20261116000000_init/migration.sql:255-270` + Zod backend | Mencegah nilai uang negatif (dan nominal `<= 0` pada `payments`/`transactions`) di level DB | `[ADA]` |
| **`Ebook`** | `ebooks.rating_avg BETWEEN 0 AND 5`, `ebooks.sales_count >= 0`; opsional `pageCount > 0`, `publishedYear > 0` | **2 SQL `CHECK` Constraint SAW** (#2, #3) + Validasi Zod | `rating_avg` & `sales_count` ada di init SQL; `pageCount`/`publishedYear` dijaga Zod (belum ada `CHECK` SQL) | Menjaga validitas matriks keputusan SAW di level DB & aplikasi | `[ADA]` sebagian (`CHECK` `page_count`/`published_year` `[RENCANA]`) |
