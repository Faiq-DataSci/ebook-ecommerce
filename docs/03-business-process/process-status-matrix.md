# Matriks Status Proses Bisnis (Process Status Matrix)

> **Status Dokumen:** `[ADA]` (Dokumentasi audit status terkini)
> **Prinsip Verifikasi:** Status `[ADA]` hanya diberikan pada bagian yang **benar-benar memiliki implementasi kode dan bukti pengujian/verifikasi** di repositori. Seluruh alur bisnis penuh yang belum diimplementasikan dan diuji tetap berstatus `[RENCANA]`.

---

## 1. Status Fondasi Teknis Saat Ini (`[ADA]` vs `[RENCANA]`)

Berdasarkan inspeksi langsung terhadap [`backend/src/app.ts`](../../backend/src/app.ts), [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma), dan [`test-results.md`](../09-testing/test-results.md):
- **Implementasi yang `[ADA]` (per commit `980c584`, 13 Desember 2026):**
  - Backend: Server Express 5 + TypeScript ESM, 12 model & 4 enum pada `schema.prisma`, 4 migrasi SQL + 8 SQL `CHECK`, halaman callback non-API `GET /` & `GET /auth/verified`, seluruh endpoint bisnis inti (`/health`, `/auth/public-config`, `/auth/sync`, `/users/me`, `/categories`, `/ebooks`, `/ebooks/:id/reviews*`, `/ebooks/:id/access-url`, `/recommendations/saw`, `/orders*` termasuk gratis `Rp 0` & `/cancel`, `/payments/webhook`, `/payments/demo-qris/*`, `/transactions/my`) dan seluruh rute `/api/v1/admin/*` (termasuk `/admin/authors*`, `upload-cover`, `upload-pdf-url`, `upload-pdf`, `/admin/orders/:id/simulate-payment`, `/admin/saw/weights`), serta middleware `helmet`, `cors`, `rate-limit.middleware.ts`, `sanitize`, `validate`, `auth.middleware.ts` (kill-switch `User.isActive` + `AuditLog`), dan `error.middleware.ts`.
  - Pengujian & Bukti SAW: Backend **21 file / 191 kasus Vitest** (185/185 lulus 5 Des + 6 tes baru 6–7 Des menunggu re-run), serta pembuktian data aktual DB live 11 Des pada `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb` (**11/11 check PASS**).
  - Web (`admin-web` & `pengunjung-web`): Konsol `admin-web` Neo-Brutalism terhubung API (`lint`, `build`, 19/19 tes lulus 5–6 Des + 2 subtes `upload-pdf-url` 7 Des, `@vercel/analytics`/`speed-insights`); etalase `pengunjung-web` 13 rute + ulasan + PDF canvas `pdfjs-dist` + `@vercel/analytics`/`speed-insights` + fix auth 7 Des & pagination 13 Des (18/18 E2E simulasi & 15/15 E2E live lulus 2 Des).
  - Mobile (`ebook_store`): 10 modul fitur termasuk `reviews`, default terhubung remote REST API & Supabase Auth, `pdfrx`, `flutter_secure_storage`, **26 file tes** (24 file / 136 lulus 5–6 Des + 2 file baru `a71bdbc`).
  - Diagram & Manifest Deploy: Seluruh **5 file `.drawio` (44 halaman)** sinkron 10 Des 2026 (`[ADA]`), 63 preview FigCraft, serta manifest `vercel.json` Multi-Services & `render.yaml` (`[ADA]`).
- **Yang Masih `[RENCANA]`:** Re-run suite tes pasca-commit 6–13 Des, uji E2E live penuh untuk `admin-web` & perangkat Android fisik/emulator, perbaikan celah baca arsip `BR-ACC-06` (`ebook-access.service.ts:30`), audit penetrasi runtime live, penguncian final Keputusan #5/#6 (pembatasan pembeli sah)/#7/#8/#9/#10/#11 (snapshot SAW), serta verifikasi operasional runtime URL produksi live.

---

## 2. Matriks Status Proses Pelanggan (`BP-C01` – `BP-C12`)

| ID Proses | Nama Proses | Backend | Admin Web | Web Pengunjung | Mobile (`ebook_store`) | Dokumentasi | Pengujian | Status Keseluruhan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BP-C01** | Registrasi & Login Akun Pelanggan | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-C02** | Penelusuran Katalog E-Book | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-C03** | Pencarian E-Book | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-C04** | Filter Katalog Berdasarkan Kategori | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-C05** | Melihat Detail E-Book (+ Ulasan & Rating) | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` *(pembatasan pembeli sah #6 `[RENCANA]`)* |
| **BP-C06** | Mendapatkan Rekomendasi SPK SAW | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` *(snapshot #11 `[RENCANA]`)* |
| **BP-C07** | Membuat Pesanan (Checkout) | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-C08** | Pembayaran Pesanan (Xendit QRIS) & Webhook | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-C09** | Memantau Status Pembayaran | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-C10** | Melihat Riwayat Pesanan & Transaksi | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-C11** | Akses Koleksi & Signed URL PDF | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` *(celah `BR-ACC-06` arsip `[RENCANA]`)* |
| **BP-C12** | Membaca PDF di Dalam Aplikasi | `[ADA]` | — | `[ADA]` (`pdfjs-dist`) | `[ADA]` (`pdfrx`) | `[ADA]` | `[ADA]` | `[ADA]` |

---

## 3. Matriks Status Proses Admin (`BP-A01` – `BP-A16`)

| ID Proses | Nama Proses | Backend | Admin Web | Web Pengunjung | Mobile (`ebook_store`) | Dokumentasi | Pengujian | Status Keseluruhan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BP-A01** | Login Admin & Verifikasi Role | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A02** | Melihat Profil & Sesi Admin | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A03** | Mengelola Kategori E-Book (& Penulis) | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A04** | Menambah Data E-Book Baru | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A05** | Memperbarui Metadata & Harga E-Book | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A06** | Mengarsipkan / Menonaktifkan E-Book | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
| **BP-A07** | Mengunggah Sampul E-Book | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A08** | Mengunggah File PDF ke Bucket Privat | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A09** | Melihat Daftar & Status Pelanggan | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A10** | Memantau Daftar & Detail Pesanan | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A11** | Memantau Status Pembayaran & Simulasi | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A12** | Memantau Riwayat Transaksi | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A13** | Melihat Ringkasan Laporan Penjualan | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A14** | Mengatur Bobot Kriteria SPK SAW | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` *(penguncian #5/#9 `[RENCANA]`)* |
| **BP-A15** | Mengaudit Matriks & Hasil Ranking SAW | `[ADA]` pratinjau / `[RENCANA]` snapshot #11 | `[ADA]` pratinjau | — | — | `[ADA]` | `[ADA]` pratinjau | `[ADA]` pratinjau langsung / `[RENCANA]` snapshot historis (#11) |
| **BP-A16** | Mencabut / Memulihkan `EbookAccess` | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |

*(Catatan: Pengujian E2E live penuh untuk konsol `admin-web` dan perangkat fisik/emulator `mobile` masih berstatus `[RENCANA]`.)*
