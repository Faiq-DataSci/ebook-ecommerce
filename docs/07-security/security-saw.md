# Keamanan Modul SPK SAW (`SAW Module Security`)

**Status:** `[ADA]` (keputusan `ADR-0002`, engine murni `backend/src/services/saw.service.ts`, tabel `saw_criteria`, endpoint `GET /api/v1/recommendations/saw` & `GET/PUT /api/v1/admin/saw/weights`, `sawCache` 45s, unit/integrasi Vitest SAW, serta pembuktian data DB live 11 Des di `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb` 11/11 PASS) | `[RENCANA]` (penguncian formal Keputusan #5/#7/#9/#11 & tabel snapshot historis `SawCalculationSnapshot`)  
**Sumber:** [`ADR-0002`](../adr/0002-backend-only-saw.md), [`docs/03-saw/saw-backend-contract.md`](../03-saw/saw-backend-contract.md), [`docs/03-saw/saw-method.md`](../03-saw/saw-method.md).

---

## Prinsip Mutlak (`ADR-0002`)

Perhitungan *Simple Additive Weighting* (SAW) — pengambilan matriks keputusan dari database, normalisasi benefit/cost, perkalian bobot, pemeringkatan, dan *tie-breaker* — **wajib dijalankan 100% di backend**. Klien (`mobile/ebook_store`, `web/pengunjung-web`, `web/admin-web`) hanya menerima hasil akhir.

---

## 1. Input yang Boleh Diterima vs Ditolak

| Jenis Input | Sumber | Status Kepercayaan | Penanganan |
|---|---|---|---|
| **Filter kandidat (`categoryId`, `limit`)** | Klien publik / Pelanggan | Dipercaya setelah validasi Zod | Diterapkan sebagai filter `where` Prisma pada e-book aktif |
| **Bobot mentah dari klien publik** | Query/body `GET /recommendations/saw` | **TIDAK DIPERCAYA** | Ditolak atau diabaikan; backend selalu memakai bobot resmi server |
| **Pembaruan bobot (`PUT /admin/saw/weights`)** | `web/admin-web` (`ADMIN`) | Dipercaya jika JWT + `ADMIN` + lolos validasi | Wajib `w_j > 0` dan `Σ w_j = 1.0` (toleransi `1e-6`) |

---

## 2. Validasi Bobot & Penanganan Edge Case

- **Validasi Bobot (`[ADA]`):** Setiap bobot kriteria wajib `w_j > 0` (tidak negatif, tidak nol) dan `|Σ w_j - 1.0| <= 1e-6` di `saw.service.ts` dan skema Zod `admin.schema.ts`.
- **Error Konfigurasi (`[ADA]`):** Jika bobot tidak valid -> kembalikan `400 SAW_CONFIGURATION_INVALID` (`400 SAW_DATA_INVALID` bila terdapat nilai matriks negatif).
- **Guard Pembagi Nol & `NaN`/`Infinity` (`[ADA]`):** Normalisasi benefit/cost menangani nilai nol (`null ?? 0`, Cost `x_ij = 0 -> 1.0` kecuali semua 0 -> `0`, Benefit max `0 -> 0`) agar output selalu *finite* tanpa `NaN` atau `Infinity`.

---

## 3. Anti-Tampering & Otorisasi

- Endpoint `GET /api/v1/recommendations/saw` (`[ADA]`) hanya menerima filter `categoryId` & `limit` dan tidak menerima parameter bobot dari klien publik.
- Endpoint `GET /api/v1/admin/saw/weights` dan `PUT /api/v1/admin/saw/weights` (`[ADA]`) dilindungi oleh `authenticate` + `authorize('ADMIN')` + `sensitiveEndpointLimiter`. Pelanggan (`CUSTOMER`) yang mencoba mengakses ditolak dengan `403 FORBIDDEN`.

---

## 4. Proteksi Data Internal pada Respons SAW

- Respons rekomendasi SAW (`[ADA]`) hanya mengembalikan metadata publik e-book (`ebookId`, `title`, `author`, `price`, `coverUrl`, `ratingAvg`, `salesCount`, `category`), `rank`, `sawScore` (presisi penuh), `displayScore` (3 desimal), dan `meta.activeCriteria`.
- **`storagePath`**, query SQL mentah, dan stack trace internal **tidak pernah** dikirim ke klien (`[ADA]`).

---

## 5. Ketergantungan Keputusan Terbuka Terkait SAW

- **#5:** Hak ubah bobot SAW — Admin-only `PUT /admin/saw/weights` sudah `[ADA]`; keputusan preset bobot pelanggan masih `[RENCANA]`.
- **#7:** Perlakuan e-book tanpa rating (`ratingAvg = 0`) — teknis `0/max = 0` sudah `[ADA]` di `saw.service.ts`; pengesahan kebijakan bisnis/akademik formal masih `[RENCANA]`.
- **#9:** Jumlah kriteria SAW — tabel `saw_criteria` + 4 kriteria aktif `C1..C4` (bukti 11 Des 11/11 PASS) sudah `[ADA]`; penguncian formal lintas dokumen masih `[RENCANA]`.
- **#11:** Penyimpanan snapshot historis SAW (`SawCalculationSnapshot` & `GET /admin/saw/audit`) masih `[RENCANA]`.
