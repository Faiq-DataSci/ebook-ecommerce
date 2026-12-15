# Rencana Pengujian Integrasi (`Integration Test Plan`)

**Status:** `[ADA]` (8 file integration test Supertest di `backend/tests/`, skrip integrasi cloud live `verify-cloud-live.ts` PASS 4/4 & `smoke-e2e-crud.ts`, serta 15/15 E2E live `pengunjung-web` 2 Des 2026) | `[RENCANA]` (re-run `test:cloud` & apply live 2 migrasi 3 Des, uji rollback/constraint DB nyata `TC-INT-04/05/06`, uji expired signed URL live `TC-INT-14`, serta E2E live `admin-web` & perangkat Android)  
**Referensi Utama:** [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma), [`docs/02-api/webhook-contract.md`](../02-api/webhook-contract.md), [`supabase-storage.ts`](../../backend/src/integrations/storage/supabase-storage.ts).

---

## 1. Lingkup Pengujian Integrasi

1. **Backend <-> PostgreSQL Supabase:** Query Prisma 7 + `PrismaPg`, constraint `@unique`, `onDelete: Restrict`, dan `prisma.$transaction`.
2. **Backend <-> Supabase Auth:** Verifikasi JWT (`getUser`) dan sinkronisasi tabel `users`.
3. **Backend <-> Supabase Storage:** Upload PDF ke bucket privat `ebooks-private` dan penerbitan signed URL sementara.
4. **Backend <-> Payment Gateway:** Inisiasi pembayaran sandbox dan callback webhook ber-signature.
5. **Klien (Mobile/Web) <-> Backend:** Bearer JWT, respons terpaginasi, dan *in-app reader* via signed URL.

---

## 2. Matriks Test Case Integrasi (`TC-INT-01` – `TC-INT-23`)

