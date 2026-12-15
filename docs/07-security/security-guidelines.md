# Pedoman Keamanan Pengembangan (`Security Guidelines`)

**Status:** `[ADA]` (aturan proyek pada `AGENTS.md`, `mobile/AGENTS.md`, `.gitignore`, `.githooks/pre-commit`, `scripts/security-check.mjs`, serta implementasi kontrol keamanan pada seluruh endpoint backend, web, dan mobile) | `[RENCANA]` (hardening lanjutan produksi: non-`localStorage` token web, lookup `dbUser.role`, perbaikan celah `BR-ACC-06`, RLS detail Supabase, & audit penetrasi live)

---

## 1. Perlindungan Kredensial dan Environment Variables

1. **Dilarang menaruh secret di repository:** Tidak boleh ada API key, password database, `SUPABASE_SERVICE_ROLE_KEY`, atau secret gateway di dalam kode sumber, dokumen, atau commit Git (`[ADA]` aturan).
2. **Pemisahan Environment Klien vs Server:**
   - Variabel `VITE_*` (`web/admin-web`, `web/pengunjung-web`) disematkan ke bundle JavaScript publik saat build.
   - Aplikasi Flutter (`mobile/ebook_store`) tidak boleh menyimpan kunci privat atau mengakses database/Storage privat secara langsung.
3. **`.env.example` Wajib Non-Rahasia (`[ADA]`):** Tersedia di `backend/.env.example`, `web/admin-web/.env.example`, dan `web/pengunjung-web/.env.example` dengan nilai placeholder.

### Daftar Variabel Sensitif yang Dilarang di Klien (`VITE_*` & Flutter)

| Variabel | Hanya di Backend? | Dilarang di `VITE_*`? | Dilarang di Flutter? | Alasan |
|---|---|---|---|---|
| `DATABASE_URL` | Ya | **Ya** | **Ya** | Kredensial koneksi langsung pooler PostgreSQL |
| `DIRECT_URL` | Ya | **Ya** | **Ya** | Kredensial koneksi direct PostgreSQL untuk migrasi |
| `SUPABASE_SERVICE_ROLE_KEY` | Ya | **Ya** | **Ya** | Memberi akses admin penuh & bypass RLS + baca bucket privat |
| `PAYMENT_GATEWAY_SERVER_KEY` | Ya | **Ya** | **Ya** | Kunci otorisasi API transaksi Payment Gateway |
| `PAYMENT_GATEWAY_WEBHOOK_SECRET` | Ya | **Ya** | **Ya** | Kunci verifikasi signature callback webhook |

### Daftar Variabel Aman untuk `VITE_*` (`[ADA]` di `.env.example`)
- `VITE_API_BASE_URL`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (hanya kunci publik anon, tetap dilindungi otorisasi backend)

---

## 2. Keamanan API, Autentikasi, dan Otorisasi

1. **Validasi Input (`Zod`):** Semua `req.body`, `req.params`, dan `req.query` divalidasi melalui `validate.middleware.ts` + skema Zod seluruh modul serta `sanitizeRequestBody` (`[ADA]`).
2. **Otorisasi di Backend:** Seluruh endpoint admin menggunakan `authenticate` + `authorize('ADMIN')` (`[ADA]`); menyembunyikan menu di UI hanya kosmetik.
3. **Pencegahan IDOR:** Endpoint pelanggan memfilter kepemilikan berdasarkan `req.user.id` (`[ADA]`), bukan ID dari parameter body/query.
4. **SAW Backend-Only (`ADR-0002`):** Bobot dari klien publik ditolak/diabaikan (`[ADA]`).

