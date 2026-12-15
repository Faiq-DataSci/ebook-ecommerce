# Dokumentasi Metode Simple Additive Weighting (SAW)

> **Status Dokumen:** `[ADA]` (Dokumentasi rancangan metode SAW; keputusan arsitektur `backend-only` pada [`ADR-0002`](../adr/0002-backend-only-saw.md))
> **Status Implementasi & Pengujian:** `[ADA]` (Implementasi `saw.service.ts`, tabel `saw_criteria`, `sawCache` 45 dtk, endpoint `GET /api/v1/recommendations/saw` & `GET/PUT /api/v1/admin/saw/weights`, 14 unit test + 6 integration test SAW lulus 5 Des, serta pembuktian data aktual PostgreSQL live 11 Des pada `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb` — 11/11 check PASS; snapshot historis #11 & penguncian #5/#7/#9 tetap `[RENCANA]`)
> **Sumber Kebenaran Utama:** [`docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md)

---

## 1. Tujuan Rekomendasi E-Book

Sistem Pendukung Keputusan (SPK) pada proyek E-Book E-Commerce bertujuan membantu **Pelanggan** (serta Pengunjung Publik pada portal web apabila diizinkan oleh keputusan akses final) menemukan `e-book` yang paling sesuai dengan kriteria mutu dan nilai ekonomis secara objektif, transparan, dan terukur. Metode **Simple Additive Weighting (SAW)** dipilih karena sifatnya yang deterministik, mudah diaudit, serta memisahkan kriteria yang ingin dimaksimalkan (*Benefit*) dan kriteria yang ingin diminimalkan (*Cost*).

---

## 2. Ruang Lingkup & Batasan Mutlak (`Backend-Only`)

1. **Perhitungan Hanya di Backend:** Sesuai [`ADR-0002`](../adr/0002-backend-only-saw.md) dan [`AGENTS.md`](../../AGENTS.md), seluruh pengambilan kandidat, pembangunan matriks keputusan, normalisasi, pembobotan, perhitungan nilai preferensi ($V_i$), dan pemeringkatan **wajib** dieksekusi di **backend** (`Express + TypeScript + Prisma 7`) sebagai fungsi murni (*pure function*).
2. **Larangan Kalkulasi Klien:** Aplikasi `mobile/ebook_store`, `web/admin-web`, dan `web/pengunjung-web` dilarang menghitung skor akhir SAW dan hanya menampilkan hasil peringkat beserta rincian yang dikirim backend.
3. **Larangan Kepercayaan Bobot Klien Publik:** Bobot mentah yang dikirim dalam request klien publik tidak dipercaya oleh backend.

---

## 3. Aktor yang Terlibat

| Aktor | Peran dalam Proses SAW | Status |
| :--- | :--- | :--- |
| **Pelanggan & Pengunjung Publik** | Menerima daftar rekomendasi `e-book` terurut beserta skor dan rincian transparansi perhitungan dari backend (`GET /api/v1/recommendations/saw`); dapat memfilter kategori/kandidat sesuai kontrak API. | `[ADA]` |
| **Admin** | Mengelola konfigurasi bobot kriteria SAW (`GET/PUT /api/v1/admin/saw/weights`) dan mengaudit matriks serta hasil perhitungan SAW di `web/admin-web`. | `[ADA]` |
| **Backend (`SawService`)** | Mengambil kandidat `e-book` aktif dari PostgreSQL, mengambil konfigurasi kriteria & bobot tervalidasi dari `saw_criteria`, mengeksekusi algoritma SAW secara deterministik, dan mengembalikan hasil terurut. | `[ADA]` |

---

## 4. Konsep Dasar Metode SAW

Metode SAW (*Weighted Sum Model*) mencari penjumlahan terbobot dari rating kinerja setiap alternatif pada semua atribut/kriteria. Tahapan konseptualnya meliputi:

1. **Identifikasi Alternatif & Matriks Keputusan ($X$):**
   Setiap alternatif $A_i$ (yaitu `Ebook` aktif dengan `isActive = true`) dipetakan ke nilai mentah $x_{ij}$ pada masing-masing kriteria $C_j$ yang berasal dari database PostgreSQL (`Ebook`).
2. **Kriteria & Bobot ($w_j$):**
   Setiap kriteria diklasifikasikan sebagai **Benefit** (semakin besar nilai semakin baik) atau **Cost** (semakin kecil nilai semakin baik), dengan bobot $w_j > 0$ dan total bobot $\sum w_j = 1.0$ (lihat [`criteria-and-weights.md`](./criteria-and-weights.md)).
3. **Normalisasi Matriks Keputusan ($R$):**
   Mengubah nilai mentah berbagai satuan (rupiah, bintang rating, jumlah terjual) ke skala terbanding $[0, 1]$:

### Normalisasi benefit

```text
rᵢⱼ = xᵢⱼ / max(xᵢⱼ)
```

### Normalisasi cost

```text
rᵢⱼ = min(xᵢⱼ) / xᵢⱼ
```

4. **Perhitungan Nilai Preferensi ($V_i$):**
   Mengalikan setiap nilai ternormalisasi dengan bobot kriterianya lalu menjumlahkannya menggunakan presisi penuh (*full floating-point precision*) tanpa pembulatan di tengah proses:

### Nilai preferensi

```text
Vᵢ = Σ(wⱼ × rᵢⱼ)
```

5. **Pemeringkatan & *Tie-Breaker*:**
   Alternatif diurutkan dari nilai $V_i$ terbesar ke terkecil (descending). Apabila terdapat dua atau lebih alternatif dengan nilai $V_i$ yang sama persis, diterapkan ***tie-breaker* deterministik** sesuai [`requirements.md`](../00-project/requirements.md) (`FR-S04`), yaitu pengurutan alfabetis berdasarkan judul `e-book` secara menaik (**A–Z**).

---

## 5. Penjelasan Simbol

| Simbol | Arti |
|---|---|
| `xᵢⱼ` | Nilai alternatif ke-i pada kriteria ke-j |
| `rᵢⱼ` | Nilai hasil normalisasi |
| `wⱼ` | Bobot kriteria |
| `Vᵢ` | Nilai preferensi alternatif |
| `i` | Indeks alternatif atau e-book |
| `j` | Indeks kriteria |

---

## 6. Diagram Proses Metode SAW (`[ADA]`)

```mermaid
flowchart TD
    A[Permintaan rekomendasi] --> B[Backend mengambil kandidat e-book aktif]
    B --> C[Backend mengambil konfigurasi kriteria dan bobot]
    C --> D{Konfigurasi valid?}
    D -->|Tidak| E[Respons kesalahan konfigurasi]
    D -->|Ya| F[Bangun matriks keputusan]
    F --> G[Normalisasi nilai benefit dan cost]
    G --> H[Hitung nilai preferensi]
    H --> I[Terapkan tie-breaker]
    I --> J[Urutkan hasil rekomendasi]
    J --> K[Kirim hasil ke klien]
```

---

## 7. Data Sumber & Status Implementasi

- **Sumber Data Kandidat (`[ADA]`):** Model `Ebook` pada [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) menyediakan `price`, `ratingAvg`, `salesCount`, `pageCount`, `publishedYear`, dan `isActive`, serta dikueri oleh `recommendation.repository.ts`.
- **Konfigurasi Kriteria, Cache, & Pembuktian (`[ADA]`):** Model `SawCriterion` (`saw_criteria`, migrasi `20261126000000_add_saw_criteria`), `saw.service.ts`, `sawCache` (TTL 45 dtk), `admin-saw.repository.ts`, `saw.service.test.ts` (14 tes), `saw-routes.test.ts` (6 tes), serta artefak pembuktian data aktual DB live 11 Des 2026 ([`datasets/saw/dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) & [`notebooks/saw/index.ipynb`](../../notebooks/saw/index.ipynb), 19 e-book aktif, 4 kriteria aktif `C1..C4` + 1 nonaktif `C5`, **11/11 check PASS**) telah `[ADA]`.
- **Snapshot Historis (`[RENCANA]`):** Tabel `SawCalculationSnapshot` belum ada dan menunggu Keputusan #11.

