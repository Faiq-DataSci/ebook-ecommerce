# Katalog Kasus Uji (`Test Cases`)

**Status:** `[ADA]` (mayoritas skenario bisnis & keamanan terimplementasi pada **21 file / 191 kasus** backend Vitest, **2 skrip** `admin-web`, **18+15 E2E** `pengunjung-web`, & **26 file** mobile Flutter) | `[RENCANA]` (10 skenario spesifik yang belum memiliki tes eksplisit, perbaikan celah `BR-ACC-06`, framework component test web, & re-run pasca-commit 6–13 Des)  
**Konvensi ID:** `TC-FOUND-*` (Fondasi), `TC-AUTH-*` (Auth/RBAC), `TC-CAT-*` (Katalog/Kategori), `TC-ORD-*` (Order), `TC-PAY-*` (Payment/Webhook), `TC-ACC-*` (Akses E-Book), `TC-ADM-*` (Admin), `TC-WEB-*` (Web), `TC-MOB-*` (Mobile).  
*(Detail `TC-SAW-*` ada di [`test-saw.md`](./test-saw.md); `TC-SEC-*` di [`test-security.md`](./test-security.md); `TC-INT-*` di [`test-integration.md`](./test-integration.md).)*

---

## 1. Kasus Uji Fondasi yang Sudah Dieksekusi (`[ADA]`)

| ID | Skenario | File | Hasil | Status |
|---|---|---|---|---|
| **TC-FOUND-01** | `GET /api/v1/health returns 200 OK` | `backend/tests/health.test.ts` | PASS | `[ADA]` |
| **TC-FOUND-02** | `GET /api/v1/admin/ping without token returns 401 Unauthorized` | `backend/tests/health.test.ts` | PASS | `[ADA]` |
| **TC-FOUND-03** | `validate middleware parses body valid` | `backend/tests/unit/validate.test.ts` | PASS | `[ADA]` |
| **TC-FOUND-04** | `validate middleware passes ZodError on invalid body` | `backend/tests/unit/validate.test.ts` | PASS | `[ADA]` |
| **TC-FOUND-05** | `sendSuccess helper sends standard response` | `backend/tests/unit/validate.test.ts` | PASS | `[ADA]` |
| **TC-WEB-01** | Admin Web `npm run lint` | `web/admin-web` | PASS | `[ADA]` |
| **TC-WEB-02** | Admin Web `npm run build` (`tsc --noEmit` + `vite build`) | `web/admin-web` | PASS | `[ADA]` |
| **TC-WEB-03** | Pengunjung Web `npm run lint` | `web/pengunjung-web` | PASS | `[ADA]` |
| **TC-WEB-04** | Pengunjung Web `npm run typecheck` & `npm run build` (`tsc --noEmit` + `vite build`) | `web/pengunjung-web` | PASS | `[ADA]` |
| **TC-MOB-01** | Mobile `flutter analyze` | `mobile/ebook_store` | PASS | `[ADA]` |
| **TC-MOB-02** | Mobile `flutter test` (`26 file *_test.dart`: 24 file / 136 lulus 5–6 Des + 2 file `a71bdbc`) | `mobile/ebook_store/test/` | PASS (136/136; re-run 26 file `[RENCANA]`) | `[ADA]` |

---

## 2. Kasus Uji Autentikasi & Otorisasi (`TC-AUTH-*` — `[ADA]` Sebagian Besar)

