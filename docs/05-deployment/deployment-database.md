# Panduan Deployment Database & Storage (`PostgreSQL Supabase + Prisma 7`)

**Status:** `[ADA]` (skema 12 model & 4 enum, adapter Prisma 7 `PrismaPg`, **4 migrasi SQL** di `backend/prisma/migrations/` + 8 `CHECK` constraints, `seed.ts`, bucket privat `ebooks-private` & publik `ebook-covers`, endpoint `access-url`/`upload-pdf`/`upload-pdf-url`/`upload-cover`) | `[RENCANA]` (apply live 2 migrasi 3 Des pada target produksi, migrasi perbaikan drift `payments.provider DEFAULT 'midtrans'`, konfigurasi policy RLS detail Supabase, serta backup/PITR & restore drill)  
**Target Kode:** `backend/prisma/schema.prisma`, `backend/prisma.config.ts`, `backend/src/config/prisma.ts`, `backend/src/config/supabase.ts`  
**Referensi Utama:** [`AGENTS.md`](../../AGENTS.md), [`docs/04-database/`](../04-database/).

---

## 1. Konfigurasi Prisma 7 & Supabase PostgreSQL (`[ADA]`)

Berdasarkan verifikasi langsung pada file konfigurasi backend:

1. **`backend/prisma.config.ts` (`[ADA]`):**
   - Lokasi skema: `prisma/schema.prisma`.
   - Lokasi migrasi target: `prisma/migrations`.
   - Datasource URL untuk CLI Prisma: `process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? ''`.
2. **`backend/src/config/prisma.ts` (`[ADA]`):**
   - Menggunakan driver adapter `@prisma/adapter-pg` (`PrismaPg`) dan `pg.Pool` yang membaca `env.DATABASE_URL` (`max: 3` saat `process.env.VERCEL`, `10` di luar Vercel, `idleTimeoutMillis: 30_000`, `connectionTimeoutMillis: 10_000`, `keepAlive: true`).
   - Mengekspor **`prisma`** dan **`disconnectDatabase()`** *(catatan jujur: fungsi `checkDatabaseConnection()` belum ada di `prisma.ts` dan berstatus `[RENCANA]` bila dibutuhkan readiness check)*.
3. **Pemisahan Port Koneksi Supabase (`[ADA]` di `backend/.env.example`):**
   - **`DATABASE_URL` (Port `6543` — Transaction Pooler / PgBouncer):** Digunakan oleh aplikasi runtime (`?pgbouncer=true`) agar efisien terhadap batas koneksi.
   - **`DIRECT_URL` (Port `5432` — Direct Connection):** Digunakan oleh CLI Prisma (`prisma migrate`, `prisma db push`) karena perintah DDL/migrasi tidak stabil melalui transaction pooler port `6543`.

---

## 2. Status Skema & Migrasi (`[ADA]` 4 Migrasi SQL / `[RENCANA]` Sinkronisasi Live & Drift Fix)

- **Skema (`backend/prisma/schema.prisma` — `[ADA]`):** Berisi **12 model** (`User`, `Category`, `Author`, `Ebook`, `Order`, `OrderItem`, `Payment`, `Transaction`, `EbookAccess`, `AuditLog`, `SawCriterion`, `EbookReview`), **4 enum** (`UserRole`, `OrderStatus`, `PaymentStatus`, `SawCriterionType`), 15 FK, 3 composite unique, 19 `@@index`, dan **8 SQL `CHECK` constraints** pada migrasi.
- **Direktori `backend/prisma/migrations/` (`[ADA]`):** Sudah berisi **4 migrasi SQL ter-commit**:
  1. `20261116000000_init` (tabel inti + 7 `CHECK` constraints)
  2. `20261126000000_add_saw_criteria`
  3. `20261203000000_add_ebook_reviews` (+1 `CHECK` rating `1..5`)
  4. `20261203120000_add_authors`
