# Modul Riwayat Pembelian & Hak Akses E-Book (`Purchase History & E-Book Access`)

**Status Implementasi:** `[ADA]` untuk helper `createPrivatePdfSignedUrl`, model `EbookAccess`, endpoint `GET /api/v1/ebooks/:id/access-url` (TTL default 300 dtk, termasuk bypass `ADMIN`), `GET /api/v1/transactions/my`, kontrol akses admin (`/admin/accesses/:id` & `/admin/orders/:id/access`), verifikasi Supabase Storage bucket privat `ebooks-private` live (`test:cloud` 4/4 & E2E `pengunjung-web` 15/15), serta *in-app PDF reader* (`pdfjs-dist` di `pengunjung-web` & `pdfrx` di `mobile/ebook_store`). `[RENCANA]` untuk perbaikan celah baca arsip `BR-ACC-06` (`ebook-access.service.ts:30` masih menolak `!ebook.isActive` dengan `404`), verifikasi DB live khusus `/transactions/my`, dan uji E2E live perangkat Android.

---

## A. Ringkasan Modul

- **Cakupan:** Purchase History Module dan E-Book Access Module.
- **Status:** `[ADA]` (backend signed URL, kontrol akses admin `/admin/accesses/:id` & `/admin/orders/:id/access`, bucket privat live terverifikasi, *in-app PDF reader* `pdfjs-dist` di `pengunjung-web` & `pdfrx` di `mobile/ebook_store`; uji E2E live perangkat mobile `[RENCANA]`).
- **Tujuan Modul:** Memberikan akses baca PDF secara aman melalui *signed URL* sementara dari bucket privat Supabase Storage hanya kepada pelanggan yang pembayarannya terverifikasi (`EbookAccess` aktif), menampilkan riwayat pembelian/pesanan pribadi, serta memungkinkan admin mencabut atau memulihkan akses bila diperlukan.
- **Aktor:** Pelanggan (*Customer*), Sistem (penerbitan otomatis saat webhook `VERIFIED`), dan Admin.
- **Aplikasi Target:** `mobile/ebook_store`, `web/pengunjung-web`, `web/admin-web`, `backend/`.

---

## B. Arsitektur Modul

```mermaid
flowchart LR
    Client["Klien (Mobile In-App Reader / Web)"]
    Express["Backend Express (EbookAccess Service + createPrivatePdfSignedUrl)"]
    DB["PostgreSQL Supabase (ebook_accesses, ebooks, orders, transactions)"]
    Storage["Supabase Storage (Bucket Privat ebooks-private)"]

    Client -->|"GET /ebooks/:id/access-url + Bearer JWT"| Express
    Express -->|"Cek EbookAccess (userId, ebookId, isRevoked=false)"| DB
    Express -->|"Minta signed URL sementara (TTL singkat)"| Storage
    Storage -->|"signedUrl (TTL ~300 detik)"| Express
    Express -->|"200 OK (signedUrl, expiresInSeconds)"| Client
    Client -->|"Baca PDF langsung via signedUrl"| Storage
```

- **Backend sebagai Mediator Tunggal:** Klien tidak pernah memegang `SUPABASE_SERVICE_ROLE_KEY` maupun mengetahui `storagePath` mentah.
- **TTL Singkat:** Signed URL hanya berlaku sementara (default `300` detik / 5 menit `[ADA]` di `ebook-access.service.ts`).

---

## C. Model Data (`backend/prisma/schema.prisma`)

### Model `EbookAccess` (`@@map("ebook_accesses")`)

| Field | Nama Prisma | Tipe | Nullable | Default | Deskripsi | Status |
|---|---|---|---|---|---|---|
| `id` | `id` | `String @id @db.Uuid` | Tidak | `uuid()` | Primary key hak akses | `[ADA]` (schema) |
| `user_id` | `userId` | `String @db.Uuid` | Tidak | — | Foreign key ke `User` | `[ADA]` (schema) |
| `ebook_id` | `ebookId` | `String @db.Uuid` | Tidak | — | Foreign key ke `Ebook` | `[ADA]` (schema) |
| `order_id` | `orderId` | `String @db.Uuid` | Tidak | — | Foreign key ke `Order` sumber akses | `[ADA]` (schema) |
| `granted_at` | `grantedAt` | `DateTime @default(now()) @db.Timestamptz()` | Tidak | `now()` | Waktu pemberian akses | `[ADA]` (schema) |
| `is_revoked` | `isRevoked` | `Boolean` | Tidak | `false` | Status pencabutan akses oleh admin | `[ADA]` (schema) |

- **Constraint & Indeks:** `@@unique([userId, ebookId])` (mencegah duplikasi akses e-book yang sama); `@@index([ebookId])`.
- **Relasi `onDelete`:** `user`, `ebook`, dan `order` seluruhnya menggunakan `onDelete: Restrict`.

