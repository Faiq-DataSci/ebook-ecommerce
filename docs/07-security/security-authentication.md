# Keamanan Autentikasi & Otorisasi (`Authentication & Authorization Security`)

**Status:** `[ADA]` (middleware `authenticate` + `authCache` 30s + kill-switch `User.isActive` & `authorize` di `auth.middleware.ts`, sinkronisasi `POST /api/v1/auth/sync`, `GET /api/v1/auth/public-config`, callback `GET /` & `/auth/verified`, anti-IDOR `req.user.id`, seluruh endpoint bisnis/admin terproteksi, & `sensitiveEndpointLimiter` terpasang di `app.ts`) | `[RENCANA]` (lookup `dbUser.role` pada `auth.middleware.ts:92` & migrasi token klien web dari `localStorage`)  
**Sumber:** [`docs/02-api/authentication-and-authorization.md`](../02-api/authentication-and-authorization.md), [`backend/src/middlewares/auth.middleware.ts`](../../backend/src/middlewares/auth.middleware.ts).

---

## 1. Batas Tanggung Jawab: Supabase Auth vs Backend

- **Supabase Auth (IdP):** Registrasi akun, login (`email` + `password`), reset password, dan penerbitan JWT (`Access Token` + `Refresh Token`).
- **Backend Express (`backend/`):** Tidak menyimpan `password_hash` dan tidak menangani login password lokal. Backend memverifikasi Bearer JWT melalui `supabase.auth.getUser(token)` dan menegakkan RBAC (`CUSTOMER` / `ADMIN`).

---

## 2. Alur Token & Verifikasi JWT

```mermaid
sequenceDiagram
    actor U as Pelanggan / Admin
    participant C as Mobile / Web Klien
    participant SA as Supabase Auth
    participant API as Backend Express (auth.middleware)
    participant DB as PostgreSQL Supabase [ADA]

    U->>C: Login (email, password)
    C->>SA: Autentikasi ke Supabase Auth
    SA-->>C: Access Token (JWT) + Refresh Token
    C->>API: Request + Header Authorization: Bearer JWT
    API->>SA: getUser(token) + authCache 30s [ADA]
    alt Token tidak ada / tidak valid / kedaluwarsa
        SA-->>API: Error / User null
        API-->>C: 401 UNAUTHENTICATED
    else Token valid
        SA-->>API: User claims (id, email, app_metadata.role)
        API->>DB: Cek kill-switch User.isActive [ADA] (lookup dbUser.role [RENCANA])
        alt Role tidak mencukupi atau isActive == false
            API-->>C: 403 FORBIDDEN
        else Terotorisasi
            API-->>C: 200 / 201 OK
        end
    end
```

### Status Mekanisme Saat Ini
1. **Ekstraksi & Verifikasi Bearer JWT (`[ADA]`):** `authenticate` di `auth.middleware.ts` memvalidasi prefix `Bearer `, mengecek `authCache` (SHA-256 hash token, TTL 30 detik, non-test), lalu memanggil `getSupabaseAdmin().auth.getUser(token)`. Kegagalan dicatat ke `audit_logs` (`AUTH_INVALID_TOKEN`) dan mengembalikan `401 UNAUTHENTICATED`.
2. **Kill-Switch Akun & Penentuan Role (`[ADA]` `isActive` / `[RENCANA]` `dbUser.role`):** Di luar mode `test`, `authenticate` memeriksa `prisma.user.findUnique({ where: { supabaseUserId }, select: { isActive: true } })` dan langsung menolak akun nonaktif dengan `403 FORBIDDEN` (`AUTH_BLOCKED_INACTIVE_USER`). Untuk penentuan peran, `auth.middleware.ts:92` saat ini membaca `data.user.app_metadata?.role` (`'ADMIN'` atau `'CUSTOMER'`); sinkronisasi lookup `dbUser.role` dari PostgreSQL masih `[RENCANA]`.
3. **Middleware `authorize(...allowedRoles)` (`[ADA]`):** Menegakkan daftar role yang diizinkan, mencatat event `AUTH_ROLE_FORBIDDEN` ke `audit_logs`, dan mengembalikan `403 FORBIDDEN` bila tidak sesuai.

> **Catatan Penyelesaian Kode Error `401`:** Inkonsistensi historis kode error `"UNAUTHORIZED"` vs `"UNAUTHENTICATED"` telah **terselesaikan (`[ADA]`)** — `auth.middleware.ts` kini seragam mengembalikan kode `"UNAUTHENTICATED"` sesuai `error-catalog.md`.

---

