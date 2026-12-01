# Sistem Informasi E-Commerce E-Book & SPK (Metode SAW)

![Infografik E-Commerce E-Book dan Rekomendasi SAW](./assets/image/Infografik%20E-Commerce%20E-Book%20dan%20Rekomendasi%20SAW.png)

Aplikasi e-commerce _single-seller_ (B2C) untuk pencarian, pemilihan, pembelian, dan pembacaan e-book secara daring, dilengkapi Sistem Pendukung Keputusan (SPK) berbasis metode **Simple Additive Weighting (SAW)** yang dihitung sepenuhnya di sisi backend.

> **Status Proyek:** Sebagian besar `[ADA]` — REST API backend inti & Admin CRUD lengkap (19 file Vitest, 158 test lulus), skema & migrasi Prisma 7 di PostgreSQL Supabase, integrasi pembayaran **Xendit Dynamic QRIS**, bucket privat Supabase Storage (`signed URL`), konsol `web/admin-web` Neo-Brutalism (19 test lulus), etalase `web/pengunjung-web` (10 rute), aplikasi mobile `mobile/ebook_store` (9 modul fitur, 20 file test), serta 59 halaman desain visual FigCraft di `design/`. Sebagian `[RENCANA]` — uji E2E live lintas platform penuh, aktivasi mode remote default pada mobile, dan deployment hosting produksi.

---

## 1. Tujuan Proyek

- Menyediakan platform penjualan e-book digital B2C dengan dua aktor utama: **Customer** dan **Admin**.
- Menjamin hak akses file PDF e-book dari bucket privat hanya diberikan via _signed URL_ sementara setelah pembayaran terverifikasi valid di backend.
- Memisahkan perhitungan SPK SAW secara eksklusif di backend (`backend/src/services/saw.service.ts`) agar kriteria, bobot, dan peringkat tetap konsisten serta dapat diaudit.

## 2. Fitur Utama

### Sudah Tersedia (`[ADA]`)

- **Backend API (`backend/`):**
  - Express 5 + TypeScript (ESM) + Zod + Prisma 7 (`@prisma/adapter-pg`) + TTL cache (`ttl-cache.ts`).
  - Endpoint kesehatan (`GET /api/v1/health`), autentikasi & sinkronisasi akun (`POST /api/v1/auth/sync`), profil (`GET/PUT /api/v1/users/me`), katalog publik (`GET /api/v1/categories`, `GET /api/v1/ebooks`, `GET /api/v1/ebooks/:id`).
  - Pemesanan & pembayaran (`POST /api/v1/orders`, `GET /api/v1/orders/me`, `GET /api/v1/orders/:id`, `POST /api/v1/payments/webhook`, `GET /api/v1/transactions/my`) dengan adapter **Xendit Dynamic QRIS** (`xendit.client.ts`).
  - Akses PDF privat (`GET /api/v1/ebooks/:id/access-url`) dengan validasi `EbookAccess` dan _signed URL_ Supabase Storage bucket `ebooks-private`.
  - Mesin rekomendasi SPK SAW (`GET /api/v1/recommendations/saw`) dan konfigurasi bobot admin (`GET/PUT /api/v1/admin/saw/weights`) yang dipersistensikan di tabel `saw_criteria`.
  - Modul Admin CRUD & operasional lengkap (`/api/v1/admin/dashboard`, `/ebooks`, `/categories`, `/customers`, `/orders`, `/payments`, `/transactions`, `/reports/sales`, `/accesses/:id`) dengan guard `authenticate` + `authorize('ADMIN')`.
  - Skema Prisma 10 model (`users`, `categories`, `ebooks`, `orders`, `order_items`, `payments`, `transactions`, `ebook_accesses`, `audit_logs`, `saw_criteria`), 2 migrasi (`20261116000000_init`, `20261126000000_add_saw_criteria`), dan skrip seeding berlabel `"DATA SIMULASI"`.
- **Admin Web (`web/admin-web/`):**
  - Konsol administrasi **Neo-Brutalism (3 Zona Intensitas)** dengan autentikasi Supabase + RBAC admin, dashboard KPI, katalog e-book (tabel & grid + upload sampul/PDF), kategori, penulis/penerbit, transaksi & audit webhook Xendit, keuangan, analitik, SPK SAW (kriteria, bobot, matriks), pelanggan, dan pengaturan sistem.
  - Terintegrasi ke REST API backend dengan fallback otomatis berlabel `"DATA SIMULASI"` jika backend tidak terjangkau.
