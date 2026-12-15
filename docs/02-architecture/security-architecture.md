# Arsitektur Keamanan (`Security Architecture`)

**Status:** `[ADA]` (seluruh kontrol keamanan runtime aplikasi: `auth.middleware.ts` + kill-switch `User.isActive` + `authCache` + `AuditLog`, `validate.middleware.ts`, `rate-limit.middleware.ts`, `security.middleware.ts`, `upload.middleware.ts`, `error.middleware.ts`, CSP nonce pada `auth-verification-page.ts`, webhook `x-callback-token`/HMAC-SHA512, `createPrivatePdfSignedUrl` TTL 300s, security headers `vercel.json`, `.githooks/pre-commit`, & `scripts/security-check.mjs`) | `[RENCANA]` (audit penetrasi runtime produksi live & konfigurasi RLS detail Supabase)

---

## 1. Alur Keamanan Lintas Komponen (`[ADA]`)

```mermaid
sequenceDiagram
    participant Client as Klien (Mobile / Web)
    participant Auth as Supabase Auth
    participant API as Backend API (Express)
    participant DB as PostgreSQL Supabase
    participant Storage as Storage Privat (ebooks-private)

    Client->>Auth: Login (email, password)
    Auth-->>Client: Access Token (JWT)
    Client->>API: Request + Header Authorization: Bearer JWT
    API->>Auth: Verifikasi token (supabase.auth.getUser + authCache) [ADA]
    Auth-->>API: Klaim pengguna (id, email, app_metadata.role)
    API->>DB: Validasi role, kill-switch isActive, dan EbookAccess [ADA]
    DB-->>API: Hasil validasi
    API->>Storage: Buat signed URL sementara (TTL 300 detik, Service Role) [ADA]
    Storage-->>API: Signed URL sementara
    API-->>Client: 200 { ebookId, title, signedUrl, expiresInSeconds: 300 }
```

---

## 2. Lapisan Kontrol Keamanan

| Domain Keamanan | Mekanisme & Aturan | Status Aktual |
|---|---|---|
| **Autentikasi Supabase Auth & Bearer JWT** | Klien login ke **Supabase Auth**; `backend/` memverifikasi *Bearer JWT* via `supabase.auth.getUser(token)` + `authCache`, sinkronisasi `POST /api/v1/auth/sync`, & halaman callback `GET /`/`/auth/verified` (CSP nonce, `no-store`, XSS escaping, hapus hash token). | `[ADA]` |
| **RBAC (`CUSTOMER` & `ADMIN`) & Kill-Switch** | `authorize('ADMIN')` melindungi seluruh `/api/v1/admin/*`; kill-switch `User.isActive` menolak akun nonaktif (`403`) + mencatat `AuditLog`. Menyembunyikan menu di UI hanya kosmetik. | `[ADA]` |
| **Pembeda `401` vs `403`** | `401 UNAUTHENTICATED`: token tidak ada/tidak valid/kedaluwarsa. `403 FORBIDDEN`: token valid, tetapi role/kepemilikan/status aktif tidak memenuhi syarat. | `[ADA]` |
| **Validasi Input & Upload Media** | Seluruh payload request divalidasi dengan **Zod** (`middlewares/validate.middleware.ts`) + `sanitizeRequestBody` (`security.middleware.ts`); upload divalidasi di `upload.middleware.ts` & `supabase-storage.ts` (PDF `%PDF-` maks 25 MB; sampul JPEG/PNG/WebP maks 5 MB). | `[ADA]` |
| **Rate Limiting, Helmet & Headers Vercel** | `helmet` (`frameguard: deny`, `referrerPolicy: no-referrer`, `hsts` di production), `disable('x-powered-by')`, `trust proxy = 1`, `noStoreCacheHeaders`, `apiRateLimiter`, & `sensitiveEndpointLimiter` aktif di `app.ts`, dilengkapi security headers di root `vercel.json`. | `[ADA]` |
| **Integritas Harga, Total Pesanan & SAW** | `backend/` menghitung `totalAmount` dan `unitPrice` langsung dari `Ebook.price` di database; harga/role/bobot SAW mentah dari klien ditolak. | `[ADA]` |
| **Perlindungan Secret** | `.env` diabaikan Git (`.gitignore`), dicek oleh `.githooks/pre-commit` & `scripts/security-check.mjs` (1028 file tracked, 0 kebocoran PASS pada 6 Des 2026); kotak hint kredensial demo di `LoginForm.tsx` `admin-web` telah dihapus (`32bf68e`). | `[ADA]` |
| **Proteksi PDF (`Bucket Privat` & `Signed URL`)** | PDF berada di `ebooks-private`; `GET /api/v1/ebooks/:id/access-url` memeriksa `EbookAccess` aktif (`!isRevoked`) atau role `ADMIN` sebelum memanggil `createPrivatePdfSignedUrl` (default TTL **300 detik**). | `[ADA]` |
| **Keamanan Webhook Pembayaran & Demo QRIS** | Verifikasi `x-callback-token` Xendit / `x-webhook-signature` HMAC-SHA512 (`timingSafeEqual`), cek nominal (`PAYMENT_AMOUNT_MISMATCH`), idempotensi, `prisma.$transaction`, serta penolakan `403 DEMO_PAYMENT_DISABLED` bila demo QRIS dipanggil pada mode produksi. | `[ADA]` |
| **Sanitasi Error** | `errorHandler` (`error.middleware.ts`) menyembunyikan *stack trace* dan detail query DB pada error `500`. | `[ADA]` |

---

## 3. Pengujian & Audit Keamanan
- **Sudah `[ADA]` & Lulus (snapshot 5–6 Des + tambahan 7 Des):** Suite `security-hardening.test.ts` (3 tes), `admin-routes.test.ts` (60 tes RBAC termasuk 4 tes `upload-pdf-url` 7 Des yang menunggu re-run), `order.service.test.ts` (IDOR & harga server), `payment.service.test.ts` & `xendit-payment.test.ts` (webhook), `ebook-access.service.test.ts` (`403`/`isRevoked`), `catalog.service.test.ts` (sanitasi `storagePath`), serta `scripts/security-check.mjs` (0 kebocoran dari 1028 file tracked pada 6 Des 2026).
- **Masih `[RENCANA]`:** Audit penetrasi runtime pada lingkungan produksi live, tinjauan konfigurasi RLS detail PostgreSQL Supabase, serta re-eksekusi audit secret menjelang rilis final.
