# Backend API (`backend/`) — E-Book E-Commerce & SPK (Metode SAW)

Layanan REST API inti untuk **Sistem Informasi E-Commerce E-Book & SPK (Metode SAW)** yang melayani `web/admin-web`, `web/pengunjung-web`, dan `mobile/ebook_store`.

> **Status:** `[ADA]` — Seluruh modul bisnis inti, Admin CRUD, integrasi Supabase Auth & Storage privat, adapter pembayaran Xendit Dynamic QRIS, TTL cache, serta mesin perhitungan SPK SAW telah diimplementasikan dan teruji (**19 file suite Vitest, 158/158 skenario lulus**).

---

## 1. Technology Stack (`[ADA]`)
- **Runtime & Bahasa:** Node.js (ESM, `"type": "module"`), TypeScript `^7.0.2`
- **Framework HTTP:** Express `^5.3.0`, `helmet`, `cors`, `express-rate-limit`, `multer`
- **Validasi:** Zod `^4.6.7`
- **ORM & Database:** Prisma `^7.10.x` (`@prisma/client`, `@prisma/adapter-pg`, `pg`) dengan PostgreSQL Supabase
- **Autentikasi & Storage:** `@supabase/supabase-js` (verifikasi token Supabase Auth & *signed URL* bucket privat `ebooks-private`)
- **Pengujian:** Vitest `^5.1.0` & Supertest `^7.3.2`

---

## 2. Struktur Direktori Aktual (`[ADA]`)

```text
backend/
├── prisma/
│   ├── schema.prisma               # 10 model: User, Category, Ebook, Order, OrderItem, Payment, Transaction, EbookAccess, AuditLog, SawCriterion
│   ├── migrations/
│   │   ├── 20261116000000_init/
│   │   └── 20261126000000_add_saw_criteria/
│   ├── seed.ts                     # Seeding data simulasi (diblokir di production)
│   └── seed-data.ts                # Dataset simulasi berlabel "DATA SIMULASI"
├── scripts/
│   └── verify-cloud-live.ts        # Verifikasi konektivitas live Supabase & Xendit
├── src/
│   ├── app.ts                      # Konfigurasi Express, security middleware, & mounting router
│   ├── server.ts                   # Entry point HTTP server
│   ├── config/                     # env.ts, prisma.ts, supabase.ts
│   ├── generated/prisma/           # Prisma Client hasil generate
│   ├── integrations/
│   │   ├── payment/xendit.client.ts
│   │   └── storage/supabase-storage.ts
│   ├── middlewares/                # auth, error, not-found, rate-limit, security, upload, validate
│   ├── modules/
│   │   ├── admin/                  # CRUD e-book, kategori, pelanggan, pesanan, pembayaran, transaksi, laporan, akses, SAW, dashboard
│   │   ├── auth/                   # Sinkronisasi pengguna Supabase Auth (/api/v1/auth/sync)
│   │   ├── catalog/                # Katalog publik kategori & e-book
│   │   ├── ebook-access/           # Validasi kepemilikan & penerbitan signed URL PDF privat
│   │   ├── orders/                 # Pembuatan & pelacakan pesanan pelanggan
│   │   ├── payments/               # Webhook pembayaran (Xendit x-callback-token & HMAC-SHA512)
│   │   ├── recommendations/        # Endpoint rekomendasi SPK SAW
│   │   ├── transactions/           # Riwayat transaksi pelanggan
│   │   └── users/                  # Profil pengguna (/api/v1/users/me)
│   ├── services/
│   │   └── saw.service.ts          # Engine perhitungan Simple Additive Weighting (backend-only)
│   └── utils/                      # app-error.ts, audit-logger.ts, response.ts, ttl-cache.ts
├── tests/
│   ├── health.test.ts
│   ├── unit/                       # 12 file unit test (saw, order, payment, catalog, user, ebook-access, xendit, ttl-cache, dll.)
│   └── integration/                # 6 file integration test Supertest (admin, catalog, order-payment, saw, transaction, user-auth)
├── .env.example
├── prisma.config.ts
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

> **Konvensi ESM:** Semua import relatif di dalam file `.ts` wajib menggunakan ekstensi `.js`.

---

## 3. Variabel Lingkungan (`.env.example`)

Salin `.env.example` menjadi `.env` (jangan pernah commit `.env`):

| Variabel | Keterangan |
| :--- | :--- |
| `PORT` | Port HTTP server (default `3000`) |
| `NODE_ENV` | Lingkungan eksekusi (`development` / `test` / `production`) |
| `CORS_ORIGINS` | Daftar origin yang diizinkan dipisahkan koma (contoh: `http://localhost:5173,http://localhost:5174`) |
| `DATABASE_URL` | Koneksi PostgreSQL Supabase (transaction pooler port `6543`) |
| `DIRECT_URL` | Koneksi PostgreSQL langsung untuk migrasi Prisma (port `5432`) |
| `SUPABASE_URL` | URL proyek Supabase |
| `SUPABASE_ANON_KEY` | Public anon key Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key Supabase (**HANYA di backend**, dilarang diekspos ke klien) |
| `SUPABASE_EBOOK_BUCKET` | Nama bucket privat penyimpanan PDF (default `ebooks-private`) |
| `PAYMENT_GATEWAY_PROVIDER` | Provider gateway pembayaran (`xendit` / `midtrans`) |
| `PAYMENT_GATEWAY_IS_PRODUCTION` | `false` untuk sandbox/test mode, `true` untuk produksi |
| `PAYMENT_GATEWAY_BASE_URL` | Base URL API payment gateway |
| `PAYMENT_GATEWAY_SERVER_KEY` | Secret / API key server payment gateway |
| `PAYMENT_GATEWAY_WEBHOOK_SECRET` | Secret verifikasi webhook (`x-callback-token` / HMAC) |