---

## D. Endpoint API

| Endpoint | Method | Authentication | Authorization | Deskripsi | Status |
|---|---|---|---|---|---|
| `/api/v1/ebooks/:id/access-url` | `GET` | Bearer JWT | `CUSTOMER` (wajib `EbookAccess` aktif) / `ADMIN` (bypass) | Minta signed URL sementara (TTL 300 dtk) untuk baca PDF | `[ADA]` *(celah `BR-ACC-06` arsip `[RENCANA]`)* |
| `/api/v1/transactions/my` | `GET` | Bearer JWT | `CUSTOMER` | Riwayat transaksi pembelian milik sendiri | `[ADA]` endpoint & test / `[RENCANA]` verifikasi database live |
| `/api/v1/orders/me` | `GET` | Bearer JWT | `CUSTOMER` | Riwayat pesanan milik sendiri | `[ADA]` |
| `/api/v1/admin/accesses/:id` | `PATCH` | Bearer JWT | `ADMIN` | Cabut atau pulihkan akses (`{ isRevoked }`) | `[ADA]` |
| `/api/v1/admin/orders/:id/access` | `PATCH` | Bearer JWT | `ADMIN` | Cabut atau pulihkan seluruh akses terkait satu pesanan (`{ isRevoked }`) | `[ADA]` |

### Contoh Kontrak (`GET /api/v1/ebooks/:id/access-url` — `[ADA]`)
- **Zod Params:** `{ id: z.string().uuid() }`.
- **Response `200 OK` (`"DATA SIMULASI"`):**
  ```json
  {
    "success": true,
    "message": "Signed URL akses e-book berhasil dibuat",
    "data": {
      "ebookId": "00000000-0000-0000-0000-000000000101",
      "signedUrl": "https://PROJECT_REF.supabase.co/storage/v1/object/sign/ebooks-private/DATA-SIMULASI.pdf?token=PLACEHOLDER",
      "expiresInSeconds": 300
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN` *(alias rancangan: `EBOOK_ACCESS_DENIED`)*, `404 NOT_FOUND`, `500 STORAGE_ERROR` *(alias rancangan: `SIGNED_URL_GENERATION_FAILED`)*.

---

## E. Alur Proses Bisnis

Mengacu pada `BP-C11` (akses e-book), `BP-C12` (baca PDF in-app), `BP-A16` (cabut/pulihkan akses) pada [`ebook-access-workflow.md`](../03-business-process/ebook-access-workflow.md) dan [`sequence-diagram.md`](../01-design/sequence-diagram.md) bagian 4:

```mermaid
sequenceDiagram
    actor P as Pelanggan
    participant C as Mobile (In-App Reader) / Web
    participant API as Backend Express
    participant DB as PostgreSQL Supabase
    participant ST as Supabase Storage (Privat)

    P->>C: Buka e-book yang sudah dibeli
    C->>API: GET /api/v1/ebooks/:id/access-url + Bearer JWT
    API->>DB: Cek EbookAccess (userId, ebookId, isRevoked=false)
    alt Tidak ada akses atau isRevoked == true
        API-->>C: 403 FORBIDDEN
    else Akses valid
        DB-->>API: Ebook.storagePath (internal)
        API->>ST: createPrivatePdfSignedUrl(storagePath, 300)
        ST-->>API: signedUrl sementara
        API-->>C: 200 OK (signedUrl, expiresInSeconds)
        C->>ST: Unduh stream PDF ke in-app reader
    end
```

---

## F. Aturan Bisnis & Validasi

| ID | Aturan | Entitas | Validasi | Dampak Bila Dilanggar | Sumber | Status |
|---|---|---|---|---|---|---|
| **BR-ACC-01** | `EbookAccess` terbit hanya setelah `Payment.VERIFIED` | `EbookAccess` | Dibuat di transaksi atomik webhook | Mencegah akses gratis/palsu | `transaction-workflow.md` | `[ADA]` |
| **BR-ACC-02** | Tidak ada akses duplikat per user & e-book | `EbookAccess` | `@@unique([userId, ebookId])` | Integritas kepemilikan | `schema.prisma` | `[ADA]` schema |
| **BR-ACC-03** | Akses dicabut atau belum beli ditolak | `EbookAccess` | Cek record ada & `isRevoked === false` (kecuali bypass `ADMIN`) | `403 FORBIDDEN` *(rancangan: `EBOOK_ACCESS_DENIED`)* | `error-catalog.md` | `[ADA]` |
| **BR-ACC-04** | Signed URL TTL singkat (<= 5–15 menit) | Storage | `GET /api/v1/ebooks/:id/access-url` (`expiresIn` default `300` detik) | Batasi penyebaran URL | `NFR-02` | `[ADA]` |
| **BR-ACC-05** | `storagePath` tidak terekspos & bucket privat | `Ebook` | Jangan kembalikan `storagePath` di JSON | File asli terlindungi | `security-guidelines.md` | `[ADA]` |
| **BR-ACC-06** | Pembeli lama tetap akses e-book yang diarsipkan | `Ebook`, `EbookAccess` | Target: jangan tolak akses hanya karena `Ebook.isActive == false` *(kode aktual `ebook-access.service.ts:30` masih menolak `!ebook.isActive` dengan `404 NOT_FOUND`)* | Hak pembeli sah terjaga | `business-rules.md` | `[RENCANA]` *(gap implementasi)* |
| **BR-ACC-07** | Pencegahan IDOR | `EbookAccess` | Gunakan `req.user.id` dari token JWT | Tidak bisa baca milik orang lain | `security-guidelines.md` | `[ADA]` |
| **BR-ACC-08** | Admin dapat cabut / pulihkan akses | `EbookAccess` | `PATCH /admin/accesses/:id` (`isRevoked`) | Kontrol penyalahgunaan | `FR-A11` | `[ADA]` |

