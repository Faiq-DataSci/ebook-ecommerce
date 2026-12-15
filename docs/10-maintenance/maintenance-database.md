# Pemeliharaan Basis Data & Storage (`Database Maintenance`)

**Status:** `[ADA]` (skema 12 model & 4 enum, 4 migrasi SQL, `seed.ts`, `AuditLog`, pool `PrismaPg`, `deleteEbookStorageAssets`, & skrip `prisma:*`/`test:cloud`) | `[RENCANA]` (prosedur pemeliharaan operasional pasca-rilis, readiness DB di `prisma.ts`, cron order `EXPIRED`, perbaikan drift `payments.provider DEFAULT 'midtrans'`, RLS detail, & backup/PITR)  
**Referensi Utama:** [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma), [`backend/prisma.config.ts`](../../backend/prisma.config.ts), [`backend/src/config/prisma.ts`](../../backend/src/config/prisma.ts), [`docs/04-database/database-migration-plan.md`](../04-database/database-migration-plan.md), [`docs/04-database/database-security.md`](../04-database/database-security.md).

---

## 1. Arsitektur Koneksi Database (`[ADA]` Konfigurasi / `[RENCANA]` Operasional)

- **Engine & ORM:** PostgreSQL Supabase dengan Prisma 7 (`@prisma/adapter-pg` + `pg` Pool) pada [`backend/src/config/prisma.ts`](../../backend/src/config/prisma.ts) (`[ADA]`).
- **`DATABASE_URL` (Port `6543` — Transaction Pooler):** Digunakan oleh aplikasi backend saat runtime (`?pgbouncer=true`) (`[ADA]` di `backend/.env.example`).
- **`DIRECT_URL` (Port `5432` — Direct Connection):** Digunakan oleh Prisma CLI (`prisma.config.ts`) untuk menjalankan migrasi skema (`[ADA]` di `backend/prisma.config.ts`).

> **Aturan Keras:** Jangan pernah memakai `DATABASE_URL` port `6543` untuk perintah `prisma migrate`, karena koneksi migrasi dapat menggantung atau gagal.

---

## 2. Pemeliharaan Rutin Database

| ID | Aktivitas | Frekuensi | Perintah / Tool | Prasyarat | Status |
|---|---|---|---|---|---|
| **DB-01** | Verifikasi backup otomatis Supabase berjalan sukses | Harian / Mingguan | Supabase Dashboard (Database > Backups) | Proyek Supabase produksi aktif | `[RENCANA]` |
| **DB-02** | Manual backup sebelum setiap migrasi skema | Setiap sebelum migrasi | `pg_dump` atau Supabase Dashboard Snapshot | Akses `DIRECT_URL` & otorisasi DBA | `[RENCANA]` |
| **DB-03** | Optimasi statistik & ruang tabel (`VACUUM` / `ANALYZE`) | Mingguan / Bulanan | PostgreSQL / Supabase SQL Editor | Pemantauan bloat & performa query | `[RENCANA]` |
| **DB-04** | Cek kesehatan koneksi database dari aplikasi | Berkala / Saat Startup | Skrip `npm --prefix backend run test:cloud` (`verify-cloud-live.ts` `[ADA]`); penambahan helper readiness DB di `prisma.ts` (`[RENCANA]`) | `DATABASE_URL` terkonfigurasi valid | `[ADA]` (`test:cloud`) / `[RENCANA]` (readiness probe & jadwal) |
| **DB-05** | Pantau ukuran tabel, indeks, dan kuota penyimpanan DB | Mingguan | Supabase Dashboard (Database Reports) | Akses dashboard proyek Supabase | `[RENCANA]` |
| **DB-06** | Tinjau *slow queries* pada katalog, order, dan laporan | Mingguan | Supabase Query Performance / `pg_stat_statements` | Beban trafik produksi aktif | `[RENCANA]` |
| **DB-07** | Cleanup / arsip data lama (pesanan `EXPIRED` lama, log lama) | Bulanan / Kuartalan | Script pemeliharaan terjadwal sesuai kebijakan retensi | Kebijakan retensi data disetujui | `[RENCANA]` |

---

## 3. Scheduled Job: Pesanan Kedaluwarsa (`[RENCANA]`)

Sesuai alur transaksi proyek dan skema `Order` (`status`, `expiresAt`) pada `schema.prisma`:
1. **Target Data:** Record `Order` dengan `status = PENDING` dan `expiresAt < NOW()`.
2. **Aksi:** Perbarui `Order.status` menjadi `EXPIRED` (dan selaraskan `Payment` terkait yang masih `PENDING` menjadi `EXPIRED` dalam transaksi atomik jika belum kedaluwarsa).
3. **Eksekutor:** Cron job backend atau *Supabase Scheduled Function* berkala (mis. setiap 5–15 menit).
4. **Batasan Mutlak:** Job **dilarang keras** mengubah status pesanan yang sudah bernilai `PAID`, `FAILED`, atau `CANCELLED`.

---

## 4. Prosedur Migrasi & Rollback Database (`[RENCANA]`)

