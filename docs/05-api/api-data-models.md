# Model Data Request & Response API (`API Data Models`)

> **Status Dokumen:** `[ADA]` (Dokumentasi skema payload; sumber kanonik terbaru ada pada [`docs/02-api/api-spec.yaml`](../02-api/api-spec.yaml) dan schema Zod pada `backend/src/modules/*/*.schema.ts`)
> **Sumber:** [`api-spec.yaml`](../02-api/api-spec.yaml) & [`schema.prisma`](../../backend/prisma/schema.prisma)

---

## 1. Model Request Body (`[ADA]`)

### 1.1 `AuthSyncRequest` (Request Body)
| Field | Tipe | Required | Deskripsi | Sumber (Prisma Field) |
| :--- | :--- | :--- | :--- | :--- |
| `fullName` | `string` | Opsional | Nama lengkap pengguna | `User.fullName` |
| `phone` | `string` | Opsional | Nomor telepon | `User.phone` |

### 1.2 `UserProfileUpdateRequest` (Request Body)
| Field | Tipe | Required | Deskripsi | Sumber (Prisma Field) |
| :--- | :--- | :--- | :--- | :--- |
| `fullName` | `string` | Opsional | Pembaruan nama lengkap | `User.fullName` |
| `phone` | `string` | Opsional | Pembaruan nomor telepon | `User.phone` |
*(Dilarang menerima `role` atau `isActive`.)*

### 1.3 `CategoryCreateRequest` (Request Body)
| Field | Tipe | Required | Deskripsi | Sumber (Prisma Field) |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | Wajib | Nama kategori unik (maks 100 karakter) | `Category.name` |
| `slug` | `string` | Opsional | Slug URL unik (dibuat otomatis dari `name` bila tidak diisi) | `Category.slug` |
| `description` | `string \| null` | Opsional | Deskripsi kategori (maks 500 karakter) | `Category.description` |
| `isActive` | `boolean` | Opsional | Status aktif kategori (default `true`) | `Category.isActive` |

### 1.4 `EbookCreateRequest` (Request Body — `application/json` atau `multipart/form-data`)
| Field | Tipe | Required | Deskripsi | Sumber (Prisma Field) |
| :--- | :--- | :--- | :--- | :--- |
| `categoryId` | `uuid` | Wajib | ID kategori valid | `Ebook.categoryId` |
| `authorId` | `uuid \| null` | Opsional | ID penulis terdaftar *(wajib jika `author` kosong)* | `Ebook.authorId` |
| `title` | `string` | Wajib | Judul e-book (maks 200 karakter) | `Ebook.title` |
| `author` | `string` | Opsional | Nama penulis *(wajib jika `authorId` kosong)* | `Ebook.author` |
| `description` | `string` | Wajib | Deskripsi e-book | `Ebook.description` |
| `price` | `number \| string` | Wajib | Harga (`>= 0`, `0` untuk e-book gratis) | `Ebook.price` (`Decimal(12,2)`) |
| `storagePath` | `string` | Opsional | Path PDF di bucket privat *(atau hasil unggah `pdfFile`)* | `Ebook.storagePath` |
| `pdfFile` | `binary` | Opsional | File PDF (`multipart/form-data`, maks 25 MB, header `%PDF-`) | `Ebook.storagePath` |
| `coverUrl` | `string \| null` | Opsional | URL sampul (diperoleh via `POST /admin/ebooks/upload-cover` field `coverFile`) | `Ebook.coverUrl` |
| `pageCount` | `integer \| null` | Opsional | Jumlah halaman (`> 0`) | `Ebook.pageCount` |
| `publishedYear` | `integer \| null` | Opsional | Tahun terbit (`1900–2100`) | `Ebook.publishedYear` |
| `isActive` | `boolean` | Opsional | Status aktif (default `true`) | `Ebook.isActive` |

### 1.5 `EbookUpdateRequest` (Request Body — `PATCH` / `PUT`)
| Field | Tipe | Required | Deskripsi | Sumber (Prisma Field) |
| :--- | :--- | :--- | :--- | :--- |
| `categoryId` | `uuid` | Opsional | ID kategori baru | `Ebook.categoryId` |
| `authorId` | `uuid \| null` | Opsional | ID penulis terdaftar | `Ebook.authorId` |
| `title` | `string` | Opsional | Judul e-book | `Ebook.title` |
| `author` | `string` | Opsional | Nama penulis | `Ebook.author` |
| `description` | `string` | Opsional | Deskripsi | `Ebook.description` |
| `price` | `number \| string` | Opsional | Harga (`>= 0`) | `Ebook.price` |
| `coverUrl` | `string \| null` | Opsional | URL gambar sampul | `Ebook.coverUrl` |
| `storagePath` | `string` | Opsional | Path PDF di bucket privat | `Ebook.storagePath` |
| `pageCount` | `integer \| null` | Opsional | Jumlah halaman | `Ebook.pageCount` |
| `publishedYear` | `integer \| null` | Opsional | Tahun terbit | `Ebook.publishedYear` |
| `isActive` | `boolean` | Opsional | Status aktif/arsip | `Ebook.isActive` |

