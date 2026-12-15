# Indikator Keberhasilan (`Success Metrics`)

**Status:** `[ADA]` (verifikasi otomatis tercatat pada `test-results.md` 5–6 Des 2026: backend 185/185 pada 21 file — sebelum +2 tes callback `e6e102d` & +4 tes `upload-pdf-url` `d7b8919`, kini 191 kasus aktual; `admin-web` 19/19 sebelum +2 subtes `d7b8919`; `pengunjung-web` E2E simulasi 18/18 & live 15/15 per 2 Des; mobile `flutter analyze` 0 isu & 136/136 pada 24 file — sebelum +2 file `a71bdbc`, kini 26 file; pembuktian SAW Excel/Python 11/11 check PASS 11 Des; security-check 1028 file 0 kebocoran) | `[RENCANA]` (re-run tes pasca-commit 6–13 Des, uji E2E live penuh `admin-web` & perangkat `mobile`, perbaikan gap `SM-OP02`/`BR-ACC-06`, audit penetrasi live, & SLA produksi)

Dokumen ini mendefinisikan indikator keberhasilan proyek secara objektif. Tidak ada angka pengguna, proyeksi penjualan, ataupun capaian SLA yang diklaim tanpa bukti pengujian nyata di repository.

---

## 1. Indikator Keberhasilan Akademik (`[ADA]`)

