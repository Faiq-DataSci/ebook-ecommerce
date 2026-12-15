# Hasil Pengujian (`Test Results`)

**Status:** `[ADA]` (verifikasi terakhir 5–6 Des 2026: `backend` typecheck, build, `prisma:validate`, 21 file / 185/185 tes Vitest lulus; `web/admin-web` lint, build, 19/19 tes lulus; `web/pengunjung-web` typecheck, lint, build + 18/18 E2E simulasi & 15/15 E2E live 2 Des 2026; `mobile/ebook_store` `flutter analyze` 0 isu & 24 file / 136/136 tes lulus; `security-check.mjs` 1028 file tracked / 0 kebocoran; serta pembuktian SAW Excel/Jupyter 11 Des 11/11 PASS) | `[RENCANA]` (re-run suite pasca-commit 6–13 Des untuk total **191 kasus** backend, **+2 subtes** `admin-web`, **26 file** mobile, re-verify `pengunjung-web` & `test:cloud` + apply live 2 migrasi 3 Des, serta E2E live `admin-web` & perangkat Android fisik)

**Lingkungan eksekusi:** Windows PowerShell, Node.js, npm, Vitest `5.1.0`, Prisma `7.10.x`, Flutter SDK, Python/Jupyter (`pandas`, `numpy`, `openpyxl`).  
Skema `backend/prisma/schema.prisma` (12 model, 4 enum) lulus `prisma:validate` (5 Des 2026); 4 migrasi (`20261116000000_init/`, `20261126000000_add_saw_criteria/`, `20261203000000_add_ebook_reviews/`, `20261203120000_add_authors/`) tersedia di repository (`migrate deploy` ke database Supabase live untuk 2 migrasi 3 Des belum dijalankan ulang).

---

## 1. Ringkasan Hasil Pemeriksaan Aktual (`[ADA]`)

