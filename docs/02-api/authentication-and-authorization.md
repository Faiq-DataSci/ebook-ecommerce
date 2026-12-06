# Authentication and Authorization

**Status:** `[ADA]` (middleware `authenticate` & `authorize` dengan verifikasi Supabase Auth, kill-switch `User.isActive` di PostgreSQL, `authCache`, audit log keamanan, endpoint `POST /api/v1/auth/sync` & `GET /api/v1/auth/public-config`, serta proteksi seluruh rute bisnis & `/api/v1/admin/*`) | `[RENCANA]` (audit penetrasi runtime live & penyimpanan token *secure storage* penuh di seluruh target produksi)

---

## 1. Batas Tanggung Jawab: Supabase Auth vs Backend

Sesuai Keputusan #2 (`[ADA]`) di [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md):
- **Supabase Auth** bertanggung jawab penuh atas registrasi akun, verifikasi kredensial login (`email` + `password`), reset password, dan penerbitan **Access Token (JWT)** beserta **Refresh Token**.
- **Backend Express (`backend/`)** tidak menyimpan `password_hash` dan tidak menyediakan endpoint login/register password lokal. Backend memverifikasi **Bearer JWT** pada setiap permintaan terproteksi melalui `supabase.auth.getUser(token)` dan menegakkan **RBAC** (`CUSTOMER` / `ADMIN`).

---

## 2. Alur Token & Verifikasi JWT (`[ADA]`)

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
    API->>SA: getUser(token) [ADA di auth.middleware.ts]
    alt Token tidak ada / tidak valid / kedaluwarsa
        SA-->>API: Error / User null
        API-->>C: 401 Unauthorized (UNAUTHENTICATED)
    else Token valid
        SA-->>API: User claims (id, email, app_metadata.role)
        API->>DB: Cek User.isActive (kill-switch) & sinkronkan via /auth/sync [ADA]
        alt Role tidak mencukupi atau isActive == false
            API-->>C: 403 Forbidden
        else Terotorisasi
            API-->>C: 200 / 201 OK
        end
    end
```

### Status Mekanisme Saat Ini
1. **Pengambilan & Verifikasi Bearer JWT (`[ADA]`):** `authenticate` di `auth.middleware.ts` memeriksa header `Authorization: Bearer <token>`, memanggil `getSupabaseAdmin().auth.getUser(token)` (dengan TTL `authCache` berbasis hash SHA-256 token di luar lingkungan test), dan mengisi `req.user = { id, email, role }`.
2. **Penentuan Role & Kill-Switch `isActive` (`[ADA]`):** `auth.middleware.ts` membaca `data.user.app_metadata?.role` (`'ADMIN'` atau default `'CUSTOMER'`) serta memeriksa `prisma.user.findUnique` untuk langsung menolak akun dengan `isActive = false` (`403 FORBIDDEN`) dan mencatatnya di `AuditLog`. Sinkronisasi profil ke tabel `users` berjalan melalui `POST /api/v1/auth/sync`.
3. **Middleware `authorize(...allowedRoles)` (`[ADA]`):** Memastikan `req.user` ada (`401 UNAUTHENTICATED`) dan `allowedRoles.includes(req.user.role)` (`403 FORBIDDEN`).

---

## 3. Perbedaan `401 Unauthorized` vs `403 Forbidden`

| HTTP Status | Makna | Kondisi Pemicu |
|---|---|---|
| **`401 Unauthorized`** | Autentikasi gagal / belum teridentifikasi | Header `Authorization: Bearer ...` tidak ada, format salah, token tidak valid, atau token kedaluwarsa. |
| **`403 Forbidden`** | Terautentikasi, tetapi tidak berhak | Role `CUSTOMER` mengakses `/api/v1/admin/*`, akun nonaktif (`isActive = false`), Pelanggan mengakses `Order`/`Payment` milik orang lain, atau meminta PDF tanpa `EbookAccess` aktif. |

---

## 4. Matriks Endpoint Publik vs Terproteksi

| Kategori Akses | Contoh Endpoint | Autentikasi | Role Minimum | Status |
|---|---|---|---|---|
| **Publik** | `GET /api/v1/health`, `GET /api/v1/auth/public-config` | Tidak wajib | Publik | `[ADA]` |
| **Publik** | `GET /api/v1/categories`, `GET /api/v1/ebooks`, `GET /api/v1/ebooks/{id}`, `GET /api/v1/ebooks/{id}/reviews` | Tidak wajib | Publik | `[ADA]` |
| **Publik** | `GET /api/v1/recommendations/saw` | Tidak wajib | Publik | `[ADA]` |
| **Customer / Admin** | `POST /api/v1/auth/sync`, `GET/PATCH /api/v1/users/me`, `POST /api/v1/ebooks/{id}/reviews`, `DELETE /api/v1/ebooks/{id}/reviews/me` | Wajib Bearer JWT | `CUSTOMER \| ADMIN` | `[ADA]` |
| **Customer** | `POST/GET /api/v1/orders*`, `GET /api/v1/transactions/my`, `GET /api/v1/ebooks/{id}/access-url` | Wajib Bearer JWT | `CUSTOMER` | `[ADA]` |
| **Admin** | `GET /api/v1/admin/ping` & seluruh `/api/v1/admin/*` | Wajib Bearer JWT | `ADMIN` | `[ADA]` |
| **Payment Gateway** | `POST /api/v1/payments/webhook` | **Tidak** pakai JWT; wajib `x-callback-token` Xendit / HMAC-SHA512 | Payment Gateway | `[ADA]` |

---

## 5. Aturan Keamanan Token & Larangan Secret

1. **Dilarang menaruh secret di klien:** `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, dan *webhook secret* dilarang keras dimasukkan ke variabel `VITE_*` (`web/admin-web`, `web/pengunjung-web`) maupun kode Flutter (`mobile/ebook_store`).
2. **Penyimpanan Token di Klien:** Aplikasi mobile Flutter menyimpan token sesi pada penyimpanan aman (`flutter_secure_storage` `[ADA]` di `mobile/ebook_store/pubspec.yaml`), bukan log konsol atau teks polos yang dibagikan bebas.
3. **Otorisasi Backend-Only:** Menyembunyikan menu admin di UI bukan kontrol keamanan; seluruh penegakan role wajib berjalan di `backend/`.
