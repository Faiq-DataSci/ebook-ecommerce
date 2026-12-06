# Panduan Deploy Permanen — All-Vercel (Gratis Tanpa Kartu Kredit) + Mobile APK

**Status:** `[ADA]` (file konfigurasi `backend/vercel.json`, `backend/api/index.js`, `web/pengunjung-web/vercel.json`, `web/admin-web/vercel.json`, `render.yaml` opsional, `trust proxy`, serta timeout web/mobile) | `[RENCANA]` (eksekusi deploy live di Vercel Dashboard & build APK release final)

---

## 1. Arsitektur Deploy (100% Gratis Tanpa Kartu Kredit)

| Layanan | Folder Repo | Platform | Auto-Deploy dari GitHub |
|---|---|---|---|
| **Backend REST API & SPK SAW** | `backend/` | **Vercel Hobby** (Serverless Express) | Ya (otomatis setiap `git push`) |
| **Website Pengunjung** | `web/pengunjung-web/` | **Vercel Hobby** (React + Vite SPA) | Ya (otomatis setiap `git push`) |
| **Website Admin** *(opsional)* | `web/admin-web/` | **Vercel Hobby** (proyek terpisah) | Ya (otomatis setiap `git push`) |
| **Database & Storage PDF Privat** | — | **Supabase** (tetap pakai proyek saat ini) | — |
| **Aplikasi Mobile Android (`BUKU KITA`)** | `mobile/ebook_store/` | `flutter run` / APK Release | Build ulang APK hanya bila kode Flutter berubah |

> **Catatan ukuran PDF di Vercel:**
> - **Membaca & mengunduh PDF di Mobile & Website Pengunjung tidak terkena batas 4,5 MB Vercel**, karena PDF diunduh langsung dari **Supabase Storage** melalui Signed URL (backend hanya mengirim teks URL ~300 byte).
> - Batas 4,5 MB Vercel hanya berlaku saat Admin meng-upload file PDF baru > 4,5 MB lewat backend (file ≤ 4 MB normal; file lebih besar dapat diunggah via Supabase Storage / direct signed upload).

---

## 2. Langkah 1 — Commit & Push ke GitHub (`master`)

```powershell
Set-Location 'D:\Semester 3\Sistem Informasi\Project\ebook-ecommerce'
git status --short
git add .
git commit -m "feat: configure all-Vercel deployment for backend and web"
git push origin master
```

---

## 3. Langkah 2 — Deploy Backend (`backend/`) di Vercel