---

## 4. Ringkasan Endpoint API (`/api/v1`) `[ADA]`

Spesifikasi OpenAPI 3.1 lengkap tersedia di [`docs/02-api/api-spec.yaml`](../docs/02-api/api-spec.yaml).

| Grup | Endpoint Utama | Akses |
| :--- | :--- | :--- |
| **Health** | `GET /api/v1/health` | Publik |
| **Auth & User** | `POST /api/v1/auth/sync`, `GET /api/v1/users/me`, `PUT /api/v1/users/me` | Authenticated |
| **Katalog Publik** | `GET /api/v1/categories`, `GET /api/v1/ebooks`, `GET /api/v1/ebooks/:id` | Publik |
| **Akses E-Book Privat** | `GET /api/v1/ebooks/:id/access-url` | Authenticated (`EbookAccess` aktif / `ADMIN`) |
| **Pesanan & Transaksi** | `POST /api/v1/orders`, `GET /api/v1/orders/me`, `GET /api/v1/orders/:id`, `GET /api/v1/transactions/my` | `CUSTOMER` |
| **Webhook Pembayaran** | `POST /api/v1/payments/webhook` | Terverifikasi signature / `x-callback-token` |
| **Rekomendasi SPK SAW** | `GET /api/v1/recommendations/saw` | Publik (dihitung eksklusif di backend) |
| **Admin** | `/api/v1/admin/ping`, `/dashboard`, `/saw/weights`, `/ebooks*`, `/categories*`, `/customers*`, `/orders*`, `/payments`, `/transactions`, `/reports/sales`, `/accesses/:id` | `ADMIN` (`authenticate` + `authorize('ADMIN')`) |

---

## 5. Setup & Perintah Pengembangan

Jalankan dari direktori `backend/` (atau gunakan `npm --prefix backend ...` dari root):

```powershell
# 1. Salin template environment
Copy-Item .env.example .env

# 2. Pasang dependensi
npm install

# 3. Validasi & generate Prisma Client
npm run prisma:validate
npm run prisma:generate

# 4. Terapkan migrasi & seeding data simulasi (opsional untuk DB lokal/dev)
npm run prisma:migrate:deploy
npm run prisma:seed

# 5. Jalankan server development (hot-reload via tsx)
npm run dev
```

### Pengujian & Build

```powershell
npm run typecheck    # tsc --noEmit
npm test             # vitest run (19 file, 158 skenario)
npm run build        # kompilasi TypeScript ke dist/
npm run start        # jalankan hasil build (node dist/server.js)
npm run test:cloud   # verifikasi konektivitas live Supabase & Xendit
```

---

## 6. Prinsip Keamanan & SPK SAW
- **SAW Backend-Only:** Normalisasi *Benefit*/*Cost*, validasi jumlah bobot ($\sum w_j = 1$), dan pemeringkatan e-book dikunci di `src/services/saw.service.ts` dengan kriteria tersimpan di tabel `saw_criteria`. Bobot dari klien tidak dipercaya.
- **Autentikasi & RBAC:** Token diverifikasi via `supabase.auth.getUser(token)` di `src/middlewares/auth.middleware.ts`; seluruh rute `/api/v1/admin/*` dilindungi `authenticate` dan `authorize('ADMIN')`.
- **Storage Privat:** File PDF disimpan di bucket privat (`public: false`) dan hanya diakses lewat *signed URL* berdurasi singkat.
- **Hardening HTTP:** Menggunakan `helmet`, validasi CORS, sanitasi body (`sanitizeRequestBody`), `noStoreCacheHeaders` untuk rute sensitif, dan *rate limiting* (`apiRateLimiter`, `sensitiveEndpointLimiter`).