| Endpoint | Otorisasi | Pencegahan IDOR | Validasi Zod | Status |
|---|---|---|---|---|
| `GET /api/v1/health`, `/auth/public-config`, `/`, `/auth/verified` | Publik | Tidak relevan | — | `[ADA]` |
| `GET /api/v1/admin/ping` | `ADMIN` | Role check server | — | `[ADA]` |
| `POST /api/v1/auth/sync`, `GET/PATCH /api/v1/users/me` | `CUSTOMER` / `ADMIN` | Pakai `req.user.id` | Body (`PATCH` / `POST`) | `[ADA]` |
| `POST/GET /api/v1/orders*`, `POST /api/v1/orders/:id/cancel` | `CUSTOMER` | Filter `userId = req.user.id` | Body, Params, Query | `[ADA]` |
| `GET /api/v1/transactions/my` | `CUSTOMER` | Filter `userId = req.user.id` | Query | `[ADA]` |
| `POST/DELETE /api/v1/ebooks/:id/reviews*` | `CUSTOMER` / `ADMIN` | Pakai `req.user.id` | Body, Params | `[ADA]` |
| `POST /api/v1/payments/webhook` | `x-callback-token` / HMAC-SHA512 | Cek `externalRef` + nominal | Body | `[ADA]` (Test Mode) / `[RENCANA]` (Live) |
| `GET /api/v1/ebooks/:id/access-url` | `CUSTOMER` / bypass `ADMIN` | Cek `EbookAccess(req.user.id, id)` | Params (`uuid`) | `[ADA]` (celah `BR-ACC-06` `[RENCANA]`) |
| Seluruh `/api/v1/admin/*` (termasuk `upload-cover`, `upload-pdf`, `upload-pdf-url`, `authors`, `saw/weights`) | `ADMIN` | Role `ADMIN` di backend | Body, Params, Query | `[ADA]` |

---

## 3. Keamanan Transaksi dan Konten Digital (PDF)

1. **Bucket Privat untuk PDF:** File e-book disimpan di bucket `ebooks-private`; dilarang memakai bucket publik atau URL statis permanen.
2. **Signed URL Berjangka Pendek:** Diterbitkan via `createPrivatePdfSignedUrl` (`[ADA]` helper, default 300 detik) hanya setelah verifikasi `EbookAccess` aktif (`!isRevoked`).
3. **Integritas Harga:** `Order.totalAmount` dan `OrderItem.unitPrice` dihitung dari `Ebook.price` di database.
4. **Verifikasi Pembayaran:** Signature webhook, kecocokan nominal, idempotensi, dan `prisma.$transaction` wajib diterapkan.
5. **Non-Hard-Delete:** E-book yang sudah pernah dibeli tidak boleh dihapus permanen (`isActive = false`).

---

## 4. Keamanan Mobile (`Flutter — ebook_store`)

- Token sesi disimpan menggunakan `flutter_secure_storage` dengan *session recovery* di `dio_client.dart` (`[ADA]`).
- Tidak ada secret di kode Dart atau `--dart-define` (`api_config.dart` hanya menyimpan base URL dan kunci publik anon Supabase `[ADA]`).
- Perhitungan SAW dan validasi otorisasi tetap berada di backend (`[ADA]`).
- Pembacaan PDF dilakukan *in-app* melalui `pdfrx` memakai signed URL sementara dari backend (`[ADA]`).
- `baseUrl` di `api_config.dart` mendukung konfigurasi `--dart-define` untuk lokal/LAN maupun backend HTTPS remote (`[ADA]`).

---

## 5. Keamanan Web (`admin-web` & `pengunjung-web`)

- Tidak ada secret pada `VITE_*` (terverifikasi oleh `scripts/security-check.mjs` `[ADA]`).
- Saat ini klien web masih menyimpan access token Supabase pada `localStorage`; evaluasi/migrasi ke mekanisme non-`localStorage` (`httpOnly` cookie atau *in-memory* + refresh flow) tetap berstatus `[RENCANA]`.
- Penerapan gaya neo-brutalism (`docs/01-design/ui-ux/design.md`) pada `admin-web` murni pada lapisan UI; seluruh aksi admin tetap ditegakkan di backend (`[ADA]`).

---

## 6. Konvensi Kode Aman (`backend/`)

- **ESM Wajib `.js`:** Seluruh import relatif pada file `.ts` wajib memakai ekstensi `.js` (`AGENTS.md`).
- **Query Terparameter:** Gunakan Prisma ORM; hindari string concatenation SQL mentah untuk mencegah SQL Injection.
- **Larangan Evaluasi Dinamis:** Dilarang menggunakan `eval()` atau `new Function()`.
- **Kebersihan Log:** Dilarang mencatat token JWT, password, `SUPABASE_SERVICE_ROLE_KEY`, atau stack trace ke respons klien (`errorHandler` `[ADA]`) maupun log produksi yang tidak tersanitasi.
