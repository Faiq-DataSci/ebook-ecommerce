# Strategi Data Uji & Fixture (`Test Data & Fixtures`)

**Status:** `[ADA]` (seed `backend/prisma/seed.ts` & `seed-data.ts` berlabel `"DATA SIMULASI"`, `seed-data.test.ts`, helper uji mobile `mobile/ebook_store/test/helpers/test_fakes.dart`, serta dataset pembuktian SAW DB live `datasets/saw/dataset_saw.xlsx`) | `[RENCANA]` (direktori terpusat `backend/tests/fixtures/` untuk factory data uji modular)  
**Referensi Utama:** [`perhitungan-manual.md`](../03-saw/perhitungan-manual.md), [`webhook-contract.md`](../02-api/webhook-contract.md), [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma).

---

## 1. Prinsip Wajib Data Uji

1. Seluruh data uji dan fixture **wajib** memakai label **`"DATA SIMULASI"`**.
2. Dilarang memakai akun, email, token JWT, secret gateway, atau data pengguna produksi nyata.
3. Data uji harus bersifat idempoten (dapat dibuat ulang dan dibersihkan setelah test selesai).

---

## 2. Kategori Data Uji (`"DATA SIMULASI"` — `[ADA]` di `seed-data.ts` & Suite Tes)

| Kategori | Contoh Data | Sumber Referensi / Bukti | Status |
|---|---|---|---|
| **Category** | `"DATA SIMULASI - Teknologi"`, `"DATA SIMULASI - Bisnis"` | `backend/prisma/seed-data.ts`, `schema.prisma` | `[ADA]` |
| **Ebook** | `"DATA SIMULASI - Panduan Praktis Flutter"` + `storagePath` dummy | `seed-data.ts`, `saw.service.test.ts`, `perhitungan-manual.md` | `[ADA]` |
| **User** | `"DATA SIMULASI - Budi Santoso"` (`supabaseUserId` dummy) | `seed-data.ts`, `user-auth-routes.test.ts` | `[ADA]` |
| **Order** | `"ORD-DATA-SIMULASI-001"` (`Decimal(12,2)`) | `seed-data.ts`, `order.service.test.ts` | `[ADA]` |
| **Payment & Webhook** | `"DATA-SIMULASI-GW-20261114-001"` / Xendit QRIS payload | `payment.service.test.ts`, `xendit-payment.test.ts` | `[ADA]` |
| **SAW Dataset** | 3 alternatif `A1`..`A3` (`saw.service.test.ts`) + 19 e-book DB live (`datasets/saw/dataset_saw.xlsx`) | `perhitungan-manual.md`, `datasets/saw/dataset_saw.xlsx` | `[ADA]` |
| **SawCriterion** | 4 kriteria aktif (`C1..C4`) + 1 non-aktif (`C5`) | `seed.ts`, `notebooks/saw/index.ipynb` | `[ADA]` |

---

## 3. Dataset SAW Simulasi Lengkap (`perhitungan-manual.md` — `"DATA SIMULASI"`)

- **Bobot:** `C1` Harga (`Cost`, `0.40`), `C2` Rating (`Benefit`, `0.35`), `C3` Terjual (`Benefit`, `0.25`).
- **Alternatif & Matriks:**
  - `A1` (`"DATA SIMULASI - Arsitektur Backend Modern"`): `50000`, `4.5`, `120` -> $V_1 = 0.848125$ (Peringkat 2).
  - `A2` (`"DATA SIMULASI - Dasar Basis Data Relasional"`): `75000`, `4.0`, `80` -> $V_2 = 0.638333\dots$ (Peringkat 3).
  - `A3` (`"DATA SIMULASI - Panduan Praktis Flutter"`): `40000`, `4.8`, `150` -> $V_3 = 1.000000$ (Peringkat 1).

---

## 4. Contoh Webhook Payload Simulasi (`webhook-contract.md` — `"DATA SIMULASI"`)

```json
{
  "externalRef": "DATA-SIMULASI-GW-20261114-001",
  "orderNumber": "ORD-DATA-SIMULASI-001",
  "status": "VERIFIED",
  "amount": "75000.00",
  "paidAt": "2026-11-14T04:30:00.000Z"
}
```

---

## 5. Urutan Pembuatan Data Uji (Foreign Key) & Strategi Fixture/Mock (`[ADA]` Seed & Mock / `[RENCANA]` `tests/fixtures/`)

1. `Category` & `Author` -> 2. `Ebook` -> 3. `User` -> 4. `Order` -> 5. `OrderItem` -> 6. `Payment` -> 7. `Transaction` -> 8. `EbookAccess` -> 9. `SawCriterion` & `EbookReview` (`seed.ts` men-seed 9 model dengan guard `NODE_ENV === 'production' && ALLOW_SIMULATION_SEED !== 'true'` `[ADA]`).

- **Fixture (`backend/tests/fixtures/` `[RENCANA]`):** Saat ini data mock masih didefinisikan per file test backend (dan `mobile/ebook_store/test/helpers/test_fakes.dart` `[ADA]` untuk mobile); factory terpusat di `backend/tests/fixtures/` tetap `[RENCANA]`.
- **Mock Strategy (`[ADA]`):** Mock Prisma/repository (unit & route test backend), mock `supabase.auth.getUser()` (auth), mock `createPrivatePdfSignedUrl()` (akses PDF), dan mock adapter Xendit (`xendit-payment.test.ts`).