| ID | Modul | Skenario Uji | Prekondisi | Hasil yang Diharapkan | Tipe Test | Requirement ID | File Test Aktual / Target | Status |
|---|---|---|---|---|---|---|---|---|
| **TC-AUTH-01** | Auth | Registrasi/sync pelanggan email valid | Email belum terdaftar | `201`/`200`, tanpa `password_hash` | Unit / Int | `FR-C01` | `user.service.test.ts`, `user-auth-routes.test.ts` | `[ADA]` |
| **TC-AUTH-02** | Auth | Registrasi dengan email duplikat | Email sudah ada di DB | `409 CONFLICT` (atau error Supabase Auth) | Unit / Int | `FR-C01` | `error-middleware.test.ts` (`P2002`) / live Supabase | `[ADA]` sebagian / `[RENCANA]` |
| **TC-AUTH-03** | Auth | Login valid via Supabase Auth | Akun aktif terdaftar | Mengembalikan token JWT & callback `/auth/verified` | E2E / Int | `FR-C01` | `pengunjung-web` E2E live, `user-auth-routes.test.ts` (+2 tes `e6e102d`) | `[ADA]` |
| **TC-AUTH-04** | Auth | Login email tidak terdaftar | Email tidak ada | Pesan error generik (no enumeration) | Mobile / Live | `FR-C01` | `login_error_state_test.dart` / backend live `[RENCANA]` | `[ADA]` sebagian / `[RENCANA]` |
| **TC-AUTH-05** | Auth | Pelanggan akses endpoint `/api/v1/admin/*` | Token `CUSTOMER` | `403 FORBIDDEN` | Integration | `FR-A01`, `NFR-01` | `admin-routes.test.ts` | `[ADA]` |
| **TC-AUTH-06** | Auth | Admin akses endpoint `/api/v1/admin/*` | Token `ADMIN` | `200 OK` | Integration | `FR-A01`, `NFR-01` | `admin-routes.test.ts` | `[ADA]` |
| **TC-AUTH-07** | Auth | Endpoint terproteksi tanpa token | Header kosong | `401 UNAUTHENTICATED` | Integration | `NFR-01` | `health.test.ts`, `user-auth-routes.test.ts`, `admin-routes.test.ts` | `[ADA]` |
| **TC-AUTH-08** | Auth | Token JWT kedaluwarsa | Token expired | `401 UNAUTHENTICATED` + session recovery klien | Mobile / Int | `NFR-01` | `session_expiry_recovery_test.dart` (backend explicit test `[RENCANA]`) | `[ADA]` sebagian / `[RENCANA]` |
| **TC-AUTH-09** | Auth | Akun nonaktif (`isActive = false`) | User nonaktif | `403 FORBIDDEN` | Unit / Int | `FR-A05`, `NFR-01` | `user.service.test.ts`, `auth.middleware.ts` | `[ADA]` |
| **TC-AUTH-10** | Auth | Pelanggan kirim `role`/`isActive` di `PATCH /users/me` | Token `CUSTOMER` | Ditolak/diabaikan skema Zod | Integration | `FR-C02` | `user-auth-routes.test.ts` (tes negatif eksplisit `[RENCANA]`) | `[ADA]` sebagian / `[RENCANA]` |

---

## 3. Kasus Uji Katalog & Kategori (`TC-CAT-*` — `[ADA]` Sebagian Besar)

| ID | Modul | Skenario Uji | Prekondisi | Hasil yang Diharapkan | Tipe Test | Requirement ID | File Test Aktual / Target | Status |
|---|---|---|---|---|---|---|---|---|
| **TC-CAT-01** | Catalog | Daftar e-book aktif (`GET /ebooks`) | Ada e-book aktif | `200 OK`, tanpa `storagePath` | Unit / Int | `FR-C03` | `catalog.service.test.ts`, `catalog-routes.test.ts` | `[ADA]` |
| **TC-CAT-02** | Catalog | Detail e-book (`GET /ebooks/:id`) | E-book aktif | `200 OK`, tanpa `storagePath` | Unit / Int | `FR-C05` | `catalog.service.test.ts`, `catalog-routes.test.ts` | `[ADA]` |
| **TC-CAT-03** | Catalog | Pencarian e-book (`?search=`) | Data `"DATA SIMULASI"` | Hasil terpaginasi cocok | Unit / Mobile | `FR-C04` | `catalog.service.test.ts`, `catalog_filter_test.dart` | `[ADA]` |
| **TC-CAT-04** | Catalog | Filter kategori (`?categoryId=`) | Kategori aktif ada | `200 OK`, hanya kategori tersebut | Unit / Int | `FR-C03` | `catalog.service.test.ts`, `catalog-routes.test.ts` | `[ADA]` |
| **TC-CAT-05** | Catalog | E-book `isActive = false` di katalog publik | E-book nonaktif | Tidak muncul / `404 NOT_FOUND` | Unit / Int | `FR-C03` | `catalog.service.test.ts`, `catalog-routes.test.ts` | `[ADA]` |
| **TC-CAT-06** | Catalog | Kategori tidak ditemukan | UUID tidak ada | `404 NOT_FOUND` / list kosong | Integration | `FR-C03` | `catalog-routes.test.ts` (tes eksplisit belum ada) | `[RENCANA]` |
| **TC-CAT-07** | Category | Admin buat kategori unik | Token `ADMIN` | `201 Created` | Integration | `FR-A03` | `admin-routes.test.ts` | `[ADA]` |
| **TC-CAT-08** | Category | Admin buat kategori duplikat | Nama/slug sudah ada | `409 CONFLICT` | Integration | `FR-A03` | `admin-routes.test.ts` (tes eksplisit belum ada; `P2002` di `error-middleware.test.ts`) | `[RENCANA]` |
| **TC-CAT-09** | Category | Admin hapus kategori masih punya e-book | Relasi `Ebook` ada | `409 CONFLICT` (`onDelete: Restrict`) | Integration | `FR-A03` | `admin-routes.test.ts` | `[ADA]` |

