# Rancangan Pipeline CI/CD

**Status:** `[ADA]` placeholder minimal pada [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) | `[RENCANA]` pipeline build, test, dan deployment otomatis  
**Referensi Utama:** [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), [`backend/package.json`](../../backend/package.json), [`web/admin-web/package.json`](../../web/admin-web/package.json), [`web/pengunjung-web/package.json`](../../web/pengunjung-web/package.json).

---

## 1. Status Aktual CI/CD di Repository (`[ADA]`)

File [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) saat ini masih berisi satu job `placeholder` yang menargetkan `push` dan `pull_request` ke branch `main` *(catatan: branch aktif utama repositori adalah `master`)*:

- Langkah yang ada hanya `actions/checkout@v4` dan `echo "CI placeholder - belum ada build/test yang dikonfigurasi"`.
- Belum ada pemeriksaan otomatis di GitHub Actions untuk `backend/`, `web/admin-web/`, `web/pengunjung-web/`, maupun `mobile/ebook_store/` (pemeriksaan lokal melalui `scripts/security-check.mjs` & `.githooks/pre-commit` sudah `[ADA]`, namun belum dijalankan di CI).
- Manifest deployment manual/Git-connected sudah tersedia di root [`vercel.json`](../../vercel.json) dan [`render.yaml`](../../render.yaml) (`[ADA]`), namun workflow Continuous Deployment (CD) otomatis di GitHub Actions masih `[RENCANA]` menunggu penguncian formal Keputusan #10.

---

## 2. Arsitektur Pipeline CI Target (`[RENCANA]`)

```mermaid
flowchart LR
    Trigger["Push / PR ke main"] --> JobBackend["Job: Backend Check"]
    Trigger --> JobWeb["Job: Web Check"]
    Trigger --> JobMobile["Job: Mobile Check"]
    Trigger --> JobSec["Job: Secret & Hygiene Check"]

    JobBackend --> Gate{"Semua Check Lulus?"}
    JobWeb --> Gate
    JobMobile --> Gate
    JobSec --> Gate

    Gate -->|"Ya (Branch main)"| CD["CD Stage [RENCANA - Keputusan #10]"]
    Gate -->|"Tidak"| Fail["Tolak Merge / Notifikasi Gagal"]
```

---

## 3. Rincian Job CI Target (`[RENCANA]`)

### A. Job Backend (`working-directory: backend`)
1. `npm ci`
2. `npx prisma generate` (agar tipe Prisma Client tersedia untuk `tsc`)
3. `npm run prisma:validate` (dengan dummy URL non-secret bila diperlukan)
4. `npm run typecheck` (`tsc --noEmit`)
5. `npm run test` (`vitest run`)
6. `npm run build` (`tsc`)

### B. Job Web (`web/admin-web` & `web/pengunjung-web`)
1. `web/admin-web`: `npm ci` -> `npm run lint` -> `npm test` (`scripts/test-*.mjs`) -> `npm run build` (`tsc --noEmit` + `vite build`).
2. `web/pengunjung-web`: `npm ci` -> `npm run lint` -> `npm run typecheck` -> `npm run build` (`tsc --noEmit` + `vite build`, 100% TypeScript).

### C. Job Mobile (`working-directory: mobile/ebook_store`)
1. Setup Flutter SDK (sesuai Dart SDK `^3.12.0`).
2. `flutter pub get`
3. `flutter analyze`
4. `flutter test` (26 file `*_test.dart`)

### D. Job Keamanan & Kebersihan Repo (`[RENCANA]` Integrasi CI)
1. Jalankan pemindai secret yang sudah ada di repo: `node scripts/security-check.mjs` (`[ADA]` lokal -> integrasi CI `[RENCANA]`) untuk memblokir file `.env`, keystore (`.jks`/`.keystore`), dan pola secret di `web/` maupun `mobile/`.
2. Opsional: tambahkan `npm audit --audit-level=high` dan Dependabot (`[RENCANA]`).

---

## 4. Rancangan Continuous Deployment / CD (`[RENCANA]`)

- **Urutan CD Target:** `Database Migration (prisma migrate deploy)` -> `Backend Deploy` -> `Smoke Test (/api/v1/health)` -> `Web Static Deploy (admin-web & pengunjung-web)` -> `Mobile Release Artifact (APK/AAB via manual tag/workflow_dispatch)`.
- **Syarat Aktifasi CD:** Keputusan #10 (hosting backend) telah dikunci, secret GitHub Environments (`staging` / `production`) telah dikonfigurasi, dan persetujuan manual diberlakukan sebelum deployment produksi.
