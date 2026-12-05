# Hasil Pengujian (`Test Results`)

**Status:** `[ADA]` (diperbarui pada 2 Desember 2026: verifikasi langsung `web/pengunjung-web` lint, typecheck, build, 18/18 E2E simulasi, dan 15/15 E2E live bersama `backend/dist/server.js`, PostgreSQL Supabase, form `/login` Supabase Auth, Xendit Dynamic QRIS Test Mode, dan Signed URL PDF privat `ebooks-private`, serta `security-check.mjs` 986 file tracked 0 kebocoran).

**Lingkungan eksekusi:** Windows PowerShell, Node.js, npm, Vitest `5.1.0`, Prisma `7.10.x`.  
Skema `backend/prisma/schema.prisma` (10 model) dan 2 migrasi (`20261116000000_init/`, `20261126000000_add_saw_criteria/`) tersedia dan tervalidasi.

---

## 1. Ringkasan Hasil Pemeriksaan Aktual (`[ADA]`)

| Komponen | Perintah | Hasil | Catatan |
|---|---|---|---|
| Backend typecheck | `npm --prefix backend run typecheck` | **PASS** | `tsc --noEmit`, 0 error (diverifikasi 29 Nov 2026) |
| Backend test | `npm --prefix backend test` | **PASS** | **19 file suite Vitest: 158/158 skenario** unit & integrasi lulus 100% (diverifikasi 29 Nov 2026) |
| Backend Prisma schema | `npm --prefix backend run prisma:validate` | **PASS** | `"The schema at prisma\schema.prisma is valid 🚀"` (diverifikasi 29 Nov 2026) |
| Backend cloud integration | `npm --prefix backend run test:cloud` | **PASS (4/4)** *(verifikasi terakhir 27 Nov 2026)* | Database Supabase live, Supabase Auth Admin, Storage privat `ebooks-private` (Signed URL 200, Public blocked 400), & Xendit Dynamic QRIS Test Mode (`hasQrString: true`). Tidak dijalankan ulang pada sesi audit dokumentasi 29 Nov 2026. |
| Admin Web lint | `npm --prefix web/admin-web run lint` | **PASS** | ESLint 0 temuan (diverifikasi 29 Nov 2026) |
| Admin Web typecheck | `tsc --noEmit -p tsconfig.app.json && tsc --noEmit -p tsconfig.node.json` | **PASS** | TypeScript 0 error (diverifikasi 29 Nov 2026) |
| Admin Web test | `npm --prefix web/admin-web test` | **PASS** | **19/19 skenario** lulus (`test-auth.mjs`: 10/10, `test-catalog-service.mjs`: 9/9; diverifikasi 29 Nov 2026) |
| Pengunjung Web lint, typecheck, & build | `npm --prefix web/pengunjung-web run typecheck`, `lint`, & `build` | **PASS** | TypeScript 0 error, ESLint 0 error/warning, Vite build sukses (`dist/assets/`, diverifikasi 2 Des 2026) |
| Pengunjung Web E2E simulasi & responsif | Headless Chrome CDP (375px, 768px, 1280px) | **PASS (18/18)** | Keranjang `/cart`, Checkout `/checkout` (multi-item & beli cepat), pembatalan modal (Escape), empty state, 0px horizontal overflow, seluruh kontrol >=44px, 0 error console (diverifikasi 2 Des 2026) |
| Pengunjung Web E2E live backend + Xendit + Signed PDF | Headless Chrome CDP + `backend/dist/server.js` + Supabase + Xendit Test Mode | **PASS (15/15)** | Form `/login` Supabase Auth + `/auth/sync`, Katalog UUID live, Keranjang multi-item -> `POST /orders` + Xendit Dynamic QRIS live -> `POST /orders/:id/cancel` -> Webhook `PAID` + auto-polling -> `/library` 2/2 terbuka -> iframe PDF Signed URL (`HTTP 200 application/pdf`, publik `HTTP 400` ditolak) -> `/orders` multi-item -> pembersihan data uji otomatis (diverifikasi 2 Des 2026) |
| Mobile static analysis & test suite | `flutter analyze` & `flutter test` | **Belum dijalankan ulang di shell sesi ini** | Biner `flutter` tidak tersedia di `PATH` shell verifikasi 29 Nov 2026. Inventaris aktual di `mobile/ebook_store/test/` terdiri dari **20 file `*_test.dart`**. |
| Repository security audit | `node scripts/security-check.mjs` | **PASS** | **986 file tracked** diperiksa, 0 kebocoran terdeteksi, `.env` terkonfirmasi terabaikan `.gitignore` (diverifikasi 2 Des 2026) |

