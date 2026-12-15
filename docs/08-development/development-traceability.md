# Matriks Keterlacakan Pengembangan (`Development Traceability`)

**Status:** `[ADA]` (pemetaan & implementasi fondasi serta modul bisnis pengembangan aktual) | `[RENCANA]` (otomasi CI/CD & ESLint backend)  
**Referensi Utama:** [`requirements.md`](../00-project/requirements.md), [`AGENTS.md`](../../AGENTS.md), [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

---

## Matriks Keterlacakan Kebutuhan & Aturan ke Artefak Pengembangan

| Requirement / Sumber | Komponen | Artefak Pengembangan | Skrip / Tool | Dokumen Referensi | Status |
|---|---|---|---|---|---|
| **NFR-04** (Validasi Input) | Backend | `backend/src/middlewares/validate.middleware.ts` (Zod seluruh modul) + `security.middleware.ts` | `npm run typecheck`, `npm test` | [`coding-conventions.md`](./coding-conventions.md) | `[ADA]` |
| **NFR-07** (Presisi Numerik) | Backend / DB | `backend/prisma/schema.prisma` (`Decimal(12,2)`), `saw.service.ts`, & bukti Excel/Jupyter 11 Des | `npm run prisma:validate`, `saw.service.test.ts` | [`database-development.md`](./database-development.md) | `[ADA]` |
| **NFR-08** (Kepatuhan Kode) | Semua | `tsconfig.json`, `eslint.config.js`, `analysis_options.yaml` | `typecheck`, `lint`, `flutter analyze` | [`coding-conventions.md`](./coding-conventions.md), [`testing-guide.md`](./testing-guide.md) | `[ADA]` (ESLint backend `[RENCANA]`) |
| **`AGENTS.md` #7** | Semua | Urutan `Backend -> Admin Web -> Mobile` (Fase 0–3 selesai) | Alur kerja bertahap | [`development-guide.md`](./development-guide.md) | `[ADA]` |
| **`AGENTS.md` #8** | Semua | Kejujuran hasil verifikasi & status | Audit manual & PR template | [`development-checklist.md`](./development-checklist.md) | `[ADA]` |
| **Konvensi ESM `.js`** | Backend | `package.json` (`"type": "module"`), `tsconfig.json` (`NodeNext`) | `npm run typecheck`, `npm run build` | [`coding-conventions.md`](./coding-conventions.md) | `[ADA]` |
| **Prisma 7 `prisma.config.ts`** | Backend / DB | `backend/prisma.config.ts`, `src/config/prisma.ts`, 4 migrasi SQL & `seed.ts` | `prisma:validate`, `prisma:generate`, `prisma:migrate:deploy`, `prisma:seed` | [`database-development.md`](./database-development.md) | `[ADA]` (apply live 2 migrasi 3 Des & drift SQL `[RENCANA]`) |
| **Vitest & Suite Uji** | Semua | `backend/vitest.config.ts` (21 file/191 kasus), `admin-web` (19+2), mobile (26 file) | `npm test`, `flutter test`, `test:cloud` | [`testing-guide.md`](./testing-guide.md) | `[ADA]` (re-run 6–13 Des & coverage `[RENCANA]`) |
| **Git Workflow & Security Hook** | Semua | `CONTRIBUTING.md`, `CHANGELOG.md`, `.gitignore`, `.githooks/pre-commit`, `scripts/security-check.mjs` | `git`, `node scripts/security-check.mjs`, PR template | [`git-workflow.md`](./git-workflow.md) | `[ADA]` lokal / `[RENCANA]` CI |
| **Troubleshooting** | Semua | `docs/10-maintenance/troubleshooting.md` | Perintah diagnostik PowerShell | [`debugging-guide.md`](./debugging-guide.md) | `[ADA]` aturan |