- **Pengunjung Web (`web/pengunjung-web/`):**
  - Etalase pelanggan **Modern Neubrutalism** mencakup 10 rute utama: Beranda (`/`), Katalog (`/catalog`), Rekomendasi SPK SAW (`/recommendations`), Detail E-Book (`/books/:id`), Login (`/login`), Registrasi (`/register`), Pustaka Saya (`/library`), Akun (`/account`), Riwayat Pembelian (`/orders`), dan Detail Transaksi Xendit QRIS (`/orders/:id`).
  - Lapisan layanan API (`src/services/`) terhubung ke backend dengan fallback `"DATA SIMULASI"`.
- **Mobile App (`mobile/ebook_store/`):**
  - Aplikasi Flutter (Android) dengan arsitektur 3 lapis (`data/`, `domain/`, `presentation/`) mencakup 9 modul fitur: `splash`, `auth`, `home`, `catalog`, `recommendations`, `cart`, `checkout` (Xendit QRIS), `library` (termasuk _in-app PDF reader_ berbasis `pdfrx`), dan `profile_transactions`.
- **Desain Visual (`design/`):**
  - 3 dokumen native FigCraft (`admin-web.figcraft`, `pengunjung-web.figcraft`, `ebook-store-mobile.figcraft`) dengan total **59 halaman** terverifikasi visual dan snapshot PNG di masing-masing folder `previews/`.
- **Keamanan Repository (`scripts/`):**
  - Skrip `scripts/security-check.mjs` untuk memindai potensi kebocoran kredensial/secret pada file tracked Git.

### Dalam Pengembangan / Rencana (`[RENCANA]`)

- Pengujian _end-to-end_ (E2E) live lintas platform (`backend` + `admin-web` + `pengunjung-web` + `mobile`).
- Aktivasi mode _remote API_ sebagai default pada `mobile/ebook_store` (saat ini tersedia melalui flag konfigurasi).
- Deployment backend dan aplikasi web ke platform hosting produksi (menunggu finalisasi keputusan terbuka di [`docs/00-project/keputusan-terbuka.md`](./docs/00-project/keputusan-terbuka.md)).

## 3. Peran Pengguna

- **Customer (`CUSTOMER`):** Menjelajahi katalog, melihat rekomendasi hasil SPK SAW dari backend, membuat pesanan, membayar via Xendit Dynamic QRIS, melihat riwayat transaksi, dan membaca e-book di _in-app PDF reader_ setelah pembayaran terverifikasi (`[ADA]` UI & API backend).
- **Admin (`ADMIN`):** Mengelola katalog e-book, kategori, aset PDF privat, pelanggan, memantau pesanan/webhook/keuangan/analitik, serta mengatur kriteria dan bobot SPK SAW (`[ADA]` UI & API backend).

## 4. Ringkasan Arsitektur Sistem

- **Backend API (`backend/`):** Express 5 + TypeScript (ESM), validasi Zod, PostgreSQL Supabase via Prisma 7 (`@prisma/adapter-pg`), Supabase Auth, Supabase Storage bucket privat (`ebooks-private`), adapter Xendit QRIS, dan mesin SPK SAW.
- **Admin Web (`web/admin-web/`):** React 19 + TypeScript 6 + Vite 8 + `@supabase/supabase-js`.
- **Pengunjung Web (`web/pengunjung-web/`):** React 19 + TypeScript 6 + Vite 8 + `react-router-dom` + `lucide-react` + `motion`.
- **Mobile App (`mobile/ebook_store/`):** Flutter (Dart SDK `^3.12.0`) + `flutter_riverpod` + `dio` + `flutter_secure_storage` + `pdfrx`.

Detail arsitektur lengkap tersedia di [`docs/02-architecture/system-architecture.md`](./docs/02-architecture/system-architecture.md).

## 5. Technology Stack

- **Backend:** Node.js, Express `^5.3.0`, TypeScript `^7.0.2`, Zod `^4.6.7`, Prisma `^7.10.x` (`@prisma/client`, `@prisma/adapter-pg`, `pg`), `@supabase/supabase-js`, `multer`, `helmet`, `cors`, `express-rate-limit`, Vitest `^5.1.0`, Supertest.
- **Admin Web (`web/admin-web`):** React `^19.3.1`, TypeScript `^6.0.3`, Vite `^8.3.6`, `@supabase/supabase-js`, ESLint `^10.14.0`.
- **Pengunjung Web (`web/pengunjung-web`):** React `^19.3.1`, TypeScript `^6.0.3`, Vite `^8.3.6`, `react-router-dom` `^7.18.5`, `lucide-react`, `motion`, ESLint `^10.14.0`.
- **Mobile (`mobile/ebook_store`):** Flutter (Dart SDK `^3.12.0`), `flutter_riverpod`, `dio`, `flutter_secure_storage`, `pdfrx`, `device_preview`.
- **Database & Storage:** PostgreSQL Supabase & Supabase Storage bucket privat (`ebooks-private`).

