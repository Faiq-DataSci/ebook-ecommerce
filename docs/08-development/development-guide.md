# Panduan Pengembangan (`Development Guide`)

**Status:** `[ADA]` (urutan kerja, seluruh skrip `package.json`, arsitektur modular 10 domain backend, `admin-web`, `pengunjung-web` TypeScript, & 10 modul mobile) | `[RENCANA]` (otomatisasi CI/CD & rilis APK/AAB produksi)  
**Referensi Utama:** [`AGENTS.md`](../../AGENTS.md), [`backend/package.json`](../../backend/package.json), [`web/admin-web/package.json`](../../web/admin-web/package.json), [`web/pengunjung-web/package.json`](../../web/pengunjung-web/package.json).

---

## 1. Urutan Pengembangan Terkunci (`[ADA]` di `AGENTS.md`)

1. **`backend/`** — Skema Prisma, migrasi database, autentikasi/otorisasi, REST API, dan engine SAW.
2. **`web/admin-web/`** — Dashboard admin React + TypeScript + Vite (desain neo-brutalism).
3. **`mobile/ebook_store/`** — Aplikasi pelanggan Flutter + Riverpod + Dio.

> Uji konektivitas dasar (`GET /api/v1/health`, `GET /api/v1/admin/ping`, & `npm --prefix backend run test:cloud`) telah terverifikasi (`[ADA]`; re-run pasca-commit 6–13 Des `[RENCANA]`).

---

## 2. Skrip Tersedia per Komponen

### A. Backend (`backend/package.json` — `[ADA]`)

| Skrip | Perintah | Tujuan | Status |
|---|---|---|---|
| `dev` | `tsx watch src/server.ts` | Server lokal dengan auto-restart | `[ADA]` |
| `build` | `npm run prisma:generate && tsc && node scripts/write-dist-pkg.mjs` | Build produksi target PaaS (`dist/`) | `[ADA]` |
| `build:vercel` | `npm run prisma:generate && tsc --noEmit` | Build target Vercel Multi-Services (`src/app.ts`) | `[ADA]` |
| `start` | `node dist/server.js` | Menjalankan hasil build produksi | `[ADA]` |
| `typecheck` | `tsc --noEmit` | Pemeriksaan tipe statis TypeScript | `[ADA]` |
| `test` | `vitest run` | Menjalankan **21 file / 191 kasus** unit & integration test | `[ADA]` |
| `prisma:validate` | `npx prisma validate` | Validasi `prisma/schema.prisma` | `[ADA]` |
| `prisma:generate` | `npx prisma generate` | Generate Prisma Client (`src/generated/prisma/`) | `[ADA]` |
| `prisma:migrate:deploy` | `npx prisma migrate deploy` | Terapkan 4 migrasi SQL via `DIRECT_URL` | `[ADA]` |
| `prisma:seed` | `npx prisma db seed` | Seed 9 model `"DATA SIMULASI"` (`prisma/seed.ts`) | `[ADA]` |
| `test:cloud` | `tsx scripts/verify-cloud-live.ts` | Uji konektivitas live Supabase & Xendit Test Mode | `[ADA]` |

### B. Web (`web/admin-web/package.json` & `web/pengunjung-web/package.json` — `[ADA]`)

| Skrip | Perintah (`admin-web` / `pengunjung-web`) | Tujuan | Status |
|---|---|---|---|
| `dev` | `vite` | Dev server dengan Vite HMR | `[ADA]` |
| `typecheck` | `tsc --noEmit -p tsconfig.app.json && tsc --noEmit -p tsconfig.node.json` (`pengunjung-web`; tergabung di `build` pada keduanya) | Pemeriksaan tipe TypeScript 6 | `[ADA]` |
| `build` | `tsc --noEmit -p tsconfig.app.json && tsc --noEmit -p tsconfig.node.json && vite build` (keduanya) | Build statis ke `dist/` | `[ADA]` |
| `lint` | `eslint .` | Pemeriksaan lint ESLint | `[ADA]` |
| `test` | `node --test scripts/test-auth.mjs scripts/test-catalog-service.mjs` (`admin-web`) | Uji service auth & katalog (`19+2` subtes) | `[ADA]` |
| `preview` | `vite preview` | Pratinjau hasil build `dist/` | `[ADA]` |

