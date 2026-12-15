# Kontrak Backend SPK SAW (`SawService` & API Contract)

> **Status Dokumen:** `[ADA]` (Kontrak & implementasi `saw.service.ts`, `recommendation.routes.ts`, `admin.routes.ts`, tabel `saw_criteria`, `sawCache` 45 dtk, 20 tes Vitest SAW lulus 5 Des, & pembuktian Excel/Jupyter 11 Des) | **Snapshot Historis (#11), Preset Pelanggan (#5), & Penguncian Kriteria Final (#9):** `[RENCANA]`
> **Referensi API Kanonik:** [`api-spec.yaml`](../02-api/api-spec.yaml) & [`api-overview.md`](../02-api/api-overview.md)

---

## 1. Input yang Boleh Diterima vs Ditolak

| Jenis Input | Sumber | Status Kepercayaan | Penanganan Backend |
| :--- | :--- | :--- | :--- |
| **Filter kandidat** (`categoryId?`, `limit?`) | Query param publik (`GET /api/v1/recommendations/saw`) | Boleh diterima setelah validasi Zod | Memfilter kandidat `Ebook` aktif (`isActive = true`) dan membatasi jumlah hasil |
| **Bobot mentah / skor dari klien publik** | Request body/query klien (`mobile`, `pengunjung-web`) | **TIDAK DIPERCAYA** | Ditolak oleh Zod (strict schema) atau diabaikan sepenuhnya; backend hanya memakai bobot server |
| **Pembaruan bobot resmi** | Request Admin (`PUT /api/v1/admin/saw/weights`) | Dipercaya hanya jika `ADMIN` + lolos validasi | Wajib melalui `authenticate` + `authorize('ADMIN')` + validasi $\sum w_j = 1.0$ & $w_j > 0$ (`saw.service.ts:48-98`) |

> **Catatan Keputusan #5:** Apabila di kemudian hari Pelanggan diizinkan mengirim *preset*/preferensi bobot, hal tersebut wajib tetap diproses dan divalidasi di backend (`[RENCANA]`).

---

## 2. Sumber Data & Validasi Konfigurasi

1. **Sumber Data Kandidat:** Query Prisma terhadap model `Ebook` dengan syarat `isActive = true` (serta `categoryId` jika filter kategori diberikan).
2. **Sumber Konfigurasi Kriteria & Bobot:** Diambil dari konfigurasi backend/database (`SawCriterion` / `saw_criteria` `[ADA]`).
3. **Validasi Konfigurasi Sebelum Eksekusi:**
   - Minimal 1 kriteria aktif.
   - Seluruh tipe kriteria valid (`BENEFIT` atau `COST`).
   - Seluruh bobot memenuhi $w_j > 0$ (tidak negatif dan tidak nol) dan $|\sum w_j - 1.0| \le 10^{-6}$.
   - Jika gagal, hentikan kalkulasi dan kembalikan error `SAW_CONFIGURATION_INVALID` ([`error-catalog.md`](../02-api/error-catalog.md)).

---

## 3. Informasi yang Dikirim ke Klien vs Internal Backend

- **Dikirim ke Klien (Publik / Pelanggan):**
  - Peringkat (`rank`), identitas e-book (`ebookId`, `title`, `author`, `price`, `coverUrl`, `ratingAvg`), skor akhir (`sawScore`), serta rincian transparansi perhitungan per kriteria bila diperlukan UI (`design.md` bagian 11).
  - Penanda `isSimulation` jika data berasal dari simulasi.
- **Internal Backend (Tidak Dikirim ke Klien Publik):**
  - Path file privat PDF (`storagePath`), query mentah database, log error internal, atau detail kredensial konfigurasi server.

---

## 4. Kontrak Endpoint Terkait SAW (`[ADA]`)

| Endpoint Kanonik (`api-spec.yaml`) | Method | Akses | Tujuan | Status |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/recommendations/saw` | `GET` | Publik / `CUSTOMER` *(Keputusan #5)* | Menjalankan perhitungan SAW di backend dan mengembalikan peringkat e-book | `[ADA]` |
| `/api/v1/admin/saw/weights` | `GET` | `ADMIN` | Melihat konfigurasi bobot kriteria SAW aktif | `[ADA]` |
| `/api/v1/admin/saw/weights` | `PUT` | `ADMIN` | Memperbarui bobot kriteria SAW (`Σ w_j = 1.0`) | `[ADA]` |

> **Catatan Sinkronisasi Dokumen Lama:** [api-endpoints.md](../05-api/api-endpoints.md) sebelumnya mencantumkan path `/api/v1/ebooks/recommendations`. Acuan path terbaru dan kanonik yang digunakan proyek adalah `/api/v1/recommendations/saw` pada [api-spec.yaml](../02-api/api-spec.yaml).

---

## 5. Contoh Bentuk Response Simulasi (`DATA SIMULASI` — `[ADA]`)

```json
{
  "success": true,
  "data": {
    "criteriaVersion": "DATA SIMULASI",
    "recommendations": [
      {
        "rank": 1,
        "ebookId": "DATA SIMULASI",
        "title": "DATA SIMULASI",
        "sawScore": 0.875,
        "displayScore": "0.875",
        "normalizedValues": { "C1": 0.8, "C2": 0.9375, "C3": 0.8 },
        "rawValues": { "C1": 50000, "C2": 4.5, "C3": 120 }
      }
    ]
  }
}
```

*(Struktur respons di atas telah diselaraskan dengan implementasi aktual `SawRecommendationResult` pada `backend/src/services/saw.service.ts` dan [`api-spec.yaml`](../02-api/api-spec.yaml).)*

---

## 6. Kontrak Admin Bobot (`[ADA]`) & Snapshot Hasil (`[RENCANA]`)

- **Perubahan Bobot Admin (`PUT /api/v1/admin/saw/weights`):** Hanya tersedia untuk role `ADMIN`, memvalidasi daftar bobot secara atomik sebelum menyimpan versi konfigurasi baru.
- **Snapshot & Audit Hasil (`[RENCANA]` — Keputusan #11):** Apabila fitur penyimpanan snapshot (`SawCalculationSnapshot`) disetujui, backend menyimpan snapshot bobot, matriks keputusan, skor, dan timestamp setiap eksekusi agar audit Admin tidak berubah oleh perubahan harga/rating di masa depan.
