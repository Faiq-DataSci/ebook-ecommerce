# Modul Business Intelligence & Data Warehouse (`BI & OLAP`)

> **Status Implementasi:** `[ADA]` (Schema Data Warehouse `dw` terdeploy di PostgreSQL Supabase, pipeline ETL + 9 endpoint `/api/v1/admin/bi/*` + endpoint penjadwal internal `/api/v1/internal/bi/etl/run` ber-secret `CRON_SECRET` dengan manifest Vercel Cron harian `0 18 * * *`, watermark tanggal penjualan terakhir di UI, target omzet bulanan via `BI_MONTHLY_REVENUE_TARGET`, lulus 214 total tes backend, UI Neo-Brutalism 3 tab di `web/admin-web` lulus `eslint`, `tsc --noEmit`, `vite build`, dan 29/29 tes Node) | `[RENCANA]` (verifikasi pemicu cron di produksi live & uji klik browser E2E live)
> **Tanggal Pembaruan:** 15 Desember 2026

---

## A. Ringkasan Modul

- **Cakupan:** ETL Pipeline (`public` -> `dw`), OLAP Multidimensional Query Engine, Corong Konversi Nyata, Analisis Dampak SPK SAW, Segmentasi Pelanggan RFM, Proyeksi Penjualan (*Predictive BI* ringan), Monitor Star Schema, dan Ekspor CSV/JSON.
- **Aktor:** `ADMIN` (terproteksi ketat via `authenticate` + `authorize('ADMIN')` di backend).
- **Komponen Codebase:**
  - Database & Migrasi: [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma), [`20261215000000_add_dw_star_schema/migration.sql`](../../backend/prisma/migrations/20261215000000_add_dw_star_schema/migration.sql)
  - Backend BI & ETL: `backend/src/modules/bi/*`, [`backend/scripts/run-dw-etl.ts`](../../backend/scripts/run-dw-etl.ts)
  - Admin Web: `web/admin-web/src/features/business-intelligence/*`, [`business-intelligence.css`](../../web/admin-web/src/styles/business-intelligence.css)
  - Diagram Draw.io: [`docs/diagram/06-business-intelligence/bi-data-warehouse.drawio`](../diagram/06-business-intelligence/bi-data-warehouse.drawio)

---

## B. Arsitektur & Alur Data Modul BI

```mermaid
flowchart LR
    Admin["Admin Web\n(/admin/bi/overview,\n/admin/bi/insights,\n/admin/bi/warehouse)"]
    Guard["Express Middleware\n(JWT + RBAC ADMIN + Zod + no-store)"]
    BI["BI & OLAP Service\n(bi.service.ts)"]
    ETL["ETL Service\n(bi-etl.service.ts)"]
    OLTP[("PostgreSQL public\n(12 Tabel OLTP)")]
    DW[("PostgreSQL dw\n(5 Dimensi + 2 Fakta + Log ETL)")]

    Admin -->|"REST /api/v1/admin/bi/*"| Guard
    Guard --> BI
    Guard -->|"POST /etl/run"| ETL
    OLTP -->|"Extract"| ETL
    ETL -->|"Bulk Upsert Idempoten"| DW
    DW -->|"OLAP / Funnel / RFM / Forecast"| BI
```

---

## C. Daftar Endpoint REST API (`/api/v1/admin/bi/*`)

Seluruh endpoint wajib menyertakan Bearer JWT role `ADMIN` dan divalidasi dengan **Zod** ([`bi.schema.ts`](../../backend/src/modules/bi/bi.schema.ts)):

