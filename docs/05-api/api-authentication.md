# Autentikasi & Otorisasi API (`API Authentication & Authorization`)

> **Status Dokumen:** `[ADA]` (Dokumentasi autentikasi & otorisasi API; sumber kanonik terbaru ada pada [`docs/02-api/authentication-and-authorization.md`](../02-api/authentication-and-authorization.md) dan [`docs/02-api/api-spec.yaml`](../02-api/api-spec.yaml))
> **Status Implementasi:** `[ADA]` (`authenticate` dengan `authCache` & kill-switch `isActive = false`, `authorize('ADMIN')`, `authorize('CUSTOMER')`, `authorize('CUSTOMER', 'ADMIN')` pada [`auth.middleware.ts`](../../backend/src/middlewares/auth.middleware.ts), seluruh endpoint bisnis/admin, serta halaman callback verifikasi HTML `GET /` & `GET /auth/verified`) | `[RENCANA]` (verifikasi E2E live lintas platform penuh & pembatasan ulasan khusus pembeli sah — Keputusan #6)
> **Referensi:** [`docs/02-api/authentication-and-authorization.md`](../02-api/authentication-and-authorization.md), [`auth.middleware.ts`](../../backend/src/middlewares/auth.middleware.ts)

---

## 1. Sumber Autentikasi & Skema Token

- **Penyedia Autentikasi:** **Supabase Auth** mengelola registrasi, login, verifikasi email, dan penerbitan JWT. Backend Express tidak menyimpan `password_hash`.
- **Skema Header:** `Authorization: Bearer <access_token>`
- **Verifikasi Token di Backend:** Middleware `authenticate` pada `backend/src/middlewares/auth.middleware.ts` memverifikasi token via `supabase.auth.getUser(token)` (dengan `authCache` berbasis hash SHA-256 pada mode non-test), memeriksa kill-switch `User.isActive` di PostgreSQL, dan menyematkan konteks `req.user = { id, email, role }`.
- **Halaman Callback Verifikasi Email (Non-API HTML):** `GET /` dan `GET /auth/verified` (`backend/src/modules/auth/auth-verification-page.ts`) menangani *redirect* verifikasi email Supabase dengan CSP nonce, `Cache-Control: no-store`, pembersihan token URL (`history.replaceState`), dan sinkronisasi otomatis ke `POST /api/v1/auth/sync`.

---

## 2. Alur Autentikasi & Sinkronisasi Profil

1. Klien (`mobile/ebook_store`, `web/admin-web`, `web/pengunjung-web`) dapat mengambil konfigurasi non-rahasia melalui `GET /api/v1/auth/public-config` (`[ADA]`) lalu mendaftar atau masuk melalui Supabase Auth.
2. Supabase menerbitkan JWT access token (dan mengarahkan tautan verifikasi email ke `GET /auth/verified`).
3. Klien mengirim `Authorization: Bearer <access_token>` ke endpoint terproteksi backend.
4. Backend memverifikasi JWT melalui `supabase.auth.getUser(token)` serta mengecek status `isActive` di database.
5. Klien memanggil `POST /api/v1/auth/sync` (`[ADA]`) untuk menyinkronkan profil `User` (`supabaseUserId`, `email`, `fullName`, `phone`) ke PostgreSQL dengan role default `CUSTOMER`.

---

## 3. Otorisasi Berbasis Peran (`RBAC`), Pencegahan IDOR & Proteksi Data

- **RBAC di Backend (`[ADA]` di `auth.middleware.ts`):**
  - `authorize('ADMIN')` menolak user non-Admin dengan `403 FORBIDDEN`.
  - `authorize('CUSTOMER')` membatasi endpoint khusus Pelanggan (pesanan & transaksi pelanggan).
  - `authorize('CUSTOMER', 'ADMIN')` digunakan pada endpoint bersama (profil & ulasan).
  - Token tidak ada / tidak valid / kedaluwarsa mengembalikan `401 UNAUTHENTICATED`.
  - Akun nonaktif (`isActive = false`) mengembalikan `403 FORBIDDEN` (`[ADA]` pada `authenticate` mode non-test, `EbookAccessService`, dan `ReviewService`).
- **Pencegahan IDOR:** Endpoint milik pelanggan (`/orders/me`, `/orders/:id`, `/orders/:id/cancel`, `/ebooks/:id/access-url`, `/transactions/my`) memverifikasi kepemilikan memakai `req.user.id` dari token JWT, bukan menerima `userId` dari request body/query klien.
- **Proteksi Data:** Pesan gagal autentikasi bersifat generik agar tidak membocorkan keberadaan akun, serta peristiwa keamanan dicatat melalui `recordSecurityEvent` (`audit-logger.ts`).

---

## 4. Tabel Otorisasi per Kelompok Endpoint

| Endpoint | Authentication | Role | Status |
| :--- | :--- | :--- | :--- |
| `GET /`, `GET /auth/verified` *(HTML callback non-API)* | Tidak diperlukan | Publik | `[ADA]` |
| `GET /api/v1/health`, `GET /api/v1/auth/public-config` | Tidak diperlukan | Publik | `[ADA]` |
| `GET /api/v1/categories`, `GET /api/v1/ebooks`, `GET /api/v1/ebooks/:id`, `GET /api/v1/ebooks/:id/reviews` | Tidak diperlukan | Publik | `[ADA]` |
| `GET /api/v1/recommendations/saw` | Tidak diperlukan | Publik | `[ADA]` |
| `POST /api/v1/auth/sync`, `GET/PATCH /api/v1/users/me` | Wajib (Bearer JWT) | `CUSTOMER` / `ADMIN` | `[ADA]` |
| `POST /api/v1/ebooks/:id/reviews`, `DELETE /api/v1/ebooks/:id/reviews/me` | Wajib (Bearer JWT) | `CUSTOMER` / `ADMIN` | `[ADA]` |
| `POST /api/v1/orders`, `GET /api/v1/orders/me`, `GET /api/v1/orders/:id`, `POST /api/v1/orders/:id/cancel` | Wajib (Bearer JWT) | `CUSTOMER` (pemilik) | `[ADA]` |
| `GET /api/v1/transactions/my` | Wajib (Bearer JWT) | `CUSTOMER` (pemilik) | `[ADA]` |
| `GET /api/v1/ebooks/:id/access-url` | Wajib (Bearer JWT) | `CUSTOMER` (`EbookAccess` aktif) atau `ADMIN` (bypass) | `[ADA]` |
| `POST /api/v1/payments/webhook` | Tanpa JWT; wajib `x-callback-token` (Xendit) atau `x-webhook-signature` (HMAC-SHA512) | `PAYMENT_GATEWAY` | `[ADA]` |
| `GET /api/v1/payments/demo-qris/status`, `POST /api/v1/payments/demo-qris/{lookup,pay}` | Tanpa JWT *(diblokir `403 DEMO_PAYMENT_DISABLED` pada `production`)* | Demo / Sandbox | `[ADA]` |
| `GET /api/v1/admin/ping` & seluruh `/api/v1/admin/*` | Wajib (Bearer JWT) | `ADMIN` | `[ADA]` |

> **Catatan Rute Rancangan Awal:** Endpoint terpisah `POST /api/v1/payments` dan `GET /api/v1/payments/:id` tidak dibuat terpisah pada implementasi aktual (tetap `[RENCANA]` bila dibutuhkan di masa depan); inisiasi pembayaran QRIS tergabung di `POST /api/v1/orders` dan pemantauan status menggunakan `GET /api/v1/orders/:id`.
