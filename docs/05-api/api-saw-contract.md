# Kontrak API SPK SAW (`API SAW Contract`)

> **Status Dokumen:** `[ADA]` (Kontrak API SAW; sumber kanonik terbaru ada pada [`docs/02-api/api-spec.yaml`](../02-api/api-spec.yaml) dan [`docs/03-saw/saw-backend-contract.md`](../03-saw/saw-backend-contract.md)) | **Implementasi Endpoint, Engine, & Bukti Live:** `[ADA]` (`backend/src/services/saw.service.ts`, `backend/src/modules/recommendations/`, `backend/src/modules/admin/admin-saw.repository.ts`, serta bukti Excel/Jupyter 11 Des `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb` 11/11 PASS) | **Penguncian Formal (#5/#7/#9) & Snapshot Audit (#11):** `[RENCANA]`
> **Sumber Utama:** [`ADR-0002`](../adr/0002-backend-only-saw.md), [`saw-backend-contract.md`](../03-saw/saw-backend-contract.md), [`perhitungan-manual.md`](../03-saw/perhitungan-manual.md), [`requirements.md`](../00-project/requirements.md) (`FR-S01`–`FR-S06`)

---

## 1. Prinsip Mutlak Backend-Only SAW

1. Perhitungan SAW **hanya** dijalankan di backend (`ADR-0002`).
2. Klien (`mobile`, `admin-web`, `pengunjung-web`) hanya menerima hasil akhir (peringkat, skor, nilai mentah & ternormalisasi) dan dilarang menghitung skor sendiri.
3. Bobot mentah yang dikirim dari klien publik ditolak/diabaikan oleh backend; bobot hanya dapat diubah oleh `ADMIN` dan dipersistensikan di tabel `saw_criteria` (`SawCriterion`).

---

## 2. Kontrak Endpoint Rekomendasi & Admin Bobot (`[ADA]`)

### 2.1 `GET /api/v1/recommendations/saw`
- **Authentication:** Tidak diperlukan.
- **Authorization:** Publik.
- **Query Parameters:** `categoryId` (UUID, opsional), `limit` (integer `1–20`, default `5`).
- **Request Body:** Tidak ada (kriteria & bobot diambil dari tabel `saw_criteria` di PostgreSQL dengan cache `sawCache`).
- **Response (`DATA SIMULASI`):**
```json
{
  "success": true,
  "message": "Rekomendasi e-book berbasis SPK SAW berhasil dihitung",
  "data": [
    {
      "rank": 1,
      "ebookId": "ebook-sim-003",
      "title": "DATA SIMULASI - Panduan Praktis Flutter",
      "sawScore": 1.0,
      "displayScore": "1.000",
      "rawValues": { "C1": 40000, "C2": 4.8, "C3": 150 },
      "normalizedValues": { "C1": 1.0, "C2": 1.0, "C3": 1.0 }
    },
    {
      "rank": 2,
      "ebookId": "ebook-sim-001",
      "title": "DATA SIMULASI - Arsitektur Backend Modern",
      "sawScore": 0.848125,
      "displayScore": "0.848",
      "rawValues": { "C1": 50000, "C2": 4.5, "C3": 120 },
      "normalizedValues": { "C1": 0.8, "C2": 0.9375, "C3": 0.8 }
    },
    {
      "rank": 3,
      "ebookId": "ebook-sim-002",
      "title": "DATA SIMULASI - Dasar Basis Data Relasional",
      "sawScore": 0.6383333333333333,
      "displayScore": "0.638",
      "rawValues": { "C1": 75000, "C2": 4.0, "C3": 80 },
      "normalizedValues": { "C1": 0.5333333333333333, "C2": 0.8333333333333334, "C3": 0.5333333333333333 }
    }
  ],
  "meta": {
    "total": 3,
    "limit": 5,
    "activeCriteria": [
      { "id": "C1", "name": "Harga", "field": "price", "type": "COST", "weight": 0.4 },
      { "id": "C2", "name": "Rating", "field": "ratingAvg", "type": "BENEFIT", "weight": 0.35 },
      { "id": "C3", "name": "Popularitas Penjualan", "field": "salesCount", "type": "BENEFIT", "weight": 0.25 }
    ]
  }
}
```

### 2.2 `GET /api/v1/admin/saw/weights` & `PUT /api/v1/admin/saw/weights`
- **Authorization:** `ADMIN` saja (`403 FORBIDDEN` bagi non-Admin).
- **Request Body (`PUT`):** `{ "replaceAll"?: boolean, "criteria": [{ "id", "name"?, "field"?, "type"?, "weight", "isActive"?, "description"? }] }`. Field yang didukung: `price`, `ratingAvg`, `salesCount`, `pageCount`, `publishedYear`.
- **Validasi `PUT`:** Kriteria aktif (`isActive !== false`) wajib memiliki `weight > 0` (kriteria `isActive: false` boleh `weight = 0`), dan total bobot aktif wajib `= 1.0` (toleransi `1e-6`). Jika gagal → `400 VALIDATION_ERROR` atau `400 SAW_CONFIGURATION_INVALID`. Setelah tersimpan ke `saw_criteria`, `sawCache` diinvalidasi otomatis.

---

## 3. Aturan Teknis & Ketergantungan Keputusan Terbuka

- **Dataset Default (`SIMULATION_SAW_CRITERIA`):** 3 kriteria default (`C1` Harga `COST` `0.40`, `C2` Rating `BENEFIT` `0.35`, `C3` Terjual `BENEFIT` `0.25`) dengan dukungan konfigurasi dinamis hingga 5 field di `saw_criteria`. Dataset simulasi 3 alternatif `A1, A2, A3` menghasilkan ranking `A3 (1.0) -> A1 (0.848125) -> A2 (0.638333...)`.
- **Rumus & Guard (`saw.service.ts`):**
  - Benefit: $r_{ij} = x_{ij} / \max(x_{ij})$ (`0` apabila $\max \le 0$).
  - Cost: $r_{ij} = \min(x_{ij}) / x_{ij}$ (`0` jika seluruh nilai `0`; **`1.0`** jika $x_{ij} = 0$ seperti e-book gratis; `0` jika $\min = 0$ dan $x_{ij} > 0$).
  - Preferensi: $V_i = \sum (w_j \times r_{ij})$ dengan presisi penuh; `displayScore = sawScore.toFixed(3)`.
  - *Tie-breaker:* Bila $|V_b - V_a| \le 10^{-12}$, urutkan judul alfabetis `localeCompare('id', { sensitivity: 'base' })`, lalu `ebookId` A–Z.
  - Bebas `NaN` dan `Infinity` (invalid input melempar `400 SAW_DATA_INVALID`); e-book `isActive = false` dikecualikan dari kandidat.
- **Status Keputusan Terbuka:** Implementasi teknis **#5** (Admin-only, persistensi `saw_criteria`) dan **#9** (3 default / hingga 5 field dinamis + bukti data aktual DB live 11 Des pada `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb` dengan 4 aktif `C1..C4` + 1 nonaktif `C5`, 11/11 PASS) sudah `[ADA]`; yang masih **`[RENCANA]`** adalah opsi preset pelanggan (**#5**), kebijakan formal e-book dengan `ratingAvg = 0` (**#7**), penguncian formal jumlah kriteria & bobot produksi/akademik (**#9**), serta endpoint audit snapshot `GET /admin/saw/audit` & `SawCalculationSnapshot` (**#11**).