---

## G. State Machine (`EbookAccess.isRevoked`)

```mermaid
stateDiagram-v2
    [*] --> Diberikan : Webhook payment VERIFIED (isRevoked = false)
    Diberikan --> Dicabut : Admin mencabut akses (isRevoked = true)
    Dicabut --> Diberikan : Admin memulihkan akses (isRevoked = false)
```

---

## H. Penanganan Error (`docs/02-api/error-catalog.md`)

| Kode Error | HTTP | Kondisi | Pesan Aman | Status |
|---|---:|---|---|---|
| `VALIDATION_ERROR` | `400` | `:id` bukan UUID atau payload `{ isRevoked }` invalid | `"Input tidak valid."` | `[ADA]` (`error.middleware.ts`) |
| `FORBIDDEN` *(rancangan: `EBOOK_ACCESS_DENIED`)* | `403` | Belum membeli e-book atau `isRevoked === true` | `"Anda tidak memiliki akses aktif untuk e-book ini."` | `[ADA]` (`ebook-access.service.ts`) |
| `NOT_FOUND` | `404` | Record `EbookAccess` tidak ditemukan, e-book tidak ada, atau `!ebook.isActive` *(gap `BR-ACC-06`)* | `"Data yang diminta tidak ditemukan."` | `[ADA]` |
| `STORAGE_ERROR` *(rancangan: `SIGNED_URL_GENERATION_FAILED`)* | `500` | Supabase Storage gagal membuat signed URL | `"Gagal menyiapkan akses baca e-book sementara."` | `[ADA]` (`ebook-access.service.ts`) |

---

## I. Pertimbangan Keamanan

- Bucket Storage `ebooks-private` wajib berstatus privat.
- `storagePath` tidak boleh masuk ke respons API mana pun.
- Pencabutan akses oleh admin (`isRevoked = true`) langsung memblokir permintaan signed URL berikutnya.

---

## J. Integrasi dengan Modul Lain

- Diaktifkan oleh **Payment Management** pasca-webhook `VERIFIED`.
- Membaca `storagePath` dari **E-Book Catalog**.
- Diperiksa oleh **Order Management** untuk mencegah pembelian ulang e-book yang sudah dimiliki.

---

## K. Ketergantungan Keputusan Terbuka

- Package PDF viewer pada `mobile/ebook_store` sudah ditetapkan dan terpasang: `pdfrx` (`^2.4.8`) `[ADA]`, sementara di `web/pengunjung-web` memakai `pdfjs-dist` canvas (`PdfPageCanvas.tsx`) `[ADA]`.

---

## L. Test Case Referensi

- `TC-ACC-01` & `TC-ACC-02`: Teruji pada `ebook-access.service.test.ts` (7 tes), `order-payment-routes.test.ts` (13 tes), `in_app_pdf_reader_test.dart`, serta E2E live `pengunjung-web` (`[ADA]`).

---

## M. Status Implementasi

- **`[ADA]`:** Helper `createPrivatePdfSignedUrl`, model `EbookAccess`, endpoint `GET /api/v1/ebooks/:id/access-url`, `GET /api/v1/transactions/my`, `GET /api/v1/orders/me`, `PATCH /api/v1/admin/accesses/:id`, `PATCH /api/v1/admin/orders/:id/access`, bucket privat `ebooks-private` live terverifikasi (`test:cloud` & E2E `pengunjung-web`), *in-app PDF reader* `pdfjs-dist` (`pengunjung-web`) & `pdfrx` (`mobile/ebook_store`).
- **`[RENCANA]`:** Perbaikan celah baca e-book arsip `BR-ACC-06` (`ebook-access.service.ts:30`), verifikasi database live khusus `/transactions/my`, serta uji E2E live perangkat Android untuk alur signed URL end-to-end.
