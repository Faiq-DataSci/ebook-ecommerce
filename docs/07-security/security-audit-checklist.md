# Checklist Audit Keamanan (`Security Audit Checklist`)

**Status:** `[ADA]` (pemeriksaan statis via `scripts/security-check.mjs`, `.githooks/pre-commit`, & verifikasi kontrol aplikasi pada suite Vitest) | `[RENCANA]` (audit pra-rilis final pada domain produksi live, uji penetrasi runtime, & audit pasca-rilis)  
**Referensi Utama:** [`AGENTS.md`](../../AGENTS.md), [`security-guidelines.md`](./security-guidelines.md), [`docs/09-testing/test-cases.md`](../09-testing/test-cases.md).

---

## 1. Checklist Audit Pra-Rilis (`[ADA]` sebagian / `[RENCANA]` verifikasi produksi live)

| ID | Kategori | Item Pemeriksaan | Cara Verifikasi | Status |
|---|---|---|---|---|
| **SEC-01** | Secret Management | Tidak ada file `.env` atau keystore di Git | Jalankan `node scripts/security-check.mjs` & cek `.githooks/pre-commit` | `[ADA]` (scan 1028 file: 0 kebocoran; re-run pra-rilis `[RENCANA]`) |
| **SEC-02** | Secret Management | Tidak ada secret di `VITE_*` (`web/*`) | Pemindaian otomatis `scripts/security-check.mjs` | `[ADA]` (0 kebocoran; re-run pra-rilis `[RENCANA]`) |
| **SEC-03** | Secret Management | Tidak ada secret di kode Flutter (`mobile/`) | Pemindaian `scripts/security-check.mjs` & inspeksi `api_config.dart` | `[ADA]` (re-run pra-rilis `[RENCANA]`) |
| **SEC-04** | Secret Management | Secret produksi di env manager hosting | Verifikasi dashboard Vercel/Render + validasi `env.ts` `.superRefine` | `[ADA]` skema `env.ts` / `[RENCANA]` verifikasi dashboard prod |
| **SEC-05** | Database & Storage | Bucket `ebooks-private` berstatus Private | Verifikasi `verify-cloud-live.ts` & dashboard Supabase Storage (public access OFF) | `[ADA]` (audit ulang pra-rilis `[RENCANA]`) |
| **SEC-06** | Database & Storage | `DATABASE_URL` (6543) & `DIRECT_URL` (5432) tepat | Verifikasi konfigurasi runtime (`prisma.ts` `max: 3` Vercel) & `prisma.config.ts` | `[ADA]` kode / `[RENCANA]` verifikasi prod live |
| **SEC-07** | Database & Storage | Backup harian PostgreSQL Supabase & RLS detail aktif | Cek pengaturan backup/PITR & SQL policy RLS di proyek Supabase | `[RENCANA]` |
| **SEC-08** | API & Network | HTTPS/TLS aktif di backend, web, & webhook | Uji koneksi `https://` & validitas sertifikat domain produksi | `[RENCANA]` |
| **SEC-09** | API & Network | `CORS_ORIGINS` hanya mengizinkan domain resmi | Uji preflight dari origin asing (`app.ts` + auto Vercel origins) | `[ADA]` kode / `[RENCANA]` verifikasi domain prod |
| **SEC-10** | API & Network | `helmet()`, `express.json({ limit: '1mb' })`, `sanitizeRequestBody`, `noStoreCacheHeaders`, & rate limiter aktif | Cek `app.ts` & `security-hardening.test.ts` | `[ADA]` (uji eksplisit 429 `TC-SEC-23` `[RENCANA]`) |
| **SEC-11** | Auth & RBAC | `authenticate` & `authorize('ADMIN')` menegakkan `401 UNAUTHENTICATED` / `403 FORBIDDEN` | Suite `user-auth-routes.test.ts`, `admin-routes.test.ts`, `security-hardening.test.ts` | `[ADA]` (re-run pasca-commit 6–13 Des & `dbUser.role` `[RENCANA]`) |
| **SEC-12** | Auth & RBAC | Anti-IDOR (`req.user.id`) & penolakan `isActive = false` | Suite `order-payment-routes.test.ts`, `ebook-access.service.test.ts`, kill-switch `auth.middleware.ts` | `[ADA]` (pentest live `[RENCANA]`) |
| **SEC-13** | PDF Protection | `storagePath` tidak terekspos & `isRevoked` dicek | Suite `catalog-routes.test.ts`, `ebook-access.service.test.ts`, & `order-payment-routes.test.ts` | `[ADA]` (celah `BR-ACC-06` arsip `[RENCANA]`) |
| **SEC-14** | Payment Security | Signature webhook (`x-callback-token`/HMAC), nominal, idempotensi, & atomik | Suite `payment.service.test.ts` & `order-payment-routes.test.ts` | `[ADA]` Test Mode / `[RENCANA]` Xendit Live |
| **SEC-15** | SAW Security | Bobot klien ditolak; validasi `w_j > 0` & `Σ = 1.0`; admin-only | Suite `saw.service.test.ts`, `saw-routes.test.ts`, `admin-routes.test.ts`, bukti 11 Des | `[ADA]` |
| **SEC-16** | Error Sanitization | Tidak ada stack trace, query SQL, atau `storagePath` di error | Suite `error-middleware.test.ts` & `security-hardening.test.ts` | `[ADA]` |

---

## 2. Audit Pasca-Rilis (`[RENCANA]`)

- Pemindaian secret otomatis pada repository (*secret scanning*).
- Uji penetrasi ringan pada endpoint auth, checkout, webhook, dan signed URL.
- Verifikasi langsung bahwa bucket `ebooks-private` tidak bisa diakses tanpa signed URL.
- Pengaktifan audit log terpusat dan alerting lonjakan `401`/`403`/`5xx`.

---

## 3. Template Tabel Hasil Audit (`[RENCANA]`)

| ID | Item | Hasil Audit | Temuan | Tindakan | Status |
|---|---|---|---|---|---|
| `SEC-xx` | *Contoh: Verifikasi `storagePath` tidak terekspos* | *Belum dijalankan* | *—* | *Jalankan saat endpoint katalog selesai* | `[RENCANA]` |
