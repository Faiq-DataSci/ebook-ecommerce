# Katalog Kasus Uji (`Test Cases`)

> **Status Dokumen:** `[ADA]` (Katalog kasus uji — sinkron dengan acuan operasional utama [`docs/09-testing/test-cases.md`](../09-testing/test-cases.md))
> **Status Eksekusi:** Mayoritas skenario bisnis & keamanan telah diimplementasikan pada **21 file / 191 kasus** backend Vitest, **2 skrip** `admin-web`, **18+15 E2E** `pengunjung-web`, dan **26 file** mobile Flutter (`[ADA]`). Sebanyak 10 skenario spesifik, perbaikan celah `BR-ACC-06`, component test UI web, dan re-run pasca-commit 6–13 Des tetap berstatus `[RENCANA]`.

---

## 1. Konvensi Penamaan Test ID

- `TC-FOUND-*`: Fondasi backend (`health`, `validate`, `response`, `errorHandler`, `ttlCache`, `seedData`) — `[ADA]`
- `TC-AUTH-*`: Autentikasi & otorisasi RBAC — `[ADA]` sebagian besar (`01,03,05,06,07,09` penuh; `02,04,08,10` parsial)
- `TC-CAT-*`: Katalog, kategori, penulis, & ulasan (`TC-REV-01`) — `[ADA]` (`06,08` `[RENCANA]`)
- `TC-ORD-*`: Pesanan, jalur gratis `Rp 0`, & pembatalan — `[ADA]` (`04,09` `[RENCANA]`)
- `TC-PAY-*`: Pembayaran Xendit QRIS (via `POST /orders`) & webhook — `[ADA]` Test Mode (`02,09,10,11` `[RENCANA]`)
- `TC-ACC-*`: Hak akses `EbookAccess` & *signed URL* — `[ADA]` (`05,07` & celah `BR-ACC-06` `[RENCANA]`)
- `TC-ADM-*`: Dashboard, manajemen, `upload-pdf-url`, & laporan Admin — `[ADA]`
- `TC-SAW-*`: Perhitungan SPK SAW & *edge case* — `[ADA]` (`TC-SAW-14` & `#11` `[RENCANA]`)
- `TC-WEB-*` & `TC-MOB-*`: Build/lint, service test `admin-web`, E2E `pengunjung-web`, & 26 file tes mobile — `[ADA]` (component test web & E2E fisik `[RENCANA]`)

---

## 2. Kasus Uji Fondasi yang Sudah Dieksekusi (`[ADA]`)

| ID | Modul | Skenario Uji | Prekondisi | Langkah | Hasil yang Diharapkan | Tipe Test | Requirement ID | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-FOUND-01** | Foundation | Health check endpoint `/api/v1/health` | Express app siap | `GET /api/v1/health` | `200 OK`, `{ success: true, data: { status: "ok" } }` | Integration (Supertest) | `NFR-08` | `[ADA]` (`health.test.ts`) |
| **TC-FOUND-02** | Auth Guard | Akses `/api/v1/admin/ping` tanpa token | Tidak ada header `Authorization` | `GET /api/v1/admin/ping` | `401 Unauthorized`, `error.code = "UNAUTHENTICATED"` | Integration (Supertest) | `NFR-01` | `[ADA]` (`health.test.ts`) |
| **TC-FOUND-03** | Middleware | `validate` middleware meneruskan payload valid | Schema Zod `title` | Panggil `validate({ body })` dengan `'  Belajar SAW  '` | `req.body` ter-trim dan `next()` dipanggil tanpa error | Unit Test (Vitest) | `NFR-04` | `[ADA]` (`validate.test.ts`) |
| **TC-FOUND-04** | Middleware | `validate` middleware meneruskan `ZodError` saat payload invalid | Schema Zod `price > 0` | Panggil `validate({ body })` dengan `{ price: -100 }` | `next(err)` dipanggil 1x dengan instance `ZodError` | Unit Test (Vitest) | `NFR-04` | `[ADA]` (`validate.test.ts`) |
| **TC-FOUND-05** | Helper | `sendSuccess` mengirim format respons sukses standar | Mock `res.status` & `res.json` | Panggil `sendSuccess(res, { ok: true }, 201)` | Status `201` dan JSON `{ success: true, data: { ok: true } }` | Unit Test (Vitest) | `NFR-08` | `[ADA]` (`validate.test.ts`) |

