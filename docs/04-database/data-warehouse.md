# Arsitektur & Skema Data Warehouse (`schema: dw`)

> **Status Dokumen:** `[ADA]` (Diimplementasikan di [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) dengan multi-schema `["public", "dw"]`, migrasi [`20261215000000_add_dw_star_schema/migration.sql`](../../backend/prisma/migrations/20261215000000_add_dw_star_schema/migration.sql) telah dideploy ke PostgreSQL Supabase, dan ETL live diverifikasi melalui `npm --prefix backend run etl:run`)
> **Tanggal Pembaruan:** 15 Desember 2026
> **Sumber Kebenaran Utama:** [`docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md)

---

## 1. Tujuan Pemisahan OLTP (`public`) dan Data Warehouse (`dw`)

Proyek E-Book E-Commerce & SPK SAW menggunakan arsitektur **dual-schema PostgreSQL** pada Supabase untuk memisahkan beban kerja transaksional dan analitik:

1. **Schema `public` (OLTP — 12 tabel, 4 enum):** Melayani transaksi harian berkecepatan tinggi (katalog, checkout, pembayaran Xendit QRIS, penerbitan hak baca PDF, ulasan, dan konfigurasi SPK SAW) dalam bentuk ternormalisasi (3NF/BCNF).
2. **Schema `dw` (OLAP / Data Warehouse — 8 tabel, 3 enum):** Menyimpan model **Star Schema (Skema Bintang)** yang telah didenormalisasi secara terstruktur, diperkaya skor SAW dan segmentasi RFM pelanggan, serta diindeks untuk query agregasi multidimensi (OLAP Slice, Dice, Roll-Up, Drill-Down), corong konversi nyata, dan proyeksi penjualan.

---

## 2. Diagram Star Schema (`schema: dw`)

```mermaid
erDiagram
    DIM_DATE ||--o{ FACT_SALES : "date_key"
    DIM_CATEGORY ||--o{ FACT_SALES : "category_key"
    DIM_EBOOK ||--o{ FACT_SALES : "ebook_key"
    DIM_CUSTOMER ||--o{ FACT_SALES : "customer_key"
    DIM_PAYMENT_METHOD ||--o{ FACT_SALES : "payment_method_key"
    DIM_DATE ||--o| FACT_ORDER_FUNNEL : "date_key"

    DIM_DATE {
        int date_key PK "YYYYMMDD"
        date full_date UK
        int day_of_week
        varchar day_name
        int day_of_month
        int week_of_year
        int month
        varchar month_name
        int quarter
        int year
        boolean is_weekend
    }

    DIM_CATEGORY {
        int category_key PK
        uuid category_id UK
        varchar name
        varchar slug
        boolean is_active
        timestamptz synced_at
    }

    DIM_EBOOK {
        int ebook_key PK
        uuid ebook_id UK
        varchar title
        varchar author_name
        uuid category_id
        varchar category_name
        decimal current_price
        decimal rating_avg
        int review_count
        int sales_count
        decimal latest_saw_score
        int latest_saw_rank
        boolean is_top_saw
        boolean is_active
    }

    DIM_CUSTOMER {
        int customer_key PK
        uuid user_id UK
        varchar full_name
        varchar email
        int registered_date_key
        int first_order_date_key
        int last_order_date_key
        int recency_days
        int total_paid_orders
        decimal total_lifetime_spend
        RfmSegment rfm_segment
        boolean is_active
    }

    DIM_PAYMENT_METHOD {
        int payment_method_key PK
        varchar provider UK
        varchar payment_method UK
        varchar display_label
        decimal mdr_rate
        timestamptz synced_at
    }

    FACT_SALES {
        int sales_key PK
        uuid order_item_id UK
        uuid order_id
        uuid transaction_id
        varchar order_number
        varchar transaction_code
        int date_key FK
        int ebook_key FK
        int category_key FK
        int customer_key FK
        int payment_method_key FK
        int quantity
        decimal gross_amount
        decimal mdr_fee_amount
        decimal net_revenue_amount
        decimal saw_score_at_sync
        boolean is_top_saw_book
        timestamptz recorded_at
    }

    FACT_ORDER_FUNNEL {
        int date_key PK
        int total_orders_created
        int paid_orders_count
        int pending_orders_count
        int expired_orders_count
        int cancelled_orders_count
        int failed_orders_count
        int accesses_granted_count
        int new_customers_count
        decimal gross_order_value
        decimal paid_order_value
        decimal conversion_rate_pct
    }

    ETL_RUN_LOGS {
        uuid id PK
        EtlRunType run_type
        EtlRunStatus status
        varchar triggered_by
        timestamptz started_at
        timestamptz finished_at
        int duration_ms
        int rows_extracted
        int rows_loaded
        text error_message
        jsonb summary
    }
```

---

## 3. Kamus Tabel Data Warehouse (`schema: dw`)

### 3.1 Enum pada Schema `dw`

| Enum | Nilai | Fungsi |
| :--- | :--- | :--- |
| `dw.RfmSegment` | `CHAMPION`, `LOYAL`, `POTENTIAL`, `NEW`, `AT_RISK`, `INACTIVE` | Klasifikasi perilaku pelanggan berbasis Recency, Frequency, dan Monetary |
| `dw.EtlRunType` | `FULL`, `INCREMENTAL` | Mode pemuatan pipeline ETL |
| `dw.EtlRunStatus` | `RUNNING`, `SUCCESS`, `FAILED` | Status eksekusi log ETL |

### 3.2 Tabel Dimensi (5 Tabel)

| Model Prisma | Tabel SQL | Surrogate Key | Natural Key | Peran Analitik |
| :--- | :--- | :--- | :--- | :--- |
| `DimDate` | `dw.dim_date` | `date_key` (`YYYYMMDD`) | `full_date` | Roll-up waktu lintas `day`, `week`, `month`, `quarter`, `year`, dan analisis akhir pekan |
| `DimCategory` | `dw.dim_category` | `category_key` (`SERIAL`) | `category_id` (`UUID`) | Slice & drill-down kategori keilmuan e-book |
| `DimEbook` | `dw.dim_ebook` | `ebook_key` (`SERIAL`) | `ebook_id` (`UUID`) | Analisis performa per judul, atribut rating, serta snapshot `latest_saw_score`, `latest_saw_rank`, dan flag `is_top_saw` (Top 5 SAW) |
| `DimCustomer` | `dw.dim_customer` | `customer_key` (`SERIAL`) | `user_id` (`UUID`) | Segmentasi RFM, *Lifetime Value* (LTV), recency, dan retensi pembeli berulang |
| `DimPaymentMethod` | `dw.dim_payment_method` | `payment_method_key` (`SERIAL`) | `(provider, payment_method)` | Distribusi metode bayar dan acuan tarif MDR (`0.0070` QRIS, `0.0050` VA, `0.0290` Card, `0.0000` Gratis) |

### 3.3 Tabel Fakta & Metadata (3 Tabel)

| Model Prisma | Tabel SQL | Grain | Kunci Idempotensi | Measures / Isi Utama |
| :--- | :--- | :--- | :--- | :--- |
| `FactSales` | `dw.fact_sales` | 1 baris = 1 item e-book pada transaksi pembayaran sah (`Transaction` + `OrderItem`) | `order_item_id` (`UNIQUE`) | `quantity`, `gross_amount`, `mdr_fee_amount`, `net_revenue_amount`, `saw_score_at_sync`, `is_top_saw_book` |
| `FactOrderFunnel` | `dw.fact_order_funnel` | 1 baris = ringkasan harian seluruh order, lisensi akses terbit, dan pelanggan baru | `date_key` (`PK`) | `total_orders_created`, `paid_orders_count`, `pending/expired/cancelled/failed`, `accesses_granted_count`, `new_customers_count`, `gross_order_value`, `paid_order_value`, `conversion_rate_pct` |
| `EtlRunLog` | `dw.etl_run_logs` | 1 baris = 1 eksekusi pipeline ETL | `id` (`UUID PK`) | `run_type`, `status`, `triggered_by`, `duration_ms`, `rows_extracted`, `rows_loaded`, `summary`, `error_message` |

---

## 4. Arsitektur Pipeline ETL (`Extract – Transform – Load`)

Implementasi berada pada [`backend/src/modules/bi/bi-etl.service.ts`](../../backend/src/modules/bi/bi-etl.service.ts) dan [`bi-analytics.helpers.ts`](../../backend/src/modules/bi/bi-analytics.helpers.ts), serta dapat dijalankan melalui:
- **API Admin:** `POST /api/v1/admin/bi/etl/run` (`FULL` atau `INCREMENTAL`, wajib JWT role `ADMIN`).
- **Cron Internal:** `GET`/`POST /api/v1/internal/bi/etl/run` menjalankan mode `INCREMENTAL` dengan `Authorization: Bearer <CRON_SECRET>` (atau `x-cron-secret`); terjadwal harian `0 18 * * *` pada [`vercel.json`](../../vercel.json), status `triggeredBy = 'SCHEDULER'`.
- **CLI / Scheduler:** `npm --prefix backend run etl:run` ([`backend/scripts/run-dw-etl.ts`](../../backend/scripts/run-dw-etl.ts)).

```mermaid
flowchart LR
    subgraph Extract["1. Extract (OLTP schema: public)"]
        E1["categories, ebooks, authors, reviews"]
        E2["users, orders, order_items"]
        E3["transactions, payments, ebook_accesses"]
        E4["saw_criteria"]
    end

    subgraph Transform["2. Transform (Pure Backend Engine)"]
        T1["Build DimDate Calendar"]
        T2["Hitung Skor & Top-5 SAW\n(saw.service.ts)"]
        T3["Hitung MDR & Net Revenue"]
        T4["Klasifikasi 6 Segmen RFM\n& LTV Pelanggan"]
        T5["Agregasi Harian Order Funnel"]
    end

    subgraph Load["3. Load (Idempotent Bulk Upsert -> schema: dw)"]
        L1["Wave 1 (Paralel): 5 Tabel Dimensi\nINSERT ... ON CONFLICT DO UPDATE"]
        L2["Wave 2 (Paralel): FactSales & FactOrderFunnel\nINSERT ... ON CONFLICT DO UPDATE"]
        L3["Audit: dw.etl_run_logs & public.audit_logs"]
    end

    E1 --> T2
    E4 --> T2
    E2 --> T1
    E3 --> T1
    E3 --> T3
    E2 --> T4
    E3 --> T4
    E2 --> T5
    E3 --> T5
    T1 --> L1
    T2 --> L1
    T4 --> L1
    T3 --> L2
    T5 --> L2
    L1 --> L2
    L2 --> L3
```

### Aturan Transformasi Utama
1. **Integrasi SPK SAW:** ETL memanggil `calculateSawScores()` dari [`saw.service.ts`](../../backend/src/services/saw.service.ts) menggunakan kriteria aktif di `saw_criteria`. E-book peringkat `1..5` diberi tanda `is_top_saw = true` untuk memungkinkan analisis dampak konversi SAW secara empiris.
2. **Klasifikasi RFM Deterministik:**
   - `CHAMPION`: `recencyDays <= 30`, `totalPaidOrders >= 3`, `totalLifetimeSpend >= Rp 200.000`.
   - `LOYAL`: `recencyDays <= 60`, `totalPaidOrders >= 2`.
   - `POTENTIAL`: `recencyDays <= 30`, `totalPaidOrders == 1`.
   - `NEW`: `totalPaidOrders == 0`, usia akun `<= 30` hari.
   - `AT_RISK`: `totalPaidOrders >= 1`, `recencyDays` antara `31..90` hari.
   - `INACTIVE`: `recencyDays > 90` hari atau akun lama (`> 30` hari) tanpa transaksi lunas.
3. **Bulk Upsert Idempoten:** Seluruh pemuatan menggunakan parameterized `Prisma.sql` `INSERT ... ON CONFLICT DO UPDATE` dalam 2 gelombang paralel sehingga aman dijalankan berulang tanpa duplikasi baris dan selesai dalam ~3,5 detik pada database cloud Supabase.

---

## 5. Bukti Verifikasi Live (15 Desember 2026)

- **Migrasi Live:** `npm --prefix backend run prisma:migrate:deploy` sukses menerapkan `20261215000000_add_dw_star_schema` ke PostgreSQL Supabase (`aws-0-ap-northeast-1.pooler.supabase.com:5432`).
- **Eksekusi ETL Live (`npm --prefix backend run etl:run`):** Diuji 2 kali untuk memastikan idempotensi — selesai dalam **3.541 ms**, `rowsExtracted: 76`, `rowsLoaded: 59` (`dimDate: 8`, `dimCategory: 6`, `dimEbook: 19`, `dimCustomer: 7`, `dimPaymentMethod: 2`, `factSales: 10`, `factOrderFunnel: 7`), paritas OLTP vs DW `10/10` (`isInSync: true`).
- **Diagram Visual Editable (Draw.io):** Lihat [`docs/diagram/06-business-intelligence/bi-data-warehouse.drawio`](../diagram/06-business-intelligence/bi-data-warehouse.drawio).
