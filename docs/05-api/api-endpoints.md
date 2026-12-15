# Katalog Endpoint REST API (`/api/v1`)

> **Status Dokumen:** `[ADA]` (Dokumentasi katalog endpoint aktual; sumber kanonik OpenAPI terbaru ada pada [`docs/02-api/api-spec.yaml`](../02-api/api-spec.yaml) `v0.3.0`)
> **Status Implementasi:** `[ADA]` (Seluruh endpoint Health, Callback HTML `GET /` & `GET /auth/verified`, Auth/Profil, Katalog Publik, Ulasan & Rating, Rekomendasi SAW, Pesanan & Pembatalan, Webhook Dual-Mode & Demo QRIS, Akses Signed URL, Transaksi Pelanggan, serta seluruh endpoint Admin Dashboard/SAW/Kategori/Penulis/E-Book CRUD + Upload Cover, Signed Upload PDF `upload-pdf-url`, & Multipart Upload PDF pada `backend/src/`) | `[RENCANA]` (verifikasi E2E live lintas platform penuh & rute pembayaran terpisah `POST /payments` / `GET /payments/:id` jika diperlukan di masa depan)
> **Sumber Acuan Utama:** [`docs/02-api/api-spec.yaml`](../02-api/api-spec.yaml) (OpenAPI 3.1)
> **Catatan Data:** Seluruh contoh request dan response memakai label **`"DATA SIMULASI"`**.

---

## 0. Health Check & Halaman Callback Non-API (`[ADA]`)

### 0.1 Cek Kesehatan Layanan
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/health`
- **Deskripsi:** Memastikan layanan Express backend berjalan normal.
- **Authentication:** Tidak diperlukan
- **Authorization:** Publik
- **Request Parameters:** Tidak ada
- **Request Body:** Tidak ada
- **Response Sukses:** `{ "success": true, "message": "Backend E-Book Store siap", "data": { "status": "ok", "environment": "development" } }`
- **HTTP Status Code:** `200 OK`
- **Error Handling:** `500 INTERNAL_SERVER_ERROR` bila server gagal merespons.
- **Status:** `[ADA]` (teruji pada [`health.test.ts`](../../backend/tests/health.test.ts))

### 0.2 Halaman Callback Verifikasi Email (Non-API HTML)
- **HTTP Method & Path:** `GET /` dan `GET /auth/verified`
- **Deskripsi:** Merender halaman HTML verifikasi email BUKUKITA (`backend/src/modules/auth/auth-verification-page.ts`) dengan CSP nonce, `Cache-Control: no-store`, pembersihan token URL (`history.replaceState`), dan sinkronisasi otomatis ke `POST /api/v1/auth/sync`.
- **Status:** `[ADA]`

---

## 1. Autentikasi & Profil (`[ADA]`)

### 1.0 Konfigurasi Publik Supabase Auth
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/auth/public-config`
- **Deskripsi:** Mengembalikan konfigurasi publik non-rahasia (seperti `supabaseUrl`/`supabaseAnonKey` jika diaktifkan) untuk inisialisasi klien.
- **Authentication:** Tidak diperlukan — **Authorization:** Publik
- **Status:** `[ADA]` (`backend/src/modules/auth/auth.routes.ts`)

### 1.1 Sinkronisasi Profil Supabase Auth
- **HTTP Method:** `POST`
- **Endpoint:** `/api/v1/auth/sync`
- **Deskripsi:** Menyinkronkan pengguna yang telah login via Supabase Auth ke tabel `users` PostgreSQL dengan role default `CUSTOMER`.
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `CUSTOMER` atau `ADMIN`
- **Request Parameters:** Tidak ada
- **Request Body:** `{ "fullName": "DATA SIMULASI - Pelanggan", "phone": "081200000000" }` *(opsional)*
- **Response Sukses:** `{ "success": true, "data": { "id": "uuid", "fullName": "DATA SIMULASI - Pelanggan", "email": "simulasi@example.test", "role": "CUSTOMER", "isActive": true } }`
- **HTTP Status Code:** `200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`
- **Error Handling:** `VALIDATION_ERROR`, `UNAUTHENTICATED`. Tidak pernah menerima `role` dari klien.
- **Status:** `[ADA]` (implementasi di `backend/src/modules/`; verifikasi E2E live lintas platform `[RENCANA]`)

