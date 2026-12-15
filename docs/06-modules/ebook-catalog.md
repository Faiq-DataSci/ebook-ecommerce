# Modul Katalog E-Book, Kategori, & Rekomendasi SAW (`E-Book Catalog, Category, & SAW`)

**Status Implementasi:** Sebagian besar `[ADA]` (REST API publik `/categories`, `/ebooks`, `/ebooks/:id`, `/ebooks/:id/reviews*`, `/recommendations/saw`, REST API admin CRUD Kategori `/admin/categories*`, Penulis `/admin/authors*`, E-Book `/admin/ebooks*` + unggah sampul `upload-cover`, signed upload PDF `POST /admin/ebooks/upload-pdf-url`, & multipart `upload-pdf` ke bucket privat `ebooks-private`, bukti SAW Excel/Python 11 Des `11/11 PASS`, integrasi `web/admin-web`, `web/pengunjung-web`, & `mobile/ebook_store`); sebagian `[RENCANA]` (penguncian keputusan terbuka #5/#6/#7/#9/#11).

---

## A. Ringkasan Modul

- **Cakupan:** E-Book Catalog Module, Category Management Module, dan SPK SAW Recommendation Module (`ADR-0002`).
- **Status:** `[ADA]` (katalog publik, ulasan `/ebooks/:id/reviews`, SAW backend, Admin CRUD kategori/e-book/penulis + upload cover & PDF privat; keputusan terbuka #5/#6 sebagian/#7/#9/#11 tetap tercatat `[RENCANA]`).
- **Tujuan Modul:** Menyediakan pengelolaan kategori dan katalog e-book oleh admin (termasuk upload PDF ke bucket privat), penjelajahan/pencarian katalog publik oleh pelanggan & pengunjung, serta pemeringkatan rekomendasi e-book berbasis metode **Simple Additive Weighting (SAW)** secara eksklusif di backend.
- **Aktor:** Pengunjung Publik, Pelanggan (*Customer*), dan Admin.
- **Aplikasi Target:** `mobile/ebook_store`, `web/pengunjung-web`, `web/admin-web`, `backend/`.

---

## B. Arsitektur Modul

```mermaid
flowchart LR
    Client["Klien (Mobile / Pengunjung Web / Admin Web)"]
    Express["Backend Express (Catalog, Category, SAW Pure Function)"]
    DB["PostgreSQL Supabase (categories, ebooks)"]
    Storage["Supabase Storage (Bucket Privat ebooks-private)"]

    Client -->|"GET /categories, /ebooks, /recommendations/saw"| Express
    Client -->|"Admin CRUD + Upload PDF (Bearer ADMIN)"| Express
    Express -->|"Query / Mutasi PrismaPg"| DB
    Express -->|"Upload PDF (Service Role)"| Storage
```

- **Backend sebagai Mediator Tunggal:** Klien tidak pernah mengakses database maupun bucket privat Storage secara langsung.
- **SAW Backend-Only (`ADR-0002`):** Pengambilan kandidat aktif, normalisasi benefit/cost, pembobotan, pemeringkatan, dan tie-breaker dijalankan sebagai *pure function* di backend.

---

## C. Model Data (`backend/prisma/schema.prisma`)

### 1. Model `Category` (`@@map("categories")`)

| Field | Nama Prisma | Tipe | Nullable | Default | Deskripsi | Status |
|---|---|---|---|---|---|---|
| `id` | `id` | `String @id @db.Uuid` | Tidak | `uuid()` | Primary key kategori | `[ADA]` (schema) |
| `name` | `name` | `String @unique @db.VarChar(100)` | Tidak | — | Nama kategori unik | `[ADA]` (schema) |
| `slug` | `slug` | `String @unique @db.VarChar(120)` | Tidak | — | Slug URL-friendly unik | `[ADA]` (schema) |
| `description` | `description` | `String?` | Ya | `null` | Deskripsi kategori | `[ADA]` (schema) |
| `is_active` | `isActive` | `Boolean` | Tidak | `true` | Status aktif kategori | `[ADA]` (schema) |
| `created_at` | `createdAt` | `DateTime @db.Timestamptz()` | Tidak | `now()` | Waktu dibuat | `[ADA]` (schema) |
| `updated_at` | `updatedAt` | `DateTime @updatedAt @db.Timestamptz()` | Tidak | `@updatedAt` | Waktu diperbarui | `[ADA]` (schema) |

### 2. Model `Ebook` (`@@map("ebooks")`)

| Field | Nama Prisma | Tipe | Nullable | Default | Deskripsi | Status |
|---|---|---|---|---|---|---|
| `id` | `id` | `String @id @db.Uuid` | Tidak | `uuid()` | Primary key e-book | `[ADA]` (schema) |
| `category_id` | `categoryId` | `String @db.Uuid` | Tidak | — | Foreign key ke `Category` (`Restrict`) | `[ADA]` (schema) |
| `author_id` | `authorId` | `String? @db.Uuid` | Ya | `null` | Foreign key opsional ke `Author` (`Restrict`, migrasi `20261203120000_add_authors`) | `[ADA]` (schema) |
| `title` | `title` | `String @db.VarChar(200)` | Tidak | — | Judul e-book | `[ADA]` (schema) |
| `author` | `author` | `String @db.VarChar(150)` | Tidak | — | Penulis e-book | `[ADA]` (schema) |
| `description` | `description` | `String` | Tidak | — | Sinopsis / deskripsi | `[ADA]` (schema) |
| `price` | `price` | `Decimal @db.Decimal(12, 2)` | Tidak | — | Harga jual (Rupiah) | `[ADA]` (schema) |
| `cover_url` | `coverUrl` | `String?` | Ya | `null` | URL gambar sampul | `[ADA]` (schema) |
| `storage_path` | `storagePath` | `String` | Tidak | — | Path file PDF di bucket privat (rahasia internal) | `[ADA]` (schema) |
| `page_count` | `pageCount` | `Int?` | Ya | `null` | Jumlah halaman | `[ADA]` (schema) |
| `published_year` | `publishedYear` | `Int?` | Ya | `null` | Tahun terbit | `[ADA]` (schema) |
| `rating_avg` | `ratingAvg` | `Decimal @default(0) @db.Decimal(3, 2)` | Tidak | `0` | Rata-rata rating (kriteria SAW) | `[ADA]` (schema) |
| `sales_count` | `salesCount` | `Int` | Tidak | `0` | Jumlah penjualan (kriteria SAW) | `[ADA]` (schema) |
| `is_active` | `isActive` | `Boolean` | Tidak | `true` | Status tayang katalog | `[ADA]` (schema) |
| `created_at` | `createdAt` | `DateTime @db.Timestamptz()` | Tidak | `now()` | Waktu dibuat | `[ADA]` (schema) |
| `updated_at` | `updatedAt` | `DateTime @updatedAt @db.Timestamptz()` | Tidak | `@updatedAt` | Waktu diperbarui | `[ADA]` (schema) |

- **Relasi & Constraint:** `Category` 1-to-N `Ebook` (`onDelete: Restrict`), `Author` 1-to-N `Ebook` (`onDelete: Restrict`); indeks `@@index([categoryId])`, `@@index([authorId])`, dan `@@index([isActive])`.
- **Model Terkait Lain (`[ADA]` di `schema.prisma`):**
  - `Author` (`authors`: `name`, `email?`, `affiliation`, `bio?`, `isActive`) — master penulis.
  - `SawCriterion` (`saw_criteria`: `code`, `name`, `field`, `type`, `weight`, `isActive`, `sortOrder`) — konfigurasi kriteria & bobot SAW.
  - `EbookReview` (`ebook_reviews`: `ebookId`, `userId`, `rating` `CHECK 1..5`, `title`, `comment`, `isVerifiedPurchase`, `@@unique([userId, ebookId])`) — ulasan & sumber pembaruan `ratingAvg`.

---

## D. Endpoint API

| Endpoint | Method | Authentication | Authorization | Deskripsi | Status |
|---|---|---|---|---|---|
| `/api/v1/categories` | `GET` | Opsional | `PUBLIC` | Daftar kategori aktif | `[ADA]` |
| `/api/v1/ebooks` | `GET` | Opsional | `PUBLIC` | Daftar & pencarian e-book aktif (tanpa `storagePath`) | `[ADA]` |
| `/api/v1/ebooks/:id` | `GET` | Opsional | `PUBLIC` | Detail e-book aktif (tanpa `storagePath`) | `[ADA]` |
| `/api/v1/ebooks/:id/reviews`, `/reviews/me` | `GET` / `POST` / `DELETE` | Opsional (`GET`) / Bearer JWT (`POST`/`DELETE`) | `PUBLIC` / `CUSTOMER` / `ADMIN` | Baca, kirim/ubah (`isVerifiedPurchase` + update `ratingAvg`), & hapus ulasan | `[ADA]` *(pembatasan pembeli sah #6 `[RENCANA]`)* |
| `/api/v1/recommendations/saw` | `GET` | Opsional | `PUBLIC` / `CUSTOMER` | Rekomendasi SAW hasil perhitungan backend (`sawCache`) | `[ADA]` |
| `/api/v1/admin/categories` | `GET` / `POST` | Bearer JWT | `ADMIN` | Daftar & tambah kategori baru | `[ADA]` |
| `/api/v1/admin/categories/:id` | `PATCH` | Bearer JWT | `ADMIN` | Ubah kategori (alias `PUT` & `PATCH /:id/status`) | `[ADA]` |
| `/api/v1/admin/categories/:id` | `DELETE` | Bearer JWT | `ADMIN` | Hapus kategori (`409 CONFLICT` jika dipakai e-book) | `[ADA]` |
| `/api/v1/admin/authors*` | `GET`/`POST`/`PATCH`/`PUT`/`DELETE` | Bearer JWT | `ADMIN` | CRUD master penulis & `PATCH /:id/status` | `[ADA]` |
| `/api/v1/admin/ebooks/upload-cover` | `POST` | Bearer JWT | `ADMIN` | Unggah sampul (`coverFile`, maks 5 MB) ke bucket publik `ebook-covers` | `[ADA]` |
| `/api/v1/admin/ebooks/upload-pdf-url` | `POST` | Bearer JWT | `ADMIN` | Terbitkan *signed upload URL* langsung ke `ebooks-private` (bypass limit 4,5 MB Vercel) | `[ADA]` |
| `/api/v1/admin/ebooks/upload-pdf` | `POST` | Bearer JWT | `ADMIN` | Unggah file PDF biner (`multipart/form-data`, field `pdfFile`) ke bucket privat `ebooks-private` | `[ADA]` |
| `/api/v1/admin/ebooks` | `GET` / `POST` | Bearer JWT | `ADMIN` | Daftar & tambah e-book (`application/json` + `storagePath` maupun `multipart/form-data` langsung) | `[ADA]` |
| `/api/v1/admin/ebooks/:id` | `PATCH` | Bearer JWT | `ADMIN` | Ubah metadata/harga e-book (alias `PUT`) & arsip/aktifkan via `PATCH /:id/status` | `[ADA]` |
| `/api/v1/admin/ebooks/:id` | `DELETE` | Bearer JWT | `ADMIN` | Hard delete e-book (+ cleanup PDF & cover Storage); tolak `409 CONFLICT` bila pernah dibeli/diakses | `[ADA]` |
| `/api/v1/admin/saw/weights` | `GET` | Bearer JWT | `ADMIN` | Lihat konfigurasi bobot SAW aktif (`saw_criteria`) | `[ADA]` |
| `/api/v1/admin/saw/weights` | `PUT` | Bearer JWT | `ADMIN` | Ubah bobot SAW (`w_j > 0`, total bobot `= 1.0`, bersihkan `sawCache`) | `[ADA]` |

### Contoh Respons Publik & Validasi Zod (`[ADA]`)

- **`GET /api/v1/ebooks`:** Query Zod `{ page, limit, search, categoryId? (uuid) }`.
- **Contoh Item `"DATA SIMULASI"` (`GET /api/v1/ebooks/:id` — tanpa `storagePath`):**
  ```json
  {
    "success": true,
    "message": "Detail e-book berhasil diambil",
    "data": {
      "id": "00000000-0000-0000-0000-000000000101",
      "title": "DATA SIMULASI - Arsitektur Sistem Informasi",
      "author": "DATA SIMULASI - Andi Wijaya",
      "price": "75000.00",
      "ratingAvg": "4.80",
      "salesCount": 120,
      "pageCount": 240,
      "publishedYear": 2025,
      "isActive": true
    }
  }
  ```
- **`GET /api/v1/recommendations/saw`:** Query opsional `{ categoryId?, limit? }`; mengembalikan daftar e-book dengan `rank`, `sawScore` (`V_i`), `displayScore` (`toFixed(3)`), `rawValues`, `normalizedValues`, dan `meta.activeCriteria` tanpa menerima bobot dari klien publik.

---

## E. Alur Proses Bisnis

Mengacu pada `BP-C02`–`BP-C06`, `BP-A03`–`BP-A08`, `BP-A14` ([`docs/03-business-process/`](../03-business-process/saw-recommendation-workflow.md)) dan [`sequence-diagram.md`](../01-design/sequence-diagram.md) bagian 5:

```mermaid
sequenceDiagram
    actor U as Pengunjung / Pelanggan
    participant C as Mobile / Pengunjung Web
    participant API as Backend Express (SAW Engine)
    participant DB as PostgreSQL Supabase

    U->>C: Buka menu Rekomendasi SAW
    C->>API: GET /api/v1/recommendations/saw
    API->>DB: Ambil kandidat Ebook aktif + konfigurasi bobot server
    DB-->>API: Matriks alternatif & bobot aktif
    API->>API: Validasi bobot (sum = 1.0, > 0)
    API->>API: Normalisasi Benefit & Cost (guard pembagi nol)
    API->>API: Hitung skor V_i = sum(w_j * r_ij) & urutkan (tie-break A-Z)
    API-->>C: 200 OK (daftar e-book terurut + skor & peringkat)
```

---

## F. Aturan Bisnis & Validasi

| ID | Aturan | Entitas | Validasi | Dampak Bila Dilanggar | Sumber | Status |
|---|---|---|---|---|---|---|
| **BR-CAT-01** | E-book nonaktif tersembunyi di publik & SAW | `Ebook` | Filter `isActive = true` | Tidak tampil di katalog / kandidat SAW | `business-rules.md` | `[ADA]` |
| **BR-CAT-02** | `storagePath` tidak pernah terekspos publik | `Ebook` | DTO response publik mengecualikan `storagePath` | Cegah kebocoran path bucket privat | `security-guidelines.md` | `[ADA]` |
| **BR-CAT-03** | Nama & slug kategori unik | `Category` | Constraint `@unique` | `409 CONFLICT` | `schema.prisma` | `[ADA]` schema |
| **BR-CAT-04** | Kategori berelasi tidak boleh dihapus | `Category` | `onDelete: Restrict` | `409 CONFLICT` | `schema.prisma` | `[ADA]` schema |
| **BR-CAT-05** | Harga e-book `>= 0`, arsip non-destruktif, & proteksi relasi | `Ebook` | Zod `price >= 0`; arsip via `PATCH /:id/status` (`isActive = false`); `DELETE` hard delete + cleanup Storage atau tolak `409` bila ada `OrderItem`/`EbookAccess` | Jaga riwayat pesanan & akses lama | `business-rules.md` | `[ADA]` |
| **BR-SAW-01** | SAW hanya di backend; bobot klien ditolak | SAW | Abaikan/tolak bobot dari klien publik | Cegah manipulasi peringkat | `ADR-0002` | `[ADA]` |
| **BR-SAW-02** | Validasi bobot SAW (`w_j > 0`, `sum = 1.0`) | SAW | Toleransi floating-point ketat (`1e-6`) | `400 SAW_CONFIGURATION_INVALID` | `criteria-and-weights.md` | `[ADA]` |
| **BR-SAW-03** | Normalisasi + guard nol + tie-breaker A–Z | SAW | Pembagi `0` -> nilai aman (tanpa `NaN`), tie-break judul A–Z | Hasil deterministik | `normalization-rules.md` | `[ADA]` |
| **BR-CAT-06** | Upload PDF hanya ke bucket privat | `Ebook` | Validasi MIME PDF & role `ADMIN` | File aman di `ebooks-private` | `AGENTS.md` | `[ADA]` |

---

## G. State Machine

```mermaid
stateDiagram-v2
    [*] --> Aktif : Admin tambah e-book + upload PDF (isActive = true)
    Aktif --> Arsip : Admin arsipkan e-book (isActive = false)
    Arsip --> Aktif : Admin aktifkan kembali (isActive = true)
```

Untuk `Category`: `Aktif (isActive = true) <-> Nonaktif (isActive = false)`.

---

## H. Penanganan Error (`docs/02-api/error-catalog.md`)

| Kode Error | HTTP | Kondisi | Pesan Aman | Status |
|---|---:|---|---|---|
| `VALIDATION_ERROR` | `400` | Input metadata, pagination, atau file upload tidak valid | `"Input tidak valid."` | `[ADA]` (`error.middleware.ts`) |
| `NOT_FOUND` | `404` | E-book/kategori tidak ada atau `isActive = false` pada endpoint publik | `"Data yang diminta tidak ditemukan."` | `[ADA]` |
| `CONFLICT` | `409` | Duplikasi `name`/`slug` kategori atau hapus kategori berelasi | `"Permintaan tidak dapat diproses karena konflik status data."` | `[ADA]` |
| `SAW_CONFIGURATION_INVALID` / `SAW_DATA_INVALID` | `400` | Bobot SAW `<= 0`, total bobot `!= 1.0`, atau nilai kandidat negatif | `"Konfigurasi bobot / data kriteria SAW tidak valid."` | `[ADA]` (`saw.service.ts`) |
| `STORAGE_UPLOAD_FAILED` / `STORAGE_UPLOAD_URL_FAILED` | `500` | Gagal unggah sampul/PDF atau gagal buat signed upload URL (`upload-pdf-url`) | `"Gagal mengunggah berkas ke Supabase Storage."` | `[ADA]` (`supabase-storage.ts`) |

---

## I. Pertimbangan Keamanan

- `storagePath` hanya dipakai internal backend untuk menerbitkan signed URL dan tidak pernah dikirim pada respons katalog publik.
- Upload PDF & mutasi katalog wajib melewati `authenticate` + `authorize('ADMIN')`.
- Bucket Supabase Storage wajib privat (`ebooks-private`).
- Perhitungan SAW kebal manipulasi klien karena bobot dan data kriteria diambil langsung di server.

---

## J. Integrasi dengan Modul Lain

- Bergantung pada **Authentication** untuk endpoint admin.
- Digunakan oleh **Order Management** (verifikasi `isActive` & pengambilan `price`), **E-Book Access** (`storagePath`), dan **Admin Dashboard** (jumlah e-book aktif & terlaris).

---

## K. Ketergantungan Keputusan Terbuka (`keputusan-terbuka.md`)

- **#5:** Manajemen bobot SAW oleh Admin sudah `[ADA]` (`saw_criteria` & `/admin/saw/weights`); opsi preset pelanggan tetap `[RENCANA]`.
- **#6 & #7:** Fitur ulasan (`EbookReview` `[ADA]` di backend, `pengunjung-web`, & `mobile`) dan normalisasi aman `ratingAvg = 0` (`[ADA]` di `saw.service.ts`); pembatasan khusus pembeli sah/moderasi (#6) & penguncian kebijakan formal `ratingAvg = 0` (#7) tetap `[RENCANA]`.
- **#9:** Engine `saw_criteria` mendukung 5 field dinamis + pembuktian data live 11 Des (`datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb`: 4 aktif `C1..C4` + 1 nonaktif `C5`, 11/11 PASS) `[ADA]`; penguncian formal jumlah kriteria produksi final tetap `[RENCANA]`.
- **#11:** Penyimpanan snapshot historis SAW (`SawCalculationSnapshot`) `[RENCANA]`.

---

## L. Test Case Referensi

- `TC-CAT-01`: Teruji pada `catalog.service.test.ts` (4 tes), `catalog-routes.test.ts` (5 tes), `admin-routes.test.ts` (**60 tes** termasuk 4 tes `upload-pdf-url` 7 Des), & `test-catalog-service.mjs` (+2 subtes 7 Des) (`[ADA]`).
- `TC-SAW-01` s.d. `TC-SAW-16`: Engine SAW & rute teruji pada `saw.service.test.ts` (14 tes), `saw-routes.test.ts` (6 tes), serta bukti silang Excel/Python 11 Des (`11/11 check PASS`) (`[ADA]`; snapshot historis #11 tetap `[RENCANA]`).

---

## M. Status Implementasi

- **`[ADA]`:** Model `Category`, `Author`, `Ebook`, `SawCriterion`, `EbookReview`; seluruh endpoint katalog publik, ulasan (`/ebooks/:id/reviews*`), rekomendasi SAW, serta Admin CRUD (`/admin/categories*`, `/admin/authors*`, `/admin/ebooks*`, `upload-cover`, `upload-pdf-url`, `upload-pdf`, `/admin/saw/weights`) beserta UI `admin-web`, `pengunjung-web`, dan `mobile/ebook_store`.
- **`[RENCANA]`:** Penguncian final Keputusan #5 (preset pelanggan), #6 (pembatasan ulasan hanya pembeli sah & moderasi), #7 (kebijakan formal `ratingAvg = 0`), #9 (kriteria produksi final), dan #11 (snapshot historis SAW).
