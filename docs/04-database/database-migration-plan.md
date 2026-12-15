# Rencana Migrasi Basis Data (`Database Migration Plan`)

> **Status Dokumen:** `[ADA]` (Dokumentasi rencana migrasi & 4 file migrasi SQL ter-commit) | **Verifikasi Deploy Live 2 Migrasi Terbaru & Perbaikan Drift:** `[RENCANA]`
> **Peringatan Mutlak:** **Jangan menjalankan migrasi ke database production tanpa persetujuan, backup, dan verifikasi koneksi.**

---

## 1. Status Saat Ini (`[ADA]` vs `[RENCANA]`)

- **Sudah `[ADA]`:**
  1. [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) (**12 model, 4 enum**), [`backend/prisma.config.ts`](../../backend/prisma.config.ts) (Prisma 7 menunjuk `prisma/migrations`), dan [`backend/src/config/prisma.ts`](../../backend/src/config/prisma.ts). Perintah `npx prisma validate` lulus (tercatat di [`test-results.md`](../09-testing/test-results.md)).
  2. **4 migrasi SQL ter-commit** pada `backend/prisma/migrations/`:
     - `20261116000000_init`: 9 tabel awal (`users`, `categories`, `ebooks`, `orders`, `order_items`, `payments`, `transactions`, `ebook_accesses`, `audit_logs`), 3 enum, dan **7 SQL `CHECK` constraint**.
     - `20261126000000_add_saw_criteria`: enum `SawCriterionType` dan tabel `saw_criteria`.
     - `20261203000000_add_ebook_reviews`: tabel `ebook_reviews` dan **1 SQL `CHECK` constraint** (`rating BETWEEN 1 AND 5`).
     - `20261203120000_add_authors`: tabel `authors`, kolom `ebooks.author_id`, serta SQL *backfill* non-destruktif dari `ebooks.author`.
  3. Kode Prisma Client ter-generate di `backend/src/generated/prisma/`.
- **Masih `[RENCANA]`:**
  1. Verifikasi ulang eksekusi `npx prisma migrate deploy` pada seluruh instance remote PostgreSQL Supabase untuk memastikan 2 migrasi 3 Des (`add_ebook_reviews`, `add_authors`) sinkron menyeluruh.
  2. Migrasi koreksi drift default `payments.provider` (`DEFAULT 'midtrans'` di `20261116000000_init/migration.sql:91` vs `@default("xendit")` di `schema.prisma:155`).
  3. Migrasi opsional model `SawCalculationSnapshot` (#11) dan indeks/CHECK lanjutan.

---

## 2. Prasyarat Koneksi & Persiapan Lingkungan (`[RENCANA]`)

1. Instance PostgreSQL Supabase telah tersedia dan variabel `DATABASE_URL` (serta `DIRECT_URL` untuk operasi migrasi Prisma 7 pada `prisma.config.ts`) terkonfigurasi aman di `.env` lokal/server (tidak pernah di-commit).
2. Verifikasi skema sebelum migrasi dengan `npx prisma validate`.
3. Pastikan kebijakan migrasi memisahkan lingkungan pengembangan/staging dan production.

---

## 3. Tahapan & Urutan Migrasi (`[ADA]` 4 Migrasi SQL / `[RENCANA]` Verifikasi Live & Lanjutan)

| Tahap | Aktivitas | Prasyarat | Artefak | Validasi | Risiko | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **M-01** | **Migrasi Awal 9 Model Inti** (`users`, `categories`, `ebooks`, `orders`, `order_items`, `payments`, `transactions`, `ebook_accesses`, `audit_logs` + 7 `CHECK`) | `DATABASE_URL` / `DIRECT_URL` valid; `prisma validate` lulus | `prisma/migrations/20261116000000_init/` | Verifikasi tabel, enum, FK, CHECK, dan indeks di PostgreSQL | Koneksi gagal atau konflik tabel lama di Supabase | `[ADA]` file SQL & teruji di DB live awal |
| **M-02** | **Sinkronisasi Prisma Client** (`npx prisma generate`) | Skema `schema.prisma` valid | `backend/src/generated/prisma/` | `npm run typecheck` lulus | Ketidakcocokan versi client dengan schema | `[ADA]` |
| **M-03a** | **Migrasi SAW, Ulasan, & Penulis** (`SawCriterion`, `EbookReview` + 1 `CHECK`, `Author` + backfill non-destruktif) | `M-01` terpasang | `20261126000000_add_saw_criteria`, `20261203000000_add_ebook_reviews`, `20261203120000_add_authors` | `prisma validate` + tes Vitest + `prisma migrate deploy` live | Kegagalan backfill bila ada duplikasi nama | `[ADA]` file SQL / `[RENCANA]` verifikasi deploy ulang 2 migrasi 3 Des |
| **M-03b** | **Migrasi Snapshot SAW (`SawCalculationSnapshot`)** | Keputusan Terbuka #11 disahkan | `prisma/migrations/<timestamp>_saw_snapshot/` | `prisma validate` + unit/integration test backend | Migrasi berulang bila struktur audit berubah | `[RENCANA]` |
| **M-04** | **Perbaikan Drift `payments.provider` & Indeks/CHECK Lanjutan** (`'midtrans' -> 'xendit'`, `ebooks(is_active, category_id)`, `pg_trgm`, `CHECK page_count/published_year`) | Backup DB & uji beban / audit DDL | Migrasi SQL tambahan | Uji query & cek default kolom di `information_schema` | Lock tabel sementara jika data sudah besar | `[RENCANA]` |

---

## 4. Strategi Backup, Rollback Konseptual & Risiko

- **Backup Sebelum Migrasi:** Sebelum menjalankan migrasi pada database bersama atau production, wajib mengambil *snapshot/backup* database Supabase terlebih dahulu (`[RENCANA]`).
- **Rollback Konseptual:** Prisma Migrate bersifat *forward-only* di production. Apabila terjadi kegagalan skema, siapkan skrip migrasi pembalik (*down migration* manual) atau pulihkan dari backup sebelum migrasi.
- **Dampak Keputusan SAW:** Model `SawCriterion`, `EbookReview`, dan `Author` sudah `[ADA]` dalam 3 migrasi terpisah; hanya model `SawCalculationSnapshot` yang ditunda hingga Keputusan #11 disahkan.
- **Larangan Production:** Dilarang keras menjalankan `prisma migrate dev`, `prisma db push --force-reset`, atau `migrate reset` pada database production.