---

## 8. Keterbatasan Metode

1. **Sensitif terhadap Skala Ekstrem:** Pada normalisasi linier SAW, satu alternatif dengan nilai harga sangat murah atau penjualan sangat tinggi dapat menekan skor relatif alternatif lain secara drastis.
2. **Ketergantungan pada Kualitas Data Sumber:** Jika `ratingAvg` atau atribut opsional (`pageCount`, `publishedYear`) bernilai nol/kosong karena belum ada ulasan atau metadata belum lengkap, hasil peringkat dapat terpengaruh sehingga memerlukan aturan *edge case* yang jelas ([`saw-edge-cases.md`](./saw-edge-cases.md)).
3. **Tidak Memodelkan Interaksi Non-Linier Antarkriteria:** SAW mengasumsikan seluruh kriteria saling independen secara aditif.

---

## 9. Referensi Silang

- **Kebutuhan & Keputusan:** [`requirements.md`](../00-project/requirements.md) (`FR-C05`, `FR-C06`, `FR-A10`, `FR-S01`–`FR-S06`), [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) (#5, #6, #7, #9, #11)
- **ADR:** [`ADR-0002: Perhitungan SAW Hanya di Backend`](../adr/0002-backend-only-saw.md)
- **Proses Bisnis:** [`saw-recommendation-workflow.md`](../03-business-process/saw-recommendation-workflow.md)
- **API & Database:** [`api-spec.yaml`](../02-api/api-spec.yaml), [`schema.prisma`](../../backend/prisma/schema.prisma)
- **Pengujian & Pembuktian Data Live:** [`saw-test-specification.md`](./saw-test-specification.md), [`test-cases.md`](../09-testing/test-cases.md), [`dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx), [`index.ipynb`](../../notebooks/saw/index.ipynb)
