# Suite Pengujian Keamanan (`Security Test Suite`)

**Status:** `[ADA]` (20 dari 26 skenario `TC-SEC-*` teruji penuh di Vitest, `scripts/security-check.mjs`, & `verify-cloud-live.ts`; 5 skenario parsial) | `[RENCANA]` (tes eksplisit `TC-SEC-23` 429 & `TC-SEC-25` SQLi, re-run pasca-commit 6–13 Des, & uji penetrasi runtime live)
**Referensi Utama:** [`docs/07-security/`](../07-security/security-overview.md), [`docs/02-api/error-catalog.md`](../02-api/error-catalog.md), [`scripts/security-check.mjs`](../../scripts/security-check.mjs), [`backend/tests/unit/security-hardening.test.ts`](../../backend/tests/unit/security-hardening.test.ts).

---

## 1. Matriks Test Case Keamanan (`TC-SEC-01` – `TC-SEC-26`)

| ID | Skenario Keamanan | Ancaman | Hasil yang Diharapkan | Kontrol | Requirement | Status |
|---|---|---|---|---|---|---|
| **TC-SEC-01** | Endpoint terproteksi tanpa token (`/api/v1/admin/ping`) | Akses tanpa autentikasi | `401 UNAUTHENTICATED` | `authenticate` (`auth.middleware.ts`) | `NFR-01` | `[ADA]` (PASS) |
| **TC-SEC-02** | Pelanggan (`CUSTOMER`) akses `/api/v1/admin/*` | Escalation of Privilege | `403 FORBIDDEN` | `authorize('ADMIN')` | `NFR-01`, `FR-A01` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-SEC-03** | Admin (`ADMIN`) akses `/api/v1/admin/*` | Otorisasi sah | `200 OK` | `authorize('ADMIN')` | `NFR-01`, `FR-A01` | `[ADA]` (`admin-routes.test.ts`) |
| **TC-SEC-04** | Token JWT kedaluwarsa | Replay token lama | `401 UNAUTHENTICATED` | `supabase.auth.getUser()` | `NFR-01` | `[ADA]` sebagian (mobile recovery; tes eksplisit backend `[RENCANA]`) |
| **TC-SEC-05** | Akun nonaktif (`isActive = false`) | Akses akun diblokir | `403 FORBIDDEN` | Cek `User.isActive` | `NFR-01` | `[ADA]` (`user.service.test.ts`, `auth.middleware.ts`) |
| **TC-SEC-06** | Klien mengirim `role: "ADMIN"` saat sync/update | Manipulasi role | Ditolak/diabaikan skema Zod | Skema `user.schema.ts` | `FR-C02`, `NFR-01` | `[ADA]` sebagian (tes negatif eksplisit `[RENCANA]`) |
| **TC-SEC-07** | Pelanggan melihat pesanan milik user lain | IDOR Order | `403 FORBIDDEN` | Filter `req.user.id` | `NFR-01` | `[ADA]` (`order.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-SEC-08** | Pelanggan meminta akses e-book milik user lain | IDOR EbookAccess | `403 FORBIDDEN` | Filter `req.user.id` | `NFR-02` | `[ADA]` (`ebook-access.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-SEC-09** | Parameter `userId` dikirim lewat body/query | IDOR Spoofing | Backend memakai `req.user.id` dari JWT | Auth middleware | `NFR-01` | `[ADA]` (`user-auth-routes.test.ts`, `order.service.test.ts`) |
| **TC-SEC-10** | Akses PDF tanpa pembelian | Pembajakan konten | `403 FORBIDDEN` | Cek `EbookAccess` | `NFR-02` | `[ADA]` (`ebook-access.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-SEC-11** | Akses PDF dengan `isRevoked = true` | Akses dicabut | `403 FORBIDDEN` | Cek `!isRevoked` | `NFR-02`, `FR-A11` | `[ADA]` (`ebook-access.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-SEC-12** | Signed URL memiliki TTL pendek (<= 300s) | Penyebaran URL | `expiresInSeconds <= 300` | `createPrivatePdfSignedUrl` | `NFR-02` | `[ADA]` (`ebook-access.service.test.ts`, `verify-cloud-live.ts`) |
| **TC-SEC-13** | `storagePath` tidak muncul di respons API publik | Kebocoran path bucket | Field `storagePath` tidak ada di JSON | `publicEbookSelect` | `NFR-02` | `[ADA]` (`catalog.service.test.ts`, `catalog-routes.test.ts`) |
| **TC-SEC-14** | Bucket Supabase Storage tetap privat | Akses publik langsung | Akses langsung tanpa signed URL ditolak (`HTTP 400`) | Private bucket `ebooks-private` | `NFR-02` | `[ADA]` (`verify-cloud-live.ts`, E2E live 2 Des) |
| **TC-SEC-15** | Webhook signature / `x-callback-token` tidak valid | Webhook palsu | `401 WEBHOOK_SIGNATURE_INVALID` | Verifikasi token/HMAC-SHA512 `timingSafeEqual` | `NFR-06` | `[ADA]` (`payment.service.test.ts`, `xendit-payment.test.ts`) |
| **TC-SEC-16** | Webhook dikirim dua kali (duplikat) | Transaksi ganda | `200 OK` (`idempotentReplay: true`) | Cek status final | `NFR-06` | `[ADA]` (`payment.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-SEC-17** | Nominal webhook != `Payment.amount` | Manipulasi nominal | `400 PAYMENT_AMOUNT_MISMATCH` | Cek nominal DB | `FR-C08` | `[ADA]` (`payment.service.test.ts`, `order-payment-routes.test.ts`) |
| **TC-SEC-18** | Harga checkout dikirim klien | Manipulasi harga | `totalAmount` tetap dihitung dari DB | Harga DB (`order.service.ts`) | `FR-C07`, `NFR-07` | `[ADA]` sebagian (unit logic `[ADA]`; tes injeksi HTTP `[RENCANA]`) |
| **TC-SEC-19** | Tidak ada file `.env` ter-commit di Git | Kebocoran secret repo | `scripts/security-check.mjs` -> 0 kebocoran (1028 file) | `.gitignore`, `.githooks/pre-commit`, `security-check.mjs` | `NFR-03` | `[ADA]` |
| **TC-SEC-20** | Tidak ada secret di `VITE_*` | Kebocoran bundle web | 0 pola `VITE_.*(SERVICE_ROLE\|SECRET_KEY\|DATABASE_URL)` | `scripts/security-check.mjs` | `NFR-03` | `[ADA]` |
| **TC-SEC-21** | Tidak ada secret di kode Flutter | Reverse engineering APK | 0 pola secret di `mobile/ebook_store/lib/` | `scripts/security-check.mjs` | `NFR-03` | `[ADA]` |
| **TC-SEC-22** | Pesan error aman (no stack trace/SQL/`storagePath`) | Information Disclosure | Respons error generik terstruktur (`P2002`, `P2025`, `500`) | `errorHandler` | `NFR-04` | `[ADA]` (`error-middleware.test.ts`) |
| **TC-SEC-23** | Rate limiter aktif pada endpoint sensitif | Brute-force / flood | `429 RATE_LIMITED` | `apiRateLimiter` & `sensitiveEndpointLimiter` (`app.ts`) | `NFR-04` | `[ADA]` terpasang di `app.ts` / `[RENCANA]` tes eksplisit 429 |
| **TC-SEC-24** | Payload tidak valid ditolak Zod | Input korup / malformed | `400 VALIDATION_ERROR` (`ZodError`) | `validate.middleware.ts` | `NFR-04` | `[ADA]` (`validate.test.ts`) |
| **TC-SEC-25** | Upaya SQL injection pada query/search | SQL Injection | Query terparameter Prisma aman | Prisma ORM | `NFR-04` | `[RENCANA]` (ORM aktif, tes eksplisit SQLi belum ditulis) |
| **TC-SEC-26** | Upaya XSS & prototype pollution pada input | Cross-Site Scripting / Pollution | Header `helmet()` (`frameguard: deny`, `nosniff`, `no-referrer`), CSP nonce `/auth/verified`, & `sanitizeRequestBody` | `helmet()` + `sanitizeRequestBody` + Zod | `NFR-04` | `[ADA]` sebagian (`security-hardening.test.ts`; tes XSS payload penuh `[RENCANA]`) |

---

## 2. Status Kontrol Keamanan Aktual

- **`[ADA]`:** Seluruh kontrol keamanan aplikasi pada `backend/src/app.ts` (`helmet` + HSTS prod, CORS + auto Vercel origins, `apiRateLimiter` & `sensitiveEndpointLimiter`, `sanitizeRequestBody`, `noStoreCacheHeaders`, CSP nonce `/auth/verified`, `validate.middleware.ts`, `authenticate` + kill-switch `isActive` + `authorize`, `errorHandler`, `AuditLog`, bucket privat + Signed URL 300s, Xendit webhook signature/idempotensi Test Mode), `.gitignore`, `.githooks/pre-commit`, `scripts/security-check.mjs` (1028 file, 0 kebocoran), & 20 skenario `TC-SEC-*` teruji otomatis.
- **`[RENCANA]`:** Tes eksplisit HTTP `429` (`TC-SEC-23`) & SQLi (`TC-SEC-25`), re-run pasca-commit 6–13 Des, perbaikan celah `BR-ACC-06`, lookup `dbUser.role`, RLS detail PostgreSQL Supabase, migrasi token web dari `localStorage`, serta audit penetrasi runtime produksi live.
