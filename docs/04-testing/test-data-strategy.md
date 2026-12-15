# Strategi Data Uji (`Test Data Strategy`)

> **Status Dokumen:** `[ADA]` (Strategi data uji — sinkron dengan [`docs/09-testing/test-data.md`](../09-testing/test-data.md)) | **Seed & Helper Uji:** `[ADA]` (`backend/prisma/seed.ts`, `seed-data.ts`, `seed-data.test.ts`, `mobile/ebook_store/test/helpers/test_fakes.dart`, `datasets/saw/dataset_saw.xlsx`) | **Factory Terpusat `backend/tests/fixtures/`:** `[RENCANA]`
> **Referensi:** [`perhitungan-manual.md`](../03-saw/perhitungan-manual.md), [`database-seeding-plan.md`](../04-database/database-seeding-plan.md), [`webhook-contract.md`](../02-api/webhook-contract.md)

---

## 1. Tujuan & Prinsip Wajib Data Uji

- **Tujuan:** Menyediakan data uji yang konsisten, deterministik, dan aman bagi unit test, integration test, serta uji verifikasi SAW.
- **Prinsip Wajib:**
  1. Seluruh data contoh dan fixture wajib berlabel **`"DATA SIMULASI"`**.
  2. Dilarang memakai akun nyata, email nyata, atau kredensial nyata.
  3. Dilarang menggunakan data produksi.
  4. Data uji harus bersifat idempoten (dapat dibuat ulang dan dibersihkan dengan aman).

---

## 2. Kategori & Sumber Data Uji (`"DATA SIMULASI"`)

1. **Kategori & E-Book Simulasi:** Memakai `storagePath` referensi uji (bukan file PDF nyata di production).
2. **Pelanggan & Admin Simulasi:** Memakai `supabaseUserId` dummy dan email domain simulasi (`*.example.test`).
3. **Pesanan, Pembayaran, Transaksi & `EbookAccess` Simulasi:** Mencakup status `PENDING`, `PAID`/`VERIFIED`, `FAILED`, `EXPIRED`, serta akses `isRevoked = true` dan `false`.
4. **Dataset SAW Simulasi ([`perhitungan-manual.md`](../03-saw/perhitungan-manual.md)):**
   - 3 alternatif (`A1`, `A2`, `A3`), bobot `[0.40, 0.35, 0.25]`, ranking **`A3 -> A1 -> A2`**.
   - Toleransi *floating-point* unit test: `toBeCloseTo(expected, 6)` ($10^{-6}$).
   - Expected output JSON mengacu pada bagian 7 `perhitungan-manual.md`.
5. **Payload Webhook Simulasi:** Mengacu kontrak [`webhook-contract.md`](../02-api/webhook-contract.md) (signature valid, invalid, nominal mismatch, duplikat).

---

## 3. Urutan Pembuatan Data Uji Berdasarkan Foreign Key (`[ADA]` di `seed.ts`)

| Urutan | Entitas | Tujuan Data Uji | Ketergantungan | Label Data | Status |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | `Category` & `Author` | Pengelompokan katalog & direktori penulis | Tidak ada | `"DATA SIMULASI"` | `[ADA]` (`seed.ts` & migrasi) |
| **2** | `Ebook` | Katalog aktif/arsip & dataset SAW manual | `Category`, `Author` | `"DATA SIMULASI"` | `[ADA]` (`seed.ts`) |
| **3** | `User` | Akun uji `CUSTOMER` & `ADMIN` | Tidak ada | `"DATA SIMULASI"` | `[ADA]` (`seed.ts`) |
| **4** | `Order` | Pesanan `PENDING`, `PAID`, `EXPIRED` | `User` | `"DATA SIMULASI"` | `[ADA]` (`seed.ts`) |
| **5** | `OrderItem` | Item pesanan dengan snapshot `unitPrice` | `Order`, `Ebook` | `"DATA SIMULASI"` | `[ADA]` (`seed.ts`) |
| **6** | `Payment` | Pembayaran `PENDING`, `VERIFIED`, `FAILED` | `Order` | `"DATA SIMULASI"` | `[ADA]` (`seed.ts`) |
| **7** | `Transaction` | Buku besar transaksi sah 1-to-1 | `Order`, `Payment`, `User` | `"DATA SIMULASI"` | `[ADA]` (`seed.ts`) |
| **8** | `EbookAccess` | Hak akses aktif & dicabut (`isRevoked`) | `User`, `Ebook`, `Order` | `"DATA SIMULASI"` | `[ADA]` (`seed.ts`) |
| **9** | `SawCriterion` & `EbookReview` | Kriteria SAW persisten (`C1..C5`) & ulasan | `User`, `Ebook` | `"DATA SIMULASI"` | `[ADA]` (`seed.ts` & tes) |

---

## 4. Strategi Fixture, Mock, Idempotency & Cleanup (`[ADA]` Mock & Seed / `[RENCANA]` `backend/tests/fixtures/`)

- **Seed & Guard Produksi (`[ADA]`):** `backend/prisma/seed.ts` (men-seed 9 model) dilindungi guard `NODE_ENV === 'production' && ALLOW_SIMULATION_SEED !== 'true'` dan diuji invarian `"DATA SIMULASI"` pada `seed-data.test.ts`.
- **Fixture Factory:** Helper `mobile/ebook_store/test/helpers/test_fakes.dart` sudah `[ADA]`; konsolidasi direktori terpusat `backend/tests/fixtures/` masih `[RENCANA]`.
- **Strategi Mock (`[ADA]`):** Mock repository/service pada 21 file Vitest backend (Prisma, Supabase Auth, Storage, adapter Xendit).
- **Idempotency & Cleanup (`[ADA]` di E2E live & `seed.ts` / `[RENCANA]` CI DB test):** `seed.ts` bersifat upsert idempoten dan E2E live `pengunjung-web` membersihkan data uji otomatis; reset DB test terisolasi di CI tetap `[RENCANA]`.
