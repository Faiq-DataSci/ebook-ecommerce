# Matriks Keterlacakan Kebutuhan Keamanan (`Security Traceability`)

**Status:** `[ADA]` (pemetaan kebutuhan & aturan ke kontrol serta bukti aktual)  
**Referensi Utama:** [`requirements.md`](../00-project/requirements.md), [`AGENTS.md`](../../AGENTS.md), [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md), [`test-cases.md`](../09-testing/test-cases.md).

---

## 1. Keterlacakan `NFR-01` – `NFR-08`

| Requirement ID | Kategori Keamanan | Kontrol | Mekanisme | Bukti File | Test Case | Status |
|---|---|---|---|---|---|---|
| **NFR-01** | Autentikasi & RBAC | Verifikasi JWT + kill-switch `isActive` + RBAC `CUSTOMER`/`ADMIN` | `authenticate`, `authorize`, `POST /auth/sync` | `backend/src/middlewares/auth.middleware.ts`, `modules/auth/`, `app.ts` | `user-auth-routes.test.ts`, `admin-routes.test.ts`, `security-hardening.test.ts` | `[ADA]` (lookup `dbUser.role` `[RENCANA]`) |
| **NFR-02** | Perlindungan File PDF | Bucket privat + signed URL + cek `EbookAccess` + `upload-pdf-url` | `createPrivatePdfSignedUrl` (TTL 300s), `GET /ebooks/:id/access-url` | `supabase-storage.ts`, `ebook-access.service.ts` | `ebook-access.service.test.ts`, `order-payment-routes.test.ts`, `admin-routes.test.ts` | `[ADA]` (celah `BR-ACC-06` `[RENCANA]`) |
| **NFR-03** | Kredensial & Secret | `.gitignore`, `.githooks/pre-commit`, `security-check.mjs`, env Zod `.superRefine` | Scan 1028 file (0 kebocoran), validasi env prod | `.gitignore`, `scripts/security-check.mjs`, `backend/src/config/env.ts` | `SEC-01`..`04` | `[ADA]` (rotasi & CI `[RENCANA]`) |
| **NFR-04** | Validasi Input & Rate Limiting | Zod seluruh modul + `helmet()` + `sanitizeRequestBody` + `noStoreCacheHeaders` + `express-rate-limit` | `validate.middleware.ts`, `helmet`, `apiRateLimiter`, `sensitiveEndpointLimiter` | `validate.middleware.ts`, `security.middleware.ts`, `rate-limit.middleware.ts`, `app.ts` | `security-hardening.test.ts`, `SEC-10` | `[ADA]` (uji 429 `TC-SEC-23` `[RENCANA]`) |
| **NFR-05** | Latensi API & SAW | Pagination, 19 `@@index`, & `TtlCache` (`auth`/`catalog`/`saw`) | `@@index(...)`, `TtlCache`, `@vercel/speed-insights` | `backend/prisma/schema.prisma`, `utils/ttl-cache.ts` | Load / performance test | `[ADA]` indeks & cache / `[RENCANA]` load test |
| **NFR-06** | Atomisitas & Idempotensi | `prisma.$transaction` + idempotensi webhook + `AuditLog` | Cek status final (`idempotentReplay`) + transaksi atomik | `payment.service.ts`, `order.service.ts`, `webhook-contract.md` | `payment.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` Test Mode / `[RENCANA]` Xendit Live |
| **NFR-07** | Presisi Numerik | `Decimal(12,2)` & presisi penuh SAW (`displayScore` 3 desimal) | Tipe kolom PostgreSQL + pure function `saw.service.ts` + bukti Excel/Jupyter 11 Des | `schema.prisma`, `saw.service.ts`, `datasets/saw/dataset_saw.xlsx`, `notebooks/saw/index.ipynb` | `saw.service.test.ts`, `saw-routes.test.ts` | `[ADA]` |
| **NFR-08** | Kepatuhan Kode | Typecheck + ESM `.js` + test suite multi-lapisan | `tsc --noEmit`, `vitest run`, `flutter analyze/test`, `npm test` | `backend/package.json`, `web/*/package.json`, `mobile/ebook_store/` | `test-results.md` (21 file/191 kasus backend, 19+2 `admin-web`, 26 file mobile) | `[ADA]` (re-run 6–13 Des & ESLint backend `[RENCANA]`) |

---

## 2. Keterlacakan Aturan `AGENTS.md` & Keputusan Terbuka

| Sumber | Aturan / Keputusan | Kontrol Keamanan Terkait | Bukti / Dokumen | Status |
|---|---|---|---|---|
| **`AGENTS.md` #1** | SAW hanya di backend | Bobot klien ditolak; validasi server `w_j > 0`, `Σ = 1.0` | [`ADR-0002`](../adr/0002-backend-only-saw.md), `saw.service.ts`, [`security-saw.md`](./security-saw.md) | `[ADA]` |
| **`AGENTS.md` #2** | Otorisasi di backend (token + role) | `authenticate` + kill-switch `isActive` + `authorize('ADMIN')` | `backend/src/middlewares/auth.middleware.ts`, `admin.routes.ts` | `[ADA]` (lookup `dbUser.role` `[RENCANA]`) |
| **`AGENTS.md` #3** | Bucket privat + signed URL sementara | `ebooks-private` + `createPrivatePdfSignedUrl` + `GET /ebooks/:id/access-url` + `upload-pdf-url` | `supabase-storage.ts`, `ebook-access.service.ts` | `[ADA]` (celah `BR-ACC-06` `[RENCANA]`) |
| **`AGENTS.md` #4** | Tidak ada secret di repo / `VITE_*` / Flutter | `.gitignore`, `.githooks/pre-commit`, `scripts/security-check.mjs` | `.gitignore`, `scripts/security-check.mjs`, [`security-guidelines.md`](./security-guidelines.md) | `[ADA]` |
| **`AGENTS.md` #5** | Data simulasi berlabel `"DATA SIMULASI"` | Kejujuran data contoh di seed, UI, & dokumen | [`AGENTS.md`](../../AGENTS.md), `backend/prisma/seed-data.ts` | `[ADA]` |
| **`AGENTS.md` #6** | Status dokumentasi jujur `[ADA]` / `[RENCANA]` | Catatan audit kejujuran di `security-overview.md` | [`security-overview.md`](./security-overview.md) | `[ADA]` |
| **Keputusan #2** | Autentikasi menggunakan Supabase Auth | `supabase.auth.getUser(token)` + `POST /auth/sync` + `FlutterSecureStorage` | `backend/src/middlewares/auth.middleware.ts`, `modules/auth/` | `[ADA]` |
| **Keputusan #3** | Payment gateway nyata (Xendit Dynamic QRIS) | Verifikasi `x-callback-token`/HMAC-SHA512, nominal, idempotensi, `$transaction` | `xendit.client.ts`, `payment.service.ts`, [`security-payment.md`](./security-payment.md) | `[ADA]` Test Mode / `[RENCANA]` Xendit Live |
| **Keputusan #4** | Baca PDF *in-app reader* | Signed URL TTL 300s + `pdfrx` (mobile) & `pdfjs-dist` (web) | [`security-data-protection.md`](./security-data-protection.md), `ebook-access.service.ts` | `[ADA]` (celah `BR-ACC-06` `[RENCANA]`) |
