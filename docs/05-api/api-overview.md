# Gambaran Umum API (`API Overview`)

> **Status Dokumen:** `[ADA]` (Dokumentasi gambaran umum API; sumber kanonik terbaru ada pada [`docs/02-api/api-overview.md`](../02-api/api-overview.md) dan [`docs/02-api/api-spec.yaml`](../02-api/api-spec.yaml))
> **Status Implementasi Aktual:** `[ADA]` (Seluruh endpoint Health, Callback HTML `GET /` & `GET /auth/verified`, Auth/Profil, Katalog Publik, Ulasan & Rating, Rekomendasi SAW, Pesanan & Pembatalan, Webhook Dual-Mode & Demo QRIS, Akses Signed URL, Transaksi Pelanggan, serta seluruh endpoint Admin CRUD/Monitoring/Laporan/SAW termasuk `POST /admin/ebooks/upload-pdf-url` pada [`backend/src/app.ts`](../../backend/src/app.ts)) | `[RENCANA]` (Rute pembayaran terpisah `POST /payments` & `GET /payments/:id` bila diperlukan, endpoint audit snapshot SAW `GET /admin/saw/audit`, serta verifikasi E2E live lintas platform penuh)
> **Sumber Kebenaran Utama:** [`api-spec.yaml`](../02-api/api-spec.yaml) & [`docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md)

---

## 1. Tujuan & Teknologi Backend

REST API ini berfungsi sebagai satu-satunya gerbang terpusat (*single source of truth*) bagi aplikasi klien (`mobile/ebook_store`, `web/admin-web`, `web/pengunjung-web`) untuk mengakses katalog e-book, rekomendasi SPK SAW, manajemen pesanan, webhook pembayaran, penerbitan *signed URL* PDF privat, serta administrasi sistem.

- **Stack Backend:** **Express 5** + **TypeScript (ESM)** + **Zod** + **Prisma 7** + **PostgreSQL Supabase**.
- **Base Path:** `/api/v1`
- **Format Pertukaran Data:** `application/json` (UTF-8), kecuali endpoint unggah berkas yang menggunakan `multipart/form-data`.
- **Skema Autentikasi:** Bearer Token (`Authorization: Bearer <token>`) menggunakan JWT yang diterbitkan oleh **Supabase Auth** dan diverifikasi di backend (`supabase.auth.getUser(token)`).

---

## 2. Format Respons Standar

### 2.1 Respons Sukses Tunggal
```json
{
  "success": true,
  "message": "Deskripsi singkat hasil operasi",
  "data": {}
}
```

### 2.2 Respons Sukses Terpaginasi
```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

### 2.3 Respons Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Ringkasan kesalahan yang aman untuk klien",
    "details": []
  }
}
```

---

## 3. Kode Status HTTP Standar

| HTTP Status | Makna | Penggunaan Utama |
| :--- | :--- | :--- |
| `200 OK` | Permintaan berhasil | Pengambilan data, pembaruan, verifikasi, health check |
| `201 Created` | Resource baru berhasil dibuat | Sinkronisasi akun, tambah kategori/e-book, buat pesanan, inisiasi pembayaran |
| `204 No Content` | Berhasil tanpa body respons | Penghapusan/pengarsipan resource tertentu (bila tidak mengembalikan payload) |
| `400 Bad Request` | Input tidak valid / gagal validasi Zod | Format payload salah, field wajib kosong, bobot SAW tidak valid |
| `401 Unauthorized` | Token/signature tidak ada, tidak valid, atau kedaluwarsa | Akses endpoint terproteksi tanpa JWT valid atau webhook signature salah |
| `403 Forbidden` | Role atau kepemilikan tidak mencukupi | `CUSTOMER` mengakses `/admin/*`, IDOR pesanan, atau akses PDF tanpa `EbookAccess` aktif |
| `404 Not Found` | Resource tidak ditemukan | ID kategori, e-book, pesanan, atau pembayaran tidak tersedia |
| `409 Conflict` | Konflik aturan bisnis | Kategori/penulis/e-book masih direferensikan, e-book sudah dimiliki, pesanan bukan `PENDING`, atau `PAYMENT_EXPIRED` / `PAYMENT_NOT_PENDING` |
| `429 Too Many Requests` | Batas laju permintaan terlampaui | Rate limiting (`apiRateLimiter` & `sensitiveEndpointLimiter` `[ADA]` terpasang di `app.ts`) |
| `500 Internal Server Error` | Kesalahan tak terduga di server | Kegagalan DB/storage/konfigurasi (tanpa membocorkan stack trace atau query SQL) |

---

## 4. Status Implementasi Aktual & Ringkasan Kategori Endpoint

> **Catatan:** Folder `docs/05-api/` menyediakan referensi Markdown yang disinkronkan terhadap sumber kebenaran kanonik [`docs/02-api/api-overview.md`](../02-api/api-overview.md), [`docs/02-api/api-spec.yaml`](../02-api/api-spec.yaml) (`v0.3.0`), dan kode di `backend/src/`.

Berdasarkan [`backend/src/app.ts`](../../backend/src/app.ts) dan [`api-spec.yaml`](../02-api/api-spec.yaml):
- **Sudah `[ADA]` (seluruh endpoint inti, ulasan, & Admin CRUD):**
  - Non-API HTML Callback: `GET /`, `GET /auth/verified` (`auth-verification-page.ts`).
  - Health & Auth/Profil: `GET /api/v1/health`, `GET /api/v1/auth/public-config`, `POST /api/v1/auth/sync`, `GET/PATCH /api/v1/users/me`.
  - Katalog, Ulasan, & Akses PDF: `GET /api/v1/categories`, `GET /api/v1/ebooks`, `GET /api/v1/ebooks/:id`, `GET/POST /api/v1/ebooks/:id/reviews`, `DELETE /api/v1/ebooks/:id/reviews/me`, `GET /api/v1/ebooks/:id/access-url`.
  - SPK SAW: `GET /api/v1/recommendations/saw`.
  - Pesanan, Webhook, Demo QRIS, & Transaksi: `POST /api/v1/orders` (termasuk QRIS Xendit & free Rp 0), `GET /api/v1/orders/me`, `GET /api/v1/orders/:id`, `POST /api/v1/orders/:id/cancel`, `POST /api/v1/payments/webhook` (dual-mode), `/api/v1/payments/demo-qris/{status,lookup,pay}`, `GET /api/v1/transactions/my`.
  - Admin (`authenticate` + `authorize('ADMIN')`): `GET /admin/ping`, `GET /admin/dashboard`, `GET/PUT /admin/saw/weights`, CRUD `/admin/ebooks` (+ `upload-cover`, `upload-pdf-url`, `upload-pdf`, `:id/status`), CRUD `/admin/categories`, CRUD `/admin/authors`, `/admin/customers*`, `/admin/orders*` (+ `:id/access`, `:id/simulate-payment`), `GET /admin/payments`, `GET /admin/transactions`, `GET /admin/reports/sales`, `PATCH /admin/accesses/:id`.
- **Masih `[RENCANA]`:**
  1. **Pembayaran terpisah (rancangan awal):** `POST /api/v1/payments`, `GET /api/v1/payments/:id` *(saat ini tergabung pada `POST /api/v1/orders` dan `GET /api/v1/orders/:id`)*.
  2. **Audit Snapshot SAW (Keputusan #11):** `GET /api/v1/admin/saw/audit` (`SawCalculationSnapshot`).

---

## 5. Hubungan dengan `docs/02-api/`

- [`docs/02-api/api-spec.yaml`](../02-api/api-spec.yaml) merupakan spesifikasi OpenAPI 3.1 yang menjadi **sumber kebenaran rancangan endpoint paling lengkap**.
- Folder `docs/05-api/` menyajikan rancangan yang sama dalam format Markdown terstruktur agar mudah dibaca oleh tim backend, frontend, mobile, dan QA.
- Apabila terdapat perbedaan antara dokumentasi `docs/05-api/` versi lama dan `api-spec.yaml`, maka **`api-spec.yaml` dijadikan acuan utama** dan perbedaannya dicatat di [`api-gap-register.md`](./api-gap-register.md).