## 3. Perbedaan `401 Unauthorized` vs `403 Forbidden`

| HTTP Status | Makna | Kondisi Pemicu |
|---|---|---|
| **`401 Unauthorized`** | Belum terautentikasi | Header `Authorization: Bearer ...` kosong/salah format, JWT tidak valid, atau JWT kedaluwarsa. |
| **`403 Forbidden`** | Terautentikasi, tidak berhak | `CUSTOMER` mengakses `/api/v1/admin/*`, `User.isActive == false`, akses order/payment milik user lain (IDOR), atau akses PDF tanpa `EbookAccess` aktif. |

---

## 4. Matriks Endpoint Publik vs Terproteksi

| Kategori Akses | Endpoint | Autentikasi | Role Minimum | Status |
|---|---|---|---|---|
| **Publik** | `GET /api/v1/health`, `GET /api/v1/auth/public-config`, `GET /`, `GET /auth/verified` | Tidak | Publik | `[ADA]` |
| **Publik** | `GET /api/v1/categories`, `GET /api/v1/ebooks*`, `GET /api/v1/ebooks/:id/reviews`, `GET /api/v1/recommendations/saw` | Tidak / Opsional | Publik | `[ADA]` |
| **User Aktif** | `POST /api/v1/auth/sync`, `GET/PATCH /api/v1/users/me`, `POST/DELETE /api/v1/ebooks/:id/reviews*` | Wajib Bearer JWT | `CUSTOMER \| ADMIN` | `[ADA]` |
| **Pelanggan / Terotorisasi** | `POST/GET /api/v1/orders*`, `POST /api/v1/orders/:id/cancel`, `GET /api/v1/transactions/my` (`CUSTOMER`), `GET /api/v1/ebooks/:id/access-url` (`CUSTOMER` pemilik / bypass `ADMIN`) | Wajib Bearer JWT | `CUSTOMER` (kecuali bypass `ADMIN` di `access-url`) | `[ADA]` |
| **Demo Test Mode** | `GET/POST /api/v1/payments/demo-qris/*` | Test Mode (`!PAYMENT_GATEWAY_IS_PRODUCTION`) | Publik (terbatas Test Mode) | `[ADA]` |
| **Admin** | `GET /api/v1/admin/ping` & seluruh `/api/v1/admin/*` (dashboard, SAW weights, ebooks + upload-cover/upload-pdf/upload-pdf-url, categories, authors, customers, orders, payments, transactions, reports, accesses, simulate-payment) | Wajib Bearer JWT | `ADMIN` | `[ADA]` |
| **Gateway** | `POST /api/v1/payments/webhook` | `x-callback-token` / HMAC-SHA512 | `PAYMENT_GATEWAY` | `[ADA]` (Test Mode) / `[RENCANA]` (Live) |

---

## 5. Pencegahan IDOR, Akun Nonaktif, & Sinkronisasi `User`

1. **Pencegahan IDOR (`[ADA]`):** Seluruh endpoint pelanggan (`users/me`, `orders`, `transactions/my`, `reviews`, `ebooks/:id/access-url`) menggunakan `req.user.id` hasil verifikasi JWT di backend, bukan parameter `userId` dari klien.
2. **Penolakan Akun Nonaktif (`[ADA]`):** Jika `User.isActive === false` (diatur admin melalui `PATCH /api/v1/admin/customers/:id/status`), `authenticate` menolak permintaan dengan `403 FORBIDDEN` dan mencatat `AUTH_BLOCKED_INACTIVE_USER` ke `audit_logs`.
3. **Sinkronisasi `User` (`POST /api/v1/auth/sync` `[ADA]`):** Upsert berdasarkan `supabaseUserId` dengan role default `CUSTOMER`; payload klien tidak dapat mengubah `role` maupun `isActive`.
4. **Rate Limiting Auth (`[ADA]`):** `sensitiveEndpointLimiter` (`rate-limit.middleware.ts`) sudah terpasang pada `/api/v1/auth`, `/api/v1/admin`, dan `/api/v1/payments` di `app.ts` (serta `apiRateLimiter` pada seluruh `/api/v1`).
5. **Penyimpanan Token Klien (`[ADA]` mobile / `[RENCANA]` web hardening):** Mobile Flutter menyimpan sesi pada `flutter_secure_storage` dengan pemulihan sesi di `dio_client.dart` (`[ADA]`), sedangkan `admin-web` & `pengunjung-web` saat ini masih menyimpan access token pada `localStorage` (`[RENCANA]` evaluasi mitigasi XSS/migrasi non-`localStorage`).
