# Konvensi Penulisan Kode (`Coding Conventions`)

**Status:** `[ADA]` (aturan `AGENTS.md`, `mobile/AGENTS.md`, `tsconfig.json`, `eslint.config.js`, `analysis_options.yaml`, serta penerapan aktif di 10 modul backend, `admin-web`, `pengunjung-web`, dan 10 modul mobile)

---

## 1. Backend (`backend/`)

- **Module System (`[ADA]`):** ESM (`"type": "module"` di `backend/package.json`).
- **Ekstensi Import Relatif (`[ADA]`):** Seluruh import relatif di `backend/src/**/*.ts` dan `tests/**/*.ts` **wajib** memakai ekstensi `.js` (contoh: `import { app } from './app.js'`).
- **TypeScript Strict (`[ADA]` di `tsconfig.json`):** `target: "ES2023"`, `module: "NodeNext"`, `moduleResolution: "NodeNext"`, `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`.
- **Validasi Input (`[ADA]`):** Gunakan Zod melalui middleware `backend/src/middlewares/validate.middleware.ts` & `sanitizeRequestBody` di `security.middleware.ts`.
- **Prisma 7 (`[ADA]`):** Menggunakan `prisma.config.ts` dan `@prisma/adapter-pg` (`PrismaPg` + `pg.Pool`). Cek `npm view prisma dist-tags` sebelum install/upgrade Prisma.
- **SAW Backend-Only (`[ADA]`):** Perhitungan SAW hanya di backend (`backend/src/services/saw.service.ts`); bobot klien tidak dipercaya.
- **Penamaan File (`[ADA]`):** `kebab-case.middleware.ts` untuk 7 middleware (`auth`, `error`, `not-found`, `rate-limit`, `security`, `upload`, `validate`), modular `src/modules/<domain>/<domain>.{routes,controller,service,repository,schema}.ts`, serta `kebab-case.ts` untuk utilitas (`app-error.ts`, `audit-logger.ts`, `response.ts`, `ttl-cache.ts`).
- **Format Respons Sukses (`[ADA]` di `response.ts`):** `{ success: true, data, meta? }`.
- **Format Respons Error (`[ADA]` di `error.middleware.ts`):** `{ success: false, error: { code, message, details? } }`.
- **Keamanan Kode:** Gunakan *parameterized queries* Prisma, hindari `eval()` / `new Function()`, dan jangan mencatat token/secret di `console.log`.

---

## 2. Admin Web (`web/admin-web/`)

- **Bahasa:** React `^19.3.1` + Vite `^8.3.6` + TypeScript `^6.0.3` (`tsconfig.json`, `vite.config.ts` `base: '/admin/'` `[ADA]`).
- **Gaya Desain:** Neo-brutalism dengan 3 zona intensitas (`[ADA]` pada `web/admin-web/src/features/*`, spesifikasi di `docs/01-design/ui-ux/design.md`).
- **Linting & Test:** ESLint (`eslint.config.js`), `npm test` (`scripts/test-auth.mjs`, `test-catalog-service.mjs`), serta `@vercel/analytics` & `@vercel/speed-insights` (`[ADA]`).
- **Keamanan:** Dilarang menaruh secret di variabel `VITE_*` (`[ADA]`, dipindai `scripts/security-check.mjs`).

---

## 3. Pengunjung Web (`web/pengunjung-web/`)

- **Bahasa:** **TypeScript `^6.0.3`** (`92 .tsx`, `34 .ts`, `0 .jsx` `[ADA]`) dengan React `^19.3.1` + Vite `^8.3.6` (migrasi TypeScript telah selesai 100%).
- **Linting & Typecheck:** ESLint (`eslint.config.js`), `npm run typecheck`, `tsc --noEmit && vite build`, serta `@vercel/analytics` & `@vercel/speed-insights` (`[ADA]`).
- **Keamanan:** Dilarang menaruh secret di `VITE_*` (`[ADA]`).

---

## 4. Mobile (`mobile/ebook_store/`)

- **Framework & SDK (`[ADA]`):** Flutter (Dart `^3.12.0`).
- **Dependensi Inti (`[ADA]` di `pubspec.yaml`):** `flutter_riverpod ^2.6.1`, `dio ^5.8.0+1`, `flutter_secure_storage ^9.2.4`, `pdfrx ^2.4.8`, `device_preview ^1.3.1`.
- **Linting (`[ADA]`):** `package:flutter_lints/flutter.yaml` pada `analysis_options.yaml`.
- **Arsitektur Fitur (`[ADA]`):** 10 modul pada `lib/features/<nama>/` dibagi 3 lapis (`data/`, `domain/`, `presentation/`), dengan `lib/core/config/api_config.dart` & Dio client + *session recovery* di `lib/core/network/dio_client.dart`.
- **Konfigurasi `baseUrl` (`[ADA]`):** Mendukung `--dart-define=API_BASE_URL=...` (default remote HTTPS, mendukung `10.0.2.2` emulator & IP LAN fisik).
- **State Layar (`[ADA]`):** Setiap layar pengambil data menangani `loading`, `empty`, dan `error` dengan tombol coba lagi (teruji pada 26 file `*_test.dart`).
- **Aturan Klien:** Tidak ada secret di kode Dart; SAW dan otorisasi di backend; PDF hanya via signed URL *in-app*; data placeholder berlabel `"DATA SIMULASI"`.

---

## 5. Konvensi Lintas Komponen

- **Git:** Conventional Commits mengacu [`CONTRIBUTING.md`](../../CONTRIBUTING.md).
- **Status Dokumentasi:** Seluruh dokumen/fitur wajib bertanda `[ADA]` atau `[RENCANA]`.
- **Shell:** Windows PowerShell.