| ID Metrik | Definisi | Cara Pengukuran | Sumber Bukti | Target (*Target Verifikasi*) | Status | Batasan Interpretasi |
|---|---|---|---|---|---|---|
| **SM-AK01** | Kelengkapan & konsistensi dokumentasi | Audit silang `docs/` terhadap `docs-proyek-ebook-ecommerce.md` dan kondisi kode aktual. | `docs/`, `AGENTS.md` | Target verifikasi: 100% fitur & dokumen berlabel `[ADA]`/`[RENCANA]` akurat tanpa klaim palsu. | `[ADA]` | Kelengkapan dokumen tidak menggantikan bukti pengujian kode runtime. |
| **SM-AK02** | Keterlacakan kebutuhan ke desain & uji | Pemeriksaan matriks `overview-traceability.md` & `design-traceability.md`. | `docs/01-project-overview/`, `docs/01-design/` | Target verifikasi: seluruh `BR-*` dan `FR-*` terpetakan jelas beserta gap-nya. | `[ADA]` | Gap akibat keputusan terbuka (#5–#11) dicatat eksplisit. |

---

## 2. Indikator Keberhasilan Fungsional (`[ADA]` / E2E Live Penuh `[RENCANA]`)

| ID Metrik | Definisi | Cara Pengukuran | Sumber Bukti | Target (*Target Verifikasi*) | Status | Batasan Interpretasi |
|---|---|---|---|---|---|---|
| **SM-FN01** | Ketuntasan alur transaksi *end-to-end* | Uji integrasi & E2E: registrasi/login -> katalog -> checkout -> payment gateway -> *webhook* -> `EbookAccess`. | Vitest + Supertest, E2E Headless Chrome CDP (`pengunjung-web`), `test:cloud` | Target verifikasi: 100% skenario *happy path* & gagal/expired di `test-cases.md` lulus. | `[ADA]` *(E2E live `admin-web` & perangkat `mobile` `[RENCANA]`)* | Fase 1–3 sudah `[ADA]` dan E2E live `pengunjung-web` 15/15 PASS (2 Des 2026); uji E2E live pada `admin-web` & perangkat fisik/emulator `mobile` masih `[RENCANA]`. |
| **SM-FN02** | Kelengkapan fitur Admin & Pelanggan tanpa aksi palsu | Pemeriksaan seluruh tombol UI dan endpoint API yang terhubung ke database nyata. | `web/admin-web`, `web/pengunjung-web`, `mobile/ebook_store`, `backend` | Target verifikasi: 0 endpoint palsu dan 0 tombol tanpa aksi nyata. | `[ADA]` *(E2E live `admin-web` & perangkat `mobile` `[RENCANA]`)* | Fallback pratinjau offline wajib berlabel `"DATA SIMULASI"`. |

---

## 3. Indikator Keberhasilan Keamanan (`[ADA]` Aplikasi / Audit Live `[RENCANA]`)

| ID Metrik | Definisi | Cara Pengukuran | Sumber Bukti | Target (*Target Verifikasi*) | Status | Batasan Interpretasi |
|---|---|---|---|---|---|---|
| **SM-SC01** | Penegakan autentikasi & `RBAC` di `backend` | Uji endpoint terproteksi tanpa token (`401 UNAUTHENTICATED`) dan endpoint admin dengan token `Pelanggan` (`403 FORBIDDEN`). | `health.test.ts`, `user-auth-routes.test.ts` (10 tes aktual), `admin-routes.test.ts` (60 tes aktual), `order-payment-routes.test.ts` | Target verifikasi: 100% endpoint admin & privat menolak akses tidak sah (`401`/`403`). | `[ADA]` *(audit penetrasi live `[RENCANA]`)* | Terverifikasi pada seluruh suite integrasi backend (5 Des 2026; 6 kasus uji tambahan 6–7 Des perlu re-run); audit penetrasi runtime produksi live masih `[RENCANA]`. |
| **SM-SC02** | Perlindungan PDF pada `bucket privat` | Uji permintaan akses PDF tanpa `EbookAccess` aktif (`403 FORBIDDEN`) dan verifikasi status bucket privat (`ebooks-private`). | `ebook-access.service.test.ts`, `order-payment-routes.test.ts`, `test:cloud` (27 Nov), E2E live (2 Des) | Target verifikasi: 0 file PDF dapat diakses via URL publik tanpa `signed URL` sementara (TTL default 300 detik). | `[ADA]` | Keamanan diuji di server; perlindungan tangkapan layar di OS klien bersifat *best-effort*. |
| **SM-SC03** | Kebersihan kredensial & `.env` | Audit Git & pemindaian secret sebelum commit/push. | `.gitignore`, `.githooks/pre-commit`, `node scripts/security-check.mjs` | Target verifikasi: 0 secret di Git, `VITE_*`, maupun kode Flutter. | `[ADA]` (`security-check.mjs` PASS 1028 file, 0 kebocoran, 6 Des 2026) / `[RENCANA]` (re-run sebelum rilis) | Perlu dijalankan ulang setelah commit baru / sebelum rilis produksi. |

---

## 4. Indikator Kualitas Perangkat Lunak

| ID Metrik | Definisi | Cara Pengukuran | Sumber Bukti | Target | Status | Batasan Interpretasi |
|---|---|---|---|---|---|---|
| **SM-QL01** | Kepatuhan *typecheck*, *lint*, *analyze*, dan *build* monorepo | Eksekusi CLI: `tsc --noEmit`, `npm run lint`, `npm run build`, `prisma:validate`, `flutter analyze`. | [`test-results.md`](../09-testing/test-results.md) | Seluruh komponen penuh (`backend`, `admin-web`, `pengunjung-web`, `mobile`) **PASS** tanpa error. | `[ADA]` (verifikasi terakhir 5–6 Des 2026) | Perlu dijalankan ulang untuk memverifikasi commit terbaru 6–13 Des (`a71bdbc`..`980c584`). |
| **SM-QL02** | Cakupan pengujian otomatis modul bisnis | Eksekusi `npm test` (`backend` & `admin-web`), E2E `pengunjung-web`, dan `flutter test` mencakup seluruh modul bisnis. | `backend/tests/` (21 file / 191 kasus), `web/admin-web/scripts/`, `mobile/ebook_store/test/` (26 file) | Target verifikasi: seluruh skenario pada `test-cases.md` memiliki tes otomatis lulus. | `[ADA]` *(re-run pasca-commit 6–13 Des `[RENCANA]`)* | Verifikasi terakhir 5–6 Des: 185 tes backend (+2 kasus `e6e102d` & +4 kasus `d7b8919`), 19 tes `admin-web` (+2 subtes `d7b8919`), 18/18 + 15/15 E2E `pengunjung-web` (2 Des), dan 136 tes pada 24 file mobile (+2 file baru `a71bdbc`). |

---

## 5. Indikator Operasional (`[ADA]` sebagian / Gap `SM-OP02` `[RENCANA]`)

| ID Metrik | Definisi | Cara Pengukuran | Sumber Bukti | Target (*Target Verifikasi*) | Status | Batasan Interpretasi |
|---|---|---|---|---|---|---|
| **SM-OP01** | Idempotensi *webhook* & atomisitas transaksi | Pengiriman ulang payload *webhook* identik pada status `VERIFIED` serta simulasi kegagalan tengah transaksi. | `payment.service.test.ts`, `xendit-payment.test.ts`, `order-payment-routes.test.ts`, `test:cloud` | Target verifikasi: 0 duplikasi `Transaction`/`EbookAccess` dan 0 *partial commit*. | `[ADA]` *(Test Mode & Vitest)* / `[RENCANA]` *(mode produksi live)* | Teruji pada Xendit Dynamic QRIS Test Mode & Vitest; aktivasi mode produksi live masih `[RENCANA]`. |
| **SM-OP02** | Integritas riwayat & akses e-book terarsip (`BR-ACC-06`) | Uji arsip (`PATCH /admin/ebooks/:id/status` -> `isActive = false`) dan proteksi `DELETE` (`409 CONFLICT`) pada `e-book` yang sudah memiliki `OrderItem`/`EbookAccess`. | `admin-ebook.repository.ts`, `ebook-access.service.ts` | Target verifikasi: riwayat tidak dapat dihapus permanen dan pembeli lama tetap dapat membaca `e-book` yang diarsipkan. | `[ADA]` sebagian *(proteksi `409` & arsip `[ADA]`; izin baca e-book arsip `[RENCANA]`)* | **Gap aktual codebase:** `backend/src/modules/ebook-access/ebook-access.service.ts` baris 30 saat ini melempar `404 NOT_FOUND` bila `!ebook.isActive`, sehingga pembeli lama belum dapat membaca e-book terarsip hingga kondisi tersebut diperbaiki. |

---

## 6. Indikator `SPK SAW` (`[ADA]` Engine & Test / Finalisasi #7 & #9 `[RENCANA]`)

| ID Metrik | Definisi | Cara Pengukuran | Sumber Bukti | Target (*Target Verifikasi*) | Status | Batasan Interpretasi |
|---|---|---|---|---|---|---|
| **SM-SW01** | Akurasi fungsi SAW terhadap perhitungan manual & data aktual DB | Unit test membandingkan output `saw.service.ts` dengan [`perhitungan-manual.md`](../03-saw/perhitungan-manual.md) serta validasi silang Python vs Excel vs engine backend pada data aktual DB live. | `saw.service.test.ts` (14 tes), `saw-routes.test.ts` (6 tes), `admin-routes.test.ts` (8 tes SAW), `datasets/saw/dataset_saw.xlsx`, `notebooks/saw/index.ipynb` | Target verifikasi: 100% urutan peringkat dan skor preferensi identik (dalam toleransi pembulatan). | `[ADA]` *(dataset simulasi & pembuktian DB live 11/11 PASS; finalisasi #9 `[RENCANA]`)* | Engine & `saw_criteria` mendukung 5 field dinamis (DB live menjalankan 4 aktif `C1..C4` + 1 non-aktif `C5`); penguncian final 3 vs 4 vs 5 kriteria produksi/akademik menunggu Keputusan #9. |
| **SM-SW02** | Keamanan & ketahanan *edge case* SAW | Uji penolakan bobot klien (`!= 1.0`, `<= 0`, atau negatif), pembagi nol (`ratingAvg = 0 -> 0`, Cost `0 -> 1.0`), dan *tie-breaker* judul A–Z. | `backend/tests/unit/saw.service.test.ts` | Target verifikasi: 0 `NaN`/`Infinity` dan 100% bobot tidak sah ditolak (`400 SAW_CONFIGURATION_INVALID`). | `[ADA]` *(teknis PASS; kebijakan formal #7 `[RENCANA]`)* | Penanganan teknis `ratingAvg = 0 -> 0` sudah `[ADA]` dan teruji; konfirmasi kebijakan bisnis/akademik menunggu Keputusan #7. |
