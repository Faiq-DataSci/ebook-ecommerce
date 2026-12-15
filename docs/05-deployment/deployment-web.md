# Panduan Deployment Web (`Admin Web & Pengunjung Web`)

**Status:** `[ADA]` (kedua aplikasi Vite + React 19 + TypeScript 6, manifest SPA rewrite di root [`vercel.json`](../../vercel.json) & `web/*/vercel.json`, subpath `/admin/` pada `admin-web`, `@vercel/analytics` & `@vercel/speed-insights` 8 Des, serta `.env.example`) | `[RENCANA]` (verifikasi domain produksi live & otomatisasi build/E2E di CI)  
**Target Kode:** `web/admin-web/` dan `web/pengunjung-web/`  
**Referensi Utama:** [`web/admin-web/package.json`](../../web/admin-web/package.json), [`web/pengunjung-web/package.json`](../../web/pengunjung-web/package.json), [`AGENTS.md`](../../AGENTS.md).

---

## 1. Perbandingan Konfigurasi Aktual Kedua Aplikasi Web (`[ADA]`)

| Aspek | `web/admin-web` | `web/pengunjung-web` |
|---|---|---|
| **Framework & Bundler** | React `^19.3.1`, Vite `^8.3.6`, TypeScript `^6.0.3` (`base: '/admin/'`) | React `^19.3.1`, Vite `^8.3.6`, **TypeScript `^6.0.3`** (`base: '/'`, 92 `.tsx`, 34 `.ts`, 0 `.jsx`) |
| **Telemetri & Fitur Web** | `@vercel/analytics ^2.0.1`, `@vercel/speed-insights ^2.1.1` (8 Des), upload PDF via `/admin/ebooks/upload-pdf-url` (7 Des) | `@vercel/analytics ^2.0.1`, `@vercel/speed-insights ^2.1.1` (8 Des), 13 rute, `pdfjs-dist`, `gsap`, `AppDownloadSection` (APK) |
| **Linter & Typecheck** | ESLint `^10.14.0` (`npm run lint`), `npm test` (`scripts/test-*.mjs`) | ESLint `^10.14.0` (`npm run lint`), `npm run typecheck` |
| **Skrip Build (`package.json`)** | `tsc --noEmit -p tsconfig.app.json && tsc --noEmit -p tsconfig.node.json && vite build` | `tsc --noEmit -p tsconfig.app.json && tsc --noEmit -p tsconfig.node.json && vite build` |
| **Output & Manifest SPA** | `dist/`, root `vercel.json` (`/admin/(.*)` -> `/admin/index.html`) & `web/admin-web/vercel.json` | `dist/`, root `vercel.json` (`/((?!_vercel/).*)` -> `/index.html`) & `web/pengunjung-web/vercel.json` |
| **Template Environment** | `web/admin-web/.env.example` (`[ADA]`) | `web/pengunjung-web/.env.example` (`[ADA]`, + 4 env APK opsional) |

---

## 2. Variabel Lingkungan Build (`VITE_*`)

Kedua aplikasi memiliki template `.env.example` (`[ADA]`) berisi:

- `VITE_API_BASE_URL` (contoh lokal: `http://localhost:3000/api/v1`; pada Vercel Multi-Services otomatis fallback ke `/api/v1` same-origin; atau `https://<domain-backend>/api/v1`)
- `VITE_SUPABASE_URL` (`https://<PROJECT_REF>.supabase.co`)
- `VITE_SUPABASE_ANON_KEY` (*anon/publishable key* Supabase untuk klien)
- Khusus `web/pengunjung-web/.env.example` (opsional, untuk seksi unduh APK Android `[ADA]`): `VITE_ANDROID_APK_URL`, `VITE_ANDROID_APP_VERSION`, `VITE_ANDROID_APK_FILENAME`, `VITE_ANDROID_APK_SIZE`.

**Aturan Keamanan Wajib (`AGENTS.md` & `security-guidelines.md`):**
- Seluruh variabel berawalan `VITE_` **disematkan ke bundle JavaScript publik** saat `vite build` dijalankan.
- **Dilarang keras** menaruh `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `PAYMENT_GATEWAY_SERVER_KEY`, atau secret apa pun pada `VITE_*` (dipindai oleh `scripts/security-check.mjs` `[ADA]`).

---

## 3. Target Hosting & Konfigurasi Rilis (`[ADA]` Manifest / `[RENCANA]` Domain Produksi Live)

1. **Hosting Statis / CDN (`[ADA]` manifest / `[RENCANA]` live):**
   - Root [`vercel.json`](../../vercel.json) mengonfigurasi Multi-Services satu domain (`admin-web` pada `/admin/*`, `pengunjung-web` pada `/`, `bukukita-backend` pada `/api/*` & `/auth/verified`), disertai header keamanan `nosniff`, `DENY`, dan `strict-origin-when-cross-origin` (`[ADA]`). Verifikasi URL produksi live & uji E2E live `admin-web` tetap `[RENCANA]`.
2. **SPA Routing Fallback (`[ADA]`):**
   - Rewrite SPA sudah dikonfigurasi di root `vercel.json` dan `web/*/vercel.json`: `/admin/(.*)` -> `/admin/index.html` untuk `admin-web`, serta **`/((?!_vercel/).*)`** -> `/index.html` untuk `pengunjung-web` agar endpoint `/_vercel/insights/*` dan `/_vercel/speed-insights/*` tetap lolos.
3. **Kesesuaian CORS Backend (`[ADA]` mekanisme / `[RENCANA]` domain final):**
   - `backend/src/app.ts` membaca `CORS_ORIGINS` dan otomatis menggabungkan `VERCEL_URL` / `VERCEL_PROJECT_PRODUCTION_URL`; domain kustom produksi tetap wajib didaftarkan pada `CORS_ORIGINS` (`[RENCANA]`).
4. **Otorisasi Admin (`AGENTS.md` — `[ADA]`):**
   - Menyembunyikan menu atau halaman di `admin-web` hanya bersifat kosmetik; proteksi sesungguhnya ditegakkan oleh backend pada seluruh endpoint `/api/v1/admin/*` (`ADMIN`).
5. **Label Data Simulasi (`AGENTS.md` — `[ADA]`):**
   - Seluruh data fallback simulasi di UI web diberi label `"DATA SIMULASI"`; evaluasi penghapusan total fallback simulasi pada layanan operasional produksi tetap `[RENCANA]`.
