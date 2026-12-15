# Rencana Pengujian Regresi (`Regression Test Plan`)

**Status:** `[ADA]` (suite regresi bisnis penuh pada 4 lapisan: 21 file / 191 kasus backend, 2 skrip `admin-web`, `pengunjung-web` typecheck/lint/build + E2E, 26 file mobile, & `security-check.mjs`) | `[RENCANA]` (regresi otomatis pada `.github/workflows/ci.yml` yang masih placeholder & re-run pasca-commit 6–13 Des)  
**Referensi Utama:** [`test-results.md`](./test-results.md), [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml).

---

## 1. Tujuan & Lingkup Regresi

Memastikan setiap perubahan kode, refaktor, atau migrasi database tidak merusak fungsionalitas yang telah berjalan, baik pada setiap `git push` / Pull Request, sebelum rilis, maupun setelah migrasi skema.

---

## 2. Suite Regresi Aktual (`[ADA]`) & Otomasi CI (`[RENCANA]`)

| ID | Test / Pemeriksaan | Komponen | Frekuensi | Status |
|---|---|---|---|---|
| **REG-01** | `npm --prefix backend run typecheck` | Backend | Setiap perubahan backend / PR | `[ADA]` |
| **REG-02** | `npm --prefix backend test` (21 file / 191 kasus Vitest) | Backend | Setiap perubahan backend / PR | `[ADA]` (re-run 6–13 Des `[RENCANA]`) |
| **REG-03** | `npm --prefix backend run build` & `prisma:validate` | Backend | Setiap perubahan backend / schema | `[ADA]` |
| **REG-04** | `npm --prefix web/admin-web run lint`, `test` (19+2), & `build` | Admin Web | Setiap perubahan `admin-web` | `[ADA]` (re-run `[RENCANA]`) |
| **REG-05** | `npm --prefix web/pengunjung-web run lint`, `typecheck`, & `build` | Pengunjung Web | Setiap perubahan `pengunjung-web` | `[ADA]` (re-run `[RENCANA]`) |
| **REG-06** | `flutter analyze` & `flutter test` (26 file `*_test.dart`) | Mobile | Setiap perubahan `mobile/` | `[ADA]` (re-run `[RENCANA]`) |
| **REG-07** | `node scripts/security-check.mjs` & `.githooks/pre-commit` | Semua | Setiap commit & pra-rilis | `[ADA]` lokal / `[RENCANA]` di CI |
| **REG-08** | Eksekusi otomatis seluruh `REG-01`–`REG-07` pada GitHub Actions CI + E2E live penuh | Semua | Sebelum merge ke `master` & pra-rilis | `[RENCANA]` |

---

## 3. Matriks Dampak Perubahan (`Change Impact Matrix`)

| Jenis Perubahan | Test yang Wajib Dijalankan | Status |
|---|---|---|
| Ubah `backend/prisma/schema.prisma` | `prisma:validate`, `prisma:generate`, seluruh `backend test`, `build` | `[ADA]` |
| Ubah `auth.middleware.ts` | `health.test.ts`, `user-auth-routes.test.ts`, `admin-routes.test.ts`, `security-hardening.test.ts`, `typecheck` | `[ADA]` |
| Ubah `validate.middleware.ts` | `validate.test.ts`, seluruh `tests/integration/*`, `typecheck` | `[ADA]` |
| Ubah `saw.service.ts` / `saw_criteria` | `saw.service.test.ts`, `saw-routes.test.ts`, `admin-routes.test.ts`, verifikasi ulang `notebooks/saw/index.ipynb` | `[ADA]` |
| Ubah `app.ts` / `response.ts` | Seluruh `backend test`, `typecheck`, `build` | `[ADA]` |
| Ubah komponen `web/*` | `lint`, `typecheck`, `test` (`admin-web`), `build` | `[ADA]` |
| Ubah kode Flutter `mobile/` | `flutter analyze`, `flutter test` (26 file) | `[ADA]` |

---

## 4. Regression Baseline (`[ADA]` — Verifikasi 2–11 Des 2026)

Snapshot regresi terbaru mengacu [`test-results.md`](./test-results.md): Backend (`typecheck`, `build`, `prisma:validate`, 21 file / 185 tes PASS 5 Des + 6 kasus baru 6–7 Des -> 191 kasus), pembuktian SAW Excel/Jupyter (11/11 PASS 11 Des), Admin Web (`lint`, `build`, 19/19 tes PASS 5–6 Des + 2 subtes 7 Des), Pengunjung Web (`typecheck`, `lint`, `build` PASS 6 Des + 18/18 & 15/15 E2E PASS 2 Des), Mobile (`flutter analyze` 0 isu & 24 file / 136/136 PASS 5–6 Des + 2 file `a71bdbc`), serta `security-check.mjs` (1028 file / 0 kebocoran 6 Des). Re-run menyeluruh pasca-commit 6–13 Des berstatus `[RENCANA]`.