| ID | Integrasi | Skenario | Hasil yang Diharapkan | Bukti / Prasyarat | Status |
|---|---|---|---|---|---|
| **TC-INT-01** | Database (Prisma) | Koneksi DB live (`verify-cloud-live.ts` — *catatan: belum ada helper `checkDatabaseConnection()` di `prisma.ts`*) | Query DB Supabase berhasil | `npm --prefix backend run test:cloud` (PASS 27 Nov) | `[ADA]` (re-run `[RENCANA]`) |
| **TC-INT-02** | Database (Prisma) | Query `Ebook` aktif berpaginasi | List sesuai filter & indeks | `catalog-routes.test.ts`, E2E live 2 Des | `[ADA]` |
| **TC-INT-03** | Database (Prisma) | Transaksi atomik `prisma.$transaction` | `Payment`, `Order`, `Transaction`, `EbookAccess` commit bersama | `payment.service.test.ts`, E2E live 2 Des | `[ADA]` |
| **TC-INT-04** | Database (Prisma) | Rollback transaksi saat gagal pada DB nyata | Seluruh perubahan batal | Uji DB test khusus | `[RENCANA]` |
| **TC-INT-05** | Database (Prisma) | Constraint `@@unique([orderId, ebookId])` pada DB nyata | Tolak duplikasi item order | Skema `[ADA]`; uji DB eksplisit belum ada | `[RENCANA]` |
| **TC-INT-06** | Database (Prisma) | Constraint `@@unique([userId, ebookId])` pada DB nyata | Tolak duplikasi `EbookAccess` | Skema `[ADA]`; uji DB eksplisit belum ada | `[RENCANA]` |
| **TC-INT-07** | Database (Prisma) | `onDelete: Restrict` kategori ber-e-book | Tolak hapus (`409`) | `admin-routes.test.ts`, `smoke-e2e-crud.ts` | `[ADA]` |
| **TC-INT-08** | Supabase Auth | Verifikasi JWT valid via `getUser()` | `req.user` terisi | `verify-cloud-live.ts`, E2E live 2 Des | `[ADA]` |
| **TC-INT-09** | Supabase Auth | Verifikasi JWT kedaluwarsa | `401 UNAUTHENTICATED` | `session_expiry_recovery_test.dart` (tes backend live `[RENCANA]`) | `[ADA]` sebagian / `[RENCANA]` |
| **TC-INT-10** | Supabase Auth | Verifikasi JWT tidak valid | `401 UNAUTHENTICATED` | `user-auth-routes.test.ts`, `health.test.ts` | `[ADA]` |
| **TC-INT-11** | Supabase Auth | Sinkronisasi `User` (`POST /auth/sync`) | Record `users` terbuat/terupdate | `user-auth-routes.test.ts`, E2E live 2 Des | `[ADA]` |
| **TC-INT-12** | Supabase Storage | Upload PDF ke bucket privat oleh admin (`upload-pdf` & `upload-pdf-url`) | File tersimpan di `ebooks-private` | `admin-routes.test.ts` (+4 tes `upload-pdf-url`), `verify-cloud-live.ts` | `[ADA]` (re-run `[RENCANA]`) |
| **TC-INT-13** | Supabase Storage | Generate signed URL dari `storagePath` | URL bertanda tangan valid (`HTTP 200 application/pdf`) | `verify-cloud-live.ts`, E2E live 2 Des | `[ADA]` |
| **TC-INT-14** | Supabase Storage | Signed URL expired setelah TTL di Storage nyata | Akses ditolak Storage | Uji expiry TTL real belum dijalankan | `[RENCANA]` |
| **TC-INT-15** | Supabase Storage | Akses bucket privat tanpa service role | Ditolak (`HTTP 400` public blocked) | `verify-cloud-live.ts`, E2E live 2 Des | `[ADA]` |
| **TC-INT-16** | Payment Gateway | Buat transaksi pembayaran Xendit Dynamic QRIS Test Mode | `Payment (PENDING)` + `externalRef` + `qrPayload` | `verify-cloud-live.ts`, `xendit-payment.test.ts`, E2E live 2 Des | `[ADA]` |
| **TC-INT-17** | Payment Gateway | Webhook `VERIFIED` / `SUCCEEDED` | Atomik update `PAID` + `Transaction` + `EbookAccess` | `order-payment-routes.test.ts`, E2E live 2 Des | `[ADA]` |
| **TC-INT-18** | Payment Gateway | Webhook `FAILED` | Status `FAILED`, tanpa akses | `payment.service.test.ts`, `xendit-payment.test.ts` | `[ADA]` |
| **TC-INT-19** | Payment Gateway | Webhook duplikat | `200 OK` (`idempotentReplay: true`) | `payment.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **TC-INT-20** | Payment Gateway | Webhook signature / `x-callback-token` salah | `401 WEBHOOK_SIGNATURE_INVALID` | `payment.service.test.ts`, `xendit-payment.test.ts` | `[ADA]` |
| **TC-INT-21** | Klien <-> Backend | Mobile/Web kirim Bearer JWT | Backend verifikasi sukses | E2E live `pengunjung-web`, `e2e_remote_flow_test.dart` | `[ADA]` |
| **TC-INT-22** | Klien <-> Backend | Mobile/Web terima data terpaginasi | Render daftar katalog | E2E live `pengunjung-web`, `catalog_screen_test.dart` | `[ADA]` |
| **TC-INT-23** | Klien <-> Backend | Mobile/Web buka PDF via signed URL | Render PDF *in-app* (`pdfjs-dist` & `pdfrx`) | E2E live `pengunjung-web`, `in_app_pdf_reader_test.dart` | `[ADA]` (perangkat Android fisik `[RENCANA]`) |

---

## 3. Prasyarat Lingkungan Integrasi & Strategi Mock vs Real (`[ADA]` Sebagian / `[RENCANA]` CI & Live Prod)

- **Sudah `[ADA]`:** Skrip `backend/scripts/verify-cloud-live.ts` (`npm run test:cloud`) & `smoke-e2e-crud.ts`, 8 file integration test Supertest (mock service/repo), serta 15/15 E2E live `pengunjung-web` (2 Des).
- **Masih `[RENCANA]`:** Database Supabase test terisolasi khusus CI (`.env.test`), re-run `test:cloud` + apply 2 migrasi 3 Des, uji E2E live `admin-web` & perangkat Android fisik, serta uji Xendit Production Mode live.
