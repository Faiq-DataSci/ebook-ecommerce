# Keamanan Deployment & Hardening Produksi

**Status:** `[ADA]` (seluruh kontrol keamanan aplikasi backend di `app.ts` — `helmet` + HSTS prod, CORS + auto Vercel origins, `sanitizeRequestBody`, `noStoreCacheHeaders`, `apiRateLimiter` & `sensitiveEndpointLimiter`, Xendit webhook signature/idempotensi Test Mode, bucket privat `ebooks-private` + Signed URL 300s, `AuditLog`, header `vercel.json`, `.githooks/pre-commit`, & `scripts/security-check.mjs`) | `[RENCANA]` (hardening domain HTTPS produksi live, Xendit Live prod, CI secret scanning, RLS detail Supabase, & audit penetrasi runtime)  
**Referensi Utama:** [`security-overview.md`](../07-security/security-overview.md), [`security-guidelines.md`](../07-security/security-guidelines.md), [`backend/src/app.ts`](../../backend/src/app.ts).

---

## 1. Status Kontrol Keamanan Deployment (`[ADA]` vs `[RENCANA]`)

| Kontrol Keamanan | Status Aktual | Detail / Target Produksi |
|---|---|---|
| **HTTP Security Headers (`helmet` & `vercel.json`)** | `[ADA]` di `app.ts` & `vercel.json` | `frameguard: deny`, `no-referrer`, `hsts` prod, `noStoreCacheHeaders`, CSP nonce `/auth/verified`, & header static `vercel.json` |
| **Kebijakan CORS (`cors`)** | `[ADA]` di `backend/src/app.ts` | Membaca `env.CORS_ORIGINS` + auto Vercel origins; domain kustom produksi wajib dikonfirmasi (`[RENCANA]`) |
| **Batas Payload JSON & Sanitasi** | `[ADA]` di `backend/src/app.ts` | `express.json({ limit: '1mb' })` + `rawBody` + `sanitizeRequestBody` |
| **Rate Limiting (`express-rate-limit`)** | `[ADA]` | `apiRateLimiter` (`/api/v1`) & `sensitiveEndpointLimiter` (`/admin`, `/auth`, `/payments`) terpasang di `app.ts` & teruji di `security-hardening.test.ts` |
| **HTTPS / TLS End-to-End** | `[RENCANA]` | Manifest `vercel.json`/`render.yaml` siap HTTPS; verifikasi domain produksi live & sertifikat final belum ditutup |
| **Bucket Privat & Signed URL** | `[ADA]` (celah `BR-ACC-06` `[RENCANA]`) | `ebooks-private` privat + `GET /ebooks/:id/access-url` (TTL 300s) + `upload-pdf` & `upload-pdf-url` |
| **Verifikasi Signature Webhook** | `[ADA]` Test Mode / `[RENCANA]` Live | `x-callback-token` & HMAC-SHA512 `timingSafeEqual` + cek nominal + idempotensi + `prisma.$transaction` + `AuditLog` |
| **Pemisahan Secret Klien vs Server** | `[ADA]` lokal / `[RENCANA]` di CI | `.gitignore`, `.githooks/pre-commit`, & `scripts/security-check.mjs` (1028 file, 0 kebocoran) |

---

## 2. Hardening Infrastruktur & Runtime (`[RENCANA]`)

1. **Enkripsi Transport (TLS/HTTPS):**
   - Seluruh endpoint API produksi, hosting static web (`admin-web` & `pengunjung-web`), dan callback payment gateway wajib berjalan di atas HTTPS (TLS 1.2+).
   - Aplikasi mobile `ebook_store` di produksi tidak boleh menggunakan cleartext HTTP (`http://`).
2. **Manajemen Secret & Rotasi Kredensial:**
   - Gunakan secret manager platform hosting untuk `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PAYMENT_GATEWAY_SERVER_KEY`, dan `PAYMENT_GATEWAY_WEBHOOK_SECRET`.
   - Pisahkan kredensial proyek Supabase & Payment Gateway antara lingkungan **Development/Staging** dan **Production**.
   - Siapkan prosedur rotasi segera apabila terjadi indikasi kebocoran secret.
3. **Perlindungan Endpoint Publik & Webhook:**
   - `rate-limit.middleware.ts` sudah terpasang pada `app.ts` (`[ADA]`); lakukan tuning batas permintaan sesuai trafik produksi sebelum go-live (`[RENCANA]`).
   - Pastikan endpoint webhook payment gateway memverifikasi signature kriptografis dan mengabaikan pemrosesan ganda (idempoten).
4. **Perlindungan Konten Digital (PDF):**
   - Pastikan bucket `ebooks-private` di Supabase Storage berstatus **Private** dan tidak memiliki policy baca publik (`SELECT` untuk `anon`) (`[ADA]`; audit berkala prod `[RENCANA]`).
   - Signed URL yang diterbitkan backend berumur default **300 detik** (`[ADA]` di `supabase-storage.ts`) setelah memverifikasi `ebook_accesses` aktif (`is_revoked = false`) *(catatan: perbaikan celah `BR-ACC-06` arsip di `ebook-access.service.ts:30` tetap `[RENCANA]`)*.
5. **Audit Dependensi, RLS Detail, & Error Handling:**
   - Jalankan `npm audit` secara berkala sebelum rilis dan siapkan verifikasi policy RLS detail PostgreSQL Supabase (`[RENCANA]`).
   - Respons error produksi (`NODE_ENV=production`) menyembunyikan stack trace, query SQL, dan path internal ke klien (`error.middleware.ts` `[ADA]`).