### 1.2 Lihat Profil Pengguna Aktif
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/users/me`
- **Deskripsi:** Mengambil profil pengguna aktif berdasarkan `req.user.id` dari token JWT.
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `CUSTOMER` atau `ADMIN`
- **Request Parameters:** Tidak ada
- **Request Body:** Tidak ada
- **Response Sukses:** `{ "success": true, "data": { "id": "uuid", "fullName": "DATA SIMULASI", "email": "simulasi@example.test", "role": "CUSTOMER", "isActive": true } }`
- **HTTP Status Code:** `200 OK`, `401 Unauthorized`, `403 Forbidden`
- **Error Handling:** `UNAUTHENTICATED`, `FORBIDDEN` (bila akun nonaktif). Tidak mengekspos `supabaseUserId`.
- **Status:** `[ADA]` (implementasi di `backend/src/modules/`; verifikasi E2E live lintas platform `[RENCANA]`)

### 1.3 Perbarui Profil Pengguna Aktif
- **HTTP Method:** `PATCH`
- **Endpoint:** `/api/v1/users/me`
- **Deskripsi:** Memperbarui `fullName` dan/atau `phone` milik pengguna aktif.
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `CUSTOMER` atau `ADMIN`
- **Request Parameters:** Tidak ada
- **Request Body:** `{ "fullName": "DATA SIMULASI Baru", "phone": "081200000001" }`
- **Response Sukses:** `{ "success": true, "data": { "id": "uuid", "fullName": "DATA SIMULASI Baru", "email": "simulasi@example.test", "role": "CUSTOMER", "isActive": true } }`
- **HTTP Status Code:** `200 OK`, `400 Bad Request`, `401 Unauthorized`
- **Error Handling:** `VALIDATION_ERROR`; menolak perubahan `role` atau `isActive`.
- **Status:** `[ADA]` (implementasi di `backend/src/modules/`; verifikasi E2E live lintas platform `[RENCANA]`)

---

## 2. Kategori (`[ADA]`)

### 2.1 Daftar Kategori Aktif
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/categories`
- **Deskripsi:** Mengambil daftar kategori e-book yang berstatus `isActive = true`.
- **Authentication:** Tidak diperlukan
- **Authorization:** Publik
- **Request Parameters:** Tidak ada
- **Request Body:** Tidak ada
- **Response Sukses:** `{ "success": true, "data": [{ "id": "uuid", "name": "DATA SIMULASI - Teknologi", "slug": "teknologi" }] }`
- **HTTP Status Code:** `200 OK`
- **Error Handling:** Mengembalikan array kosong `[]` bila belum ada kategori aktif.
- **Status:** `[ADA]`

---

## 3. Katalog E-Book (`[ADA]`)

