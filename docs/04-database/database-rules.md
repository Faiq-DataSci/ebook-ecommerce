# Aturan Integritas & Bisnis Basis Data (`Database Rules`)

> **Status Dokumen:** `[ADA]` (Dokumentasi aturan database & penegakan runtime pada `schema.prisma`, 4 migrasi SQL, 8 SQL `CHECK`, & 10 modul backend) | **Sisa `[RENCANA]`:** Penguncian final #5/#9 (`DB-R15`), celah kode `BR-ACC-06` (`DB-R12`), drift default `payments.provider`, & verifikasi deploy ulang 2 migrasi 3 Des.

---

## 1. Tabel Aturan Integritas Basis Data

| ID | Aturan | Entitas Terkait | Validasi Backend/Database | Dampak Bila Dilanggar | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DB-R01** | **Email pengguna unik** | `User` | `@unique` pada `User.email` (`schema.prisma` + init SQL) & `/auth/sync` | Error duplikasi (`P2002` / `409 Conflict`) | `[ADA]` |
| **DB-R02** | **`supabaseUserId` unik** | `User` | `@unique` pada `User.supabaseUserId` (`schema.prisma` + init SQL) | Mencegah akun ganda untuk satu subjek Supabase Auth | `[ADA]` |
| **DB-R03** | **Role pengguna hanya sesuai enum** | `User` | Enum PostgreSQL `UserRole` (`CUSTOMER \| ADMIN`) + Zod | Input role tidak valid ditolak DB/Zod | `[ADA]` |
| **DB-R04** | **Kategori memiliki nama dan slug unik** | `Category` | `@unique` pada `Category.name` & `Category.slug` + `/admin/categories*` | Error `409 Conflict` saat buat/ubah kategori | `[ADA]` |
| **DB-R05** | **E-book harus memiliki kategori valid** | `Ebook`, `Category`, `Author` | FK `categoryId` & opsional `authorId` (`onDelete: Restrict`) + cek backend | E-book yatim ditolak; kategori/penulis ber-e-book tidak bisa dihapus | `[ADA]` |
| **DB-R06** | **Harga e-book tidak boleh ditentukan klien saat checkout** | `Order`, `OrderItem`, `Ebook` | `orders.service.ts` mengambil `Ebook.price` server-side dan menyalin ke `OrderItem.unitPrice` (termasuk jalur gratis `Rp 0`) | Manipulasi harga checkout dicegah total | `[ADA]` |
| **DB-R07** | **Satu e-book tidak boleh muncul dua kali dalam satu pesanan** | `OrderItem` | `@@unique([orderId, ebookId])` + validasi array input Zod | Duplikasi item pada satu pesanan ditolak | `[ADA]` |
| **DB-R08** | **Satu pelanggan tidak boleh memiliki `EbookAccess` duplikat terhadap e-book yang sama** | `EbookAccess` | `@@unique([userId, ebookId])` + cek sebelum checkout (`409 Conflict`) | Mencegah pembelian/akses ganda pada judul yang sama | `[ADA]` |
| **DB-R09** | **Pembayaran terverifikasi hanya boleh menghasilkan satu transaksi untuk satu payment** | `Transaction`, `Payment` | `@unique` pada `Transaction.paymentId` + idempotensi webhook `POST /payments/webhook` + `prisma.$transaction` | Webhook ganda tidak menggandakan pencatatan transaksi | `[ADA]` |
| **DB-R10** | **Satu pesanan hanya memiliki satu transaksi resmi** | `Transaction`, `Order` | `@unique` pada `Transaction.orderId` | Mencegah pencatatan ganda pendapatan pada satu pesanan | `[ADA]` |
| **DB-R11** | **Hak akses e-book hanya diberikan setelah pembayaran valid (atau e-book gratis `Rp 0`)** | `EbookAccess`, `Order`, `Payment` | Penerbitan `EbookAccess` hanya di dalam `prisma.$transaction` webhook `PAID` (atau `createFreeOrderTransaction` untuk harga `Rp 0`) | Pelanggan tidak bisa membuka PDF sebelum pembayaran sah | `[ADA]` |
| **DB-R12** | **`isRevoked` menentukan kelayakan penerbitan signed URL** | `EbookAccess` | `GET /api/v1/ebooks/:id/access-url` memeriksa `EbookAccess` ada dan `isRevoked === false` *(catatan celah `BR-ACC-06` `[RENCANA]`: `ebook-access.service.ts:30` masih menolak `!ebook.isActive` dengan `404`)* | Akses PDF ditolak (`403`) jika dicabut Admin | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
| **DB-R13** | **E-book tidak aktif tidak boleh menjadi kandidat katalog maupun SAW** | `Ebook` | Query katalog publik (`catalogCache`) & SAW memfilter `where: { isActive: true }` | E-book arsip tidak muncul di katalog baru atau ranking SAW | `[ADA]` |
| **DB-R14** | **Nilai `ratingAvg`, `salesCount`, dan data kriteria SAW harus tervalidasi** | `Ebook`, `EbookReview` | **8 SQL `CHECK` constraint** (moneter, `rating_avg 0..5`, `sales_count >= 0`, `rating 1..5`) + Zod + `saw.service.ts` (`400 SAW_DATA_INVALID`) | Mencegah `NaN`, `Infinity`, atau skor korup pada SAW | `[ADA]` |
| **DB-R15** | **Konfigurasi bobot SAW dikelola tervalidasi & dikunci formal sebelum produksi akhir** | `SawCriterion` (`saw_criteria`) | Model `SawCriterion` + `GET/PUT /admin/saw/weights` (`w_j > 0`, `Σ w_j = 1.0`) sudah aktif; penguncian formal #5/#9 & snapshot #11 tetap ditahan | Menjaga fleksibilitas migrasi hingga keputusan formal #5/#9/#11 dikunci | `[ADA]` sebagian / `[RENCANA]` penguncian #5/#9/#11 |
