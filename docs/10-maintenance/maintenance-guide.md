# Panduan Pemeliharaan (`Maintenance Guide`)

**Status:** `[ADA]` (seluruh 4 lapisan aplikasi, 4 migrasi Prisma, `AuditLog`, `scripts/security-check.mjs`, manifest `vercel.json`/`render.yaml`, `@vercel/analytics` & `@vercel/speed-insights`, serta perintah build/test/health) | `[RENCANA]` (eksekusi jadwal pemeliharaan rutin pasca-rilis produksi, APM/alerting, & backup/restore operasional)  
**Referensi Utama:** [`AGENTS.md`](../../AGENTS.md), [`CHANGELOG.md`](../../CHANGELOG.md), [`SECURITY.md`](../../SECURITY.md), [`docs/05-deployment/deployment-checklist.md`](../05-deployment/deployment-checklist.md), [`docs/07-security/security-guidelines.md`](../07-security/security-guidelines.md).

---

## 1. Tujuan & Lingkup Pemeliharaan

Panduan ini menjadi acuan operasional pasca-rilis untuk menjaga keandalan, keamanan, integritas data, dan kesiapan seluruh komponen sistem **E-Commerce E-Book & SPK (SAW)**:

- **Backend API:** Node.js + Express 5 + TypeScript ESM + Zod + Prisma 7 (`backend/`).
- **Aplikasi Web:** Admin Web (`web/admin-web/`, TypeScript + Vite, subpath `/admin/`) dan Web Pengunjung (`web/pengunjung-web/`, TypeScript + Vite, 13 rute).
- **Aplikasi Mobile:** Flutter Android (`mobile/ebook_store/`, Riverpod + Dio + `pdfrx`, 10 modul fitur).
- **Database & Storage:** PostgreSQL Supabase (pooler port `6543` runtime, direct port `5432` migrasi), Supabase Auth, dan Supabase Storage bucket privat (`ebooks-private`) + sampul publik (`ebook-covers`).
- **Layanan Eksternal:** Payment Gateway (Xendit Dynamic QRIS — Test Mode `[ADA]` / Live `[RENCANA]`) beserta callback webhook.

> **Catatan Status:** Seluruh implementasi kode 4 lapisan, 4 migrasi SQL Prisma, `AuditLog`, kontrol keamanan, manifest `vercel.json`/`render.yaml`, serta `@vercel/analytics` & `@vercel/speed-insights` telah berstatus `[ADA]` per commit `980c584` (13 Des 2026). Seluruh jadwal dan prosedur operasional pasca-rilis produksi di bawah ini tetap berstatus `[RENCANA]`.

---

## 2. Jadwal Pemeliharaan Rutin (`[RENCANA]`)

| Frekuensi | Aktivitas | Komponen | Penanggung Jawab | Status |
|---|---|---|---|---|
| **Harian** | Cek endpoint `GET /api/v1/health` (`[ADA]`), pantau error log `5xx`, dan cek monitoring uptime | Backend, Web, Database | DevOps / On-Call | `[RENCANA]` |
| **Mingguan** | Audit dependensi (`npm audit`, `flutter pub outdated`), verifikasi backup database terbaru, dan review tren error | Backend, Web, Mobile, Database | Backend / DevOps | `[RENCANA]` |
| **Bulanan** | Rotasi secret sesuai kebijakan keamanan, review metrik performa & ukuran storage, serta sinkronisasi status `[ADA]`/`[RENCANA]` di `docs/` | Seluruh Sistem & Dokumentasi | Security / Tech Lead | `[RENCANA]` |
| **Per Rilis** | Jalankan full regression test, pemindaian secret, backup database pra-migrasi, serta perbarui `CHANGELOG.md` | Seluruh Komponen | Tim Pengembang & QA | `[RENCANA]` |

---

## 3. Rincian Aktivitas Pemeliharaan Rutin

### 1. Audit Keamanan & Dependensi (`[RENCANA]`)
- Jalankan `npm audit` pada `backend/`, `web/admin-web/`, dan `web/pengunjung-web/` (`[RENCANA]`).
- Jalankan `flutter pub outdated` pada `mobile/ebook_store/` (`[RENCANA]`).
- Pantau *Dependabot alerts* dan *Secret scanning* pada repository GitHub (`[RENCANA]`).
- Tinjau CVE terkait dependensi inti: Express 5, Prisma 7, Zod, React, dan Flutter SDK (`[RENCANA]`).

### 2. Rotasi Kredensial (`[RENCANA]`)
- Rotasi berkala `SUPABASE_SERVICE_ROLE_KEY` pada environment backend (`[RENCANA]`).
- Rotasi berkala `PAYMENT_GATEWAY_SERVER_KEY` dan `PAYMENT_GATEWAY_WEBHOOK_SECRET` sesuai jadwal keamanan (`[RENCANA]`).
- Segera cabut (*revoke*) dan ganti kredensial apabila terindikasi atau dicurigai bocor sesuai [`maintenance-security.md`](./maintenance-security.md) (`[RENCANA]`).

> **Catatan Sinkronisasi:** Backend proyek ini menggunakan **Supabase Auth** (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) yang tervalidasi di [`backend/src/config/env.ts`](../../backend/src/config/env.ts) (`[ADA]`), sehingga tidak menggunakan variabel `JWT_SECRET` kustom.

