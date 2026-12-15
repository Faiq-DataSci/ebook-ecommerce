# Alur Rekomendasi `SPK SAW` (`SAW Recommendation Workflow`)

**Status:** `[ADA]` (keputusan `backend-only` [ADR-0002](../adr/0002-backend-only-saw.md), `saw.service.ts`, persistensi `saw_criteria`, `sawCache` 45 dtk, `GET /api/v1/recommendations/saw`, `GET/PUT /api/v1/admin/saw/weights`, 14 unit test + 6 integration test SAW lulus 5 Des, pembuktian data live 11 Des pada `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb` 11/11 PASS, & UI pada 3 klien) | `[RENCANA]` (penguncian formal Keputusan #5 preset pelanggan, #7 `ratingAvg=0`, #9 kriteria produksi final, & #11 snapshot historis SAW)

---

## 1. Diagram Proses Rekomendasi SAW (`[ADA]`)

```mermaid
flowchart TD
    Start(["Permintaan rekomendasi ke backend"]) --> Fetch["Backend mengambil e-book aktif (isActive = true)"]
    Fetch --> Available{"Kandidat tersedia?"}
    Available -->|"Tidak"| Empty["Respons daftar kosong []"]
    Available -->|"Ya"| Config["Ambil konfigurasi bobot tervalidasi dari backend"]
    Config --> Validate{"Jumlah bobot valid (Sum == 1.0)?"}
    Validate -->|"Tidak"| Invalid["Tolak konfigurasi tidak valid (400 SAW_CONFIGURATION_INVALID)"]
    Validate -->|"Ya"| Normalize["Normalisasi benefit dan cost (aman pembagi nol)"]
    Normalize --> Score["Hitung nilai preferensi V_i = Sum(w_j * r_ij)"]
    Score --> Tie["Terapkan tie-breaker deterministik (judul A-Z)"]
    Tie --> Snapshot{"Simpan snapshot? [RENCANA - Keputusan #11]"}
    Snapshot --> Result["Kirim peringkat dan skor akhir ke klien"]
    Result --> End(["Selesai"])
    Empty --> End
    Invalid --> End
```

---

## 2. Aturan Proses & Status Keputusan Terbuka (`[ADA]` Implementasi / `[RENCANA]` Penguncian Final)

1. **Sumber Data Kandidat:** Hanya `Ebook` dengan `isActive = true` yang diikutkan sebagai alternatif.
2. **Kriteria & Bobot (`[ADA]` Engine & Bukti DB Live / `[RENCANA]` Penguncian Final #9):**
   - Tabel `saw_criteria` sudah mendukung konfigurasi dinamis hingga 5 field (`price`, `ratingAvg`, `salesCount`, `pageCount`, `publishedYear`; fallback simulasi 3 kriteria; bukti data aktual DB live 11 Des memakai 4 aktif `C1..C4` + 1 nonaktif `C5`, 11/11 check PASS di `dataset_saw.xlsx` & `index.ipynb`). Penyelesaian penguncian formal konflik 3 vs 4 vs 5 kriteria produksi/akademik tetap terbuka pada [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) (#9).
   - Hak pengubahan bobot saat ini Admin-only (`[ADA]`); opsi preset Pelanggan menunggu Keputusan #5 (`[RENCANA]`).
3. **Validasi Bobot:** Backend menolak/mengabaikan bobot mentah dari request klien publik dan memvalidasi `Σ w_j == 1.0` serta setiap `w_j > 0`.
4. **Normalisasi *Benefit* dan *Cost*:**
   - **Kriteria *Benefit*** (nilai lebih besar lebih baik): $r_{ij} = \frac{x_{ij}}{\max_i(x_{ij})}$.
   - **Kriteria *Cost*** (nilai lebih kecil lebih baik, mis. harga): $r_{ij} = \frac{\min_i(x_{ij})}{x_{ij}}$.
5. **Nilai Preferensi & *Tie-Breaker*:**
   - Skor dihitung dengan $V_i = \sum_{j=1}^{n} w_j \cdot r_{ij}$ menggunakan presisi penuh sebelum pembulatan tampilan.
   - Jika terdapat skor $V_i$ yang sama persis, pemeringkatan dipecah secara deterministik menggunakan urutan alfabetis judul `e-book` (A–Z).
6. ***Edge Case* yang Ditangani:**
   - **Katalog kandidat kosong:** Kembalikan array kosong `[]` tanpa error.
   - **Pembagi nol (`max = 0` atau `x_ij = 0`):** Pada Benefit (`max = 0`) dan Cost ketika seluruh nilai `0`, hasil normalisasi ditetapkan `0`; pada Cost ketika ada kandidat gratis (`x_ij = 0`) dan kandidat lain `> 0`, `saw.service.ts:166-171` menetapkan `r_ij = 1.0` untuk `x_ij = 0` dan `0` untuk lainnya agar bebas `NaN`/`Infinity`. Nilai negatif ditolak dengan `400 SAW_DATA_INVALID`.
   - **`E-book` tanpa rating (`ratingAvg = 0`):** Kebijakan finalnya masih `[RENCANA]` menunggu Keputusan #7 pada [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md).
7. **Snapshot Hasil (`[RENCANA]`):** Penyimpanan riwayat bobot dan peringkat historis menunggu Keputusan #11.
8. **Larangan Kalkulasi Klien:** Mobile dan web hanya menampilkan peringkat serta skor yang dikembalikan oleh backend.
