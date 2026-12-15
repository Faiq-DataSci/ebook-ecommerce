# Arsitektur Keamanan Berlapis (`Security Architecture`)

**Status:** `[ADA]` (seluruh kontrol keamanan aplikasi & middleware pipeline aktif di `backend/src/app.ts` — Helmet + HSTS prod, CORS, `apiRateLimiter`, `sensitiveEndpointLimiter`, `sanitizeRequestBody`, `noStoreCacheHeaders`, Zod, Auth/RBAC + kill-switch, Xendit webhook, Signed URL privat, `AuditLog`) | `[RENCANA]` (operasional produksi live, RLS detail PostgreSQL Supabase, & audit penetrasi runtime)  
**Sumber:** [`docs/02-architecture/security-architecture.md`](../02-architecture/security-architecture.md), [`backend/src/app.ts`](../../backend/src/app.ts), [`backend/prisma.config.ts`](../../backend/prisma.config.ts).

---

## 1. Diagram Arsitektur Keamanan & Trust Boundaries

```mermaid
flowchart TB
    subgraph TB1["Trust Boundary 1: Klien Tidak Tepercaya"]
        Mobile["Mobile App (ebook_store)"]
        Web["Web App (admin-web & pengunjung-web)"]
    end

    subgraph TB2["Trust Boundary 2: API Gatekeeper (Backend Express)"]
        API["Backend Express (Helmet, CORS, Rate Limit, Zod, Auth/RBAC)"]
    end

    subgraph TB3["Trust Boundary 3: Layanan Terkelola Privat"]
        Auth["Supabase Auth (IdP / JWT)"]
        DB["PostgreSQL Supabase (PrismaPg)"]
        Storage["Supabase Storage (Bucket Privat)"]
    end

    subgraph TB4["Trust Boundary 4: Eksternal"]
        PG["Payment Gateway (Xendit QRIS)"]
    end

    Mobile -->|"HTTPS + Bearer JWT"| API
    Web -->|"HTTPS + Bearer JWT + CORS"| API
    Mobile -.->|"Login / Refresh Token"| Auth
    Web -.->|"Login / Refresh Token"| Auth
    API -->|"Verifikasi JWT (getUser)"| Auth
    API -->|"Parameterized Queries (Port 6543)"| DB
    API -->|"Service Role -> Signed URL"| Storage
    API <-->|"REST API + Webhook HTTPS (Signature)"| PG
```

### 7 Trust Boundaries Sistem
1. **Boundary 1 (Internet -> Klien):** Input pengguna di mobile/web dianggap tidak tepercaya.
2. **Boundary 2 (Klien -> Backend):** Wajib HTTPS di produksi (`[RENCANA]`), melewati `helmet()`, `cors()`, `express.json({ limit: '1mb' })`, `sanitizeRequestBody`, `noStoreCacheHeaders`, `apiRateLimiter` & `sensitiveEndpointLimiter`, Zod `validate`, dan `authenticate`/`authorize` (`[ADA]`).
3. **Boundary 3 (Backend -> Supabase Auth):** Verifikasi keaslian JWT ke server Supabase Auth (`getUser`).
4. **Boundary 4 (Backend -> PostgreSQL):** Akses privat via Prisma ORM (parameterized queries) melalui `DATABASE_URL` / `DIRECT_URL`.
5. **Boundary 5 (Backend -> Supabase Storage):** Akses privat memakai `SUPABASE_SERVICE_ROLE_KEY` untuk upload admin & penerbitan signed URL sementara.
6. **Boundary 6 (Backend -> Payment Gateway):** Komunikasi server-to-server memakai `PAYMENT_GATEWAY_SERVER_KEY`.
7. **Boundary 7 (Payment Gateway -> Backend Webhook):** Callback asinkron wajib diverifikasi *signature*-nya menggunakan `PAYMENT_GATEWAY_WEBHOOK_SECRET`.

---

## 2. Prinsip Mediator Tunggal Backend

- **Satu-satunya Mediator ke DB & Storage:** Klien (`ebook_store`, `admin-web`, `pengunjung-web`) dilarang terhubung langsung ke PostgreSQL atau bucket privat Storage.
- **Webhook Hanya ke Backend:** Status pelunasan transaksi hanya sah apabila diverifikasi oleh backend melalui webhook terotentikasi signature, bukan dari klaim sukses di sisi klien.

---

## 3. Lapisan Kontrol Keamanan

