# Panduan Database Development (`Prisma 7 & PostgreSQL Supabase`)

**Status:** `[ADA]` (skema valid 12 model & 4 enum di `schema.prisma`, `prisma.config.ts`, `src/config/prisma.ts`, **4 migrasi SQL** di `backend/prisma/migrations/` + 8 SQL `CHECK`, `seed.ts` & `seed-data.ts`, serta `test:cloud`) | `[RENCANA]` (re-apply live 2 migrasi 3 Des pada DB target, migrasi perbaikan drift `payments.provider DEFAULT 'midtrans'`, helper readiness DB di `prisma.ts`, & policy RLS detail)  
**Referensi Utama:** [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma), [`backend/prisma.config.ts`](../../backend/prisma.config.ts), [`backend/src/config/prisma.ts`](../../backend/src/config/prisma.ts), [`docs/10-maintenance/troubleshooting.md`](../10-maintenance/troubleshooting.md).

---

## 1. Konfigurasi Prisma 7 (`[ADA]`)

- **Versi:** Prisma `^7.10.0` dengan `@prisma/adapter-pg` (`PrismaPg`) dan `pg` (`Pool`).
- **`backend/prisma.config.ts`:** Mengarahkan `schema` ke `prisma/schema.prisma`, `migrations.path` ke `prisma/migrations`, dan `datasource.url` ke `process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? ''`.
- **`backend/src/config/prisma.ts`:** Membuat `Pool({ connectionString: env.DATABASE_URL, max: process.env.VERCEL ? 3 : 10, ... })`, menginisialisasi `PrismaClient({ adapter })` (diimpor dari `../generated/prisma/client.js`), serta mengekspor **`prisma`** dan **`disconnectDatabase()`** (`$disconnect()` + `pool.end()`). *(Catatan jujur: fungsi `checkDatabaseConnection()` belum ada di `prisma.ts` dan masih berstatus `[RENCANA]`.)*

---

## 2. Pemisahan Koneksi Database (`6543` vs `5432`)

| Variabel | Port | Mode | Kegunaan |
|---|---|---|---|
| `DATABASE_URL` | `6543` | Transaction Pooler (`?pgbouncer=true`) | Runtime aplikasi Express (`src/config/prisma.ts`) |
| `DIRECT_URL` | `5432` | Direct Connection | Perintah Prisma CLI (`migrate`, `db push`) |

> **Penting:** Jangan gunakan pooler port `6543` untuk migrasi Prisma karena perintah DDL dapat menggantung.

---

## 3. Ringkasan Skema (`backend/prisma/schema.prisma` — `[ADA]`)

- **12 Model:** `User`, `Category`, `Author`, `Ebook`, `Order`, `OrderItem`, `Payment`, `Transaction`, `EbookAccess`, `AuditLog`, `SawCriterion`, `EbookReview` (15 FK, 3 composite unique, 19 `@@index`, & 8 SQL `CHECK` constraints pada migrasi).
- **4 Enum:** `UserRole` (`CUSTOMER`, `ADMIN`), `OrderStatus` (`PENDING`, `PAID`, `FAILED`, `EXPIRED`, `CANCELLED`), `PaymentStatus` (`PENDING`, `VERIFIED`, `FAILED`, `EXPIRED`), `SawCriterionType` (`BENEFIT`, `COST`).
- **Output Prisma Client:** `backend/src/generated/prisma/client.js` (wajib import dengan ekstensi `.js` pada ESM).

---

## 4. Daftar Perintah Prisma (PowerShell)

| Perintah | Tujuan | Environment | Status |
|---|---|---|---|
| `npm --prefix backend run prisma:validate` | Validasi sintaks `schema.prisma` | Lokal / CI | `[ADA]` (PASS) |
| `npm --prefix backend run prisma:generate` | Generate Prisma Client ke `src/generated/prisma/` | Lokal / CI | `[ADA]` |
| `npx --prefix backend prisma migrate dev --name <nama>` | Buat & terapkan migrasi baru | Development (`DIRECT_URL`) | `[ADA]` (4 migrasi tersedia) |
| `npm --prefix backend run prisma:migrate:deploy` | Terapkan migrasi di staging/prod | Staging / Prod (`DIRECT_URL`) | `[ADA]` skrip / `[RENCANA]` re-apply live 2 migrasi 3 Des |
| `npx --prefix backend prisma migrate status` | Periksa status sinkronisasi migrasi | Semua | `[ADA]` |
| `npx --prefix backend prisma studio` | Antarmuka visual inspeksi tabel | Development | `[ADA]` |
| `npm --prefix backend run prisma:seed` | Jalankan `prisma/seed.ts` (9 model `"DATA SIMULASI"`) | Development | `[ADA]` |

---

## 5. Status Migrasi, Seed (`"DATA SIMULASI"`), & Troubleshooting

- **Migrasi (`[ADA]`):** Direktori `backend/prisma/migrations/` memuat **4 migrasi SQL ter-commit**: `20261116000000_init`, `20261126000000_add_saw_criteria`, `20261203000000_add_ebook_reviews`, dan `20261203120000_add_authors`. *(Sisa `[RENCANA]`: verifikasi apply live 2 migrasi 3 Des & buat migrasi perbaikan drift `payments.provider DEFAULT 'midtrans'` -> `'xendit'`.)*
- **Seed Data (`[ADA]`):** `backend/prisma/seed.ts` & `seed-data.ts` men-seed 9 model (`User`, `Category`, `Ebook`, `Order`, `OrderItem`, `Payment`, `Transaction`, `EbookAccess`, `SawCriterion`) berlabel `"DATA SIMULASI"`, dilindungi guard `NODE_ENV === 'production' && ALLOW_SIMULATION_SEED !== 'true'`, dan diverifikasi unit test `seed-data.test.ts`.
- **Troubleshooting Umum:**
  - *Migrasi menggantung:* Pastikan `DIRECT_URL` (port `5432`) terisi dan dipakai oleh `prisma.config.ts`.
  - *Versi Prisma RC tidak diinginkan:* Jalankan `npm view prisma dist-tags` sebelum instalasi (`AGENTS.md`).
  - *Error import Prisma Client:* Pastikan import memakai ekstensi `.js` (`../generated/prisma/client.js`).