1. Buka [vercel.com](https://vercel.com) → login pakai akun GitHub (**tidak perlu kartu kredit**).
2. Klik **Add New → Project** → import repo **`Faiq-DataSci/ebook-ecommerce`**.
3. Pada **Root Directory**, klik **Edit** lalu pilih **`backend`** *(Vercel otomatis membaca [`backend/vercel.json`](../../backend/vercel.json) dan [`backend/api/index.js`](../../backend/api/index.js))*.
4. Pastikan **Framework Preset** adalah **`Other`**.
5. Buka bagian **Environment Variables**, lalu masukkan semua variabel dari `backend/.env` lokal Anda *(bisa langsung paste file `.env` di Vercel)* dengan penyesuaian berikut:

| Key | Nilai di Vercel (`backend`) |
|---|---|
| `NODE_ENV` | `production` |
| `CORS_ORIGINS` | Sementara `http://localhost:5173,http://localhost:5174` *(update ke URL Vercel web setelah Langkah 3)* |
| `DATABASE_URL` | Salin dari `backend/.env` lokal *(pakai Supabase Pooler port `6543`)* |
| `DIRECT_URL` | Salin dari `backend/.env` lokal |
| `SUPABASE_URL` | Salin dari `backend/.env` lokal |
| `SUPABASE_ANON_KEY` | Salin dari `backend/.env` lokal |
| `SUPABASE_SERVICE_ROLE_KEY` | Salin dari `backend/.env` lokal (**HANYA di proyek backend**) |
| `SUPABASE_EBOOK_BUCKET` | `ebooks-private` |
| `SUPABASE_COVER_BUCKET` | `ebook-covers` |
| `PAYMENT_GATEWAY_PROVIDER` | `xendit` |
| `PAYMENT_GATEWAY_IS_PRODUCTION` | `false` *(untuk Xendit Test Mode / Demo QRIS)* |
| `PAYMENT_GATEWAY_BASE_URL` | `https://api.xendit.co` |
| `PAYMENT_GATEWAY_SERVER_KEY` | Salin dari `backend/.env` lokal |
| `PAYMENT_GATEWAY_WEBHOOK_SECRET` | Salin dari `backend/.env` lokal |

6. Klik **Deploy**, lalu salin URL backend Vercel Anda (mis. `https://bukukita-api.vercel.app`) dan uji di browser:
   - `https://<url-backend>.vercel.app/api/v1/health` → harus mengembalikan JSON `{"success":true,...}`
   - `https://<url-backend>.vercel.app/` → harus menampilkan halaman verifikasi **BUKUKITA**

---

## 4. Langkah 3 — Deploy Website Pengunjung (`web/pengunjung-web/`) di Vercel

1. Masih di Vercel Dashboard → klik **Add New → Project** → import repo **`Faiq-DataSci/ebook-ecommerce`** sekali lagi.
2. Pada **Root Directory**, klik **Edit** lalu pilih **`web/pengunjung-web`** *(otomatis membaca [`web/pengunjung-web/vercel.json`](../../web/pengunjung-web/vercel.json))*.
3. Tambahkan 3 **Environment Variables publik** *(JANGAN masukkan secret backend)*:

| Key | Nilai |
|---|---|
| `VITE_API_BASE_URL` | `https://<url-backend>.vercel.app/api/v1` |
| `VITE_SUPABASE_URL` | `https://<PROJECT_REF>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase Anon Key (publik) |

4. Klik **Deploy**, lalu salin URL web pengunjung Anda (mis. `https://bukukita-web.vercel.app`).
5. *(Opsional)* Ulangi hal yang sama dengan **Root Directory** = `web/admin-web` bila ingin men-deploy Admin Web.

---

## 5. Langkah 4 — Sambungkan CORS & Supabase Auth

1. **Di Vercel proyek `backend` → Settings → Environment Variables → `CORS_ORIGINS`:**
   Ubah nilainya menjadi URL web Vercel Anda (tanpa `/` di akhir), contoh:
   `https://bukukita-web.vercel.app` *(pisahkan dengan koma bila ada admin-web)* → lalu klik **Redeploy** pada tab Deployments.
2. **Di Supabase Dashboard → Authentication → URL Configuration:**
   - **Site URL:** `https://<url-backend>.vercel.app`
   - **Redirect URLs:** tambahkan `https://<url-backend>.vercel.app/**` dan `https://<url-web>.vercel.app/**`
   *(Tautan verifikasi Gmail saat daftar akun mobile akan langsung membuka halaman hijau BUKUKITA dari HP mana saja.)*
3. *(Opsional)* Di **Xendit Dashboard → Webhooks**, arahkan callback QRIS ke `https://<url-backend>.vercel.app/api/v1/payments/webhook`.

---

## 6. Langkah 5 — Uji & Build Aplikasi Mobile (`BUKU KITA`)

- **Pengembangan / uji langsung di HP (bisa dari Wi-Fi apa saja atau 4G/5G tanpa kabel USB):**
  ```powershell
  Set-Location 'D:\Semester 3\Sistem Informasi\Project\ebook-ecommerce\mobile\ebook_store'
  flutter run --dart-define=API_BASE_URL=https://<url-backend>.vercel.app/api/v1
  ```
- **Build APK Release final untuk dibagikan:**
  ```powershell
  flutter build apk --release --dart-define=API_BASE_URL=https://<url-backend>.vercel.app/api/v1
  ```
  File hasil build: `mobile/ebook_store/build/app/outputs/flutter-apk/app-release.apk`.

---

## Lampiran — Alternatif Render (`render.yaml`)
File [`render.yaml`](../../render.yaml) tetap tersedia apabila di kemudian hari Anda ingin memindahkan backend ke Render (memerlukan kartu verifikasi pada sebagian akun baru Render).