| Endpoint | Method | Parameter Utama | Fungsi | Status |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/admin/bi/etl/run` | `POST` | Body: `{ runType: 'FULL' \| 'INCREMENTAL' }` | Menjalankan sinkronisasi ETL dari OLTP `public` ke Star Schema `dw` | `[ADA]` |
| `/api/v1/admin/bi/etl/status` | `GET` | — | Jumlah baris 7 tabel Star Schema, paritas OLTP vs DW, & 10 log ETL terakhir | `[ADA]` |
| `/api/v1/admin/bi/overview` | `GET` | `period` (`7D`/`30D`/`90D`/`YTD`/`ALL`/`CUSTOM`), `startDate`, `endDate` | KPI Eksekutif + pertumbuhan periode-ke-periode (PoP) nyata & opsi filter DW | `[ADA]` |
| `/api/v1/admin/bi/olap/cube` | `GET` | `groupBy`, `granularity`, `startDate`, `endDate`, `categoryId`, `paymentMethod`, `rfmSegment`, `isTopSaw`, `sortBy`, `sortOrder`, `limit` | Mesin OLAP multidimensi (*Slice, Dice, Roll-Up, Drill-Down*) dari `dw.fact_sales` | `[ADA]` |
| `/api/v1/admin/bi/funnel` | `GET` | `startDate`, `endDate` | Corong konversi nyata (`Pesanan Dibuat -> Lunas -> Lisensi Aktif`) & breakdown status | `[ADA]` |
| `/api/v1/admin/bi/saw-impact` | `GET` | `startDate`, `endDate` | Perbandingan performa nyata e-book Top 5 SAW vs katalog reguler & metrik uplift | `[ADA]` |
| `/api/v1/admin/bi/customers/rfm` | `GET` | `segment`, `limit` | Distribusi 6 segmen RFM, *repeat buyer rate*, rata-rata LTV, & daftar pelanggan | `[ADA]` |
| `/api/v1/admin/bi/forecast` | `GET` | `horizonDays` (`7..30`), `lookbackDays` (`14..90`) | Proyeksi omzet/unit/transaksi (*Hybrid Linear Trend 60% + 7-Day MA 40%*) | `[ADA]` |
| `/api/v1/admin/bi/export` | `GET` | Sama dengan `/olap/cube` + `format` (`csv`/`json`) | Unduh dataset hasil query OLAP dengan metadata sumber Data Warehouse | `[ADA]` |
| `/api/v1/internal/bi/etl/run` | `GET` / `POST` | Header `Authorization: Bearer <CRON_SECRET>` atau `x-cron-secret` | Penjadwal ETL `INCREMENTAL` (Vercel Cron harian `0 18 * * *`; 503 bila `CRON_SECRET` belum diatur, 401 bila secret salah) | `[ADA]` |

---

## D. Kapabilitas Analitik & Aturan Kejujuran Data

1. **OLAP Explorer (`BiOlapExplorer.tsx`):**
   - **Dimensi (`groupBy`):** `category`, `date`, `ebook`, `paymentMethod`, `customerSegment`, `sawTier`.
   - **Roll-Up Waktu (`granularity`):** `day`, `week`, `month`, `quarter`, `year`.
   - **Slice & Dice:** kombinasi filter kategori, metode bayar, segmen RFM, dan tier SAW.
   - **Drill-Down:** klik batang/tombol pada level **Kategori** untuk turun langsung ke daftar **E-Book** dalam kategori tersebut.
2. **Penghapusan Angka Hardcoded:** Seluruh angka konversi (sebelumnya hardcoded `8.0%`) dan korelasi SAW (sebelumnya hardcoded `6.2% vs 4.6%`) digantikan oleh perhitungan riil dari `dw.fact_order_funnel` dan `dw.fact_sales`.
3. **Transparansi Forecasting (`BiRfmForecastView.tsx`):** Model proyeksi menampilkan tingkat keyakinan jujur (`HIGH` >= 14 hari aktif, `MEDIUM` 7–13 hari, `LOW` 2–6 hari, `INSUFFICIENT` < 2 hari) beserta rentang estimasi bawah–atas dan catatan keterbatasan historis.
4. **Pemantauan Paritas DW (`BiWarehouseMonitorView.tsx`):** Menampilkan selisih item lunas OLTP vs baris `dw.fact_sales` agar Admin tahu persis kapan perlu menekan tombol **Sinkronkan DW (ETL)**, plus watermark **Data Penjualan Terakhir** dari `dw.fact_sales`.
5. **Target Omzet Bulanan (`BiKpiGrid.tsx`):** Menampilkan pencapaian omzet bulan berjalan terhadap `BI_MONTHLY_REVENUE_TARGET` (persentase, nominal tercapai/target, sisa kekurangan, progress bar) tanpa terpengaruh filter periode; bila env bernilai `0`/kosong ditampilkan "Belum diatur".

---

## E. Pemetaan Antarmuka Admin Web (`web/admin-web`)

Menu sidebar **Intelijen & Sistem -> Business Intelligence** memiliki 3 rute terstruktur (dengan alias kompatibilitas `/admin/analitik` -> `/admin/bi/overview`):

| Rute | Submenu | Komponen Utama |
| :--- | :--- | :--- |
| `/admin/bi/overview` | BI & OLAP Explorer | `BiWarehouseStatusBar`, `BiKpiGrid`, `BiOlapExplorer`, `BiFunnelAndSawPanels` |
| `/admin/bi/insights` | RFM & Forecast | `BiRfmForecastView` (grafik SVG proyeksi kustom + kartu/tabel RFM) |
| `/admin/bi/warehouse` | Data Warehouse & ETL | `BiWarehouseMonitorView` (kartu 7 tabel Star Schema + kontrol ETL + log eksekusi) |

---

## F. Cakupan Pengujian (`[ADA]`)

- **Backend Unit Tests:** [`backend/tests/unit/bi-analytics.test.ts`](../../backend/tests/unit/bi-analytics.test.ts) — 9 kasus uji (DimDate, MDR, 6 segmen RFM, PoP growth, OLAP roll-up, forecasting, agregasi OLAP cube, funnel, SAW impact, CSV export).
- **Backend Integration Tests:** [`backend/tests/integration/bi-routes.test.ts`](../../backend/tests/integration/bi-routes.test.ts) — 13 kasus uji (guard 401/403 RBAC, endpoint penjadwal internal 401/503/200, validasi 400 Zod, dan seluruh 9 endpoint `/api/v1/admin/bi/*`).
- **Admin Web Tests:** [`web/admin-web/scripts/test-bi-service.mjs`](../../web/admin-web/scripts/test-bi-service.mjs) — 7 kasus uji (query builder OLAP, resolusi rute `/admin/bi/*`, parameter ekspor).
