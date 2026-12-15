# Matriks Keterlacakan ADR (`ADR Traceability Matrix`)

**Status:** `[ADA]` (pemetaan ADR `0001`–`0007` dan inventaris keputusan terbuka `#5`–`#11`).  
**Referensi Utama:** [`docs/00-project/requirements.md`](../00-project/requirements.md), [`docs/00-project/keputusan-terbuka.md`](../00-project/keputusan-terbuka.md), [`docs/02-architecture/architecture-decisions-summary.md`](../02-architecture/architecture-decisions-summary.md).

---

## 1. Keterlacakan ADR Aktif (`ADR-0001` s.d. `ADR-0007`)

| ADR | Keputusan Terbuka | Kebutuhan (`FR`/`NFR`) | Dokumen Arsitektur | Dokumen Modul | Bukti Teknis | Status Keputusan |
|---|---|---|---|---|---|---|
| [**ADR-0001**](./0001-single-seller-b2c.md) | #1 (referensi) | `FR-C*`, `FR-A*` | [`system-scope.md`](../01-project-overview/system-scope.md) | [`admin-dashboard.md`](../06-modules/admin-dashboard.md) | [`schema.prisma`](../../backend/prisma/schema.prisma) (`UserRole`, 12 model) | **Diterima** (`[ADA]`) |
| [**ADR-0002**](./0002-backend-only-saw.md) | #5, #7, #9, #11 *(dependensi terbuka)* | `FR-S01`–`FR-S06`, `FR-C06` | [`architecture-decisions-summary.md`](../02-architecture/architecture-decisions-summary.md) | [`ebook-catalog.md`](../06-modules/ebook-catalog.md) | [`saw.service.ts`](../../backend/src/services/saw.service.ts), [`dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) | **Diterima** (`[ADA]` impl. / `[RENCANA]` #5,#7,#9,#11) |
| [**ADR-0003**](./0003-admin-web-sebelum-mobile.md) | — | `NFR-08` | [`project-plan.md`](../00-project/project-plan.md) | — | [`AGENTS.md`](../../AGENTS.md) (urutan & Fase 0–3) | **Diterima** (`[ADA]` Fase 0–3 / `[RENCANA]` Fase 4) |
| [**ADR-0004**](./0004-supabase-auth.md) | #2 (`[ADA]`) | `FR-C01`, `FR-A01`, `NFR-01` | [`security-architecture.md`](../02-architecture/security-architecture.md) | [`authentication.md`](../06-modules/authentication.md) | [`auth.middleware.ts`](../../backend/src/middlewares/auth.middleware.ts) | **Diterima** (`[ADA]` / `[RENCANA]` `dbUser.role`) |
| [**ADR-0005**](./0005-payment-gateway-nyata.md) | #3 (`[ADA]`) | `FR-C08`, `NFR-06` | [`integration-architecture.md`](../02-architecture/integration-architecture.md) | [`payment-management.md`](../06-modules/payment-management.md) | [`xendit.client.ts`](../../backend/src/integrations/payment/xendit.client.ts), [`payment.service.ts`](../../backend/src/modules/payments/payment.service.ts) | **Diterima** (`[ADA]` Test Mode / `[RENCANA]` live) |
| [**ADR-0006**](./0006-pdf-storage-privat-signed-url.md) | #4 (`[ADA]`) | `FR-C11`, `NFR-02` | [`security-architecture.md`](../02-architecture/security-architecture.md) | [`ebook-access.md`](../06-modules/ebook-access.md) | [`supabase-storage.ts`](../../backend/src/integrations/storage/supabase-storage.ts), [`ebook-access.service.ts`](../../backend/src/modules/ebook-access/ebook-access.service.ts) | **Diterima** (`[ADA]` / `[RENCANA]` `BR-ACC-06`) |
| [**ADR-0007**](./0007-pengunjung-web-dipertahankan.md) | #1 (`[ADA]`) | `FR-C03`–`FR-C12` | [`application-architecture.md`](../02-architecture/application-architecture.md) | — | [`web/pengunjung-web/`](../../web/pengunjung-web/package.json) (13 rute TS) | **Diterima** (`[ADA]` / `[RENCANA]` deploy live) |

---

## 2. Keputusan Terbuka yang Belum Memiliki ADR (`[RENCANA]`)

Sesuai [`adr-conventions.md`](./adr-conventions.md), keputusan `#5`–`#11` di [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) **belum difinalisasi** sehingga belum boleh dibuat menjadi ADR berstatus `Diterima`:

| Keputusan Terbuka | Topik | Dampak | Butuh ADR? | Status |
|---|---|---|---|---|
| **#5** | Pengubahan bobot SAW (Admin-only vs preset pelanggan) | Admin-only `PUT /admin/saw/weights` `[ADA]`; preset pelanggan masih terbuka | Ya, setelah final | `[ADA]` sebagian / `[RENCANA]` |
| **#6** | Ulasan & rating e-book | Model `EbookReview` & endpoint ulasan `[ADA]`; pembatasan pembeli sah & moderasi masih terbuka | Ya | `[ADA]` sebagian / `[RENCANA]` |
| **#7** | Perlakuan e-book tanpa rating (`ratingAvg = 0`) | Teknis `0/max=0` sudah `[ADA]` di `saw.service.ts`; pengesahan kebijakan formal masih terbuka | Ya, setelah final | `[ADA]` teknis / `[RENCANA]` |
| **#8** | Identitas & logo resmi aplikasi | Merek `BUKU KITA` & `assets/logo/*` sudah `[ADA]`; pengesahan final & `applicationId` Android non-`com.example` terbuka | Opsional (non-teknis) | `[ADA]` sebagian / `[RENCANA]` |
| **#9** | Konflik 3 vs 4 vs 5 kriteria SAW | `saw_criteria` + 4 aktif `C1..C4` (bukti 11 Des) sudah `[ADA]`; penguncian formal lintas dokumen masih terbuka | Ya, setelah final | `[ADA]` sebagian / `[RENCANA]` |
| **#10** | Platform hosting backend (PaaS vs serverless) | Manifest `vercel.json` & `render.yaml` sudah `[ADA]`; penguncian final & verifikasi URL live produksi terbuka | Ya, setelah final | `[ADA]` manifest / `[RENCANA]` |
| **#11** | Penyimpanan riwayat / snapshot hasil SAW | Penambahan tabel `SawCalculationSnapshot` & `GET /admin/saw/audit` | Ya, setelah final | `[RENCANA]` |