### 3.1 Daftar & Pencarian E-Book Aktif
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/ebooks`
- **Deskripsi:** Menampilkan katalog e-book aktif dengan filter kategori, pencarian kata kunci, dan paginasi.
- **Authentication:** Tidak diperlukan
- **Authorization:** Publik
- **Request Parameters:** Query Zod: `search?`, `categoryId?` (UUID), `page?` (`>= 1`, default `1`), `limit?` (`1–50`, default `10`), `sortBy?` (`newest|price_asc|price_desc|popular|rating`).
- **Request Body:** Tidak ada
- **Response Sukses:** `{ "success": true, "data": [{ "id": "uuid", "title": "DATA SIMULASI - Panduan Praktis Flutter", "author": "DATA SIMULASI", "price": "40000.00", "ratingAvg": "4.80", "salesCount": 150 }], "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 } }`
- **HTTP Status Code:** `200 OK`, `400 Bad Request`
- **Error Handling:** `VALIDATION_ERROR`; `storagePath` tidak pernah disertakan.
- **Status:** `[ADA]`

### 3.2 Detail E-Book Aktif
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/ebooks/:id`
- **Deskripsi:** Mengambil detail lengkap satu e-book aktif.
- **Authentication:** Tidak diperlukan
- **Authorization:** Publik
- **Request Parameters:** Path `:id` (UUID v4, divalidasi Zod)
- **Request Body:** Tidak ada
- **Response Sukses:** `{ "success": true, "data": { "id": "uuid", "title": "DATA SIMULASI", "author": "DATA SIMULASI", "description": "DATA SIMULASI", "price": "40000.00", "ratingAvg": "4.80", "salesCount": 150 } }`
- **HTTP Status Code:** `200 OK`, `400 Bad Request`, `404 Not Found`
- **Error Handling:** `NOT_FOUND` bila e-book tidak ada atau `isActive = false`; `storagePath` tidak diekspos.
- **Status:** `[ADA]`

---

## 4. Rekomendasi SPK SAW (`[ADA]`)

### 4.1 Rekomendasi E-Book Berbasis SAW
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/recommendations/saw`
- **Deskripsi:** Menghitung peringkat e-book aktif menggunakan metode SAW secara murni di backend (`ADR-0002`) memakai kriteria & bobot aktif pada tabel `saw_criteria` (`SawCriterion`) dengan `sawCache`.
- **Authentication:** Tidak diperlukan
- **Authorization:** Publik
- **Request Parameters:** Query Zod: `categoryId?` (UUID), `limit?` (`1–20`, default `5`).
- **Request Body:** Tidak ada *(bobot mentah dari klien ditolak/diabaikan)*.
- **Response Sukses:** `{ "success": true, "message": "Rekomendasi e-book berbasis SPK SAW berhasil dihitung", "data": [{ "rank": 1, "ebookId": "uuid", "title": "DATA SIMULASI - Panduan Praktis Flutter", "sawScore": 1, "displayScore": "1.000", "rawValues": {}, "normalizedValues": {} }], "meta": { "total": 1, "limit": 5, "activeCriteria": [] } }`
- **HTTP Status Code:** `200 OK`, `400 Bad Request`, `500 Internal Server Error`
- **Error Handling:** `VALIDATION_ERROR`, `SAW_CONFIGURATION_INVALID` (`400`), `SAW_DATA_INVALID` (`400`).
- **Status:** `[ADA]` (`backend/src/modules/recommendations/`)

---

## 5. Pesanan (`[ADA]`)

### 5.1 Buat Pesanan (Checkout)
- **HTTP Method:** `POST`
- **Endpoint:** `/api/v1/orders`
- **Deskripsi:** Membuat pesanan baru dari `ebookIds`; harga satuan & `totalAmount` dihitung backend dari `Ebook.price`. Untuk total `> 0` pada mode Xendit aktif, sekaligus menginisiasi Dynamic QRIS Xendit dan menyimpan `qrPayload` pada `Payment`; untuk total `0` (e-book gratis), transaksi dan `EbookAccess` diaktifkan langsung secara atomik.
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `CUSTOMER`
- **Request Parameters:** Tidak ada
- **Request Body:** `{ "ebookIds": ["uuid"] }` *(min 1 UUID, tanpa field harga dari klien)*
- **Response Sukses:** `{ "success": true, "data": { "id": "uuid", "orderNumber": "ORD-DATA-SIMULASI-001", "totalAmount": "75000.00", "status": "PENDING" } }`
- **HTTP Status Code:** `201 Created`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `409 Conflict`
- **Error Handling:** `VALIDATION_ERROR`, `NOT_FOUND` (e-book nonaktif/tidak ada), `CONFLICT` (sudah punya `EbookAccess` aktif atau duplikasi item).
- **Status:** `[ADA]` (implementasi di `backend/src/modules/`; verifikasi E2E live lintas platform `[RENCANA]`)

### 5.2 Daftar Pesanan Saya
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/orders/me`
- **Deskripsi:** Mengambil daftar pesanan milik Pelanggan aktif (`req.user.id`).
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `CUSTOMER`
- **Request Parameters:** Query Zod: `status?` (`OrderStatus`), `page?` (`>= 1`, default `1`), `limit?` (`1–50`, default `10`).
- **Request Body:** Tidak ada
- **Response Sukses:** `{ "success": true, "data": [], "meta": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 } }`
- **HTTP Status Code:** `200 OK`, `401 Unauthorized`
- **Error Handling:** Selalu memfilter `userId = req.user.id`.
- **Status:** `[ADA]` (implementasi di `backend/src/modules/`; verifikasi E2E live lintas platform `[RENCANA]`)

### 5.3 Detail Pesanan Saya
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/orders/:id`
- **Deskripsi:** Mengambil detail satu pesanan beserta `OrderItem` & `Payment` milik Pelanggan aktif. Bila pesanan masih `PENDING` pada mode Xendit aktif, backend menyinkronkan status pembayaran terbaru dari Xendit secara otomatis.
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `CUSTOMER` (pemilik pesanan)
- **Request Parameters:** Path `:id` (UUID)
- **Request Body:** Tidak ada
- **Response Sukses:** `{ "success": true, "data": { "id": "uuid", "orderNumber": "ORD-DATA-SIMULASI-001", "totalAmount": "75000.00", "status": "PENDING", "items": [] } }`
- **HTTP Status Code:** `200 OK`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Error Handling:** `FORBIDDEN` bila `order.userId !== req.user.id` (anti-IDOR).
- **Status:** `[ADA]` (implementasi di `backend/src/modules/`; verifikasi E2E live lintas platform `[RENCANA]`)

### 5.4 Batalkan Pesanan Saya
- **HTTP Method:** `POST`
- **Endpoint:** `/api/v1/orders/:id/cancel`
- **Deskripsi:** Membatalkan pesanan milik Pelanggan aktif yang masih berstatus `PENDING`.
- **Authentication:** Wajib (Bearer Token) — **Authorization:** `CUSTOMER` (pemilik pesanan)
- **Status:** `[ADA]` (`backend/src/modules/orders/order.routes.ts`)

---

## 6. Pembayaran, Webhook, & Demo QRIS (`[ADA]`)

> **Catatan Implementasi Aktual:** Pada codebase saat ini, inisiasi pembayaran Dynamic QRIS Xendit digabung langsung di `POST /api/v1/orders` dan pemantauan status menggunakan `GET /api/v1/orders/:id`. Rute terpisah `POST /api/v1/payments` dan `GET /api/v1/payments/:id` pada rancangan awal **tidak dibuat terpisah** (tetap `[RENCANA]` jika nanti dibutuhkan multi-gateway terpisah).

