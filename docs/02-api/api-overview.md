# Gambaran Umum API (`API Overview`)

**Status:** `[ADA]` (seluruh endpoint inti bisnis, callback verifikasi email `GET /` & `GET /auth/verified`, ulasan/rating, demo QRIS, & Admin CRUD lengkap termasuk penulis & upload cover/PDF di `backend/src/` — **21 file Vitest**, 185/185 tes lulus 5 Des + 2 tes callback baru `e6e102d` perlu re-run; manifest deploy `vercel.json` Multi-Services & `render.yaml` tersedia) | `[RENCANA]` (re-run tes pasca-`e6e102d`, verifikasi E2E live lintas platform penuh, & verifikasi runtime URL produksi)

Dokumen ini menjelaskan arsitektur REST API **E-Book Store** pada `backend/` (*Node.js + Express + TypeScript + Zod + Prisma 7 ESM*), batas tanggung jawab antar komponen, serta daftar status implementasi endpoint.

---

## 1. Tujuan & Base Path API

- **Tujuan API:** Menjadi satu-satunya gerbang terpusat (*single source of truth*) bagi aplikasi klien (`mobile/ebook_store`, `web/pengunjung-web`, `web/admin-web`) untuk mengakses data, transaksi pembayaran, hak akses PDF privat, dan perhitungan rekomendasi `SPK SAW`.
- **Base Path:** `/api/v1` (contoh URL nonrahasia: `https://api.example.com/api/v1`).
- **Prinsip Desain REST:** Berorientasi *resource* (`/ebooks`, `/orders`, `/payments`), *stateless* berbasis *Bearer JWT*, validasi skema ketat di `backend/` menggunakan **Zod**, serta respons JSON terstandar.

---

## 2. Daftar Aktor & Ringkasan Kelompok Endpoint

| Aktor | Peran dalam API | Kelompok Endpoint |
|---|---|---|
| **Publik** | Mengakses halaman callback verifikasi email Supabase (non-API), kesehatan layanan, konfigurasi publik auth, katalog aktif, detail & ulasan `e-book`, rekomendasi SAW, dan utilitas demo QRIS | `GET /`, `GET /auth/verified` *(non-API HTML)*; `/health`, `/auth/public-config`, `/categories`, `/ebooks`, `/ebooks/{id}`, `/ebooks/{id}/reviews`, `/recommendations/saw`, `/payments/demo-qris/*` |
| **Pelanggan (`CUSTOMER`)** | Sinkronisasi/kelola profil, ulasan/rating, checkout/batal pesanan, pantau order & riwayat transaksi, minta `signed URL` PDF | `/auth/sync`, `/users/me`, `/ebooks/{id}/reviews*`, `/orders*`, `/transactions/my`, `/ebooks/{id}/access-url` |
| **Admin (`ADMIN`)** | Manajemen kategori, penulis, & `e-book` (+ upload cover/PDF), pantau pelanggan/order/payment/transaksi, simulasi pembayaran, laporan, bobot SAW, cabut akses | `/admin/*` |
| **Payment Gateway** | Mengirim notifikasi status pembayaran secara asinkron | `POST /api/v1/payments/webhook` |

---

## 3. Arsitektur & Batas Tanggung Jawab API (`[ADA]`)

```mermaid
flowchart LR
    Mobile["Flutter Mobile"]
    VisitorWeb["Web Pengunjung"]
    AdminWeb["Admin Web"]
    Backend["Express REST API"]
    Auth["Supabase Auth"]
    Database[("PostgreSQL Supabase")]
    Storage["Supabase Storage (ebooks-private & ebook-covers)"]
    Payment["Payment Gateway"]

    Mobile -->|"HTTPS REST + Bearer JWT"| Backend
    VisitorWeb -->|"HTTPS REST + Bearer JWT"| Backend
    AdminWeb -->|"HTTPS REST + Bearer JWT (ADMIN)"| Backend
    Backend -->|"Verifikasi JWT"| Auth
    Backend -->|"Prisma 7 ORM"| Database
    Backend -->|"Service Role / Signed URL"| Storage
    Backend -->|"Inisiasi Bayar"| Payment
    Payment -->|"Webhook + Signature"| Backend
```

- **Klien (`Mobile`, `Web Pengunjung`, `Admin Web`):** Dilarang mengakses PostgreSQL atau `Storage Privat` secara langsung, dilarang menghitung skor SAW, dan dilarang menyimpan *service role key* / secret gateway.
- **Backend Express:** Bertanggung jawab penuh atas verifikasi token `Supabase Auth`, otorisasi `RBAC`, validasi Zod, perhitungan harga & `SPK SAW`, verifikasi *signature webhook*, dan penerbitan `signed URL` sementara.

---

## 4. Daftar Endpoint: `[ADA]` vs `[RENCANA]`