### C. Mobile (`mobile/ebook_store/`)

| Perintah | Tujuan | Status |
|---|---|---|
| `flutter run` | Menjalankan aplikasi dengan hot reload (`r`) & hot restart (`R`) | `[ADA]` |
| `flutter analyze` | Analisis statis Dart (`flutter_lints`) | `[ADA]` |
| `flutter test` | Menjalankan test Flutter | `[ADA]` |
| `flutter build apk` / `flutter build appbundle` | Build artefak rilis Android | `[RENCANA]` |

---

## 3. Menjalankan Komponen Secara Paralel (PowerShell)

Buka terminal PowerShell terpisah untuk setiap komponen:
- **Backend (port 3000):** `npm --prefix backend run dev`
- **Admin Web (port 5173):** `npm --prefix web/admin-web run dev`
- **Pengunjung Web (port 5174):** `npm --prefix web/pengunjung-web run dev`
- **Mobile:** `cd mobile\ebook_store; flutter run`

---

## 4. Aturan Data Simulasi & Audit Pra-Push (`[ADA]`)

- Seluruh data tiruan pada UI sebelum terhubung ke API backend wajib berlabel **`"DATA SIMULASI"`**.
- Dilarang membuat endpoint palsu atau tombol tanpa aksi.
- Sebelum commit/push, periksa `.gitignore`, `git status`, dan pastikan tidak ada secret yang ikut masuk ke diff.

---

## 5. Struktur Direktori Backend Aktual (`[ADA]` kecuali yang bertanda `[RENCANA]`)

```text
backend/
├── src/
│   ├── config/          # env.ts, prisma.ts, supabase.ts [ADA]
│   ├── middlewares/     # auth, error, not-found, rate-limit, security, upload, validate (.middleware.ts) [ADA]
│   ├── integrations/    # payment/xendit.client.ts, storage/supabase-storage.ts [ADA]
│   ├── modules/         # admin/ (+repositories/), auth/, catalog/, ebook-access/, orders/, payments/, recommendations/, reviews/, transactions/, users/ [ADA]
│   ├── services/        # saw.service.ts (SAW backend-only) [ADA]
│   ├── utils/           # app-error.ts, audit-logger.ts, response.ts, ttl-cache.ts [ADA]
│   ├── generated/       # prisma/client.js hasil prisma:generate [ADA]
│   ├── app.ts           # Setup Express 5 + middleware keamanan & router [ADA]
│   └── server.ts        # Entry point server (!process.env.VERCEL) [ADA]
├── scripts/             # verify-cloud-live.ts, smoke-e2e-crud.ts, write-dist-pkg.mjs [ADA]
├── tests/               # 21 file Vitest (191 kasus): health.test.ts, unit/ (13), integration/ (7) [ADA]
│   └── fixtures/        # [RENCANA] factory data uji terpusat
├── prisma/
│   ├── schema.prisma    # 12 model & 4 enum [ADA]
│   ├── migrations/      # 4 migrasi SQL ter-commit [ADA]
│   ├── seed.ts          # Skrip seed 9 model "DATA SIMULASI" [ADA]
│   └── seed-data.ts     # Dataset seed tervalidasi [ADA]
├── prisma.config.ts     # Konfigurasi Prisma 7 [ADA]
├── vitest.config.ts     # Konfigurasi Vitest (coverage [RENCANA]) [ADA]
├── tsconfig.json        # Konfigurasi TypeScript [ADA]
├── package.json         # Dependensi & skrip [ADA]
└── .env.example         # Template env (lengkap termasuk CORS_ORIGINS) [ADA]
```

---

## 6. Checklist Sebelum Mulai Mengembangkan Fitur Baru

1. Pastikan `npm --prefix backend run typecheck` PASS.
2. Pastikan `npm --prefix backend test` PASS.
3. Pastikan `npm --prefix web/admin-web run lint` PASS.
4. Pastikan `flutter analyze` PASS (bila menyentuh `mobile/ebook_store/`).
5. Buat branch baru sesuai [`git-workflow.md`](./git-workflow.md).
