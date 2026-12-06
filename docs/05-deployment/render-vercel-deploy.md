# Panduan Deploy — Vercel Multi-Services (1 Proyek, 1 Domain, Gratis Tanpa Kartu Kredit)

**Status:** `[ADA]` (root [`vercel.json`](../../vercel.json) dengan 3 service: `bukukita-backend`, `admin-web`, `pengunjung-web`; subpath `/admin/` pada `admin-web`; auto-same-origin `/api/v1` & auto-CORS Vercel) | `[RENCANA]` (deploy live di Vercel Dashboard & build APK release final)

---

## 1. Arsitektur Satu Domain di Vercel Services

Semua layanan backend dan web di-deploy sebagai **satu proyek Vercel** dari root repositori pada satu domain HTTPS bersama (mis. `https://bukukita.vercel.app`):

| Service | Root Directory | Framework | Rute Publik | Keterangan |
|---|---|---|---|---|
| `bukukita-backend` | `backend` | Express (`src/app.ts` → native `.mjs`) | `/api/(.*)`, `/auth/verified` | REST API, SPK SAW, Signed URL PDF, & callback verifikasi Gmail |
| `admin-web` | `web/admin-web` | Vite (`base: '/admin/'`) | `/admin`, `/admin/(.*)` | Konsol Admin (login di `/admin/login`, dashboard di `/admin/dashboard`) |
| `pengunjung-web` | `web/pengunjung-web` | Vite (`base: '/'`) | `/(.*)` | Storefront pengunjung (Beranda, Katalog, Pustaka, Akun, Checkout) |

- **Bindings antar-service internal:** Tidak diperlukan (`0` binding) karena kedua aplikasi Vite berjalan di browser (client-side SPA) yang mengakses `/api/v1` pada origin yang sama, dan `bukukita-backend` adalah satu-satunya service server-side.
- **Database & Storage PDF Privat:** Tetap di proyek **Supabase** yang ada sekarang.

---

## 2. Langkah Deploy di Vercel Dashboard

1. **Commit & push** ke GitHub (`master`):
   ```powershell
   Set-Location 'D:\Semester 3\Sistem Informasi\Project\ebook-ecommerce'
   git add -A
   git commit -m "feat: configure Vercel multi-services deployment for backend, admin-web, and pengunjung-web"
   git push origin master
   ```
2. Di **Vercel Dashboard** → buka proyek Anda (atau buat baru dari repo `Faiq-DataSci/ebook-ecommerce`):
   - **Settings → General → Root Directory:** pastikan **kosong / `.` (root repositori)** agar Vercel membaca root `vercel.json`.
   - **Settings → Build and Deployment:** pastikan tidak ada override manual pada Build Command / Output Directory (biarkan mengikuti `vercel.json`).
3. **Settings → Environment Variables** (semua variabel dibagikan ke proyek; nilai dengan prefix `VITE_` hanya boleh berisi data publik):
   - **Backend (server-only, JANGAN beri prefix `VITE_`):**
     `NODE_ENV=production`, `DATABASE_URL` *(Supabase Pooler port `6543`)*, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_EBOOK_BUCKET=ebooks-private`, `SUPABASE_COVER_BUCKET=ebook-covers`, `PAYMENT_GATEWAY_PROVIDER=xendit`, `PAYMENT_GATEWAY_IS_PRODUCTION=false`, `PAYMENT_GATEWAY_BASE_URL=https://api.xendit.co`, `PAYMENT_GATEWAY_SERVER_KEY`, `PAYMENT_GATEWAY_WEBHOOK_SECRET`, `CORS_ORIGINS=https://<domain-anda>.vercel.app`.
   - **Frontend publik (`pengunjung-web` & `admin-web`):**
     `VITE_API_BASE_URL=/api/v1` *(opsional, otomatis `/api/v1` pada domain non-localhost)*, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
4. Klik **Deploy / Redeploy**, lalu verifikasi 4 URL pada domain Anda:
   - `https://<domain-anda>.vercel.app/` → Storefront **BUKU KITA** (`pengunjung-web`)
   - `https://<domain-anda>.vercel.app/admin` → Konsol Admin (`admin-web`)
   - `https://<domain-anda>.vercel.app/api/v1/health` → JSON `{"success":true,"data":{"status":"ok",...}}`
   - `https://<domain-anda>.vercel.app/auth/verified` → Halaman konfirmasi email **BUKU KITA**

---

## 3. Konfigurasi Supabase Auth & Mobile (`BUKU KITA`)

1. **Supabase Dashboard → Authentication → URL Configuration:**
   - **Site URL:** `https://<domain-anda>.vercel.app/auth/verified`
   - **Redirect URLs:** `https://<domain-anda>.vercel.app/**`
2. **Mobile Flutter (`mobile/ebook_store/`):**
   ```powershell
   # Uji di HP lewat jaringan mana saja (Wi-Fi / 4G / 5G)
   flutter run --dart-define=API_BASE_URL=https://<domain-anda>.vercel.app/api/v1

   # Build APK Release final
   flutter build apk --release --dart-define=API_BASE_URL=https://<domain-anda>.vercel.app/api/v1
   ```

---

## 4. Uji Lokal Multi-Service dengan Vercel CLI
```powershell
vercel dev
```
Perintah ini menjalankan ketiga service secara bersamaan pada satu origin lokal sesuai root `vercel.json`.