### 3. Pemeliharaan Database (`[RENCANA]`)
- **Scheduled job pesanan kedaluwarsa:** Ubah `Order` berstatus `PENDING` yang melewati `expiresAt` menjadi `EXPIRED` tanpa menyentuh pesanan `PAID`, `FAILED`, atau `CANCELLED` (`[RENCANA]`).
- **Backup pra-migrasi:** Pastikan backup otomatis PostgreSQL Supabase aktif dan lakukan snapshot manual sebelum menjalankan migrasi skema (`[RENCANA]`).
- **Optimasi query:** Lakukan `VACUUM` / `ANALYZE` berkala dan evaluasi indeks pada tabel transaksional (`orders`, `payments`, `transactions`, `ebook_accesses`) (`[RENCANA]`).

### 4. Sinkronisasi Dokumentasi (`[ADA]` Aturan)
- Setiap perubahan skema Prisma, endpoint API, environment variables, atau keputusan arsitektur wajib memperbarui dokumen terkait di `docs/` (`[ADA]` pada [`AGENTS.md`](../../AGENTS.md) & [`CONTRIBUTING.md`](../../CONTRIBUTING.md)).
- Perbarui label status dari `[RENCANA]` ke `[ADA]` hanya setelah fitur diimplementasikan dan teruji (`[ADA]` pada `AGENTS.md`).
- Catat setiap perubahan signifikan pada [`CHANGELOG.md`](../../CHANGELOG.md) (`[ADA]`).

### 5. Pemeliharaan Aplikasi
- **Backend:** Restart layanan backend setelah pembaruan kode/konfigurasi dengan mekanisme *graceful shutdown* memanggil `disconnectDatabase()` dari [`backend/src/config/prisma.ts`](../../backend/src/config/prisma.ts) (`[ADA]` fungsi helper / `[RENCANA]` hook di `server.ts`).
- **Web:** Rebuild aplikasi web statis menggunakan `npm run build` (`vite build`) setelah pembaruan (`[ADA]` skrip tersedia di `web/admin-web/package.json` dan `web/pengunjung-web/package.json`).
- **Mobile:** Rebuild rilis Android (`flutter build appbundle` / `flutter build apk`) setelah pembaruan kode atau konfigurasi endpoint (`[RENCANA]`).
- **Verifikasi Pasca-Restart:** Pastikan `GET /api/v1/health` mengembalikan HTTP `200` (`status: "ok"`) setelah setiap restart (`[ADA]` endpoint di `backend/src/app.ts`).

---

## 4. Matriks Komponen dan Pemeliharaan

| Komponen | Pemeliharaan Rutin | Frekuensi | Tool / Perintah | Status |
|---|---|---|---|---|
| **Backend API (`backend/`)** | Health check, cek error log & `AuditLog`, typecheck/test sebelum rilis, audit dependensi | Harian / Per Rilis | `GET /api/v1/health`, `npm run typecheck`, `npm test` (21 file/191 kasus), `npm run test:cloud`, `npm audit` | `[ADA]` (health, `AuditLog`, & skrip) / `[RENCANA]` (operasional & re-run 6–13 Des) |
| **Database (`PostgreSQL Supabase`)** | Cek koneksi (`test:cloud`), backup harian/pra-migrasi, cleanup order `EXPIRED`, `VACUUM`/`ANALYZE` | Harian / Mingguan / Pra-Migrasi | `verify-cloud-live.ts` (`[ADA]`), Supabase Dashboard, `pg_dump`, Prisma CLI (4 migrasi `[ADA]`) | `[ADA]` (skema, 4 migrasi, & skrip) / `[RENCANA]` (readiness DB & rutin prod) |
| **Supabase Storage (`ebooks-private` & `ebook-covers`)** | Verifikasi status bucket tetap privat, cek ukuran storage, bersih file orphan | Mingguan / Bulanan | Supabase Dashboard, `createPrivatePdfSignedUrl`, `upload-pdf-url`, `deleteEbookStorageAssets` | `[ADA]` (endpoint & best-effort cleanup) / `[RENCANA]` (audit & sweep terjadwal) |
| **Web (`admin-web` & `pengunjung-web`)** | Audit dependensi, typecheck/lint/build sebelum deploy, pantau metrik web & uptime | Mingguan / Per Rilis | `npm run lint`, `npm run build` (`tsc --noEmit` + Vite), `@vercel/analytics` & `@vercel/speed-insights` (`[ADA]` 8 Des), `npm audit` | `[ADA]` (build & Vercel telemetry) / `[RENCANA]` (uptime alert eksternal) |
| **Mobile (`mobile/ebook_store`)** | Cek dependensi outdated, analisis statis, unit/widget test, build APK/AAB | Mingguan / Per Rilis | `flutter analyze`, `flutter test` (26 file `[ADA]`), `flutter pub outdated`, `flutter build` | `[ADA]` (analyze/test) / `[RENCANA]` (re-run 26 file & rilis APK/AAB) |
| **Payment Gateway & Webhook (Xendit QRIS)** | Verifikasi webhook success rate, `AuditLog`, rotasi server key & webhook secret | Harian / Per 3 Bulan | `POST /payments/webhook`, `audit_logs`, Dashboard Xendit | `[ADA]` (Test Mode & `AuditLog`) / `[RENCANA]` (Xendit Live & monitoring rutin) |