---

## 4. Kasus Uji Pesanan (`TC-ORD-*` — `[ADA]` Sebagian Besar)

| ID | Modul | Skenario Uji | Prekondisi | Hasil yang Diharapkan | Tipe Test | Requirement ID | File Test Aktual / Target | Status |
|---|---|---|---|---|---|---|---|---|
| **TC-ORD-01** | Order | Buat pesanan valid (berbayar QRIS & gratis `Rp 0`) | Token `CUSTOMER`, e-book aktif | `201 Created`, `totalAmount` dari DB | Unit / Int | `FR-C07` | `order.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-ORD-02** | Order | Klien kirim harga palsu | Payload menyisipkan `totalAmount` | Diabaikan, `totalAmount` tetap harga DB | Unit / Int | `FR-C07`, `NFR-07` | `order.service.test.ts` (tes injeksi payload HTTP eksplisit `[RENCANA]`) | `[ADA]` sebagian / `[RENCANA]` |
| **TC-ORD-03** | Order | Pesan e-book yang sudah dimiliki | `EbookAccess` aktif ada | `409 CONFLICT` | Unit / Int | `FR-C07` | `order.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-ORD-04** | Order | E-book duplikat dalam satu order | `ebookIds` kembar | Deduplikasi / tolak sesuai aturan | Unit / Int | `FR-C07` | `order.service.test.ts` (tes eksplisit belum ada) | `[RENCANA]` |
| **TC-ORD-05** | Order | Daftar `ebookIds` kosong | `ebookIds: []` | `400 VALIDATION_ERROR` | Integration | `FR-C07`, `NFR-04` | `order-payment-routes.test.ts` | `[ADA]` |
| **TC-ORD-06** | Order | Pesan e-book nonaktif | `isActive = false` | `404 NOT_FOUND` | Unit | `FR-C07` | `order.service.test.ts` | `[ADA]` |
| **TC-ORD-07** | Order | Lihat & batalkan pesanan sendiri (`GET /orders/me`, `/:id`, `/cancel`) | Order milik user | `200 OK` | Unit / Int | `FR-C09`, `FR-C10` | `order.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-ORD-08** | Order | Lihat pesanan orang lain (IDOR) | Order milik user lain | `403 FORBIDDEN` | Unit / Int | `NFR-01` | `order.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-ORD-09** | Order | Pembayaran untuk order kedaluwarsa | `now > expiresAt` | `409 PAYMENT_EXPIRED` / `PAYMENT_NOT_PENDING` | Integration | `FR-C09` | `order-payment-routes.test.ts` (tes eksplisit belum ada) | `[RENCANA]` |

---

## 5. Kasus Uji Pembayaran & Webhook (`TC-PAY-*` — `[ADA]` Sebagian Besar)

