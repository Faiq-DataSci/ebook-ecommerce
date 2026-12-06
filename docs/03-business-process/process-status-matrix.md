# Matriks Status Proses Bisnis (Process Status Matrix)

> **Status Dokumen:** `[ADA]` (Dokumentasi audit status terkini)
> **Prinsip Verifikasi:** Status `[ADA]` hanya diberikan pada bagian yang **benar-benar memiliki implementasi kode dan bukti pengujian/verifikasi** di repositori. Seluruh alur bisnis penuh yang belum diimplementasikan dan diuji tetap berstatus `[RENCANA]`.

---

## 1. Status Fondasi Teknis Saat Ini (`[ADA]` vs `[RENCANA]`)

Berdasarkan inspeksi langsung terhadap [`backend/src/app.ts`](../../backend/src/app.ts), [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma), dan [`test-results.md`](../09-testing/test-results.md):
- **Implementasi yang `[ADA]` (terverifikasi 5–6 Desember 2026):**
  - Backend: Server Express 5 + TypeScript ESM, 12 model & 4 enum pada `schema.prisma` (lulus `prisma:validate`), 4 migrasi SQL di `backend/prisma/migrations/`, seluruh endpoint bisnis inti (`/health`, `/auth/public-config`, `/auth/sync`, `/users/me`, `/categories`, `/ebooks`, `/ebooks/:id/reviews*`, `/ebooks/:id/access-url`, `/recommendations/saw`, `/orders*`, `/payments/webhook`, `/payments/demo-qris/*`, `/transactions/my`) dan seluruh rute `/api/v1/admin/*` (termasuk `/admin/authors*`, `/admin/ebooks/upload-cover`, `/admin/ebooks/upload-pdf`, `/admin/orders/:id/simulate-payment`, `/admin/saw/weights`), serta middleware `helmet`, `cors`, `rate-limit.middleware.ts`, `sanitize`, `validate`, `auth.middleware.ts` (kill-switch `User.isActive` + `AuditLog`), dan `error.middleware.ts`.
  - Pengujian Backend: `npm run typecheck`, `npm run build`, `npm run prisma:validate`, dan `npm test` (**21 file Vitest, 185/185 tes lulus**) seluruhnya PASS.
  - Web (`admin-web` & `pengunjung-web`): Konsol `admin-web` Neo-Brutalism terhubung API (`lint`, `build`, & `npm test` 19/19 PASS); etalase `pengunjung-web` 13 rute + layout mobile + ulasan + PDF canvas `pdfjs-dist` (`typecheck`, `lint`, `build` PASS; 18/18 E2E simulasi & 15/15 E2E live PASS).
  - Mobile (`ebook_store`): 10 modul fitur termasuk `reviews`, default terhubung remote REST API & Supabase Auth, `pdfrx`, `flutter_secure_storage`, lulus `flutter analyze` (0 isu) & `flutter test` (**24 file, 136/136 tes lulus**).
- **Yang Masih `[RENCANA]`:** Uji E2E live penuh untuk `admin-web` & perangkat Android fisik/emulator, audit penetrasi runtime live, penguncian final Keputusan #5/#6 (pembatasan pembeli sah)/#7/#8/#9/#10/#11 (snapshot SAW), pembaruan file `.drawio`, dan deployment cloud.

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
| **BP-C11** | Akses Koleksi & Signed URL PDF | `[ADA]` | — | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` | `[ADA]` |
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
| **BP-A06** | Mengarsipkan / Menonaktifkan E-Book | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A07** | Mengunggah Sampul E-Book | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A08** | Mengunggah File PDF ke Bucket Privat | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A09** | Melihat Daftar & Status Pelanggan | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A10** | Memantau Daftar & Detail Pesanan | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A11** | Memantau Status Pembayaran & Simulasi | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A12** | Memantau Riwayat Transaksi | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A13** | Melihat Ringkasan Laporan Penjualan | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A14** | Mengatur Bobot Kriteria SPK SAW | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A15** | Mengaudit Matriks & Hasil Ranking SAW | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |
| **BP-A16** | Mencabut / Memulihkan `EbookAccess` | `[ADA]` | `[ADA]` | — | — | `[ADA]` | `[ADA]` | `[ADA]` |

*(Catatan: Pengujian E2E live penuh untuk konsol `admin-web` dan perangkat fisik/emulator `mobile` masih berstatus `[RENCANA]`.)*
