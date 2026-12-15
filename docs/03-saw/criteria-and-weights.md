# Kriteria dan Bobot SPK SAW

> **Status Dokumen:** `[ADA]` (Dokumentasi kriteria & implementasi `SawCriterion` / `saw_criteria`, `saw.service.ts`, `sawCache`, `GET/PUT /api/v1/admin/saw/weights`, serta pembuktian Excel/Python pada `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb` 11/11 PASS) | **Penetapan Konfigurasi Produksi Final (#5/#6/#7/#9/#11):** `[RENCANA]`
> **Referensi Keputusan Terbuka:** [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) (#5, #6, #7, #9, #11)

---

## 1. Kriteria pada Skema & Engine SAW (`[ADA]` di `schema.prisma` & `backend/src/`, penetapan produksi final `[RENCANA]`)

Berikut daftar atribut pada model `Ebook` di [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) yang berpotensi menjadi kriteria SAW:

| ID Kriteria | Nama Kriteria | Sumber Data | Tipe | Benefit atau Cost | Satuan | Validasi | Bobot | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C1** | Harga E-Book | `Ebook.price` (`Decimal(12,2)`) | Numerik (`NOT NULL`) | **Cost** | Rupiah (`IDR`) | `price >= 0` | Default `0.40` / DB `saw_criteria` `[ADA]`; final `[RENCANA]` (#9) | `[ADA]` di `schema.prisma` & `saw.service.ts` / `[RENCANA]` bobot final (#9) |
| **C2** | Rating Rata-Rata | `Ebook.ratingAvg` (`Decimal(3,2)`) | Numerik (`default 0`) | **Benefit** | Skala bintang (`0.00–5.00`) | `0 <= ratingAvg <= 5` | Default `0.35` / DB `saw_criteria` `[ADA]`; final `[RENCANA]` (#9) | `[ADA]` di `schema.prisma`, `saw.service.ts`, & `EbookReview` / `[RENCANA]` kebijakan #6, #7, #9 |
| **C3** | Popularitas / Jumlah Terjual | `Ebook.salesCount` (`Int`) | Numerik (`default 0`) | **Benefit** | Jumlah transaksi sukses | `salesCount >= 0` | Default `0.25` / DB `saw_criteria` `[ADA]`; final `[RENCANA]` (#9) | `[ADA]` di `schema.prisma` & `saw.service.ts` / `[RENCANA]` bobot final (#9) |
| **C4** | Jumlah Halaman *(Kandidat / Aktif di DB Live)* | `Ebook.pageCount` (`Int?`) | Numerik (*nullable*) | **Benefit** / **Cost** *(penguncian #9 `[RENCANA]`)* | Halaman | `pageCount > 0` jika terisi | DB `saw_criteria` `[ADA]`; final `[RENCANA]` (#9) | `[ADA]` kolom & whitelist `SAW_ALLOWED_FIELDS` / `[RENCANA]` penguncian final (#9) |
| **C5** | Tahun Terbit *(Kandidat / Nonaktif di DB Live)* | `Ebook.publishedYear` (`Int?`) | Numerik (*nullable*) | **Benefit** *(kebaruan)* | Tahun (`YYYY`) | `publishedYear > 0` jika terisi | DB `saw_criteria` (nonaktif) `[ADA]`; final `[RENCANA]` (#9) | `[ADA]` kolom & whitelist `SAW_ALLOWED_FIELDS` / `[RENCANA]` penguncian final (#9) |

> **Catatan Implementasi & Pembuktian Aktual (`[ADA]`):** `backend/src/services/saw.service.ts` dan `admin-saw.repository.ts` memakai fallback default 3 kriteria (`C1: price` Cost 0.40, `C2: ratingAvg` Benefit 0.35, `C3: salesCount` Benefit 0.25) serta persistensi dinamis pada tabel `saw_criteria` (`SAW_ALLOWED_FIELDS` mendukung hingga 5 field: `price`, `ratingAvg`, `salesCount`, `pageCount`, `publishedYear`). Pada **11 Desember 2026**, pembuktian silang terhadap data aktual PostgreSQL live (19 e-book aktif, 4 kriteria aktif `C1..C4` + 1 nonaktif `C5`) telah didokumentasikan pada [`datasets/saw/dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) dan [`notebooks/saw/index.ipynb`](../../notebooks/saw/index.ipynb) dengan hasil **11/11 check PASS**. Penetapan konfigurasi produksi final tetap tercatat di Keputusan #9 (`[RENCANA]`).

---

## 2. Kriteria yang Masih `[RENCANA]`

Seluruh hal berikut berstatus `[RENCANA]` hingga keputusan proyek dikunci:
1. **Penetapan Jumlah Kriteria Aktif (Keputusan #9):** Apakah menggunakan **4 kriteria** (`price`, `ratingAvg`, `salesCount`, plus 1 atribut `pageCount`/`publishedYear`) atau **5 kriteria**.
2. **Arah Kriteria `pageCount` (Keputusan #9):** Apakah jumlah halaman lebih banyak dianggap **Benefit** (materi lebih lengkap) atau **Cost** (lebih ringkas).
3. **Sumber Pembaruan `ratingAvg` (Keputusan #6 & #7):** Model `EbookReview` sudah `[ADA]` dan `ratingAvg` dihitung ulang dari ulasan; yang masih terbuka: pembatasan ulasan hanya pembeli sah serta perlakuan `ratingAvg` dan perlakuan e-book yang memiliki `ratingAvg = 0` masih terbuka.

---

## 3. Kriteria yang Ditolak atau Tidak Digunakan

Kriteria berikut **tidak digunakan** dalam perhitungan SAW karena tidak memiliki sumber data numerik yang valid pada `schema.prisma` atau bersifat non-objektif:
- Deskripsi teks, judul, nama penulis, atau slug kategori (tidak bersifat kuantitatif).
- Ukuran file PDF (`storagePath` mengacu ke lokasi file privat, bukan kriteria peringkat).
- Atribut yang tidak tersedia di database seperti jumlah klik/views tanpa tabel pelacakan (*analytics*) yang tervalidasi.

---

## 4. Konflik Kriteria dan Bobot (Catatan Audit)

Berdasarkan audit dokumen lintas fase, ditemukan tiga variasi konfigurasi yang belum direkonsiliasi:
1. **Variasi 4 Kriteria:** Referensi awal proyek mencantumkan 4 kriteria dengan bobot `0,35 / 0,30 / 0,20 / 0,15`.
2. **Variasi 5 Kriteria:** Dokumen perhitungan manual lama mencantumkan 5 kriteria (termasuk kelengkapan atribut tahun terbit/halaman).
3. **Variasi 3 Kriteria pada Stub `perhitungan-manual.md`:** Kerangka uji lama mencantumkan bobot `0,40 / 0,35 / 0,25` (`DATA SIMULASI`).

Sesuai aturan proyek, dokumen ini **tidak** memaksakan salah satu variasi sebagai konfigurasi produksi. Penetapan final tercatat sebagai **`[RENCANA]`** pada [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) (#9).

---

## 5. Konfigurasi Bobot Aktif & Validasi Bobot (`[ADA]` di Backend & `saw_criteria` / Penetapan Final `[RENCANA]`)

1. **Total Bobot (`Σ w_j = 1.0`):** Jumlah seluruh bobot kriteria aktif harus sama dengan `1.0` dengan toleransi *floating-point* yang direkomendasikan sebesar `1e-6` (`|Σ w_j - 1.0| <= 0.000001`).
2. **Larangan Bobot Negatif & Nol (`w_j > 0`):** `[ADA]` di `saw.service.ts:64-78` dan validator Zod backend — setiap bobot kriteria aktif wajib memenuhi $w_j > 0$ (bobot negatif maupun `0` ditolak dengan `400 SAW_CONFIGURATION_INVALID`).
3. **Kebijakan Penguncian Formal Bobot Nol (`w_j = 0`):** Implementasi teknis telah menegakkan ketat $w_j > 0$ untuk kriteria aktif (`[ADA]`); penguncian kebijakan formal jika sewaktu-waktu diperlukan kriteria aktif berbobot `0` tetap `[RENCANA]` (untuk menonaktifkan kriteria, saat ini digunakan flag `isActive = false` pada `saw_criteria`).
4. **Siapa yang Boleh Mengubah Bobot:**
   - **Admin (`ADMIN`):** Mengelola kriteria & bobot melalui `GET/PUT /api/v1/admin/saw/weights` (`[ADA]` di `admin.routes.ts` & `saw_criteria`).
   - **Pelanggan / Klien Publik:** **Tidak boleh** mengirim bobot mentah yang langsung dipercaya backend. Dukungan preset/preferensi bobot pelanggan masih berstatus `[RENCANA]` (Keputusan #5).

---

## 6. Riwayat Perubahan Bobot dan Snapshot (`[RENCANA]`)

Model `SawCriterion` (`saw_criteria`) dan pencatatan perubahan bobot pada `audit_logs` sudah **`[ADA]`**, tetapi tabel konfigurasi berversi (`version`) dan *snapshot* hasil rekomendasi (`SawCalculationSnapshot`) agar hasil historis tetap *immutable* masih berstatus **`[RENCANA]`** menunggu Keputusan #11 pada [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md).