| ID | Modul | Skenario Uji | Prekondisi | Hasil yang Diharapkan | Tipe Test | Requirement ID | File Test Aktual / Target | Status |
|---|---|---|---|---|---|---|---|---|
| **TC-PAY-01** | Payment | Inisiasi pembayaran Xendit QRIS (tergabung di `POST /orders`) | Order milik user, `PENDING` | `201 Created` + `qrPayload` | Unit / Int / E2E | `FR-C08` | `xendit-payment.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-PAY-02** | Payment | Pembayaran order non-`PENDING` | Order `PAID`/`EXPIRED` | `409 PAYMENT_NOT_PENDING` | Integration | `FR-C08` | `payment.service.test.ts` (tes eksplisit belum ada) | `[RENCANA]` |
| **TC-PAY-03** | Payment | Webhook signature / `x-callback-token` tidak valid | Header signature/token salah | `401 WEBHOOK_SIGNATURE_INVALID` | Unit / Int | `FR-C08`, `NFR-06` | `payment.service.test.ts`, `xendit-payment.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-PAY-04** | Payment | Webhook payload tidak lengkap | Field wajib hilang | `400 VALIDATION_ERROR` | Integration | `NFR-04` | `order-payment-routes.test.ts` | `[ADA]` |
| **TC-PAY-05** | Payment | Webhook nominal berbeda | `amount != Payment.amount` | `400 PAYMENT_AMOUNT_MISMATCH` | Unit / Int | `FR-C08` | `payment.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-PAY-06** | Payment | Webhook `VERIFIED` / `SUCCEEDED` pertama | `Payment.PENDING` | Atomik: `PAID`, `Transaction`, `EbookAccess`, `salesCount` | Unit / Int / E2E | `FR-C08`, `NFR-06` | `payment.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-PAY-07** | Payment | Webhook `VERIFIED` duplikat | `Payment` sudah `VERIFIED` | `200 OK` (`idempotentReplay: true`) | Unit / Int | `NFR-06` | `payment.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-PAY-08** | Payment | Webhook `FAILED` | `Payment.PENDING` | `Payment` & `Order -> FAILED`, tanpa `EbookAccess` | Unit / Int | `FR-C09` | `payment.service.test.ts`, `xendit-payment.test.ts` | `[ADA]` |
| **TC-PAY-09** | Payment | Webhook `EXPIRED` | `Payment.PENDING` | `Payment` & `Order -> EXPIRED`, tanpa `EbookAccess` | Integration | `FR-C09` | `payment.service.test.ts` (tes eksplisit belum ada) | `[RENCANA]` |
| **TC-PAY-10** | Payment | Webhook `PENDING` | `Payment.PENDING` | Status tetap `PENDING` | Integration | `FR-C09` | `payment.service.test.ts` (tes eksplisit belum ada) | `[RENCANA]` |
| **TC-PAY-11** | Payment | Error DB saat transaksi atomik | Simulasi gagal insert `EbookAccess` | Rollback penuh DB nyata (no partial commit) | Integration DB | `NFR-06` | Uji DB live nyata belum ada | `[RENCANA]` |

---

## 6. Kasus Uji Akses E-Book (`TC-ACC-*` — `[ADA]` Sebagian Besar)

| ID | Modul | Skenario Uji | Prekondisi | Hasil yang Diharapkan | Tipe Test | Requirement ID | File Test Aktual / Target | Status |
|---|---|---|---|---|---|---|---|---|
| **TC-ACC-01** | Access | Akses e-book belum dibeli | Tidak ada `EbookAccess` | `403 FORBIDDEN`, tanpa signed URL | Unit / Int | `FR-C11`, `NFR-02` | `ebook-access.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-ACC-02** | Access | Akses e-book sudah dibeli & `PAID` (serta bypass `ADMIN`) | `EbookAccess` aktif | `200 OK`, mengembalikan signed URL sementara (TTL 300s) | Unit / Int / E2E | `FR-C11`, `NFR-02` | `ebook-access.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-ACC-03** | Access | Akses e-book `isRevoked = true` | Akses dicabut admin | `403 FORBIDDEN` | Unit / Int | `FR-A11`, `NFR-02` | `ebook-access.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-ACC-04** | Access | Signed URL kedaluwarsa (>300s) | URL expired | Klien minta ulang signed URL baru | Mobile Widget / Live | `NFR-02` | `in_app_pdf_reader_test.dart` (uji expiry live `[RENCANA]`) | `[ADA]` sebagian / `[RENCANA]` |
| **TC-ACC-05** | Access | Bucket/file PDF tidak tersedia | Storage error | `500 STORAGE_ERROR` | Unit / Int | `NFR-02` | `ebook-access.service.test.ts` (tes eksplisit error storage `[RENCANA]`) | `[RENCANA]` |
| **TC-ACC-06** | Access | Admin cabut akses (`isRevoked: true`) | Token `ADMIN` | `200 OK`, permintaan akses berikutnya `403` | Integration | `FR-A11` | `admin-routes.test.ts` | `[ADA]` |
| **TC-ACC-07** | Access | Admin pulihkan akses (`isRevoked: false`) | Token `ADMIN` | `200 OK`, akses kembali aktif | Integration | `FR-A11` | `admin-routes.test.ts` (tes eksplisit pemulihan belum ada) | `[RENCANA]` |