### 6.1 Inisiasi Pembayaran *(Rancangan Awal — Tergabung di `POST /api/v1/orders`)*
- **HTTP Method:** `POST`
- **Endpoint:** `/api/v1/payments` *(rancangan awal; implementasi aktif tergabung di `POST /api/v1/orders`)*
- **Deskripsi:** Rancangan endpoint terpisah untuk membuat sesi payment gateway; pada implementasi aktual, pembuatan QRIS Xendit dijalankan langsung oleh `OrderService.createOrder`.
- **Status:** `[RENCANA]` *(tidak dibuat terpisah; tergabung di `POST /api/v1/orders` `[ADA]`)*

### 6.2 Cek Status Pembayaran *(Rancangan Awal — Via `GET /api/v1/orders/:id`)*
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/payments/:id` *(rancangan awal; implementasi aktif memantau status via `GET /api/v1/orders/:id`)*
- **Deskripsi:** Rancangan endpoint terpisah untuk cek status pembayaran; pada implementasi aktual, klien memantau status pembayaran melalui `GET /api/v1/orders/:id`.
- **Status:** `[RENCANA]` *(tidak dibuat terpisah; status dipantau lewat `GET /api/v1/orders/:id` `[ADA]`)*

### 6.3 Webhook Payment Gateway
- **HTTP Method:** `POST`
- **Endpoint:** `/api/v1/payments/webhook`
- **Deskripsi:** Menerima notifikasi resmi payment gateway (format Xendit QRIS maupun format internal), memverifikasi kredensial webhook dengan `crypto.timingSafeEqual`, mengecek nominal & *idempotency*, serta mengeksekusi transaksi atomik `prisma.$transaction`.
- **Authentication:** Tanpa JWT; mode ganda: `x-callback-token` (Xendit) **atau** `x-webhook-signature` (HMAC-SHA512 terhadap *raw body*)
- **Authorization:** `PAYMENT_GATEWAY`
- **Request Parameters:** Tidak ada
- **Request Body:** Mode internal `{ "externalRef": "DATA-SIMULASI-GW-001", "status": "VERIFIED", "amount": "75000.00" }` atau mode Xendit `{ "event": "qr.payment", "data": { "reference_id": "DATA-SIMULASI-GW-001", "status": "SUCCEEDED", "amount": 75000 } }`
- **Response Sukses:** `{ "success": true, "message": "Pembayaran berhasil diverifikasi dan hak akses e-book telah diberikan", "data": { "processed": true, "status": "VERIFIED" } }`
- **HTTP Status Code:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `500 Internal Server Error`
- **Error Handling:** `WEBHOOK_SIGNATURE_INVALID` (`401`), `VALIDATION_ERROR` (`400`), `PAYMENT_NOT_FOUND` (`404`), `PAYMENT_AMOUNT_MISMATCH` (`400`), dan replay idempoten mengembalikan `200 OK` dengan `data.idempotentReplay: true`.
- **Status:** `[ADA]` (`backend/src/modules/payments/payment.routes.ts`)

### 6.4 Utilitas Demo QRIS (Lingkungan Uji/Demo)
- **Endpoint:** `GET /api/v1/payments/demo-qris/status`, `POST /api/v1/payments/demo-qris/lookup`, `POST /api/v1/payments/demo-qris/pay`
- **Deskripsi:** Mendukung halaman pemindai/simulator QRIS demo (`/demo-qris-scanner`) di `web/pengunjung-web` dan `DemoQrisPaySheet` di Flutter saat mode non-produksi aktif; diblokir otomatis dengan `403 DEMO_PAYMENT_DISABLED` pada `NODE_ENV=production`.
- **Status:** `[ADA]` (`backend/src/modules/payments/payment.routes.ts`)

---

## 7. Akses E-Book (`[ADA]`)

### 7.1 Minta Signed URL Baca PDF
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/ebooks/:id/access-url`
- **Deskripsi:** Memverifikasi `EbookAccess` aktif (`!isRevoked`) untuk `CUSTOMER` (atau bypass khusus role `ADMIN`) lalu menerbitkan *signed URL* sementara untuk file PDF di bucket privat `ebooks-private`.
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `CUSTOMER` (pemilik `EbookAccess` aktif) atau `ADMIN`
- **Request Parameters:** Path `:id` (UUID e-book)
- **Request Body:** Tidak ada
- **Response Sukses:** `{ "success": true, "data": { "ebookId": "uuid", "title": "DATA SIMULASI", "signedUrl": "https://api.example.com/signed-pdf-simulasi", "expiresInSeconds": 300 } }` *(default 300 detik di `ebook-access.service.ts`)*
- **HTTP Status Code:** `200 OK`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `500 Internal Server Error`
- **Error Handling:** `UNAUTHENTICATED` (`401`), `FORBIDDEN` (`403` jika belum membeli, `isRevoked = true`, atau akun nonaktif), `NOT_FOUND` (`404` jika user/e-book tidak ditemukan atau `!ebook.isActive`), `STORAGE_ERROR` (`500`).
- **Catatan Gap (`BR-ACC-06`):** Pada `ebook-access.service.ts` saat ini, e-book dengan `isActive = false` masih ditolak dengan `404 NOT_FOUND`; penyesuaian agar pembeli lama tetap dapat membaca e-book arsip dicatat sebagai `[RENCANA]`.
- **Status:** `[ADA]` (`backend/src/modules/ebook-access/`)