- **Seeding (`[ADA]`):** `backend/prisma/seed.ts` & `seed-data.ts` (berlabel `"DATA SIMULASI"`, dilindungi guard `NODE_ENV === 'production' && ALLOW_SIMULATION_SEED !== 'true'`).
- **Sisa Pekerjaan Migrasi (`[RENCANA]`):**
  - Verifikasi & jalankan ulang `npm run prisma:migrate:deploy` pada database target produksi agar seluruh 4 migrasi (termasuk 2 migrasi 3 Des) terkonfirmasi aktif.
  - Buat migrasi perbaikan drift SQL: `20261116000000_init/migration.sql:91` masih menyetel `payments.provider DEFAULT 'midtrans'`, sedangkan `schema.prisma:155` memakai `@default("xendit")`.
- **Aturan Instalasi Prisma 7 (`AGENTS.md`):** Sebelum memperbarui atau menginstal ulang Prisma, wajib memeriksa `npm view prisma dist-tags` agar tidak memasang versi RC yang bertag `latest`.

### Alur Migrasi Target (`[ADA]` Skrip / `[RENCANA]` Eksekusi Produksi)

- **Development / Staging:** `npx prisma migrate dev` (menggunakan `DIRECT_URL`).
- **Production / CI:** `npm run prisma:migrate:deploy` (`npx prisma migrate deploy`, non-interaktif), diikuti `npm run prisma:generate`.
- **Validasi Skema:** `npm run prisma:validate`.

---

## 3. Konfigurasi Supabase Storage (`[ADA]` Bucket Privat & Publik)

Berdasarkan `backend/src/config/env.ts`, `backend/src/config/supabase.ts`, dan `backend/src/integrations/storage/supabase-storage.ts` (`[ADA]`):

- **Bucket Privat PDF (`SUPABASE_EBOOK_BUCKET`, default `ebooks-private` — `[ADA]`):** Wajib **PRIVAT** (`public: false`). Maksimum 25 MB, validasi magic bytes `%PDF-`, mendukung unggah multipart (`POST /api/v1/admin/ebooks/upload-pdf`) maupun signed upload URL langsung (`POST /api/v1/admin/ebooks/upload-pdf-url`, 7 Des 2026), serta pembersihan *best-effort* (`deleteEbookStorageAssets`) saat e-book dihapus.
- **Bucket Publik Sampul (`SUPABASE_COVER_BUCKET`, default `ebook-covers` — `[ADA]`):** Maksimum 5 MB, validasi magic bytes JPEG/PNG/WebP via `POST /api/v1/admin/ebooks/upload-cover`.
- **Mekanisme Akses File PDF (`[ADA]`):**
  - Aplikasi klien (`admin-web`, `pengunjung-web`, `ebook_store`) tidak pernah memegang `SUPABASE_SERVICE_ROLE_KEY`.
  - Endpoint `GET /api/v1/ebooks/:id/access-url` memverifikasi `EbookAccess` aktif (`isRevoked = false`) + bypass inspeksi `ADMIN`, lalu menerbitkan **signed URL sementara** (default TTL 300 detik) via `createPrivatePdfSignedUrl` *(catatan jujur: perbaikan celah `BR-ACC-06` arsip di `ebook-access.service.ts:30` masih `[RENCANA]`)*.

---

## 4. Strategi Backup, RLS Detail, Pemulihan, & Non-Hard-Delete (`[RENCANA]`)

1. **Backup Database Supabase (`[RENCANA]`):** Aktifkan backup harian otomatis dan Point-in-Time Recovery (PITR) sesuai paket Supabase yang dipilih sebelum go-live produksi.
2. **Kebijakan RLS Detail (`[RENCANA]`):** Belum ada file SQL policy Row Level Security (RLS) ter-commit di repo; verifikasi/penerapan RLS detail di Supabase Dashboard dijadwalkan sebelum go-live.
3. **Uji Restore Berkala (`[RENCANA]`):** Lakukan uji restore backup ke instance staging secara berkala untuk memverifikasi integritas data transaksi dan `ebook_accesses`.
4. **Perlindungan Data Transaksional (`[ADA]`):** Relasi `onDelete: Restrict` di `schema.prisma` dan arsip `PATCH /admin/ebooks/:id/status` melindungi riwayat `OrderItem`, `Transaction`, dan `EbookAccess` pelanggan agar tetap utuh.
