# Manajemen Environment Variables Deployment

**Status:** `[ADA]` (skema Zod + `.superRefine` produksi di `backend/src/config/env.ts`, file `.env.example` backend/web, & `--dart-define` `api_config.dart` mobile) | `[RENCANA]` (pengisian nilai produksi final pada manajer secret hosting)  
**Referensi Utama:** [`backend/src/config/env.ts`](../../backend/src/config/env.ts), [`backend/.env.example`](../../backend/.env.example), [`web/admin-web/.env.example`](../../web/admin-web/.env.example), [`web/pengunjung-web/.env.example`](../../web/pengunjung-web/.env.example).

---

## 1. Inventaris Variabel Lingkungan Backend (`backend/src/config/env.ts`)

Seluruh variabel di bawah ini diverifikasi langsung dari skema Zod (`envSchema`) pada `backend/src/config/env.ts` (`[ADA]`):

| Nama Variabel | Wajib / Opsional di Zod | Default Aktual | Kegunaan | Sifat |
|---|---|---|---|---|
| `PORT` | Opsional (`coerce.number`) | `3000` | Port HTTP server Express | Non-secret |
| `NODE_ENV` | Opsional (`development` / `test` / `production`) | `development` | Mode runtime Express | Non-secret |
| `CORS_ORIGINS` | Opsional (`string`) | `http://localhost:5173,http://localhost:5174` | Daftar origin web yang diizinkan CORS (dipisah koma) | Non-secret |
| `DATABASE_URL` | Opsional lokal; **wajib di `production`** (`.superRefine`) | — | Connection string PostgreSQL pooler port `6543` (`?pgbouncer=true`) | **SECRET** |
| `DIRECT_URL` | Opsional di schema (wajib saat migrasi CLI) | — | Connection string PostgreSQL direct port `5432` untuk Prisma CLI | **SECRET** |
| `SUPABASE_URL` | Opsional lokal; **wajib di `production`** (`.superRefine`) | — | URL proyek Supabase (`https://PROJECT_REF.supabase.co`) | Non-secret |
| `SUPABASE_ANON_KEY` | Opsional di schema | — | Anon/public key Supabase untuk auth publik & `/auth/public-config` | Publik terbatas |
| `SUPABASE_SERVICE_ROLE_KEY` | Opsional lokal; **wajib di `production`** (`.superRefine`) | — | Kunci admin penuh Supabase (akses bucket privat & bypass RLS) | **SECRET KRITIS** |
| `SUPABASE_EBOOK_BUCKET` | Opsional (`min(1)`) | `ebooks-private` | Nama bucket privat penyimpanan file PDF | Non-secret |
| `SUPABASE_COVER_BUCKET` | Opsional (`min(1)`) | `ebook-covers` | Nama bucket publik penyimpanan gambar sampul e-book | Non-secret |
| `PAYMENT_GATEWAY_PROVIDER` | Opsional (`enum(['xendit'])`) | `xendit` | Penyedia payment gateway aktif | Non-secret |
| `PAYMENT_GATEWAY_IS_PRODUCTION` | Opsional (`boolean`) | `false` | Menentukan mode Test (`false`) vs Xendit Live (`true`) | Non-secret |
| `PAYMENT_GATEWAY_BASE_URL` | Opsional (`url`) | — (`https://api.xendit.co` di `render.yaml`) | Base URL API payment gateway | Non-secret |
| `PAYMENT_GATEWAY_SERVER_KEY` | Opsional lokal; **wajib di `production`** (`.superRefine`) | — | Server key API Payment Gateway (Xendit Dynamic QRIS) | **SECRET KRITIS** |
| `PAYMENT_GATEWAY_WEBHOOK_SECRET` | Opsional di schema (wajib untuk verifikasi webhook) | — | Secret verifikasi `x-callback-token` / HMAC-SHA512 webhook gateway | **SECRET KRITIS** |

> **Catatan Audit Dokumen Lama:** Implementasi aktual di `backend/src/config/env.ts` (`[ADA]`) menggunakan **Supabase Auth** (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`), bukan `JWT_SECRET`.

> **Validasi Mode Produksi (`[ADA]`):** `backend/src/config/env.ts:73-94` sudah menerapkan `.superRefine` yang menolak startup bila `NODE_ENV === 'production'` dan salah satu dari `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, atau `PAYMENT_GATEWAY_SERVER_KEY` kosong. *(Penambahan `PAYMENT_GATEWAY_WEBHOOK_SECRET` ke daftar wajib `.superRefine` bila webhook aktif penuh di produksi disarankan `[RENCANA]`.)*

---

## 2. Inventaris Variabel Lingkungan Frontend Web (`VITE_*`)

Berlaku untuk `web/admin-web/.env.example` dan `web/pengunjung-web/.env.example` (`[ADA]`):

| Nama Variabel | Contoh Lokal (`[ADA]`) | Contoh Produksi (`[RENCANA]`) | Sifat |
|---|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3000/api/v1` | `/api/v1` (same-origin Vercel) atau `https://api.domain-anda.tld/api/v1` | Publik (tertanam di bundle) |
| `VITE_SUPABASE_URL` | `https://PROJECT_REF.supabase.co` | `https://<PROJECT_REF_PROD>.supabase.co` | Publik |
| `VITE_SUPABASE_ANON_KEY` | `ganti_dengan_supabase_anon_key` | `<anon_key_proyek_prod>` | Publik (terbatas RLS) |
| `VITE_ANDROID_APK_URL`, `VITE_ANDROID_APP_VERSION`, `VITE_ANDROID_APK_FILENAME`, `VITE_ANDROID_APK_SIZE` | Opsional di `pengunjung-web/.env.example` | Override tautan & metadata unduh APK Android | Publik |

---

## 3. Konfigurasi Lingkungan Mobile (`mobile/ebook_store/`) `[ADA]`

- Tidak menggunakan file `.env` berbasis Vite.
- Konfigurasi `API_BASE_URL` dan parameter publik non-secret telah diimplementasikan pada `lib/core/config/api_config.dart` dengan dukungan `--dart-define` saat `flutter run` / `flutter build` (`[ADA]`).
- Nilai target: `http://10.0.2.2:3000/api/v1` (emulator Android), `http://<IP_LAN>:3000/api/v1` (perangkat fisik lokal), dan `https://<domain-backend>/api/v1` (staging/produksi).

---

## 4. Aturan Pengelolaan `.env` & Secret

1. `.gitignore` di root repository wajib mengabaikan `.env` dan `.env.*` (kecuali `!.env.example`).
2. Dilarang menaruh kredensial nyata, token JWT, `DATABASE_URL` berpassword, atau `SUPABASE_SERVICE_ROLE_KEY` di dalam dokumentasi, kode sumber, atau commit Git.
3. Di lingkungan produksi, seluruh secret disuntikkan melalui *Environment Variables Manager* platform hosting (bukan dengan mengunggah file `.env` ke server).