### 1.6 `OrderCreateRequest` (Request Body)
| Field | Tipe | Required | Deskripsi | Sumber (Prisma Field) |
| :--- | :--- | :--- | :--- | :--- |
| `ebookIds` | `uuid[]` | Wajib (`minItems: 1`) | Daftar ID e-book (harga tidak dari klien) | `OrderItem.ebookId` |

### 1.7 `PaymentCreateRequest` *(Deprecated / `[RENCANA]` — Tergabung di `POST /api/v1/orders`)*
*(Rancangan awal endpoint `POST /api/v1/payments` tidak dibuat terpisah pada implementasi aktual; inisiasi pembayaran Dynamic QRIS Xendit dilakukan langsung oleh `POST /api/v1/orders` untuk pesanan berbayar `totalAmount > 0`.)*

### 1.8 `WebhookPayload` (Request Body — Dual-Mode `[ADA]`)
Backend menerima union dua format payload (`paymentWebhookSchema` di `payment.schema.ts`):
- **Mode Internal / HMAC-SHA512 (`x-webhook-signature`):**

| Field | Tipe | Required | Deskripsi | Sumber (Prisma Field) |
| :--- | :--- | :--- | :--- | :--- |
| `externalRef` | `string` | Wajib | Referensi unik gateway | `Payment.externalRef` |
| `status` | `enum` | Wajib | `VERIFIED \| PAID \| SETTLEMENT \| CAPTURED \| PENDING \| FAILED \| DENY \| CANCEL \| EXPIRED` | `Payment.status` |
| `amount` | `string \| number` | Wajib | Nominal (`Decimal(12,2)` atau angka `> 0`) | `Payment.amount` |
| `orderNumber` | `string` | Opsional | Nomor pesanan terkait | `Order.orderNumber` |

- **Mode Xendit QRIS (`x-callback-token`):**

| Field | Tipe | Required | Deskripsi | Sumber (Prisma Field) |
| :--- | :--- | :--- | :--- | :--- |
| `event` | `enum` | Wajib | `qr.payment \| qr_code.paid \| qr.payment.succeeded \| qr.payment.failed \| qr.payment.expired` | Mapping status webhook |
| `data.reference_id` | `string` | Wajib | Dipetakan ke `Payment.externalRef` | `Payment.externalRef` |
| `data.status` | `string` | Wajib | Status Xendit (`SUCCEEDED`, `COMPLETED`, `PAID`, `FAILED`, `EXPIRED`, dll.) | `Payment.status` |
| `data.amount` | `string \| number` | Wajib | Nominal pembayaran | `Payment.amount` |

*(Catatan: `Payment.paidAt` ditetapkan oleh server saat transaksi atomik `VERIFIED`.)*

### 1.9 `SawWeightsUpdateRequest` (Request Body — `[ADA]`)
| Field | Tipe | Required | Deskripsi | Sumber (Prisma Field) |
| :--- | :--- | :--- | :--- | :--- |
| `replaceAll` | `boolean` | Opsional | Jika `true`, mengganti seluruh konfigurasi kriteria aktif | `SawCriterion` (`saw_criteria`) |
| `criteria` | `Array<CriterionInput>` | Wajib (`1–20` item) | Item `{ id, name?, field?, type?, weight, isActive?, description? }`. Field didukung: `price`, `ratingAvg`, `salesCount`, `pageCount`, `publishedYear`. Kriteria aktif wajib `weight > 0` dan `Σ weight = 1.0` (toleransi `1e-6`). | `SawCriterion` (`saw_criteria`) |

### 1.10 `EbookAccessUpdateRequest` (Request Body — `[ADA]`)
| Field | Tipe | Required | Deskripsi | Sumber (Prisma Field) |
| :--- | :--- | :--- | :--- | :--- |
| `isRevoked` | `boolean` | Wajib | Cabut (`true`) / pulihkan (`false`) pada `PATCH /admin/accesses/:id` & `PATCH /admin/orders/:id/access` | `EbookAccess.isRevoked` |

