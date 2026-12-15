# Aturan Normalisasi Metode SAW

> **Status Dokumen:** `[ADA]` (Dokumentasi aturan normalisasi) | **Implementasi Kode:** `[ADA]` (`backend/src/services/saw.service.ts` terverifikasi 14 unit test + 6 integration test & pembuktian Excel/Python `datasets/saw/dataset_saw.xlsx` / `notebooks/saw/index.ipynb` 11/11 PASS) | **Penguncian Kebijakan Formal (#7/#9):** `[RENCANA]`
> **Referensi:** [`saw-method.md`](./saw-method.md), [`saw-recommendation-workflow.md`](../03-business-process/saw-recommendation-workflow.md)

---

## 1. Definisi & Rumus Normalisasi

1. **Kriteria *Benefit*:** Kriteria di mana nilai yang lebih besar lebih disukai (contoh: `ratingAvg`, `salesCount`).
   - Rumus: $r_{ij} = \frac{x_{ij}}{\max_i(x_{ij})}$
   - Cara memperoleh $\max_i(x_{ij})$: nilai maksimum dari seluruh alternatif kandidat aktif pada kriteria ke-$j$.
2. **Kriteria *Cost*:** Kriteria di mana nilai yang lebih kecil lebih disukai (contoh: `price`).
   - Rumus: $r_{ij} = \frac{\min_i(x_{ij})}{x_{ij}}$
   - Cara memperoleh $\min_i(x_{ij})$: nilai minimum dari seluruh alternatif kandidat aktif yang valid pada kriteria ke-$j$.

---

## 2. Tabel Keputusan *Edge Case* Normalisasi

| Kondisi | Benefit | Cost | Perilaku Backend yang Diharapkan | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Kandidat kosong (0 e-book aktif)** | Tidak dieksekusi | Tidak dieksekusi | Mengembalikan array `recommendations: []` dengan HTTP `200 OK` tanpa error (`saw.service.ts:193`). | `[ADA]` |
| **Hanya 1 kandidat e-book** | $\max = x_{1j} \Rightarrow r_{1j} = 1.0$ (jika $x_{1j} > 0$) | $\min = x_{1j} \Rightarrow r_{1j} = 1.0$ (jika $x_{1j} > 0$) | Kandidat tetap mendapat skor valid (`1.0` bila semua nilai positif) tanpa pembagian nol. | `[ADA]` |
| **Semua kandidat bernilai nol (`0`)** | $\max_i(x_{ij}) = 0$ | $\min_i(x_{ij}) = 0$ & $x_{ij} = 0$ | Tetapkan $r_{ij} = 0$ secara eksplisit (`saw.service.ts:149,163`); **dilarang** menghasilkan `NaN` atau `Infinity`. | `[ADA]` |
| **Salah satu nilai *Cost* bernilai nol (`0`)** | Tidak relevan | $\min = 0$ atau pembagi $x_{ij} = 0$ | Implementasi aktual (`saw.service.ts:166-171`): jika $x_{ij} = 0$ (e-book gratis) ditetapkan $r_{ij} = 1.0$, sedangkan kandidat lain ($x_{ij} > 0$) ditetapkan $0$ agar bebas `Infinity`. Penguncian kebijakan formal jika ada kriteria wajib `> 0` tetap `[RENCANA]`. | `[ADA]` teknis / `[RENCANA]` kebijakan final |
| **Nilai `null` / `undefined` pada atribut opsional** | Tidak valid sebagai angka | Tidak valid sebagai angka | Implementasi aktual (`saw.service.ts:125`): fallback aman `?? 0` sehingga bebas `NaN`. Penetapan final apakah kriteria opsional (`pageCount`, `publishedYear`) memakai `0` atau mengecualikan kandidat tetap `[RENCANA]` (#9). | `[ADA]` teknis / `[RENCANA]` kebijakan final (#9) |
| **Nilai negatif (`< 0`)** | Ditolak / tidak valid | Ditolak / tidak valid | Data negatif melanggar constraint DB (`price >= 0`) dan ditolak oleh `saw.service.ts:133` dengan `400 SAW_DATA_INVALID` (tidak diproses diam-diam). | `[ADA]` |

---

## 3. Presisi Angka & Aturan Pembulatan

- **Presisi Perhitungan:** Seluruh pembagian normalisasi ($r_{ij}$) dan penjumlahan terbobot ($V_i$) dijalankan dalam presisi penuh *IEEE 754 double-precision floating-point* di TypeScript/Node.js (atau tipe desimal presisi tinggi) **tanpa pembulatan di tengah proses**.
- **Aturan Pembulatan Tampilan (`[ADA]` teknis / `[RENCANA]` standar final):** `saw.service.ts:258` memformat `displayScore = item.sawScore.toFixed(3)` (3 angka di belakang koma) hanya setelah pemeringkatan dan *tie-breaker* selesai dieksekusi pada nilai `sawScore` presisi penuh; penetapan final jumlah digit tampilan lintas laporan akademik/UI tetap `[RENCANA]`.

---

## 4. Contoh Singkat (`DATA SIMULASI`)

Misalkan pada kriteria **Benefit** (`ratingAvg`) terdapat dua kandidat `DATA SIMULASI`:
- `B1`: `ratingAvg = 0` (belum ada rating)
- `B2`: `ratingAvg = 4.0`

Maka $\max = 4.0$:
- $r_{B1} = 0 / 4.0 = 0$
- $r_{B2} = 4.0 / 4.0 = 1.0$

Apabila **kedua** kandidat memiliki `ratingAvg = 0` ($\max = 0$), aturan *guard* menetapkan $r_{B1} = 0$ dan $r_{B2} = 0$ sehingga tidak muncul `0 / 0 = NaN`.
