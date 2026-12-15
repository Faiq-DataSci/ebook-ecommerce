# Pengujian Keamanan (`Security Testing`)

> **Status Dokumen:** `[ADA]` (Dokumentasi skenario keamanan — sinkron dengan acuan operasional [`docs/09-testing/test-security.md`](../09-testing/test-security.md))
> **Status Kontrol Aktual:** `[ADA]` (seluruh kontrol keamanan aplikasi aktif di `app.ts` + `scripts/security-check.mjs` + 20/26 `TC-SEC-*` teruji otomatis); tes eksplisit `429` & SQLi, re-run 6–13 Des, dan pentest live tetap `[RENCANA]`.
> **Referensi:** [`security-overview.md`](../07-security/security-overview.md), [`security-guidelines.md`](../07-security/security-guidelines.md), [`error-catalog.md`](../02-api/error-catalog.md), [`docs/09-testing/test-security.md`](../09-testing/test-security.md)

---

## 1. Matriks Skenario Pengujian Keamanan

| ID | Skenario Keamanan | Ancaman | Hasil yang Diharapkan | Kontrol | Requirement | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | Endpoint terproteksi tanpa token | Akses ilegal tanpa autentikasi | `401 UNAUTHENTICATED` | `authenticate` middleware (`health.test.ts`, `user-auth-routes.test.ts`, `admin-routes.test.ts`) | `NFR-01` | `[ADA]` |
| **SEC-02** | Pelanggan (`CUSTOMER`) akses endpoint admin | Eskalasi hak akses vertikal | `403 FORBIDDEN` | `authorize('ADMIN')` (`admin-routes.test.ts`) | `NFR-01`, `FR-A01` | `[ADA]` |
| **SEC-03** | Token kedaluwarsa atau akun `isActive = false` | Penggunaan sesi tidak sah | `401` (expired) / `403` (nonaktif) | Kill-switch `User.isActive` (`user.service.test.ts`), recovery mobile (`session_expiry_recovery_test.dart`) | `NFR-01` | `[ADA]` (tes expired backend `[RENCANA]`) |
| **SEC-04** | Manipulasi `role` / `isActive` dari payload klien | *Privilege escalation* | Ditolak/diabaikan oleh Zod & controller | Whitelist field & `user.schema.ts` | `NFR-01`, `NFR-04` | `[ADA]` sebagian / `[RENCANA]` tes negatif eksplisit |
| **SEC-05** | Pelanggan mengakses pesanan/akses PDF milik user lain | **IDOR** (*Insecure Direct Object Reference*) | `403 FORBIDDEN` | Validasi kepemilikan berbasis `req.user.id` (`order.service.test.ts`, `ebook-access.service.test.ts`) | `NFR-01`, `FR-C10` | `[ADA]` |
| **SEC-06** | Minta akses PDF tanpa pembelian atau saat `isRevoked = true` | Pembajakan konten berbayar | `403 FORBIDDEN` | Cek `EbookAccess` & `!isRevoked` (`ebook-access.service.test.ts`, `order-payment-routes.test.ts`) | `NFR-02`, `FR-C11` | `[ADA]` (celah `BR-ACC-06` `[RENCANA]`) |
| **SEC-07** | Verifikasi TTL *signed URL* & penyembunyian `storagePath` | Kebocoran URL PDF permanen | *Signed URL* TTL 300s; `storagePath` tidak ada di API katalog | Bucket privat + `createPrivatePdfSignedUrl` (`catalog-routes.test.ts`, `verify-cloud-live.ts`) | `NFR-02`, `FR-C03` | `[ADA]` |
| **SEC-08** | Webhook dengan signature / `x-callback-token` tidak valid | *Webhook spoofing* / pelunasan palsu | `401 WEBHOOK_SIGNATURE_INVALID` | Verifikasi token/HMAC-SHA512 `timingSafeEqual` (`payment.service.test.ts`, `xendit-payment.test.ts`) | `FR-C08`, `NFR-06` | `[ADA]` Test Mode / `[RENCANA]` Live |
| **SEC-09** | Webhook duplikat & nominal berbeda | Transaksi ganda / manipulasi nominal | `200 OK` (`idempotentReplay: true`); `400 PAYMENT_AMOUNT_MISMATCH` | `prisma.$transaction` + `@unique` DB + cek nominal (`payment.service.test.ts`) | `NFR-06` | `[ADA]` |
| **SEC-10** | Manipulasi harga pada request checkout | Pembayaran di bawah harga asli | Harga klien diabaikan; backend memakai `Ebook.price` | Kalkulasi total murni di backend (`order.service.test.ts`) | `FR-C07`, `NFR-07` | `[ADA]` sebagian / `[RENCANA]` tes HTTP eksplisit |
| **SEC-11** | Audit secret (`.env`, `VITE_*`, Flutter) & kebocoran pesan error | Kebocoran kredensial & informasi internal | 0 kebocoran (`security-check.mjs` 1028 file); error tidak bocorkan SQL/stack trace | `.gitignore`, `.githooks/pre-commit`, `security-check.mjs`, `error.middleware.ts` | `NFR-03` | `[ADA]` lokal / `[RENCANA]` di CI |
| **SEC-12** | Rate limiting pada endpoint sensitif (`/admin`, `/auth`, `/payments`) | *Brute-force* / *abuse* | `429 RATE_LIMITED` | `apiRateLimiter` & `sensitiveEndpointLimiter` terpasang di `app.ts:101-109` | `NFR-04` | `[ADA]` terpasang / `[RENCANA]` tes eksplisit 429 |
| **SEC-13** | Validasi input tidak valid, prototype pollution, SQLi, & XSS | Injeksi payload berbahaya | `400 VALIDATION_ERROR` oleh Zod; `sanitizeRequestBody`; Prisma ORM; `helmet()` | `validate.middleware.ts`, `security-hardening.test.ts`, Prisma, Helmet | `NFR-04` | `[ADA]` (tes eksplisit SQLi `TC-SEC-25` `[RENCANA]`) |