## 6. Struktur Proyek

```text
ebook-ecommerce/
├── AGENTS.md                   # Aturan kerja & konvensi agen proyek
├── CHANGELOG.md                # Catatan perubahan aktual
├── CONTRIBUTING.md             # Panduan kontribusi & Conventional Commits
├── SECURITY.md                 # Kebijakan keamanan & pelaporan kerentanan
├── README.md                   # Dokumentasi utama proyek
├── assets/                     # Aset visual root (infografik & logo aplikasi)
├── backend/                    # API Node.js + Express 5 + TypeScript + Prisma 7
│   ├── prisma/                 # schema.prisma, migrations/, seed.ts, seed-data.ts
│   ├── scripts/                # Skrip verifikasi cloud live (verify-cloud-live.ts)
│   ├── src/                    # Source code backend (ESM: config, integrations, middlewares, modules, services, utils)
│   └── tests/                  # 19 suite unit & integration tests (Vitest)
├── web/
│   ├── admin-web/              # Aplikasi Web Admin (React + TS + Vite, Neo-Brutalism)
│   └── pengunjung-web/         # Aplikasi Web Pengunjung (React + TS + Vite, Neubrutalism)
├── mobile/
│   ├── AGENTS.md               # Aturan khusus pengembangan mobile Flutter
│   └── ebook_store/            # Aplikasi Mobile Flutter (Android, 9 modul fitur)
├── design/                     # 3 file FigCraft (.figcraft) & 59 preview PNG lintas platform
├── scripts/                    # Skrip utilitas repository (security-check.mjs)
└── docs/                       # Dokumentasi teknis, arsitektur, API (OpenAPI 3.1), SAW, & ADR
```

## 7. Prasyarat

- **Node.js** & **npm** (teruji di lingkungan pengembangan dengan Node `v24.15.0` dan npm `11.12.1`)
- **Flutter SDK** (untuk proyek `mobile/ebook_store`, Dart SDK `^3.12.0`)
- **Git**
- Proyek **Supabase** (PostgreSQL, Auth, & Storage bucket privat)
- Kredensial **Payment Gateway** (Xendit Test Mode / Sandbox) untuk pengujian pembayaran live

## 8. Panduan Instalasi

```powershell
# 1. Pasang dependensi backend
npm --prefix backend install

# 2. Pasang dependensi web
npm --prefix web/admin-web install
npm --prefix web/pengunjung-web install

# 3. Pasang dependensi mobile (di dalam mobile/ebook_store)
Push-Location mobile/ebook_store; flutter pub get; Pop-Location
```

## 9. Konfigurasi Environment

Salin template `.env.example` di masing-masing direktori tanpa melakukan commit file `.env`:

- Backend: salin [`backend/.env.example`](./backend/.env.example) ke `backend/.env`.
- Admin Web: salin [`web/admin-web/.env.example`](./web/admin-web/.env.example) ke `web/admin-web/.env`.
- Pengunjung Web: salin [`web/pengunjung-web/.env.example`](./web/pengunjung-web/.env.example) ke `web/pengunjung-web/.env`.
- Mobile: salin [`mobile/ebook_store/.env.example.json`](./mobile/ebook_store/.env.example.json) ke `mobile/ebook_store/.env.dart.json` bila menggunakan `--dart-define-from-file`.

> **Catatan Keamanan:** Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY`, secret webhook, atau kunci server payment gateway ke variabel `VITE_*` maupun kode Flutter.

## 10. Setup Database

1. Pastikan `DATABASE_URL` (transaction pooler port `6543`) dan `DIRECT_URL` (session pooler port `5432`) terisi di `backend/.env`.
2. Validasi skema Prisma, generate client, terapkan migrasi, dan jalankan seeding simulasi (hanya di lingkungan non-produksi):
   ```powershell
   npm --prefix backend run prisma:validate
   npm --prefix backend run prisma:generate
   npm --prefix backend run prisma:migrate:deploy
   npm --prefix backend run prisma:seed
   ```

## 11. Menjalankan Aplikasi

```powershell
# Backend (mode development)
npm --prefix backend run dev

# Web Admin
npm --prefix web/admin-web run dev

# Web Pengunjung
npm --prefix web/pengunjung-web run dev

# Mobile Flutter (dari mobile/ebook_store)
Push-Location mobile/ebook_store; flutter run; Pop-Location
```

## 12. Pengujian & Verifikasi

```powershell
# Backend typecheck, tests (Vitest), & Prisma validate
npm --prefix backend run typecheck
npm --prefix backend test
npm --prefix backend run prisma:validate