---

## 3. Kasus Uji Autentikasi & Otorisasi (`TC-AUTH-*`)

| ID | Modul | Skenario Uji | Prekondisi | Langkah | Hasil yang Diharapkan | Tipe Test | Requirement ID | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-AUTH-01** | Auth | Registrasi/sinkronisasi profil via Supabase Auth (`DATA SIMULASI`) | User baru Supabase Auth | `POST /api/v1/auth/sync` dengan Bearer JWT | `200`/`201`, data user tersimpan (`CUSTOMER`), tanpa `password_hash` | Unit / Int | `FR-C01` | `[ADA]` (`user.service.test.ts`, `user-auth-routes.test.ts`) |
| **TC-AUTH-02** | Auth | Registrasi/duplikasi email unik | Email sudah ada di DB / Supabase | Upsert/unique constraint `P2002` | `409 CONFLICT` / error Supabase Auth | Unit / Live | `FR-C01` | `[ADA]` sebagian (`error-middleware.test.ts`) / `[RENCANA]` |
| **TC-AUTH-03** | Auth | Login & verifikasi email via Supabase Auth | Akun aktif tersedia | Supabase Auth login + callback `GET /auth/verified` + `/auth/sync` | Token JWT valid & halaman verifikasi CSP nonce | E2E / Int | `FR-C01`, `FR-A01` | `[ADA]` (E2E live & `user-auth-routes.test.ts`) |
| **TC-AUTH-04** | Auth | Login dengan email tidak terdaftar | Email belum terdaftar | Login Supabase Auth | Pesan error generik (tanpa user enumeration) | Mobile / Live | `FR-C01`, `NFR-01` | `[ADA]` sebagian (`login_error_state_test.dart`) / `[RENCANA]` |
| **TC-AUTH-05** | RBAC | Pelanggan mengakses endpoint admin | Login sebagai `CUSTOMER` | `GET /api/v1/admin/*` | `403 FORBIDDEN` | Integration | `FR-A01`, `NFR-01` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-AUTH-06** | RBAC | Admin mengakses endpoint admin | Login sebagai `ADMIN` | `GET /api/v1/admin/*` | `200 OK` | Integration | `FR-A01`, `NFR-01` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-AUTH-07** | Auth | Endpoint terproteksi tanpa token | Tidak ada header `Authorization` | `GET /api/v1/orders/me` atau `/api/v1/users/me` | `401 UNAUTHENTICATED` | Integration | `NFR-01` | `[ADA]` (`health.test.ts`, `user-auth-routes.test.ts`) |
| **TC-AUTH-08** | Auth | Token JWT kedaluwarsa | Token JWT expired | Panggil endpoint terproteksi / session recovery | `401 UNAUTHENTICATED` + recovery klien | Mobile / Int | `NFR-01` | `[ADA]` sebagian (`session_expiry_recovery_test.dart`) / `[RENCANA]` |
| **TC-AUTH-09** | Auth | Akun nonaktif (`isActive = false`) mencoba akses | User dengan `isActive = false` | Panggil endpoint terproteksi dengan token user tsb | `403 FORBIDDEN` | Unit / Int | `NFR-01` | `[ADA]` (`user.service.test.ts`, `auth.middleware.ts`) |
| **TC-AUTH-10** | RBAC | Pelanggan mencoba mengubah `role` atau `isActive` melalui profil | Login sebagai `CUSTOMER` | `PATCH /api/v1/users/me` menyisipkan `role`/`isActive` | Ditolak/diabaikan Zod; `role` tetap `CUSTOMER` | Integration | `FR-C02`, `NFR-01` | `[ADA]` sebagian / `[RENCANA]` tes negatif eksplisit |

