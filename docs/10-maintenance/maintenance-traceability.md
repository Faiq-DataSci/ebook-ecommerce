# Matriks Keterlacakan Pemeliharaan (`Maintenance Traceability Matrix`)

**Status:** `[ADA]` (pemetaan kebutuhan terhadap dokumen pemeliharaan) | `[RENCANA]` (eksekusi operasional pasca-rilis).  
**Referensi Utama:** [`docs/00-project/requirements.md`](../00-project/requirements.md), [`AGENTS.md`](../../AGENTS.md), seluruh dokumen di `docs/10-maintenance/`.

---

## Matriks Keterlacakan Kebutuhan & Aturan ke Prosedur Pemeliharaan

| Requirement ID / Aturan | Kategori | Prosedur Pemeliharaan | Dokumen Referensi | Frekuensi | Status |
|---|---|---|---|---|---|
| **`NFR-01`** | Keamanan — Autentikasi & RBAC | Rotasi `SUPABASE_SERVICE_ROLE_KEY`, audit middleware `authenticate`/`authorize` + kill-switch `isActive` & `401`/`403` | [`maintenance-security.md`](./maintenance-security.md) | Per 6 bulan / Per rilis | `[ADA]` (kontrol kode) / `[RENCANA]` (rotasi & `dbUser.role`) |
| **`NFR-02`** | Keamanan — Perlindungan File PDF | Verifikasi bucket `ebooks-private` tetap privat, audit TTL signed URL (`300s`), pembersihan `deleteEbookStorageAssets` & orphan sweep | [`maintenance-security.md`](./maintenance-security.md), [`maintenance-database.md`](./maintenance-database.md) | Bulanan / Per rilis | `[ADA]` (kontrol kode) / `[RENCANA]` (audit & `BR-ACC-06`) |
| **`NFR-03`** | Keamanan — Kredensial & Secret | Rotasi berkala secret, `node scripts/security-check.mjs`, `.githooks/pre-commit`, `.gitignore` & pemisahan `VITE_*` | [`maintenance-security.md`](./maintenance-security.md) | Per 3–6 bulan / Per rilis | `[ADA]` (skrip & hook lokal) / `[RENCANA]` (rotasi & CI) |
| **`NFR-04`** | Keamanan — Input & Rate Limiting | Verifikasi `apiRateLimiter`/`sensitiveEndpointLimiter` di `app.ts`, audit skema Zod, `sanitizeRequestBody`, & header Helmet | [`maintenance-security.md`](./maintenance-security.md) | Per rilis | `[ADA]` (kontrol aktif di `app.ts`) / `[RENCANA]` (tuning prod) |
| **`NFR-06`** | Keandalan — Atomisitas & Idempotensi | Audit log webhook Xendit (`audit_logs`), verifikasi `prisma.$transaction`, job pembersihan order `EXPIRED` | [`maintenance-database.md`](./maintenance-database.md), [`maintenance-incident-response.md`](./maintenance-incident-response.md) | Harian / Mingguan | `[ADA]` (webhook Test Mode & `AuditLog`) / `[RENCANA]` (cron & live) |
| **`NFR-07`** | Integritas Data — Presisi Numerik | Audit tipe `Decimal(12, 2)` pada transaksi, presisi penuh SAW (`saw.service.ts`), & pembuktian Excel/Jupyter 11 Des (11/11 PASS) | [`maintenance-database.md`](./maintenance-database.md) | Per rilis / Saat perubahan SAW | `[ADA]` (skema, SAW, & bukti 11 Des) / `[RENCANA]` (audit berkala) |
| **`NFR-08`** | Kepatuhan Kode & Maintainability | Jalankan `typecheck`, `lint`, `test` (21 file/191 kasus backend, 19+2 `admin-web`, 26 file mobile), `build`, `prisma:validate`, `flutter analyze` | [`maintenance-checklist.md`](./maintenance-checklist.md), [`maintenance-update-procedures.md`](./maintenance-update-procedures.md) | Per rilis | `[ADA]` (skrip & suite penuh) / `[RENCANA]` (re-run 6–13 Des & ESLint backend) |
| **Health Check & Telemetri** | Ketersediaan Layanan | Pemantauan `GET /api/v1/health` (`[ADA]`), `test:cloud` (`[ADA]`), `@vercel/analytics` & `@vercel/speed-insights` (`[ADA]` web 8 Des); readiness DB (`[RENCANA]`) | [`maintenance-monitoring.md`](./maintenance-monitoring.md) | Harian (tiap 1 menit di prod) | `[ADA]` (health & SDK web) / `[RENCANA]` (readiness DB & APM) |
| **Backup & Pemulihan DB** | Keberlangsungan Data | Backup harian otomatis Supabase, backup manual pra-migrasi, serta uji restore kuartalan | [`maintenance-backup-restore.md`](./maintenance-backup-restore.md) | Harian / Pra-migrasi / Kuartalan | `[RENCANA]` |
| **Incident Response** | Penanganan Gangguan | Klasifikasi `P1`–`P4`, SLA respons, playbook skenario kritis, dan penyusunan post-mortem | [`maintenance-incident-response.md`](./maintenance-incident-response.md) | Saat insiden terjadi | `[RENCANA]` |
| **Aturan `AGENTS.md` #6** | Kejujuran Status Dokumentasi | Sinkronisasi label `[ADA]` / `[RENCANA]` serta catatan `CHANGELOG.md` setelah fitur teruji | [`maintenance-guide.md`](./maintenance-guide.md), [`maintenance-checklist.md`](./maintenance-checklist.md) | Setiap perubahan / Bulanan | `[ADA]` (aturan) |
| **Aturan `AGENTS.md` #7** | Tahapan & Urutan Update | Eksekusi update dan rollback terurut (`Database/Backend -> Admin Web -> Pengunjung Web & Mobile`) | [`maintenance-update-procedures.md`](./maintenance-update-procedures.md) | Per rilis | `[ADA]` (aturan) / `[RENCANA]` (rilis prod) |