---

## 2. Detail Suite Tes Backend (`[ADA]` — 19 File, 158 Skenario)

| No | File Sumber | Cakupan Pengujian | Tipe Test | Hasil |
|---|---|---|---|---|
| 1 | `backend/tests/health.test.ts` | Endpoint `/health` (200 OK) & `/admin/ping` tanpa token (401) (3 tests) | Integration | **PASS** |
| 2 | `backend/tests/unit/validate.test.ts` | Middleware validasi Zod & helper respons `sendSuccess` (3 tests) | Unit | **PASS** |
| 3 | `backend/tests/unit/error-middleware.test.ts` | Transformasi `AppError`, `ZodError`, dan unhandled error (3 tests) | Unit | **PASS** |
| 4 | `backend/tests/unit/seed-data.test.ts` | Invarian label `"DATA SIMULASI"`, hak akses `EbookAccess`, & konsistensi order (3 tests) | Unit | **PASS** |
| 5 | `backend/tests/unit/user.service.test.ts` | Sinkronisasi Supabase Auth, status akun, & pembaruan profil (6 tests) | Unit | **PASS** |
| 6 | `backend/tests/unit/catalog.service.test.ts` | Query kategori aktif, pagination katalog, sanitasi `storagePath`, & 404 (4 tests) | Unit | **PASS** |
| 7 | `backend/tests/unit/order.service.test.ts` | Perhitungan harga server, validasi e-book aktif, anti-duplikasi akses, & proteksi IDOR (12 tests) | Unit | **PASS** |
| 8 | `backend/tests/unit/payment.service.test.ts` | Verifikasi signature webhook, idempotensi, mismatch amount, & status pembayaran (6 tests) | Unit | **PASS** |
| 9 | `backend/tests/unit/ebook-access.service.test.ts` | Otorisasi unduh PDF privat, status dicabut (`isRevoked`), bypass admin, & signed URL (7 tests) | Unit | **PASS** |
| 10 | `backend/tests/unit/saw.service.test.ts` | Engine SAW: normalisasi Benefit/Cost, validasi bobot total 1.0, tie-breaker A-Z, & kecocokan `perhitungan-manual.md` (14 tests) | Unit | **PASS** |
| 11 | `backend/tests/unit/security-hardening.test.ts` | Header keamanan (`helmet`), penghapusan `X-Powered-By`, sanitasi input, & rate-limit (3 tests) | Unit | **PASS** |
| 12 | `backend/tests/unit/ttl-cache.test.ts` | Mekanisme TTL cache untuk optimasi latensi query database (3 tests) | Unit | **PASS** |
| 13 | `backend/tests/unit/xendit-payment.test.ts` | Adapter Xendit Dynamic QRIS & validasi webhook `x-callback-token` (6 tests) | Unit / Integration | **PASS** |
| 14 | `backend/tests/integration/user-auth-routes.test.ts` | Guard 401 dan flow `/api/v1/auth/sync` serta `/api/v1/users/me` (7 tests) | Integration | **PASS** |
| 15 | `backend/tests/integration/catalog-routes.test.ts` | Endpoint publik `/api/v1/categories`, `/api/v1/ebooks`, & `/api/v1/ebooks/:id` (5 tests) | Integration | **PASS** |
| 16 | `backend/tests/integration/order-payment-routes.test.ts` | Endpoint `/api/v1/orders*`, `/api/v1/payments/webhook`, & `/api/v1/ebooks/:id/access-url` (13 tests) | Integration | **PASS** |
| 17 | `backend/tests/integration/saw-routes.test.ts` | Endpoint `GET /api/v1/recommendations/saw` & otorisasi bobot admin (6 tests) | Integration | **PASS** |
| 18 | `backend/tests/integration/transaction-routes.test.ts` | Endpoint `GET /api/v1/transactions/my` (autentikasi & role `CUSTOMER`) (3 tests) | Integration | **PASS** |
| 19 | `backend/tests/integration/admin-routes.test.ts` | 51 skenario: seluruh rute `/api/v1/admin/*` dan guard `authenticate` + `authorize('ADMIN')` (51 tests) | Integration | **PASS** |

---

## 3. Daftar File Suite Tes Mobile Flutter (`[ADA]` — 20 File Aktual)

Inventaris aktual file `*_test.dart` di `mobile/ebook_store/test/`:

| No | File Sumber | Cakupan Pengujian |
|---|---|---|
| 1 | `test/splash_screen_test.dart` | Tampilan awal & transisi loading aplikasi |
| 2 | `test/splash_auto_login_test.dart` | Auto-login / pemulihan sesi saat boot |
| 3 | `test/login_screen_test.dart` | Formulir login, interaksi field, & tombol masuk |
| 4 | `test/register_screen_test.dart` | Validasi pendaftaran akun baru & konfirmasi password |
| 5 | `test/login_error_state_test.dart` | Penanganan pesan error login dan feedback visual |
| 6 | `test/catalog_screen_test.dart` | Grid buku, search bar, dan render katalog |
| 7 | `test/catalog_filter_test.dart` | Filter harga, pill kategori, dan perubahan state |
| 8 | `test/catalog_model_test.dart` | Parsing JSON dan integritas data model katalog |
| 9 | `test/home_book_detail_test.dart` | Navigasi ke detail e-book dari beranda |
| 10 | `test/widget_test.dart` | Sanity check render Beranda & kontrol interaktif |
| 11 | `test/cart_screen_test.dart` | Keranjang belanja, kondisi loading/error/empty, & checkout |
| 12 | `test/cart_persistence_test.dart` | Persistensi item keranjang |
| 13 | `test/checkout_feature_test.dart` | Alur checkout & pembayaran Xendit |
| 14 | `test/checkout_auto_polling_test.dart` | Auto-polling status pembayaran |
| 15 | `test/e2e_remote_flow_test.dart` | Alur E2E remote: rekomendasi → keranjang → checkout |
| 16 | `test/library_screen_test.dart` | Perpustakaan digital & navigasi pustaka |
| 17 | `test/in_app_pdf_reader_test.dart` | *In-app PDF reader* (`pdfrx`) & signed URL |
| 18 | `test/reader_resume_progress_test.dart` | Resume progres baca |
| 19 | `test/profile_transactions_test.dart` | Profil, riwayat transaksi, & logout |
| 20 | `test/wishlist_and_search_pdf_test.dart` | Wishlist, pencarian, & akses PDF |

---

## 4. Temuan dan Tindak Lanjut

1. **Backend (`[ADA]`):** Seluruh 19 file test Vitest (158 skenario), `typecheck`, dan `prisma:validate` lulus 100%.
2. **Admin Web (`[ADA]`):** `eslint`, `tsc --noEmit`, dan `npm test` (19 skenario: auth + catalog service) lulus 100%.
3. **Pengunjung Web (`[ADA]`):** `eslint`, `tsc --noEmit`, `vite build`, 18/18 E2E simulasi & responsif, serta 15/15 E2E live (termasuk form `/login` Supabase Auth, `backend/dist/server.js`, Xendit Dynamic QRIS Test Mode, webhook `PAID`, auto-polling, dan pembaca iframe PDF `HTTP 200 application/pdf` dari bucket privat `ebooks-private` untuk 3 e-book contoh berlabel `"DATA SIMULASI"`) seluruhnya lulus pada 2 Desember 2026.
4. **Keamanan Repository (`[ADA]`):** `node scripts/security-check.mjs` lulus 0 kebocoran dari 986 file tracked pada 2 Desember 2026, dan `web/pengunjung-web/.env` terkonfirmasi diabaikan oleh `.gitignore`.
5. **Mobile Flutter:** 20 file test aktual tersedia di `mobile/ebook_store/test/`. Jalankan ulang `flutter analyze` dan `flutter test` di lingkungan yang memiliki Flutter SDK di `PATH` untuk verifikasi terbaru pasca perubahan terakhir.
6. **Uji E2E Live `admin-web` & `mobile` (`[RENCANA]`):** Pengujian E2E live untuk `pengunjung-web` sudah `[ADA]`; pengujian E2E live penuh untuk `admin-web` dan `mobile` tetap berada pada tahap rencana.

---

## 5. Perintah Reproduksi (PowerShell)

```powershell
# Backend
npm --prefix backend run typecheck
npm --prefix backend test
npm --prefix backend run prisma:validate

# Admin Web
npm --prefix web/admin-web run lint
npm --prefix web/admin-web test
npm --prefix web/admin-web run build

# Pengunjung Web
npm --prefix web/pengunjung-web run lint
npm --prefix web/pengunjung-web run typecheck
npm --prefix web/pengunjung-web run build

# Mobile (memerlukan Flutter SDK di PATH)
Push-Location mobile/ebook_store; flutter analyze; flutter test; Pop-Location

# Security Audit
node scripts/security-check.mjs
```