# Backend verifikasi cloud live (memerlukan .env Supabase & Xendit aktif)
npm --prefix backend run test:cloud

# Web Admin lint, tests, & build
npm --prefix web/admin-web run lint
npm --prefix web/admin-web test
npm --prefix web/admin-web run build

# Web Pengunjung lint, typecheck, & build
npm --prefix web/pengunjung-web run lint
npm --prefix web/pengunjung-web run typecheck
npm --prefix web/pengunjung-web run build

# Mobile analysis & tests (dari mobile/ebook_store)
Push-Location mobile/ebook_store; flutter analyze; flutter test; Pop-Location

# Audit keamanan repository (cegah kebocoran secret)
node scripts/security-check.mjs
```

Catatan hasil pengujian aktual dicatat di [`docs/09-testing/test-results.md`](./docs/09-testing/test-results.md).

## 13. Daftar Script Tersedia (`backend/package.json`)

- `npm --prefix backend run dev` — Menjalankan server development (`tsx watch src/server.ts`)
- `npm --prefix backend run build` — Kompilasi TypeScript ke `dist/`
- `npm --prefix backend run start` — Menjalankan hasil build (`node dist/server.js`)
- `npm --prefix backend run typecheck` — Pemeriksaan tipe TypeScript (`tsc --noEmit`)
- `npm --prefix backend run test` — Menjalankan 19 suite unit & integration test (`vitest run`)
- `npm --prefix backend run prisma:validate` — Validasi `prisma/schema.prisma`
- `npm --prefix backend run prisma:generate` — Generate Prisma Client ke `src/generated/prisma/`
- `npm --prefix backend run prisma:migrate:deploy` — Menerapkan migrasi Prisma ke database
- `npm --prefix backend run prisma:seed` — Menjalankan seeding data simulasi (`prisma/seed.ts`)
- `npm --prefix backend run test:cloud` — Verifikasi konektivitas live Supabase & Xendit (`scripts/verify-cloud-live.ts`)

## 14. Referensi Dokumentasi API, Desain & Teknis

- Indeks dokumentasi lengkap: [`docs/README.md`](./docs/README.md)
- Sumber kebenaran status fitur: [`docs/docs-proyek-ebook-ecommerce.md`](./docs/docs-proyek-ebook-ecommerce.md)
- Spesifikasi OpenAPI 3.1 & kontrak API: [`docs/02-api/api-overview.md`](./docs/02-api/api-overview.md), [`docs/02-api/api-spec.yaml`](./docs/02-api/api-spec.yaml), dan [`docs/02-api/webhook-contract.md`](./docs/02-api/webhook-contract.md)
- Dokumentasi metode SPK SAW: [`docs/03-saw/saw-method.md`](./docs/03-saw/saw-method.md) & [`docs/03-saw/perhitungan-manual.md`](./docs/03-saw/perhitungan-manual.md)
- Indeks desain visual FigCraft (59 halaman): [`design/README.md`](./design/README.md)
- Daftar keputusan proyek & ADR: [`docs/00-project/keputusan-terbuka.md`](./docs/00-project/keputusan-terbuka.md) & [`docs/adr/README.md`](./docs/adr/README.md)

## 15. Catatan Keamanan

Lihat [`SECURITY.md`](./SECURITY.md) untuk kebijakan keamanan, perlindungan kredensial, dan pelaporan kerentanan.

## 16. Panduan Kontribusi

Lihat [`CONTRIBUTING.md`](./CONTRIBUTING.md) untuk aturan branching, Conventional Commits, dan pembaruan dokumentasi.

## 17. Lisensi

Belum tersedia dalam implementasi atau sumber proyek yang diperiksa (jenis lisensi belum diputuskan oleh pemilik proyek).

## 18. Status Proyek

- **Sudah Tersedia (`[ADA]`):** Backend REST API inti & Admin CRUD lengkap (19 file / 158 test lulus), database PostgreSQL Supabase termigrasi & terseed, Xendit Dynamic QRIS, Supabase Storage bucket privat (`signed URL`), `web/admin-web` (19 test lulus), `web/pengunjung-web` (10 rute), `mobile/ebook_store` (9 modul fitur, 20 file test), serta 59 halaman desain FigCraft.
- **Tahap Berikutnya (`[RENCANA]`):** Uji E2E live lintas platform, aktivasi default remote pada mobile, dan deployment produksi setelah keputusan terbuka di [`docs/00-project/keputusan-terbuka.md`](./docs/00-project/keputusan-terbuka.md) difinalisasi.