| Komponen | Perintah | Hasil | Catatan |
|---|---|---|---|
| Backend typecheck & build | `npm --prefix backend run typecheck` & `run build` | **PASS** | `tsc --noEmit` & `tsc`, 0 error (diverifikasi 5–6 Des 2026) |
| Backend test | `npm --prefix backend test` | **PASS** *(baseline 5 Des)* / **Re-run `[RENCANA]`** | **21 file suite Vitest (kini 191 kasus uji):** 185/185 lulus 5 Des + 2 tes callback `e6e102d` (6 Des) + 4 tes `upload-pdf-url` `d7b8919` (7 Des) menunggu re-run |
| Backend Prisma schema | `npm --prefix backend run prisma:validate` | **PASS** | `"The schema at prisma\schema.prisma is valid"` (12 model, 4 enum; diverifikasi 5 Des 2026; `migrate deploy` live 2 migrasi 3 Des belum dijalankan ulang) |
| Backend cloud integration | `npm --prefix backend run test:cloud` | **PASS (4/4)** *(verifikasi terakhir 27 Nov 2026)* | Database Supabase live, Supabase Auth Admin, Storage privat `ebooks-private` (Signed URL 200, Public blocked 400), & Xendit Dynamic QRIS Test Mode (`hasQrString: true`). Perlu re-run pasca-perubahan Des 2026 (`[RENCANA]`). |
| Pembuktian SAW data DB live | [`dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) & [`index.ipynb`](../../notebooks/saw/index.ipynb) | **PASS (11/11)** *(11 Des 2026)* | Verifikasi silang Python vs Excel vs engine `saw.service.ts` pada 19 e-book aktif & 4 kriteria aktif `C1..C4` (+1 non-aktif `C5`) |
| Admin Web lint | `npm --prefix web/admin-web run lint` | **PASS** | ESLint 0 temuan (diverifikasi 6 Des 2026; re-run pasca-commit 7–8 Des `[RENCANA]`) |
| Admin Web typecheck & build | `npm --prefix web/admin-web run build` | **PASS** | `tsc --noEmit` (app & node) + `vite build`, 0 error (diverifikasi 6 Des 2026; re-run pasca-commit 7–8 Des `[RENCANA]`) |
| Admin Web test | `npm --prefix web/admin-web test` | **PASS** *(baseline 5 Des)* / **Re-run `[RENCANA]`** | 19/19 skenario lulus 5 Des (`test-auth.mjs`: 10/10, `test-catalog-service.mjs`: 9/9) + **2 subtes baru `upload-pdf-url`** (7 Des) menunggu re-run |
| Pengunjung Web lint, typecheck, & build | `npm --prefix web/pengunjung-web run typecheck`, `lint`, & `build` | **PASS** | TypeScript 0 error, ESLint 0 error/warning, Vite build sukses (diverifikasi 6 Des 2026; re-run pasca-fix auth 7 Des, Analytics 8 Des, & pagination 13 Des `[RENCANA]`) |
| Pengunjung Web E2E simulasi & responsif | Headless Chrome CDP (375px, 768px, 1280px) | **PASS (18/18)** | Keranjang `/cart`, Checkout `/checkout` (multi-item & beli cepat), pembatalan modal (Escape), empty state, 0px horizontal overflow, seluruh kontrol >=44px, 0 error console (verifikasi terakhir 2 Des 2026) |
| Pengunjung Web E2E live backend + Xendit + Signed PDF | Headless Chrome CDP + `backend/dist/server.js` + Supabase + Xendit Test Mode | **PASS (15/15)** | Form `/login` Supabase Auth + `/auth/sync`, Katalog UUID live, Keranjang multi-item -> `POST /orders` + Xendit Dynamic QRIS live -> `POST /orders/:id/cancel` -> Webhook `PAID` + auto-polling -> `/library` 2/2 terbuka -> iframe PDF Signed URL (`HTTP 200 application/pdf`, publik `HTTP 400` ditolak) -> `/orders` multi-item -> pembersihan data uji otomatis (verifikasi terakhir 2 Des 2026) |
| Mobile static analysis & test suite | `flutter analyze` & `flutter test` | **PASS (136/136)** *(5–6 Des)* / **Re-run `[RENCANA]`** | `flutter analyze`: `No issues found!`; kini **26 file `*_test.dart`** (+ `test/helpers/test_fakes.dart`): 24 file / 136/136 lulus 5–6 Des + **2 file baru** (`register_verification_flow_test.dart`, `session_expiry_recovery_test.dart` commit `a71bdbc`) menunggu re-run |
| Repository security audit | `node scripts/security-check.mjs` | **PASS** | **1028 file tracked** diperiksa, 0 kebocoran terdeteksi, `.env` terkonfirmasi terabaikan `.gitignore` (diverifikasi 6 Des 2026) |

---

## 2. Detail Suite Tes Backend (`[ADA]` — 21 File, 191 Kasus Uji)

| No | File Sumber | Cakupan Pengujian | Tipe Test | Hasil |
|---|---|---|---|---|
| 1 | `backend/tests/health.test.ts` | Endpoint `/health` (200 OK) & `/admin/ping` tanpa token (401 `UNAUTHENTICATED`) (3 tests) | Integration | **PASS** (5 Des) |
| 2 | `backend/tests/unit/validate.test.ts` | Middleware validasi Zod & helper respons `sendSuccess` (3 tests) | Unit | **PASS** (5 Des) |
| 3 | `backend/tests/unit/error-middleware.test.ts` | Pemformatan `AppError`, pemetaan Prisma `P2002` -> `409 CONFLICT` (tanpa bocor detail DB), & `P2025` -> `404 NOT_FOUND` (3 tests) | Unit | **PASS** (5 Des) |
| 4 | `backend/tests/unit/seed-data.test.ts` | Invarian label `"DATA SIMULASI"`, hak akses `EbookAccess`, & konsistensi order (3 tests) | Unit | **PASS** (5 Des) |
| 5 | `backend/tests/unit/user.service.test.ts` | Sinkronisasi Supabase Auth, status akun, & pembaruan profil (6 tests) | Unit | **PASS** (5 Des) |
| 6 | `backend/tests/unit/catalog.service.test.ts` | Query kategori aktif, pagination katalog, sanitasi `storagePath`, & 404 (4 tests) | Unit | **PASS** (5 Des) |
| 7 | `backend/tests/unit/order.service.test.ts` | Perhitungan harga server, validasi e-book aktif, jalur gratis `Rp 0`, anti-duplikasi akses, & proteksi IDOR (13 tests) | Unit | **PASS** (5 Des) |
| 8 | `backend/tests/unit/payment.service.test.ts` | Verifikasi signature webhook, idempotensi, mismatch amount, & status pembayaran (6 tests) | Unit | **PASS** (5 Des) |
| 9 | `backend/tests/unit/ebook-access.service.test.ts` | Otorisasi akses PDF privat, status dicabut (`isRevoked`), bypass admin, & signed URL (7 tests) | Unit | **PASS** (5 Des) |
| 10 | `backend/tests/unit/saw.service.test.ts` | Engine SAW: normalisasi Benefit/Cost, validasi bobot total 1.0, tie-breaker A-Z, & kecocokan `perhitungan-manual.md` (14 tests) | Unit | **PASS** (5 Des) |
| 11 | `backend/tests/unit/security-hardening.test.ts` | Header keamanan `helmet` (`X-Frame-Options`, `nosniff`, `Referrer-Policy`) & hapus `X-Powered-By`, `Cache-Control: no-store` di `/admin/ping`, & sanitasi prototype pollution `sanitizeRequestBody` (3 tests) | Unit / Integration | **PASS** (5 Des) |
| 12 | `backend/tests/unit/ttl-cache.test.ts` | Mekanisme TTL cache untuk optimasi latensi query database (3 tests) | Unit | **PASS** (5 Des) |
| 13 | `backend/tests/unit/xendit-payment.test.ts` | Adapter Xendit Dynamic QRIS & validasi webhook `x-callback-token` (14 tests) | Unit / Integration | **PASS** (5 Des) |
| 14 | `backend/tests/integration/user-auth-routes.test.ts` | Guard 401, flow `/api/v1/auth/sync` & `/api/v1/users/me` (8 tests PASS 5 Des), + 2 tes halaman callback `GET /` & `GET /auth/verified` (`e6e102d`, 6 Des) (**10 tests**) | Integration | **PASS** (8/10) / Re-run `[RENCANA]` |
| 15 | `backend/tests/integration/catalog-routes.test.ts` | Endpoint publik `/api/v1/categories`, `/api/v1/ebooks`, & `/api/v1/ebooks/:id` (5 tests) | Integration | **PASS** (5 Des) |
| 16 | `backend/tests/integration/order-payment-routes.test.ts` | Endpoint `/api/v1/orders*`, `/api/v1/payments/webhook`, & `/api/v1/ebooks/:id/access-url` (13 tests) | Integration | **PASS** (5 Des) |
| 17 | `backend/tests/integration/saw-routes.test.ts` | Endpoint `GET /api/v1/recommendations/saw` (ranking SAW backend-only, filter `limit` & `categoryId`, kandidat kosong `[]`, validasi UUID & batas `limit` `1..20`) (6 tests) | Integration | **PASS** (5 Des) |
| 18 | `backend/tests/integration/transaction-routes.test.ts` | Endpoint `GET /api/v1/transactions/my` (autentikasi & role `CUSTOMER`) (3 tests) | Integration | **PASS** (5 Des) |
| 19 | `backend/tests/integration/admin-routes.test.ts` | Seluruh rute `/api/v1/admin/*` (termasuk authors & bobot SAW) + guard `ADMIN` (56 tests PASS 5 Des), + 4 tes `POST /admin/ebooks/upload-pdf-url` (`d7b8919`, 7 Des) (**60 tests**) | Integration | **PASS** (56/60) / Re-run `[RENCANA]` |
| 20 | `backend/tests/integration/review-routes.test.ts` | Rute `GET/POST /api/v1/ebooks/:id/reviews` & `DELETE .../reviews/me` (9 tests) | Integration | **PASS** (5 Des) |
| 21 | `backend/tests/unit/review-service.test.ts` | Logika layanan ulasan & rating (3 tests) | Unit | **PASS** (5 Des) |

*Catatan jujur: 185/185 tes lulus pada 5 Des 2026; 6 kasus uji baru pada 6–7 Des (`+2` di `user-auth-routes.test.ts` & `+4` di `admin-routes.test.ts`, total **191 kasus**) belum dieksekusi ulang. Rute bisnis diuji dengan service/repository di-mock; uji DB live terpisah di `test:cloud`.*

---

## 3. Daftar File Suite Tes Mobile Flutter (`[ADA]` — 26 File `*_test.dart` + `test_fakes.dart`)

Inventaris aktual file `*_test.dart` di `mobile/ebook_store/test/` (24 file / `136/136` tes lulus & `flutter analyze` 0 isu pada 5–6 Des 2026; +2 file baru #25–#26 pada commit `a71bdbc` menunggu re-run `[RENCANA]`):

| No | File Sumber | Cakupan Pengujian |
|---|---|---|
| 1 | `test/splash_screen_test.dart` | Tampilan awal & transisi loading aplikasi |
| 2 | `test/splash_auto_login_test.dart` | Auto-login / pemulihan sesi saat boot |
| 3 | `test/login_screen_test.dart` | Formulir login, interaksi field, & tombol masuk |
| 4 | `test/register_screen_test.dart` | Validasi pendaftaran akun baru & konfirmasi password |
| 5 | `test/login_error_state_test.dart` | Penanganan pesan error login dan feedback visual |
| 6 | `test/guest_access_and_storefront_card_test.dart` | Akses tamu (*guest auth guard*) & kartu storefront |
| 7 | `test/catalog_screen_test.dart` | Grid buku, search bar, dan render katalog |
| 8 | `test/catalog_filter_test.dart` | Filter harga, pill kategori, dan perubahan state |
| 9 | `test/catalog_model_test.dart` | Parsing JSON dan integritas data model katalog |
| 10 | `test/home_book_detail_test.dart` | Navigasi ke detail e-book dari beranda |
| 11 | `test/widget_test.dart` | Sanity check render Beranda & kontrol interaktif |
| 12 | `test/reviews_feature_test.dart` | Fitur ulasan & rating e-book mobile |
| 13 | `test/cart_screen_test.dart` | Keranjang belanja, kondisi loading/error/empty, & checkout |
| 14 | `test/cart_persistence_test.dart` | Persistensi item keranjang |
| 15 | `test/checkout_feature_test.dart` | Alur checkout & pembayaran Xendit |
| 16 | `test/checkout_auto_polling_test.dart` | Auto-polling status pembayaran |
| 17 | `test/e2e_remote_flow_test.dart` | Alur E2E remote: rekomendasi → keranjang → checkout |
| 18 | `test/library_screen_test.dart` | Perpustakaan digital & navigasi pustaka |
| 19 | `test/library_cover_and_progress_test.dart` | Sampul e-book pustaka & indikator progres baca |
| 20 | `test/in_app_pdf_reader_test.dart` | *In-app PDF reader* (`pdfrx`) & signed URL |
| 21 | `test/reader_resume_progress_test.dart` | Resume progres baca |
| 22 | `test/profile_home_greeting_sync_test.dart` | Sinkronisasi profil & sapaan beranda |
| 23 | `test/profile_transactions_test.dart` | Profil, riwayat transaksi, & logout |
| 24 | `test/wishlist_and_search_pdf_test.dart` | Wishlist, pencarian teks PDF, & akses PDF |
| 25 | `test/register_verification_flow_test.dart` | Alur dialog verifikasi email registrasi (`RegisterVerificationDialog`, commit `a71bdbc`, menunggu re-run `[RENCANA]`) |
| 26 | `test/session_expiry_recovery_test.dart` | Pemulihan sesi kedaluwarsa (`dio_client.dart`, commit `a71bdbc`, menunggu re-run `[RENCANA]`) |

*(Pendukung: `test/helpers/test_fakes.dart`.)*

---

## 4. Temuan dan Tindak Lanjut

1. **Backend (`[ADA]`):** 21 file test Vitest kini memuat **191 kasus uji** (185/185 lulus 5 Des + 6 kasus baru 6–7 Des menunggu re-run), `typecheck`, `build`, dan `prisma:validate` lulus pada 5–6 Des 2026.
2. **Pembuktian SAW Data DB Live (`[ADA]`):** `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb` lulus **11/11 pemeriksaan** pada 11 Des 2026 (19 e-book aktif, 4 kriteria aktif `C1..C4` + 1 non-aktif `C5`).
3. **Admin Web (`[ADA]`):** `eslint`, `tsc --noEmit`, `vite build`, dan `npm test` (19 skenario lulus 5 Des + 2 subtes baru `upload-pdf-url` 7 Des menunggu re-run).
4. **Pengunjung Web (`[ADA]`):** `eslint`, `tsc --noEmit`, dan `vite build` lulus 6 Des 2026 (perlu re-run pasca-fix auth 7 Des, Analytics 8 Des, & pagination 13 Des); 18/18 E2E simulasi & 15/15 E2E live tercatat lulus 2 Des 2026.
5. **Mobile Flutter (`[ADA]`):** `flutter analyze` (`No issues found!`) dan `flutter test` (**24 file, 136/136 lulus** 5–6 Des; kini **26 file `*_test.dart`** setelah +2 file `a71bdbc` yang menunggu re-run).
6. **Keamanan Repository (`[ADA]`):** `node scripts/security-check.mjs` lulus 0 kebocoran dari **1028 file tracked** (6 Des 2026).
7. **Sisa Pengujian (`[RENCANA]`):** Re-run penuh pasca-commit 6–13 Des, uji E2E live `admin-web` & perangkat Android fisik, re-run `test:cloud` & `prisma migrate deploy` live (2 migrasi 3 Des), serta uji penetrasi runtime live & `TC-SEC-23`/`TC-SEC-25`.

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