*(Catatan celah `[RENCANA]`: kasus uji `BR-ACC-06` untuk akses baca e-book terarsip `isActive = false` bagi pembeli lama belum dapat lulus karena `ebook-access.service.ts:30` masih mengembalikan `404 NOT_FOUND`.)*

---

## 7. Kasus Uji Admin (`TC-ADM-*`) & Web/Mobile (`TC-WEB-*`, `TC-MOB-*`)

| ID | Modul | Skenario Uji | Prekondisi | Hasil yang Diharapkan | Tipe Test | Requirement ID | File Test Aktual / Target | Status |
|---|---|---|---|---|---|---|---|---|
| **TC-ADM-01** | Admin | Dashboard ringkasan | Token `ADMIN` | `200 OK` agregasi dari `PAID`/`Transaction` | Integration | `FR-A02` | `admin-routes.test.ts` | `[ADA]` |
| **TC-ADM-02** | Admin | CRUD kategori & penulis (`/admin/authors*`) | Token `ADMIN` | `201`/`200` | Integration | `FR-A03` | `admin-routes.test.ts` | `[ADA]` |
| **TC-ADM-03** | Admin | CRUD e-book, upload cover/PDF, & `upload-pdf-url` (7 Des) | Token `ADMIN` | `201`/`200`, PDF di bucket privat | Integration | `FR-A04` | `admin-routes.test.ts` (60 tests; +4 tes `upload-pdf-url` menunggu re-run) | `[ADA]` |
| **TC-ADM-04** | Admin | Daftar, detail, & ubah status pelanggan | Token `ADMIN` | `200 OK` | Integration | `FR-A05` | `admin-routes.test.ts` | `[ADA]` |
| **TC-ADM-05** | Admin | Daftar, detail, & kelola akses/simulasi pesanan | Token `ADMIN` | `200 OK` | Integration | `FR-A06` | `admin-routes.test.ts` | `[ADA]` |
| **TC-ADM-06** | Admin | Pantau pembayaran | Token `ADMIN` | `200 OK` | Integration | `FR-A07` | `admin-routes.test.ts` | `[ADA]` |
| **TC-ADM-07** | Admin | Audit transaksi | Token `ADMIN` | `200 OK` | Integration | `FR-A08` | `admin-routes.test.ts` | `[ADA]` |
| **TC-ADM-08** | Admin | Laporan penjualan | Token `ADMIN` | `200 OK` | Integration | `FR-A09` | `admin-routes.test.ts` | `[ADA]` |
| **TC-ADM-09** | Admin | Konfigurasi bobot SAW valid | Token `ADMIN`, `Σ = 1.0`, `w_j > 0` | `200 OK` | Integration | `FR-A10` | `admin-routes.test.ts` | `[ADA]` |
| **TC-ADM-10** | Admin | Konfigurasi bobot SAW invalid | `Σ != 1.0` / `<= 0` | `400 SAW_CONFIGURATION_INVALID` | Integration | `FR-A10` | `admin-routes.test.ts` | `[ADA]` |
| **TC-ADM-11** | Admin | Non-admin akses endpoint admin | Token `CUSTOMER` | `403 FORBIDDEN` | Integration | `FR-A01`, `NFR-01` | `admin-routes.test.ts` | `[ADA]` |
| **TC-REV-01** | Reviews | Daftar, buat/update, & hapus ulasan sendiri (`/ebooks/:id/reviews*`) | Publik / Login | `200`/`201`, rekap `ratingAvg` | Unit / Int | `FR-C12` | `review-service.test.ts`, `review-routes.test.ts` | `[ADA]` |
| **TC-WEB-05** | Web | Skrip service test `admin-web` (19+2) & E2E `pengunjung-web` (18+15); component test UI web | UI terimplementasi | Skrip & E2E lulus | Node Test / E2E / UI | `FR-A*`, `FR-C*` | `web/admin-web/scripts/test-*.mjs`, CDP E2E (`component test` `[RENCANA]`) | `[ADA]` sebagian / `[RENCANA]` |
| **TC-MOB-03** | Mobile | Widget & state test (`loading`/`empty`/`error`, 10 modul) | Layar bisnis Flutter | 26 file `*_test.dart` lulus (24 file / 136 lulus 5–6 Des + 2 file baru) | Widget / Unit | `FR-C*` | `mobile/ebook_store/test/*_test.dart` | `[ADA]` (re-run 26 file `[RENCANA]`) |