---

## 4. Kasus Uji Katalog & Kategori (`TC-CAT-*`)

| ID | Modul | Skenario Uji | Prekondisi | Langkah | Hasil yang Diharapkan | Tipe Test | Requirement ID | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-CAT-01** | Catalog | Pengunjung melihat daftar e-book aktif | Ada e-book aktif `DATA SIMULASI` | `GET /api/v1/ebooks` | `200 OK`, terpaginasi, `storagePath` tidak terekspos | Unit / Int | `FR-C03` | `[ADA]` (`catalog-routes.test.ts`) |
| **TC-CAT-02** | Catalog | Pengunjung melihat detail e-book | Ada e-book aktif | `GET /api/v1/ebooks/:id` | `200 OK`, `storagePath` tidak terekspos | Unit / Int | `FR-C05` | `[ADA]` (`catalog-routes.test.ts`) |
| **TC-CAT-03** | Catalog | Pengunjung mencari e-book berdasarkan kata kunci | Ada beberapa e-book | `GET /api/v1/ebooks?search=...` | `200 OK`, hasil sesuai kata kunci & terpaginasi | Unit / Mobile | `FR-C04` | `[ADA]` (`catalog.service.test.ts`, `catalog_filter_test.dart`) |
| **TC-CAT-04** | Catalog | Pengunjung memfilter berdasarkan kategori aktif | Ada kategori aktif | `GET /api/v1/ebooks?categoryId=...` | `200 OK`, hanya menampilkan e-book kategori tersebut | Unit / Int | `FR-C03` | `[ADA]` (`catalog-routes.test.ts`) |
| **TC-CAT-05** | Catalog | E-book tidak aktif (`isActive = false`) disembunyikan | Ada e-book `isActive = false` | `GET /api/v1/ebooks` & `GET /api/v1/ebooks/:id` | Tidak muncul di daftar; detail publik mengembalikan `404` | Unit / Int | `FR-C03`, `FR-A04` | `[ADA]` (`catalog.service.test.ts`, `catalog-routes.test.ts`) |
| **TC-CAT-06** | Category | Kategori tidak ditemukan | ID UUID tidak ada | Filter `categoryId` invalid/tidak ditemukan | `404 NOT_FOUND` / list kosong | Integration | `FR-C03` | `[RENCANA]` |
| **TC-CAT-07** | Category | Admin membuat kategori unik | Login sebagai `ADMIN` | `POST /api/v1/admin/categories` | `201 Created` | Integration | `FR-A03` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-CAT-08** | Category | Admin membuat kategori dengan nama/slug duplikat | Kategori sudah ada | `POST /api/v1/admin/categories` dengan nama/slug sama | `409 CONFLICT` | Integration | `FR-A03` | `[RENCANA]` |
| **TC-CAT-09** | Category | Admin menghapus kategori yang masih memiliki e-book | Kategori punya minimal 1 e-book | `DELETE /api/v1/admin/categories/:id` | Ditolak (`409 CONFLICT` karena `onDelete: Restrict`) | Integration | `FR-A03`, `NFR-02` | `[ADA]` (`admin-routes.test.ts`) |

---

## 5. Kasus Uji Pesanan & Checkout (`TC-ORD-*`)