### 1.11 Model Request Tambahan (`[ADA]`)
| Nama Model | Endpoint | Field Utama |
| :--- | :--- | :--- |
| **`AuthorCreateRequest` / `AuthorUpdateRequest`** | `POST/PATCH/PUT /api/v1/admin/authors*` | `name` (wajib saat create), `affiliation` (wajib saat create), `email?`, `bio?`, `isActive?` |
| **`ReviewUpsertRequest`** | `POST /api/v1/ebooks/:id/reviews` | `rating` (`1–5`), `title` (min 3 karakter), `comment` (min 10 karakter) |
| **`UploadCoverRequest`** | `POST /api/v1/admin/ebooks/upload-cover` | `multipart/form-data` field `coverFile` (maks 5 MB, JPG/PNG/WebP -> `ebook-covers`) |
| **`CreatePdfUploadUrlRequest`** | `POST /api/v1/admin/ebooks/upload-pdf-url` | `application/json`: `fileName` (`.pdf`), `fileSize` (maks 25 MB), `contentType?` (`application/pdf`) -> mengembalikan `{ signedUrl, token, storagePath }` ke `ebooks-private` (bypass batas 4,5 MB Vercel) |
| **`UploadPdfRequest`** | `POST /api/v1/admin/ebooks/upload-pdf` | `multipart/form-data` field `pdfFile` (maks 25 MB, `%PDF-` -> `ebooks-private`) |
| **`DemoQrisLookupRequest` / `DemoQrisPayRequest`** | `POST /api/v1/payments/demo-qris/{lookup,pay}` | Minimal satu dari `qrString`, `externalRef`, `orderNumber` (`+ walletSource?` pada `pay`) |
| **`SimulatePaymentRequest`** | `POST /api/v1/admin/orders/:id/simulate-payment` | `eventType` (`settlement \| expire \| cancel`, default `settlement`) |

---

## 2. Model Response Data (`[ADA]`)

| Nama Model | Field Utama | Sumber Prisma & Catatan Keamanan |
| :--- | :--- | :--- |
| **`UserProfile`** | `id`, `fullName`, `email`, `phone`, `role`, `isActive` | `User` *(tanpa `supabaseUserId` & tanpa `password_hash`)* |
| **`AuthorSummary`** | `id`, `name`, `email`, `affiliation`, `bio`, `isActive`, `ebookCount` | `Author` *(endpoint Admin)* |
| **`EbookSummary`** | `id`, `categoryId`, `authorId`, `title`, `author`, `price`, `coverUrl`, `ratingAvg`, `salesCount`, `isActive` | `Ebook` *(wajib tanpa `storagePath`; `publicEbookSelect` menyertakan `isActive: true`)* |
| **`EbookDetail`** | `id`, `categoryId`, `authorId`, `title`, `author`, `description`, `price`, `coverUrl`, `pageCount`, `publishedYear`, `ratingAvg`, `salesCount` | `Ebook` *(wajib tanpa `storagePath`)* |
| **`EbookReviewList`** | `summary: { averageRating, totalReviews, distribution }`, `items: [{ id, reviewerName, rating, title, comment, isVerifiedPurchase, createdAt }]` | `EbookReview` *(`isVerifiedPurchase` ditetapkan backend)* |
| **`OrderSummary`** | `id`, `orderNumber`, `totalAmount`, `status`, `expiresAt`, `createdAt` | `Order` |
| **`OrderDetail`** | `id`, `orderNumber`, `totalAmount`, `status`, `expiresAt`, `createdAt`, `items: [OrderItem]`, `payment` *(termasuk `qrPayload` saat QRIS aktif)* | `Order`, `OrderItem`, `Payment` |
| **`OrderItem`** | `id`, `ebookId`, `unitPrice`, `createdAt`, `ebook: EbookSummary` | `OrderItem`, `Ebook` |
| **`PaymentSummary`** | `id`, `provider`, `paymentMethod`, `amount`, `status`, `externalRef`, `paidAt`, `createdAt` | `Payment` |
| **`TransactionSummary`** | `id`, `transactionCode`, `amount`, `recordedAt` | `Transaction` |
| **`EbookAccessResponse`** | `ebookId`, `title`, `signedUrl`, `expiresInSeconds` *(default `300`)* | Dihasilkan dari `Ebook.storagePath` setelah cek `EbookAccess` / bypass `ADMIN` |
| **`SawRecommendation`** | `rank`, `ebookId`, `title`, `author`, `price`, `ratingAvg`, `salesCount`, `sawScore`, `displayScore`, `rawValues`, `normalizedValues` | Hasil komputasi backend `[ADA]` *(disertai `meta.activeCriteria`)* |
| **`PaginationMeta`** | `page`, `limit`, `total`, `totalPages` | Metadata paginasi standar |
| **`DashboardSummary`** | `totalRevenue`, `totalOrders`, `activeEbooks`, `activeCustomers`, `topEbooks` | Agregasi DB nyata untuk Admin |
| **`SalesReport`** | `totalRevenue`, `totalOrders`, `topEbooks`, `groupBy` | Agregasi `Transaction`/`Order` `PAID` |

**Ringkasan Keamanan Model:**
- **Tidak pernah terekspos ke publik:** `storagePath`, `supabaseUserId`, `password_hash`.
- **Tidak pernah diterima dari klien publik:** `role`, `isActive`, `totalAmount`, `unitPrice`, `status`, `ratingAvg`, `salesCount`, `isVerifiedPurchase`, dan bobot SAW mentah.