### A. Prosedur Migrasi Aman
1. **Backup Database:** Ambil backup/snapshot database sebelum menyentuh skema (lihat [`maintenance-backup-restore.md`](./maintenance-backup-restore.md)).
2. **Validasi Skema:** Jalankan `npm --prefix backend run prisma:validate` (`npx prisma validate`) (`[ADA]` skrip terbukti lulus).
3. **Eksekusi Migrasi:**
   - Di *development*: `npx --prefix backend prisma migrate dev --name <nama_migrasi>` (`[RENCANA]`).
   - Di *staging/production*: `npx --prefix backend prisma migrate deploy` menggunakan `DIRECT_URL` port `5432` (`[RENCANA]`).
4. **Generate Client:** Jalankan `npm --prefix backend run prisma:generate` untuk menyinkronkan `backend/src/generated/prisma/` (`[ADA]` skrip).
5. **Verifikasi Kesehatan:** Pastikan `GET /api/v1/health` mengembalikan `200 OK` (`[ADA]`) dan verifikasi koneksi DB via `npm --prefix backend run test:cloud` (`[ADA]`; readiness DB otomatis di `/health` masih `[RENCANA]`).
6. **Regression Test:** Jalankan `npm --prefix backend test` (`[ADA]` 21 file / 191 kasus) dan smoke test endpoint kritis (`[RENCANA]` pasca-deploy produksi).

### B. Prosedur Rollback Migrasi (`[RENCANA]`)
- Prisma Migrate bersifat *forward-only* di produksi.
- Jika migrasi gagal tercatat sebelum perubahan diterapkan atau perlu ditandai batal: evaluasi `npx prisma migrate resolve --rolled-back <migration_name>` (`[RENCANA]`).
- Jika perubahan skema sudah telanjur merusak data/relasi di produksi: hentikan trafik penulisan dan lakukan **restore dari backup pra-migrasi** atau terapkan migrasi perbaikan maju (*forward-fix*).
- **Larangan:** Dilarang menjalankan `prisma migrate dev`, `prisma db push --force-reset`, atau `prisma migrate reset` pada database produksi.

---

## 5. Keamanan Basis Data

| Kontrol Keamanan | Deskripsi | Status |
|---|---|---|
| **Akses DB Eksklusif Backend** | Klien web & mobile dilarang terhubung langsung ke PostgreSQL; seluruh query melalui backend | `[ADA]` (arsitektur) |
| **Isolasi `SUPABASE_SERVICE_ROLE_KEY`** | Service role key hanya berada di environment backend, dilarang di `VITE_*` & Flutter | `[ADA]` (aturan) |
| **Query Terparameter Prisma** | Menghindari SQL injection melalui ORM Prisma | `[ADA]` (ORM) |
| **Integritas Relasi `onDelete: Restrict`** | Mencegah penghapusan permanen `Category`, `Ebook`, `User`, `Order`, atau `Payment` yang terikat transaksi | `[ADA]` (di `schema.prisma`) |

---

## 6. Pemeliharaan Supabase Storage (`ebooks-private`)

- **Privasi Bucket:** Bucket `SUPABASE_EBOOK_BUCKET` (`ebooks-private`) wajib berstatus **Private** tanpa policy baca publik (`[ADA]` keputusan & aturan).
- **Pemantauan Ukuran Storage:** Cek kapasitas pemakaian file PDF & cover secara berkala di dashboard Supabase (`[RENCANA]`).
- **Pembersihan File Orphan:** `deleteEbookStorageAssets` di `supabase-storage.ts` sudah menjalankan pembersihan *best-effort* saat admin menghapus e-book (`[ADA]`); audit & sweep terjadwal terhadap objek orphan di `ebooks-private` & `ebook-covers` tetap `[RENCANA]`.
- **Audit TTL Signed URL:** Durasi *signed URL* dari `createPrivatePdfSignedUrl` (digunakan `GET /ebooks/:id/access-url`) tetap pendek default `300` detik (`[ADA]`), disertai dukungan unggah langsung `POST /admin/ebooks/upload-pdf-url` (`[ADA]`, 7 Des); audit runtime berkala tetap `[RENCANA]`.

---

## 7. Ringkasan Status Komponen Database

| Komponen | Status | Pemeliharaan | Catatan |
|---|---|---|---|
| `backend/prisma/schema.prisma` (12 model, 4 enum) | `[ADA]` | Validasi dengan `prisma:validate` sebelum migrasi | 4 migrasi SQL di `prisma/migrations/` + 8 SQL `CHECK` + `seed.ts`; drift `payments.provider DEFAULT 'midtrans'` masih `[RENCANA]` diperbaiki |
| `backend/src/config/prisma.ts` (`pg` Pool & `disconnectDatabase`) | `[ADA]` | Pool `max: 3` (Vercel) / `10` (lokal) & `disconnectDatabase()` | Hanya mengekspor `prisma` & `disconnectDatabase()`; hook `SIGTERM`/`SIGINT` di `server.ts` & helper readiness DB masih `[RENCANA]` |
| `backend/prisma.config.ts` (`DIRECT_URL`) | `[ADA]` | Pastikan selalu memakai port `5432` untuk migrasi | Jangan pakai pooler `6543` untuk CLI |
| Tabel `AuditLog` (`recordSecurityEvent`) | `[ADA]` | Pantau event auth, role, dan webhook | Kebijakan retensi & arsip log masih `[RENCANA]` |
| Backup/PITR, RLS Detail, & Cleanup Job `EXPIRED` | `[RENCANA]` | Aktifkan sebelum go-live produksi | Menunggu Keputusan #10 & kesiapan produksi |