| ID | Modul | Skenario Uji | Prekondisi | Langkah | Hasil yang Diharapkan | Tipe Test | Requirement ID | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-ORD-01** | Order | Pelanggan membuat pesanan e-book aktif (QRIS & gratis `Rp 0`) | Login `CUSTOMER`, e-book aktif ada | `POST /api/v1/orders` dengan `ebookIds` valid | `201 Created`, `totalAmount` (`Decimal(12,2)`) dari `Ebook.price` DB | Unit / Int | `FR-C07` | `[ADA]` (`order.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-ORD-02** | Order | Klien mengirim harga manipulasi saat checkout | Login `CUSTOMER` | `POST /api/v1/orders` menyisipkan `unitPrice: 1` | Harga klien diabaikan; `unitPrice` & `totalAmount` memakai harga DB | Unit / Int | `FR-C07`, `NFR-07` | `[ADA]` sebagian / `[RENCANA]` tes HTTP eksplisit |
| **TC-ORD-03** | Order | Memesan e-book yang sudah dimiliki (`EbookAccess` aktif) | `EbookAccess` aktif sudah ada | `POST /api/v1/orders` untuk `ebookId` yang sama | `409 CONFLICT` | Unit / Int | `FR-C07` | `[ADA]` (`order.service.test.ts`) |
| **TC-ORD-04** | Order | Duplikasi `ebookId` dalam satu pesanan | Login `CUSTOMER` | `POST /api/v1/orders` dengan `[id1, id1]` | Deduplikasi / tolak aman | Unit / Int | `FR-C07` | `[RENCANA]` |
| **TC-ORD-05** | Order | Daftar `ebookIds` kosong | Login `CUSTOMER` | `POST /api/v1/orders` dengan `{ ebookIds: [] }` | `400 VALIDATION_ERROR` | Integration | `FR-C07`, `NFR-04` | `[ADA]` (`order-payment-routes.test.ts`) |
| **TC-ORD-06** | Order | E-book tidak aktif atau tidak ditemukan | E-book `isActive = false` / UUID palsu | `POST /api/v1/orders` | `404 NOT_FOUND` | Unit | `FR-C07` | `[ADA]` (`order.service.test.ts`) |
| **TC-ORD-07** | Order | Pelanggan melihat & membatalkan pesanan sendiri | Pelanggan memiliki pesanan | `GET /api/v1/orders/me`, `GET /orders/:id`, `POST /orders/:id/cancel` | `200 OK`, hanya pesanan milik `req.user.id` | Unit / Int | `FR-C10` | `[ADA]` (`order.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-ORD-08** | Order (IDOR) | Pelanggan melihat detail pesanan milik orang lain | Pesanan milik User B | User A memanggil `GET /api/v1/orders/:orderBId` | `403 FORBIDDEN` | Unit / Int | `FR-C10`, `NFR-01` | `[ADA]` (`order.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-ORD-09** | Order | Pembayaran/aksi pada pesanan kedaluwarsa (`expiresAt` lewat) | Pesanan melewati `expiresAt` | Coba proses pesanan kedaluwarsa | `409 PAYMENT_EXPIRED` / `PAYMENT_NOT_PENDING` | Integration | `FR-C08`, `FR-C09` | `[RENCANA]` |

---

## 6. Kasus Uji Pembayaran & Webhook (`TC-PAY-*`)

| ID | Modul | Skenario Uji | Prekondisi | Langkah | Hasil yang Diharapkan | Tipe Test | Requirement ID | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-PAY-01** | Payment | Inisiasi pembayaran Xendit QRIS (tergabung di `POST /api/v1/orders`) | Order berbayar valid | `POST /api/v1/orders` | `201 Created`, `Payment = PENDING` + `qrPayload` | Unit / Int / E2E | `FR-C08` | `[ADA]` (`xendit-payment.test.ts`, `order-payment-routes.test.ts`) |
| **TC-PAY-02** | Payment | Pembayaran ulang pada order non-`PENDING` | Order berstatus `PAID` / `EXPIRED` | Coba pelunasan ulang | `409 PAYMENT_NOT_PENDING` | Integration | `FR-C08` | `[RENCANA]` |
| **TC-PAY-03** | Webhook | Webhook dengan signature / `x-callback-token` tidak valid | Payload webhook palsu | `POST /api/v1/payments/webhook` dengan token/signature salah | `401 WEBHOOK_SIGNATURE_INVALID` | Unit / Int | `FR-C08`, `NFR-01` | `[ADA]` (`payment.service.test.ts`, `xendit-payment.test.ts`) |
| **TC-PAY-04** | Webhook | Webhook dengan payload tidak lengkap | Signature valid, field wajib kosong | `POST /api/v1/payments/webhook` | `400 VALIDATION_ERROR` | Integration | `FR-C08`, `NFR-04` | `[ADA]` (`order-payment-routes.test.ts`) |
| **TC-PAY-05** | Webhook | Webhook dengan nominal berbeda dari `Payment.amount` | Signature valid, nominal tidak cocok | `POST /api/v1/payments/webhook` | `400 PAYMENT_AMOUNT_MISMATCH` | Unit / Int | `FR-C08`, `NFR-06` | `[ADA]` (`payment.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-PAY-06** | Webhook | Webhook `VERIFIED` / `SUCCEEDED` pertama kali | Payment & Order `PENDING` | `POST /api/v1/payments/webhook` status sukses | `200 OK`; `Payment -> VERIFIED`, `Order -> PAID`, `Transaction`, `EbookAccess`, & `salesCount` atomik | Unit / Int / E2E | `FR-C08`, `NFR-06` | `[ADA]` (`payment.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-PAY-07** | Webhook | Webhook `VERIFIED` dikirim dua kali (duplikat) | Payment sudah `VERIFIED` | Kirim ulang webhook identik | `200 OK` (`idempotentReplay: true`), tanpa duplikasi `Transaction` / `EbookAccess` | Unit / Int | `FR-C08`, `NFR-06` | `[ADA]` (`payment.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-PAY-08** | Webhook | Webhook berstatus `FAILED` | Payment `PENDING` | `POST /api/v1/payments/webhook` status `FAILED` | `Payment` & `Order -> FAILED`, tanpa `EbookAccess` | Unit / Int | `FR-C08`, `FR-C09` | `[ADA]` (`payment.service.test.ts`, `xendit-payment.test.ts`) |
| **TC-PAY-09** | Webhook | Webhook berstatus `EXPIRED` | Payment `PENDING` | `POST /api/v1/payments/webhook` status `EXPIRED` | `Payment` & `Order -> EXPIRED`, tanpa `EbookAccess` | Integration | `FR-C08`, `FR-C09` | `[RENCANA]` |
| **TC-PAY-10** | Webhook | Webhook berstatus `PENDING` | Payment `PENDING` | `POST /api/v1/payments/webhook` status `PENDING` | Status tetap `PENDING`, tidak ada mutasi `EbookAccess` | Integration | `FR-C08`, `FR-C09` | `[RENCANA]` |
| **TC-PAY-11** | Webhook | Simulasi error DB saat transaksi atomik pada DB nyata | Gagal insert di DB live/test | Jalankan transaksi webhook `VERIFIED` | Seluruh `prisma.$transaction` di-rollback (*no partial commit*) | Integration DB | `NFR-06` | `[RENCANA]` |

---

## 7. Kasus Uji Akses E-Book & Signed URL (`TC-ACC-*`)

| ID | Modul | Skenario Uji | Prekondisi | Langkah | Hasil yang Diharapkan | Tipe Test | Requirement ID | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-ACC-01** | Ebook Access | Meminta akses e-book yang belum dibeli | Tidak ada `EbookAccess` | `GET /api/v1/ebooks/:id/access-url` | `403 FORBIDDEN`, tanpa *signed URL* | Unit / Int | `FR-C11`, `NFR-02` | `[ADA]` (`ebook-access.service.test.ts`) |
| **TC-ACC-02** | Ebook Access | Meminta akses e-book yang sudah dibeli (`PAID`) / bypass `ADMIN` | `EbookAccess` ada & `isRevoked = false` | `GET /api/v1/ebooks/:id/access-url` | `200 OK`, mengembalikan *signed URL* sementara (TTL 300s) | Unit / Int / E2E | `FR-C11`, `NFR-02` | `[ADA]` (`ebook-access.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-ACC-03** | Ebook Access | Meminta akses e-book dengan `isRevoked = true` | `EbookAccess.isRevoked = true` | `GET /api/v1/ebooks/:id/access-url` | `403 FORBIDDEN` | Unit / Int | `FR-C11`, `FR-A11` | `[ADA]` (`ebook-access.service.test.ts`) |
| **TC-ACC-04** | Ebook Access | *Signed URL* kedaluwarsa saat membaca | TTL 300s terlewati | Klien memanggil ulang `GET /api/v1/ebooks/:id/access-url` | `200 OK`, backend menerbitkan *signed URL* baru | Mobile / Live | `FR-C11`, `NFR-02` | `[ADA]` sebagian (`in_app_pdf_reader_test.dart`) / `[RENCANA]` live |
| **TC-ACC-05** | Ebook Access | Bucket/file PDF tidak tersedia di Storage | Storage error / file hilang | `GET /api/v1/ebooks/:id/access-url` | `500 STORAGE_ERROR` | Unit / Int | `NFR-02` | `[RENCANA]` |
| **TC-ACC-06** | Admin Access | Admin mencabut akses (`isRevoked = true`) | Login `ADMIN`, `EbookAccess` aktif | `PATCH /api/v1/admin/accesses/:id` (`isRevoked: true`) | `200 OK`, permintaan PDF oleh pelanggan selanjutnya diblokir `403` | Integration | `FR-A11` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-ACC-07** | Admin Access | Admin memulihkan akses (`isRevoked = false`) | `EbookAccess.isRevoked = true` | `PATCH /api/v1/admin/accesses/:id` (`isRevoked: false`) | `200 OK`, pelanggan dapat meminta *signed URL* kembali | Integration | `FR-A11` | `[RENCANA]` |

*(Catatan celah `[RENCANA]`: perbaikan `BR-ACC-06` untuk e-book terarsip `isActive = false` di `ebook-access.service.ts:30` masih terbuka.)*

---

## 8. Kasus Uji Admin (`TC-ADM-*`)

| ID | Modul | Skenario Uji | Prekondisi | Langkah | Hasil yang Diharapkan | Tipe Test | Requirement ID | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-ADM-01** | Admin | Admin melihat ringkasan dashboard | Login `ADMIN` | `GET /api/v1/admin/dashboard` | `200 OK`, ringkasan dari query DB | Integration | `FR-A02` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-ADM-02** | Admin | Admin CRUD kategori & penulis (`/admin/authors*`) | Login `ADMIN` | `POST/PATCH/DELETE /api/v1/admin/{categories,authors}` | `201` / `200` | Integration | `FR-A03` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-ADM-03** | Admin | Admin CRUD e-book, upload cover/PDF, & `upload-pdf-url` (7 Des) | Login `ADMIN` | `POST/PATCH /api/v1/admin/ebooks*` & `upload-pdf-url` | `201` / `200`, PDF di bucket privat | Integration | `FR-A04` | `[ADA]` (`admin-routes.test.ts` 60 tests; re-run +4 `[RENCANA]`) |
| **TC-ADM-04** | Admin | Admin melihat & ubah status pelanggan | Login `ADMIN` | `GET /api/v1/admin/customers`, `PATCH .../status` | `200 OK`, tanpa data rahasia | Integration | `FR-A05` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-ADM-05** | Admin | Admin melihat daftar/detail, akses, & simulasi pesanan | Login `ADMIN` | `GET /api/v1/admin/orders*`, `PATCH .../access`, `simulate-payment` | `200 OK` | Integration | `FR-A06` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-ADM-06** | Admin | Admin memantau pembayaran & transaksi | Login `ADMIN` | `GET /api/v1/admin/payments` & `/transactions` | `200 OK` | Integration | `FR-A07`, `FR-A08` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-ADM-07** | Admin | Admin menghasilkan laporan penjualan | Login `ADMIN`, ada transaksi `PAID` | `GET /api/v1/admin/reports/sales` | `200 OK`, total penjualan akurat | Integration | `FR-A09` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-ADM-08** | Admin SAW | Admin mengkonfigurasi bobot SAW valid (`Σ = 1.0`, `w_j > 0`) | Login `ADMIN` | `PUT /api/v1/admin/saw/weights` | `200 OK` | Integration | `FR-A10`, `FR-S02` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-ADM-09** | Admin SAW | Admin mengkonfigurasi bobot SAW tidak valid (`Σ != 1.0` / `<= 0`) | Login `ADMIN` | `PUT /api/v1/admin/saw/weights` | `400 SAW_CONFIGURATION_INVALID` | Integration | `FR-A10`, `FR-S02` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-ADM-10** | Admin RBAC | Non-Admin mencoba akses endpoint admin | Login `CUSTOMER` | Panggil endpoint `/api/v1/admin/*` | `403 FORBIDDEN` | Integration | `FR-A01`, `NFR-01` | `[ADA]` (`admin-routes.test.ts`) |

---

## 9. Kasus Uji SPK SAW (`TC-SAW-01` – `TC-SAW-16` — `[ADA]` 11 Penuh / 4 Parsial / 1 `[RENCANA]`)

Seluruh 16 kasus uji SPK SAW mengacu penuh pada [`docs/03-saw/saw-test-specification.md`](../03-saw/saw-test-specification.md) dan [`docs/09-testing/test-saw.md`](../09-testing/test-saw.md) (ringkasan pada [`saw-testing.md`](./saw-testing.md)):
- 28 tes Vitest SAW (`saw.service.test.ts`: 14, `saw-routes.test.ts`: 6, `admin-routes.test.ts`: 8) + pembuktian Excel/Jupyter 11 Des (11/11 PASS) sudah **`[ADA]`**.
- Tes eksplisit `TC-SAW-14` (`?weights=` query) dan `EC-20` (snapshot #11) tetap `[RENCANA]`.

---

## 10. Kasus Uji Web & Mobile (`TC-WEB-*`, `TC-MOB-*`)

| ID | Modul | Skenario Uji | Prekondisi | Langkah | Hasil yang Diharapkan | Tipe Test | Requirement ID | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-WEB-01** | Admin Web | Lint, `npm test` (19+2), & Build `web/admin-web` | Dependencies terpasang | `npm --prefix web/admin-web run lint && test && build` | Keluar kode `0` tanpa error | Static / Node Test / Build | `NFR-08` | `[ADA]` (re-run +2 `[RENCANA]`) |
| **TC-WEB-02** | Pengunjung Web | Typecheck, Lint, Build, & E2E (18+15) `web/pengunjung-web` | Dependencies terpasang | `typecheck`, `lint`, `build`, & CDP E2E | Keluar kode `0` & 18+15 PASS (2–6 Des) | Static / Build / E2E | `NFR-08` | `[ADA]` (re-run 7–13 Des `[RENCANA]`) |
| **TC-WEB-03** | Web UI | Component test UI (Vitest/Testing Library) & E2E live `admin-web` | Framework tes UI ditetapkan | Jalankan suite component test & E2E live `admin-web` | Seluruh komponen krusial lulus | Component / E2E | `FR-A01`–`A11` | `[RENCANA]` |
| **TC-MOB-01** | Mobile | Analisis statis `mobile/ebook_store` | Flutter SDK terpasang | `flutter analyze` | `No issues found!` | Static Check | `NFR-08` | `[ADA]` |
| **TC-MOB-02** | Mobile | Widget & unit test suite bisnis (26 file `*_test.dart`) | Flutter SDK terpasang | `flutter test` | 24 file / 136/136 lulus (5–6 Des) + 2 file `a71bdbc` | Widget / Unit | `FR-C01`–`C12`, `NFR-08` | `[ADA]` (re-run 26 file `[RENCANA]`) |
| **TC-MOB-03** | Mobile | Uji E2E live pada perangkat Android fisik | APK terpasang di perangkat fisik | Uji end-to-end transaksi QRIS & `pdfrx` | Seluruh alur live perangkat fisik lulus | E2E Perangkat | `FR-C01`–`C12` | `[RENCANA]` |
