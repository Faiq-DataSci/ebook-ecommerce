# Panduan Deploy Permanen — Backend (Render) + Web (Vercel) + Mobile APK

**Status:** `[ADA]` (file konfigurasi `render.yaml`, `web/pengunjung-web/vercel.json`, `web/admin-web/vercel.json`, `trust proxy` backend, dan timeout cold-start web/mobile) | `[RENCANA]` (eksekusi deploy live di dashboard Render & Vercel serta build APK release final)

---

## 1. Arsitektur Deploy

| Layanan | Folder Repo | Platform Gratis | Auto-Deploy dari GitHub |
|---|---|---|---|
| **Backend REST API & SPK SAW** | `backend/` | **Render** (Free Web Service, region Singapore) | Ya (otomatis setiap `git push`) |
| **Website Pengunjung** | `web/pengunjung-web/` | **Vercel** (Free Hobby) | Ya (otomatis setiap `git push`) |
| **Website Admin** *(opsional)* | `web/admin-web/` | **Vercel** (Free Hobby, proyek terpisah) | Ya (otomatis setiap `git push`) |
| **Database & Storage PDF Privat** | — | **Supabase** (tetap pakai proyek saat ini) | — |
| **Aplikasi Mobile Android** | `mobile/ebook_store/` | APK Release / `flutter run` | Build ulang APK hanya bila kode Flutter berubah |

---

## 2. Langkah 1 — Deploy Backend (`backend/`) ke Render

1. Pastikan seluruh perubahan terbaru sudah di-commit & `git push` ke GitHub (pastikan **tidak ada file `.env`** yang ikut ter-push).
2. Buka [render.com](https://render.com) lalu masuk menggunakan akun GitHub (tidak perlu kartu kredit).
3. Pilih **New → Blueprint** dan pilih repositori proyek Anda — Render akan otomatis membaca file [`render.yaml`](../../render.yaml) di root repo.
   *(Atau jika memilih **New → Web Service** manual: Root Directory = `backend`, Build Command = `npm ci --include=dev && npm run build`, Start Command = `npm start`, Health Check Path = `/api/v1/health`.)*
4. Isi Environment Variables berikut di Render Dashboard (ambil nilainya dari `backend/.env` lokal Anda):

| Key | Contoh / Keterangan |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | `10000` |
| `CORS_ORIGINS` | Isi sementara `http://localhost:5173,http://localhost:5174`, lalu perbarui dengan URL Vercel setelah Langkah 2 (mis. `https://bukukita.vercel.app,https://bukukita-admin.vercel.app`) |
| `DATABASE_URL` | URL **Supabase Transaction/Session Pooler (IPv4, port `6543`)** |
| `DIRECT_URL` | URL koneksi langsung Supabase (port `5432`) |
| `SUPABASE_URL` | `https://<PROJECT_REF>.supabase.co` |
| `SUPABASE_ANON_KEY` | Supabase Anon Key (publik) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Role Key (**HANYA di Render backend**) |
| `SUPABASE_EBOOK_BUCKET` | `ebooks-private` |
| `SUPABASE_COVER_BUCKET` | `ebook-covers` |
| `PAYMENT_GATEWAY_PROVIDER` | `xendit` |
| `PAYMENT_GATEWAY_IS_PRODUCTION` | `false` *(untuk Xendit Test Mode)* |
| `PAYMENT_GATEWAY_BASE_URL` | `https://api.xendit.co` |
| `PAYMENT_GATEWAY_SERVER_KEY` | Xendit Secret API Key |
| `PAYMENT_GATEWAY_WEBHOOK_SECRET` | Xendit Callback Verification Token |

5. Setelah status **Live**, uji langsung di browser:
   - `https://<nama-app>.onrender.com/api/v1/health` → harus mengembalikan JSON `{"success":true,...}`
   - `https://<nama-app>.onrender.com/` → harus menampilkan halaman verifikasi **BUKUKITA**

---

## 3. Langkah 2 — Deploy `web/pengunjung-web/` ke Vercel

1. Buka [vercel.com](https://vercel.com) → **Add New → Project** → pilih repositori GitHub yang sama.
2. Pada bagian **Root Directory**, klik **Edit** dan pilih `web/pengunjung-web` *(Vercel akan otomatis membaca [`web/pengunjung-web/vercel.json`](../../web/pengunjung-web/vercel.json))*.
3. Tambahkan **Environment Variables** (semua **publik**, dilarang memasukkan secret backend):

| Key | Nilai |
|---|---|
| `VITE_API_BASE_URL` | `https://<nama-app>.onrender.com/api/v1` |
| `VITE_SUPABASE_URL` | `https://<PROJECT_REF>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase Anon Key (publik) |

4. Klik **Deploy**, lalu salin URL Vercel yang dihasilkan (mis. `https://bukukita.vercel.app`).
5. *(Opsional)* Ulangi hal yang sama dengan **Root Directory** = `web/admin-web` bila ingin men-deploy Admin Web ke Vercel juga.

---

## 4. Langkah 3 — Sambungkan CORS, Supabase Auth & Webhook

1. **Render (`bukukita-backend`) → Environment → `CORS_ORIGINS`:**
   Perbarui menjadi URL Vercel Anda (tanpa garis miring di akhir), contoh:
   ```text
   https://bukukita.vercel.app,https://bukukita-admin.vercel.app
   ```
2. **Supabase Dashboard → Authentication → URL Configuration:**
   - **Site URL:** `https://<nama-app>.onrender.com`
   - **Redirect URLs:** tambahkan `https://<nama-app>.onrender.com/**` dan `https://bukukita.vercel.app/**`
   *(Tautan verifikasi Gmail saat pendaftaran akun mobile sekarang akan langsung membuka halaman hijau BUKUKITA dari HP mana saja tanpa USB/Wi-Fi lokal.)*
3. **Xendit Dashboard → Callbacks / Webhooks *(opsional untuk pembayaran live/test)*:**
   Arahkan QRIS webhook ke `https://<nama-app>.onrender.com/api/v1/payments/webhook`.
4. **Anti-Sleep Render Free *(opsional saat demo/presentasi)*:**
   Buat monitor gratis (mis. **cron-job.org** atau **UptimeRobot**) untuk `GET https://<nama-app>.onrender.com/api/v1/health` setiap 10–14 menit agar server tidak masuk mode sleep.

---

## 5. Langkah 4 — Menghubungkan Mobile (`BUKU KITA`) ke Backend Render

- **Selama tahap perbaikan bug / pengembangan di HP (tanpa kabel/IP Wi-Fi lokal):**
  ```powershell
  flutter run --dart-define=API_BASE_URL=https://<nama-app>.onrender.com/api/v1
  ```
- **Saat siap build APK Release final untuk dibagikan (mis. lewat GitHub Releases):**
  ```powershell
  flutter build apk --release --dart-define=API_BASE_URL=https://<nama-app>.onrender.com/api/v1
  ```
  Output APK berada di `mobile/ebook_store/build/app/outputs/flutter-apk/app-release.apk`.
  *(Karena sudah HTTPS, `usesCleartextTraffic` tidak diperlukan pada build release.)*