---

## 8. Transaksi Pelanggan (`[ADA]`)

### 8.1 Riwayat Pembelian Pelanggan
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/transactions/my`
- **Deskripsi:** Mengambil riwayat transaksi keuangan resmi milik Pelanggan aktif.
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `CUSTOMER`
- **Request Parameters:** Query Zod: `startDate?`, `endDate?`, `page?` (`>= 1`, default `1`), `limit?` (`1–50`, default `20`).
- **Request Body:** Tidak ada
- **Response Sukses:** `{ "success": true, "data": [{ "id": "uuid", "transactionCode": "TRX-DATA-SIMULASI-001", "amount": "75000.00" }], "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 } }`
- **HTTP Status Code:** `200 OK`, `400 Bad Request`, `401 Unauthorized`
- **Error Handling:** Filter ketat `userId = req.user.id`; validasi `startDate <= endDate`.
- **Status:** `[ADA]` (`backend/src/modules/transactions/`)

---

## 9. Admin — Dashboard (`[ADA]` `/ping` & `/dashboard`)

### 9.1 Uji Otorisasi Admin (`Ping`)
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/admin/ping`
- **Deskripsi:** Menguji middleware `authenticate` dan `authorize('ADMIN')`.
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `ADMIN`
- **Request Parameters:** Tidak ada
- **Request Body:** Tidak ada
- **Response Sukses:** `{ "success": true, "statusCode": 200, "data": { "pong": true } }`
- **HTTP Status Code:** `200 OK`, `401 Unauthorized`, `403 Forbidden`
- **Error Handling:** `UNAUTHENTICATED` (`401`), `FORBIDDEN` (`403`).
- **Status:** `[ADA]` (terimplementasi di [`admin.routes.ts`](../../backend/src/modules/admin/admin.routes.ts))

### 9.2 Ringkasan Statistik Dashboard Admin
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/admin/dashboard`
- **Deskripsi:** Mengembalikan ringkasan metrik pendapatan, total pesanan, e-book aktif, pelanggan aktif, dan e-book terlaris dari database nyata.
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `ADMIN`
- **Request Parameters:** Tidak ada
- **Request Body:** Tidak ada
- **Response Sukses:** `{ "success": true, "data": { "totalRevenue": "0.00", "totalOrders": 0, "activeEbooks": 0, "activeCustomers": 0, "topEbooks": [] } }`
- **HTTP Status Code:** `200 OK`, `401 Unauthorized`, `403 Forbidden`
- **Error Handling:** Tolak non-Admin dengan `403 FORBIDDEN`.
- **Status:** `[ADA]` (implementasi di `backend/src/modules/`; verifikasi E2E live lintas platform `[RENCANA]`)

---

## 10. Admin — Kategori (`[ADA]`)

### 10.1 Daftar & Tambah Kategori
- **HTTP Method:** `GET` / `POST`
- **Endpoint:** `/api/v1/admin/categories`
- **Deskripsi:** Menampilkan seluruh kategori (termasuk arsip dan `_count.ebooks`) serta menambahkan kategori baru dengan `name` dan `slug` unik (`slug` otomatis dibuat bila tidak dikirim).
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `ADMIN`
- **Request Parameters:** (`GET`) Query Zod: `page?`, `limit?` (`1–50`), `search?`, `status?` (`ALL|AKTIF|ARSIP`)
- **Request Body:** (`POST`) `{ "name": "DATA SIMULASI - Pemrograman", "slug"?: "pemrograman", "description"?: "DATA SIMULASI", "isActive"?: true }`
- **Response Sukses:** `{ "success": true, "data": { "id": "uuid", "name": "DATA SIMULASI - Pemrograman", "slug": "pemrograman" } }`
- **HTTP Status Code:** `200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `409 Conflict`
- **Error Handling:** `CONFLICT` bila nama/slug sudah ada.
- **Status:** `[ADA]` (teruji pada `backend/tests/integration/admin-routes.test.ts`)

### 10.2 Perbarui, Ubah Status, & Hapus Kategori
- **HTTP Method:** `PATCH` (alias `PUT`) / `PATCH :id/status` / `DELETE`
- **Endpoint:** `/api/v1/admin/categories/:id`
- **Deskripsi:** Memperbarui metadata kategori (`PATCH`), mengubah status arsip/aktif (`PATCH /:id/status`), atau menghapus permanen kategori yang belum memiliki e-book (`DELETE`).
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `ADMIN`
- **Request Parameters:** Path `:id` (UUID)
- **Request Body:** (`PATCH`) `{ "name"?: "string", "slug"?: "string", "description"?: "string|null", "isActive"?: true }`
- **Response Sukses:** `200 OK` `{ "success": true, "message": "...", "data": { ... } }`
- **HTTP Status Code:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`
- **Error Handling:** Tolak `DELETE` dengan `409 CONFLICT` jika kategori masih dipakai e-book (`onDelete: Restrict`).
- **Status:** `[ADA]` (teruji pada `backend/tests/integration/admin-routes.test.ts`)

---

## 11. Admin — E-Book (`[ADA]`)

### 11.1 Daftar, Unggah Cover & PDF (`upload-pdf-url` / `upload-pdf`), & Tambah E-Book
- **HTTP Method:** `GET` / `POST`
- **Endpoint:** `/api/v1/admin/ebooks`, `/api/v1/admin/ebooks/upload-cover`, `/api/v1/admin/ebooks/upload-pdf-url`, dan `/api/v1/admin/ebooks/upload-pdf`
- **Deskripsi:** Menampilkan seluruh koleksi e-book admin (`GET`), mengunggah gambar sampul ke bucket `ebook-covers` (`POST /upload-cover`, `multipart/form-data` field `coverFile`), menerbitkan *signed upload URL* langsung ke bucket privat `ebooks-private` untuk melewati batas payload 4,5 MB Vercel (`POST /upload-pdf-url`, `application/json`), mengunggah berkas biner PDF melalui backend (`POST /upload-pdf`, `multipart/form-data` field `pdfFile`), dan menambah e-book baru (`POST /api/v1/admin/ebooks` mendukung `application/json` dengan `storagePath` maupun `multipart/form-data` langsung dengan field `pdfFile`).
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `ADMIN`
- **Request Parameters:** (`GET`) Query Zod: `page?`, `limit?` (`1–50`, default `10`), `search?`, `categoryId?`, `status?` (`ALL|AKTIF|ARSIP`), `sortBy?` (`createdAt|title|price|salesCount`), `sortOrder?` (`asc|desc`)
- **Request Body:** (`POST /upload-cover`) `multipart/form-data` (`coverFile`, maks 5 MB, JPG/JPEG/PNG/WebP); (`POST /upload-pdf-url`) `application/json` (`fileName`, `fileSize` maks 25 MB, `contentType?`); (`POST /upload-pdf`) `multipart/form-data` (`pdfFile`, maks 25 MB, validasi MIME & header `%PDF-`); (`POST /ebooks`) `application/json` atau `multipart/form-data` (`categoryId`, `authorId?`, `title`, `author?`, `description`, `price`, `storagePath`/`pdfFile`, `coverUrl?`, `pageCount?`, `publishedYear?`, `isActive?` — minimal salah satu `authorId` atau `author` wajib diisi)
- **Response Sukses:** `{ "success": true, "data": { "id": "uuid", "title": "DATA SIMULASI", "price": "50000.00", "isActive": true } }` *(atau `{ signedUrl, token, storagePath }` pada `/upload-pdf-url`)*
- **HTTP Status Code:** `200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `500 Internal Server Error`
- **Error Handling:** Validasi Zod (`price >= 0`, UUID `categoryId` valid, keberadaan kategori di DB), validasi file sampul/PDF (`upload.middleware.ts`), serta `500 STORAGE_UPLOAD_URL_FAILED` / `STORAGE_UPLOAD_FAILED` bila Storage gagal.
- **Status:** `[ADA]` (JSON CRUD, signed upload `upload-pdf-url`, & multipart upload teruji pada `backend/tests/integration/admin-routes.test.ts` — 60 tes)

### 11.2 Perbarui, Ubah Status (Arsip/Aktif), & Hapus Permanen E-Book
- **HTTP Method:** `PATCH` (alias `PUT`) / `PATCH :id/status` / `DELETE`
- **Endpoint:** `/api/v1/admin/ebooks/:id` dan `/api/v1/admin/ebooks/:id/status`
- **Deskripsi:** Memperbarui metadata/harga/status (`PATCH`/`PUT`), mengarsipkan atau mengaktifkan kembali e-book (`PATCH /:id/status` dengan `{ isActive }`), serta menghapus permanen e-book yang **belum pernah dibeli/diakses** (`DELETE /:id` beserta pembersihan aset PDF & cover di Supabase Storage).
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `ADMIN`
- **Request Parameters:** Path `:id` (UUID)
- **Request Body:** (`PATCH`) `{ "title"?: "string", "price"?: 50000, "isActive"?: false }`; (`PATCH /:id/status`) `{ "isActive": false }`
- **Response Sukses:** `200 OK` `{ "success": true, "message": "...", "data": { ... } }`
- **HTTP Status Code:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`
- **Error Handling:** `DELETE /:id` menolak dengan **`409 CONFLICT`** apabila e-book sudah memiliki riwayat `OrderItem` atau `EbookAccess`; gunakan `PATCH /:id/status` (`{ "isActive": false }`) untuk arsip non-destruktif.
- **Status:** `[ADA]` (teruji pada `backend/tests/integration/admin-routes.test.ts`)

---

## 12. Admin — Pelanggan, Pesanan, Pembayaran, Transaksi & Laporan (`[ADA]`)

| No | Nama Endpoint | Method | Endpoint | Query / Path | Auth & Role | Status |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| **12.1** | Daftar Pelanggan | `GET` | `/api/v1/admin/customers` | Query: `page`, `limit` (`1–50`), `search`, `status` (`ALL\|ACTIVE\|INACTIVE`), `role` (`ALL\|CUSTOMER\|ADMIN`), `sortBy`, `sortOrder` | Bearer + `ADMIN` | `[ADA]` |
| **12.2** | Detail Pelanggan + Ringkasan | `GET` | `/api/v1/admin/customers/:id` | Path: `:id` (UUID) | Bearer + `ADMIN` | `[ADA]` |
| **12.3** | Ubah Status Aktif Pelanggan | `PATCH` | `/api/v1/admin/customers/:id/status` | Path: `:id` (UUID), body `{ isActive }` | Bearer + `ADMIN` | `[ADA]` |
| **13.1** | Daftar Seluruh Pesanan | `GET` | `/api/v1/admin/orders` | Query: `page`, `limit` (`1–100`), `search`, `status` | Bearer + `ADMIN` | `[ADA]` |
| **13.2** | Detail Pesanan Lengkap | `GET` | `/api/v1/admin/orders/:id` | Path: `:id` (UUID) | Bearer + `ADMIN` | `[ADA]` |
| **13.3** | Cabut/Pulihkan Akses via Order | `PATCH` | `/api/v1/admin/orders/:id/access` | Path: `:id` (UUID), body `{ isRevoked }` | Bearer + `ADMIN` | `[ADA]` |
| **13.4** | Simulasi Pembayaran Pesanan | `POST` | `/api/v1/admin/orders/:id/simulate-payment` | Path: `:id` (UUID), body `{ eventType }` | Bearer + `ADMIN` | `[ADA]` |
| **14.1** | Daftar Pembayaran | `GET` | `/api/v1/admin/payments` | Query: `page`, `limit` (`1–100`), `search`, `status` | Bearer + `ADMIN` | `[ADA]` |
| **15.1** | Daftar Transaksi Resmi | `GET` | `/api/v1/admin/transactions` | Query: `page`, `limit` (`1–100`), `search`, `startDate`, `endDate` | Bearer + `ADMIN` | `[ADA]` |
| **16.1** | Laporan Penjualan Periodik | `GET` | `/api/v1/admin/reports/sales` | Query: `startDate`, `endDate`, `groupBy` (`day\|month`) | Bearer + `ADMIN` | `[ADA]` |

*(Seluruh endpoint pada bagian 12–16 memvalidasi UUID/query dengan Zod, mengembalikan format paginasi standar bila berupa daftar, dan menolak non-`ADMIN` dengan `403 FORBIDDEN`.)*

---

## 13. Admin — Konfigurasi SAW & Kontrol `EbookAccess` (`[ADA]`)

### 13.1 Lihat & Perbarui Bobot Kriteria SAW
- **HTTP Method:** `GET` / `PUT`
- **Endpoint:** `/api/v1/admin/saw/weights`
- **Deskripsi:** Melihat bobot kriteria SAW aktif (`GET`) atau mengganti seluruh konfigurasi bobot (`PUT`; bobot hanya dari Admin).
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `ADMIN`
- **Request Parameters:** Tidak ada
- **Request Body (`PUT`):** `{ "replaceAll"?: false, "criteria": [{ "id": "C1", "weight": 0.40 }, { "id": "C2", "weight": 0.35 }, { "id": "C3", "weight": 0.25 }] }` *(`DATA SIMULASI`)*
- **Response Sukses:** `{ "success": true, "data": { "weights": [] } }`
- **HTTP Status Code:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`
- **Error Handling:** `VALIDATION_ERROR` / `SAW_CONFIGURATION_INVALID` (`400`) bila kriteria aktif memiliki bobot `<= 0` atau `Σ bobot aktif != 1.0` (toleransi `1e-6`); kriteria dengan `isActive = false` diperbolehkan memiliki bobot `0`. Perubahan dipersistensikan ke tabel `saw_criteria` (`SawCriterion`) dan menginvalidasi `sawCache`.
- **Status:** `[ADA]` (`backend/src/modules/admin/admin-saw.repository.ts`)

### 13.2 Cabut / Pulihkan Hak Akses E-Book
- **HTTP Method:** `PATCH`
- **Endpoint:** `/api/v1/admin/accesses/:id`
- **Deskripsi:** Mengubah status `EbookAccess.isRevoked` menjadi `true` (cabut) atau `false` (pulihkan).
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `ADMIN`
- **Request Parameters:** Path `:id` (UUID `EbookAccess`)
- **Request Body:** `{ "isRevoked": true }`
- **Response Sukses:** `{ "success": true, "data": { "id": "uuid", "isRevoked": true } }`
- **HTTP Status Code:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Error Handling:** `NOT_FOUND` bila ID `EbookAccess` tidak ditemukan.
- **Status:** `[ADA]` (implementasi di `backend/src/modules/`; verifikasi E2E live lintas platform `[RENCANA]`)

---

## 14. Ulasan & Rating E-Book (`[ADA]`)

### 14.1 Daftar Ulasan & Ringkasan Rating
- **HTTP Method:** `GET`
- **Endpoint:** `/api/v1/ebooks/:id/reviews`
- **Deskripsi:** Mengambil ringkasan rating (`averageRating`, `totalReviews`, `distribution` bintang 1–5) dan daftar ulasan e-book aktif.
- **Authentication:** Tidak diperlukan
- **Authorization:** Publik
- **Request Parameters:** Path `:id` (UUID); query Zod: `sort?` (`newest|highest|lowest`), `rating?` (`1–5`), `verifiedOnly?`
- **Response Sukses:** `{ "success": true, "data": { "summary": { ... }, "items": [{ "reviewerName": "DATA SIMULASI", "rating": 5, "title": "...", "comment": "...", "isVerifiedPurchase": true }] } }`
- **HTTP Status Code:** `200 OK`, `400 Bad Request`, `404 Not Found`
- **Status:** `[ADA]` (`backend/src/modules/reviews/`, teruji pada `tests/integration/review-routes.test.ts` pada verifikasi backend 6 Des 2026)

### 14.2 Simpan / Perbarui Ulasan Saya
- **HTTP Method:** `POST`
- **Endpoint:** `/api/v1/ebooks/:id/reviews`
- **Deskripsi:** Upsert satu ulasan per pengguna per e-book; `ratingAvg` e-book dihitung ulang dan cache katalog/SAW diinvalidasi. `isVerifiedPurchase` diisi backend dari `EbookAccess` aktif (bukan dari klien).
- **Authentication:** Wajib (Bearer Token)
- **Authorization:** `CUSTOMER` atau `ADMIN`
- **Request Body:** `{ "rating": 5, "title": "min 3 karakter", "comment": "min 10 karakter" }`
- **HTTP Status Code:** `201 Created` (baru), `200 OK` (diperbarui), `400 Bad Request`, `401 Unauthorized`, `403 Forbidden` (akun nonaktif), `404 Not Found`
- **Status:** `[ADA]`; pembatasan hanya pembeli sah `[RENCANA]` (Keputusan #6)

### 14.3 Hapus Ulasan Saya
- **HTTP Method:** `DELETE`
- **Endpoint:** `/api/v1/ebooks/:id/reviews/me`
- **Authentication:** Wajib (Bearer Token) — **Authorization:** `CUSTOMER` atau `ADMIN`
- **HTTP Status Code:** `200 OK`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Status:** `[ADA]`

---

## 15. Admin — Penulis (`[ADA]`)

| No | Nama Endpoint | Method | Endpoint | Auth & Role | Status |
| :---: | :--- | :---: | :--- | :--- | :--- |
| **15.1** | Daftar Penulis | `GET` | `/api/v1/admin/authors` | Bearer + `ADMIN` | `[ADA]` |
| **15.2** | Tambah Penulis | `POST` | `/api/v1/admin/authors` | Bearer + `ADMIN` | `[ADA]` |
| **15.3** | Perbarui Penulis | `PATCH` / `PUT` | `/api/v1/admin/authors/:id` | Bearer + `ADMIN` | `[ADA]` |
| **15.4** | Ubah Status Penulis | `PATCH` | `/api/v1/admin/authors/:id/status` | Bearer + `ADMIN` | `[ADA]` |
| **15.5** | Hapus Penulis | `DELETE` | `/api/v1/admin/authors/:id` | Bearer + `ADMIN` | `[ADA]` |

*(Rute terdaftar di `admin.routes.ts`. Pembuatan e-book menerima `authorId` opsional atau nama `author`; salah satunya wajib.)*