| Domain | Mekanisme & Aturan | Status Aktual | Bukti File |
|---|---|---|---|
| **Autentikasi & JWT** | Verifikasi Bearer JWT via Supabase Auth + `authCache` 30s + kill-switch `User.isActive` + `/auth/sync` | `[ADA]` (lookup `dbUser.role` di `auth.middleware.ts:92` `[RENCANA]`) | `backend/src/middlewares/auth.middleware.ts`, `modules/auth/` |
| **RBAC (`CUSTOMER`/`ADMIN`)** | Middleware `authorize('ADMIN')` / `authorize('CUSTOMER')` aktif pada seluruh rute terproteksi | `[ADA]` | `auth.middleware.ts`, `admin.routes.ts`, `transaction.routes.ts` |
| **Pembeda `401` vs `403`** | `401 UNAUTHENTICATED` gagal autentikasi; `403 FORBIDDEN` gagal otorisasi/kepemilikan/akun nonaktif | `[ADA]` | `backend/src/middlewares/auth.middleware.ts` |
| **Validasi Input & Sanitasi** | Middleware `validate` berbasis Zod + skema seluruh modul + `sanitizeRequestBody` (anti prototype pollution) | `[ADA]` | `backend/src/middlewares/validate.middleware.ts`, `security.middleware.ts` |
| **Hardening HTTP & Rate Limit** | `helmet()` (`frameguard: deny`, `no-referrer`, `hsts` prod), `cors()`, `noStoreCacheHeaders`, `apiRateLimiter`, `sensitiveEndpointLimiter`, CSP nonce `/auth/verified` | `[ADA]` (tuning domain prod `[RENCANA]`) | `app.ts`, `rate-limit.middleware.ts`, `auth-verification-page.ts` |
| **Integritas Harga & SAW** | Harga dari DB (server-side total + jalur gratis `Rp 0`); SAW murni di backend (`saw.service.ts`, `saw_criteria`) | `[ADA]` (penguncian #5/#7/#9/#11 `[RENCANA]`) | `order.service.ts`, `saw.service.ts`, `ADR-0002` |
| **Perlindungan Secret** | `.gitignore`, `.githooks/pre-commit`, `scripts/security-check.mjs`, & Zod `env.ts` `.superRefine` prod | `[ADA]` (rotasi berkala `[RENCANA]`) | `.gitignore`, `scripts/security-check.mjs`, `backend/src/config/env.ts` |
| **Proteksi PDF** | Bucket privat `ebooks-private` + cek `EbookAccess` (`!isRevoked`) + `createPrivatePdfSignedUrl` (300s) + `upload-pdf-url` | `[ADA]` (perbaikan celah `BR-ACC-06` `[RENCANA]`) | `supabase-storage.ts`, `ebook-access.service.ts` |
| **Keamanan Webhook** | Verifikasi `x-callback-token` Xendit + HMAC-SHA512 `timingSafeEqual`, cek nominal, idempotensi, `prisma.$transaction` | `[ADA]` Test Mode / `[RENCANA]` Xendit Live | `payment.controller.ts`, `payment.service.ts` |
| **Audit Log & Sanitasi Error** | `AuditLog` (`recordSecurityEvent`) & `errorHandler` sembunyikan stack trace | `[ADA]` | `utils/audit-logger.ts`, `error.middleware.ts` |

---

## 4. Matriks Port & Koneksi

| Dari | Ke | Port | Protokol | Tujuan | Status |
|---|---|---|---|---|---|
| Klien (Mobile/Web) | Backend Express | `443` (Prod) / `3000` (Lokal) | HTTPS / HTTP | REST API (`/api/v1/*`) & callback `/auth/verified` | `[ADA]` lokal & manifest / `[RENCANA]` prod live |
| Backend Express | PostgreSQL Supabase (Runtime) | `6543` | PostgreSQL (PgBouncer TLS) | Query & transaksi runtime (`DATABASE_URL`, pool `max: 3` Vercel / `10` lokal) | `[ADA]` / `[RENCANA]` prod live |
| Prisma CLI (Migrasi) | PostgreSQL Supabase (Direct) | `5432` | PostgreSQL (TLS) | `prisma migrate` (`DIRECT_URL`, 4 migrasi SQL) | `[ADA]` 4 migrasi / `[RENCANA]` re-apply 2 migrasi 3 Des live |
| Backend Express | Supabase Auth | `443` | HTTPS | `supabase.auth.getUser(token)` | `[ADA]` / `[RENCANA]` prod live |
| Backend Express | Supabase Storage | `443` | HTTPS | Upload PDF/Cover (`upload-pdf`, `upload-pdf-url`, `upload-cover`) & `createSignedUrl` | `[ADA]` / `[RENCANA]` prod live |
| Backend Express | Payment Gateway (Xendit) | `443` | HTTPS | Buat Dynamic QRIS (`POST /qr_codes`) & sinkronisasi status | `[ADA]` Test Mode / `[RENCANA]` Xendit Live |
| Payment Gateway (Xendit) | Backend Express | `443` | HTTPS | Webhook `POST /api/v1/payments/webhook` | `[ADA]` Test Mode / `[RENCANA]` prod live |