| Endpoint | Method | Role Minimum | Status Aktual |
|---|---|---|---|
| `/`, `/auth/verified` *(non-API HTML)* | `GET` | Publik | **`[ADA]`** (`backend/src/app.ts` & `auth-verification-page.ts`, CSP nonce, `no-store`, XSS escaping, auto-sync `/api/v1/auth/sync`) |
| `/api/v1/health` | `GET` | Publik | **`[ADA]`** (`backend/src/app.ts`, teruji di Vitest) |
| `/api/v1/admin/ping` | `GET` | `ADMIN` | **`[ADA]`** (`backend/src/modules/admin/admin.routes.ts`, memakai `authenticate` + `authorize('ADMIN')`) |
| `/api/v1/auth/public-config` | `GET` | Publik | **`[ADA]`** (`auth.routes.ts`, teruji di Vitest) |
| `/api/v1/auth/sync`, `/api/v1/users/me` | `POST`, `GET`, `PATCH` | `CUSTOMER \| ADMIN` | **`[ADA]`** (`auth.routes.ts` & `user.routes.ts`, teruji di Vitest) |
| `/api/v1/categories`, `/api/v1/ebooks`, `/api/v1/ebooks/{id}`, `/api/v1/ebooks/{id}/reviews` | `GET` | Publik | **`[ADA]`** (`catalog.routes.ts` & `reviews/`, teruji di Vitest) |
| `/api/v1/ebooks/{id}/reviews`, `/api/v1/ebooks/{id}/reviews/me` | `POST`, `DELETE` | `CUSTOMER \| ADMIN` | **`[ADA]`** (`catalog.routes.ts` & `reviews/`, teruji di Vitest) |
| `/api/v1/recommendations/saw` | `GET` | Publik | **`[ADA]`** (`recommendation.routes.ts` & `saw.service.ts`, teruji di Vitest) |
| `/api/v1/orders`, `/orders/me`, `/orders/{id}`, `/orders/{id}/cancel` | `POST`, `GET` | Terautentikasi (`authenticate`, kepemilikan `userId`) | **`[ADA]`** (`order.routes.ts`, mencakup inisiasi Xendit Dynamic QRIS & alur e-book gratis Rp 0, teruji di Vitest) |
| `/api/v1/transactions/my` | `GET` | `CUSTOMER` (`authorize('CUSTOMER')`) | **`[ADA]`** (`transaction.routes.ts`, teruji di Vitest) |
| `/api/v1/ebooks/{id}/access-url` | `GET` | `CUSTOMER` (wajib `EbookAccess` aktif) `\| ADMIN` | **`[ADA]`** (`catalog.routes.ts` & `ebook-access.service.ts`, TTL default **300 detik**, teruji di Vitest) |
| `/api/v1/payments/webhook`, `/api/v1/payments/demo-qris/*` | `POST`, `GET` | Payment Gateway / Demo | **`[ADA]`** (`payment.routes.ts`, verifikasi `x-callback-token` Xendit + HMAC-SHA512 & idempoten, teruji di Vitest) |
| `/api/v1/admin/dashboard`, `/api/v1/admin/saw/weights` | `GET`, `PUT` | `ADMIN` | **`[ADA]`** (`admin.routes.ts`, teruji di Vitest) |
| `/api/v1/admin/categories*`, `/admin/authors*`, `/admin/ebooks*` (termasuk `upload-cover` & `upload-pdf`), `/admin/customers*`, `/admin/orders*` (termasuk `access` & `simulate-payment`), `/admin/payments`, `/admin/transactions`, `/admin/reports/sales`, `/admin/accesses/{id}` | `GET`, `POST`, `PATCH`, `PUT`, `DELETE` | `ADMIN` | **`[ADA]`** (`admin.routes.ts`, **56 test integrasi lulus** di `admin-routes.test.ts`) |

> **Catatan Sinkronisasi:** Dokumen lama pada `docs/05-api/api-endpoints.md` masih mencantumkan endpoint register/login kredensial lokal serta variasi path `/ebooks/:id/access` dan `/ebooks/recommendations`. Acuan spesifikasi API terbaru adalah [`api-spec.yaml`](./api-spec.yaml).

---

## 5. Tautan Referensi Silang
- Spesifikasi OpenAPI 3.1: [`api-spec.yaml`](./api-spec.yaml)
- Desain & Arsitektur: [`architecture.md`](../01-design/architecture.md), [`erd.md`](../01-design/erd.md), [`sequence-diagram.md`](../01-design/sequence-diagram.md)
- Proses Bisnis: [`customer-workflow.md`](../03-business-process/customer-workflow.md), [`transaction-workflow.md`](../03-business-process/transaction-workflow.md)
- Pengujian: [`test-cases.md`](../09-testing/test-cases.md), [`test-results.md`](../09-testing/test-results.md)
