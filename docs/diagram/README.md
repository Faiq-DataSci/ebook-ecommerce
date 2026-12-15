# Dokumentasi Diagram Sistem: Sistem Informasi E-Commerce E-Book dan SPK (SAW)

**Status Dokumen:** `[ADA]` — Seluruh **6 file Draw.io (*Multiple Pages*, total 49 halaman editable XML)** telah disinkronkan terhadap codebase aktual: 5 file inti (**44 halaman**, sinkron 10 Desember 2026 untuk 12 tabel OLTP & 3 aktor) ditambah **Kategori 06: Business Intelligence & Data Warehouse (`06-business-intelligence/bi-data-warehouse.drawio`, 5 halaman, ditambahkan 15 Desember 2026)** mencakup arsitektur dual-schema `public`/`dw`, alur ETL bulk upsert idempoten, Star Schema Physical ERD 8 tabel & 3 enum, Sequence Diagram ETL & OLAP, serta DFD Yourdon & DeMarco subsistem BI. Seluruh file lulus validasi XML & geometri (`0 overlap`). *Catatan jujur:* verifikasi runtime URL live produksi (Keputusan #10), penguncian final kriteria SAW (#9), dan snapshot historis SAW (#11) tetap berstatus `[RENCANA]`.

---

## 1. Tujuan Dokumentasi

Direktori `docs/diagram/` menyediakan dokumentasi diagram teknis dan akademik yang **editable** (bukan gambar screenshot) menggunakan pendekatan *category-based diagram documentation* dengan fitur **Multiple Pages** bawaan Draw.io (`diagrams.net`).

Seluruh diagram disusun dan disempurnakan untuk:
1. Mendukung penyusunan laporan akhir mata kuliah Sistem Informasi (Kelompok 3 — 3DSRA, Prodi Sains Data, Universitas Putra Bangsa, 2026).
2. Menjadi peta visual yang akurat, konsisten, dan dapat ditelusuri (*traceable*) langsung ke source code (`backend/`, `web/`, `mobile/`), skema Prisma (`schema.prisma`), serta migrasi PostgreSQL aktual.
3. Memenuhi standar visual monokrom akademik global: latar putih (`#FFFFFF`), isi bentuk putih (`#FFFFFF`), garis/konektor/teks hitam (`#000000`), font **Times New Roman**, tanpa gradient, shadow, 3D, maupun elemen dekoratif, dengan penamaan ringkas tanpa tanda hubung berlebihan.

---

## 2. Daftar Kategori dan File `.drawio` Utama

Sesuai arsitektur dokumentasi terkini (**6 file `.drawio`**), seluruh diagram dikelompokkan sebagai berikut:

| No. | Kategori | File `.drawio` | Jumlah Halaman | Status Modul |
|---|---|---|---|---|
| 01 | Business Process | [`01-business-process/business-process.drawio`](./01-business-process/business-process.drawio) | 8 halaman | `IMPLEMENTED` (`[ADA]`) |
| 02 | UML Diagrams | [`02-uml/uml-diagrams.drawio`](./02-uml/uml-diagrams.drawio) | 15 halaman | `IMPLEMENTED` (`[ADA]` seluruh 15 halaman diagram & manifest deploy; verifikasi live produksi `[RENCANA]`) |
| 03 | Database Diagrams | [`03-database/database-diagrams.drawio`](./03-database/database-diagrams.drawio) | 5 halaman | `IMPLEMENTED` (`[ADA]`) |
| 04 | System Architecture dan Data Flow | [`04-system-architecture/architecture-diagrams.drawio`](./04-system-architecture/architecture-diagrams.drawio) | 9 halaman | `IMPLEMENTED` (`[ADA]`) |
| 05 | SPK Metode SAW | [`05-spk/spk-saw.drawio`](./05-spk/spk-saw.drawio) | 7 halaman | `IMPLEMENTED` (`[ADA]`, bobot final menunggu Keputusan #9) |
| 06 | Business Intelligence & Data Warehouse | [`06-business-intelligence/bi-data-warehouse.drawio`](./06-business-intelligence/bi-data-warehouse.drawio) | 5 halaman | `IMPLEMENTED` (`[ADA]`, schema `dw` & ETL live terverifikasi 15 Des 2026) |
| **Total** | **6 Kategori** | **6 File `.drawio`** | **49 Halaman** | **Tervalidasi XML dan Geometri (0 Overlap)** |

---

## 3. Daftar Seluruh Halaman, Deskripsi, Status, dan Sumber Codebase

### Kategori 01: [`01-business-process/business-process.drawio`](./01-business-process/business-process.drawio) (8 Halaman)

| No. | Nama Halaman | Deskripsi Diagram | Status Implementasi | Sumber Codebase Utama |
|---|---|---|---|---|
| 1 | `Business Process Overview` | Gambaran menyeluruh proses bisnis *Single-Seller B2C* lintas 4 zona (`Pengunjung dan Pelanggan`, `Sistem Backend`, `Layanan Eksternal & PostgreSQL 12 Tabel`, `Admin` 6 modul) mencakup SPK SAW, e-book gratis `Rp 0`, ulasan (`reviews`), penulis (`authors`), dan `upload-pdf-url`. | `IMPLEMENTED` (`[ADA]`) | `docs/docs-proyek-ebook-ecommerce.md`, `backend/src/app.ts`, `backend/src/modules/*` |
| 2 | `Combined Actor Business Flowchart` | Flowchart gabungan 5 swimlane (`Pengunjung`, `Pelanggan`, `Sistem E-Commerce`, `Payment Gateway Xendit`, dan `Admin` paralel independen) mencakup alur katalog/SAW, verifikasi email `/auth/verified`, cabang e-book gratis `Rp 0` vs Dynamic QRIS, webhook/sync/demo, In-App PDF Reader, ulasan, dan kelola penulis. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/*`, `web/*`, `mobile/ebook_store/lib/features/*` |
| 3 | `Customer Flowchart` | Alur end-to-end `Pengunjung` hingga `Pelanggan` dari katalog/ulasan/SAW, registrasi + `/auth/verified` + `/auth/sync`, checkout berbayar vs gratis `Rp 0`, pembayaran QRIS/Demo/batal, baca PDF in-app (`pdfrx`/`pdfjs`), hingga kirim/ubah/hapus ulasan (`isVerifiedPurchase`). | `IMPLEMENTED` (`[ADA]`) | `mobile/ebook_store/lib/features/*`, `web/pengunjung-web/src/app/router.tsx`, `modules/reviews/*` |
| 4 | `Admin Management Flow` | Alur operasional admin terproteksi `authenticate` dan `authorize('ADMIN')` untuk **6 modul aktual** (Kategori, Penulis `/admin/authors`, Katalog E-Book + `upload-cover` & `upload-pdf-url`, Bobot SPK SAW, Transaksi/Simulasi Test Mode/Laporan, Pelanggan & Hak Akses + `AuditLog`). | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/admin/admin.routes.ts`, `admin.service.ts`, `web/admin-web/src/App.tsx` |
| 5 | `Purchase Flowchart` | Detail `OrderService.createOrder` & `cancelOrder`: validasi user aktif, anti-duplikasi akses (`409`), kalkulasi harga server-side, cabang **`totalAmount <= 0` (`createFreeOrderTransaction`)**, Xendit Dynamic QRIS vs `PENDING`, transaksi atomik, dan pembatalan (`Payment FAILED` & `Order CANCELLED`). | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/orders/order.service.ts`, `order.repository.ts`, `xendit.client.ts` |
| 6 | `Payment Flowchart` | Detail 3 pemicu konfirmasi (`POST /payments/webhook`, sinkronisasi `syncPendingOrderWithXendit` via `GET /orders/:id`, serta Demo QRIS & Admin Simulator khusus Xendit Test Mode + `AuditLog`), verifikasi token/HMAC (`timingSafeEqual`), idempotensi, cek nominal, transaksi atomik + invalidasi `catalogCache`/`sawCache`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/payments/payment.service.ts`, `payment.routes.ts`, `admin-transaction.repository.ts` |
| 7 | `E-Book Access Flowchart` | Detail validasi JWT & kill-switch `isActive`, cek `ebook.isActive` (`404`), bypass inspeksi `ADMIN`, cek `EbookAccess` (`!isRevoked`), penerbitan Signed URL 300 dtk dari `ebooks-private` (`500 STORAGE_ERROR`), dan muat di In-App PDF Reader (`pdfrx`/`pdfjs`). | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/ebook-access/ebook-access.service.ts`, `supabase-storage.ts` |
| 8 | `BPMN Business Process` | Kolaborasi BPMN 2.0 (4 Pool: `Pengunjung & Pelanggan`, `Backend REST API`, `Layanan Eksternal`, `Admin` termasuk kelola penulis, Signed Upload PDF & simulasi Test Mode) dengan Start/Intermediate/End Event, Exclusive Gateway `X`, Sequence Flow dan Message Flow. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/*`, `docs/03-business-process/*` |

### Kategori 02: [`02-uml/uml-diagrams.drawio`](./02-uml/uml-diagrams.drawio) (15 Halaman)

| No. | Nama Halaman | Deskripsi Diagram | Status Implementasi | Sumber Codebase Utama |
|---|---|---|---|---|
| 1 | `Use Case Diagram` | **15 Use Case utama + 4 sistem bersama** untuk **3 aktor utama** (`Pengunjung`, `Pelanggan` mewarisi `Pengunjung` via Generalisasi UML, dan `Admin`) serta 3 aktor eksternal (`Supabase Auth`, `Xendit Payment Gateway`, `Supabase Storage`) lengkap dengan `«include»` dan `«extend»`, mencakup ulasan (`reviews`), penulis (`authors`), gratis `Rp 0`, `/auth/verified`, dan Signed Upload PDF. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/*/*.routes.ts`, `web/pengunjung-web/src/app/router.tsx`, `web/admin-web/src/App.tsx`, `mobile/ebook_store/lib/features/*` |
| 2 | `Auth and Registration Activity` | Activity 3-swimlane untuk registrasi/login Supabase Auth, verifikasi JWT dan `authCache`, kill-switch `isActive`, serta sinkronisasi `/api/v1/auth/sync`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/middlewares/auth.middleware.ts`, `modules/auth/*` |
| 3 | `Customer Activity Diagram` | Activity 3-swimlane untuk perjalanan pelanggan lintas Mobile dan Web Pengunjung hingga pembacaan PDF in-app. | `IMPLEMENTED` (`[ADA]`) | `mobile/ebook_store/lib/features/*`, `web/pengunjung-web/src/app/router.tsx` |
| 4 | `Admin Activity Diagram` | Activity 3-swimlane untuk autentikasi RBAC Admin dan 4 aliran kerja operasional beserta invalidasi cache dan `AuditLog`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/admin/*`, `web/admin-web/src/App.tsx` |
| 5 | `Purchase Activity Diagram` | Activity 3-swimlane untuk `OrderService.createOrder`, request QRIS Xendit, transaksi atomik, dan `cancelOrder` dengan proteksi IDOR. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/orders/*` |
| 6 | `Payment Activity Diagram` | Activity 3-swimlane untuk webhook Xendit, idempotensi replay, dan transaksi atomik `prisma.$transaction`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/payments/*` |
| 7 | `E-Book Access Activity` | Activity 3-swimlane untuk validasi kepemilikan `EbookAccess` dan penerbitan Signed URL sementara. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/ebook-access/*`, `supabase-storage.ts` |
| 8 | `Auth and Login Sequence` | Sequence 5-lifeline dengan **UML Activation Bars** dari login Supabase Auth hingga `POST /api/v1/auth/sync` dan pemeriksaan kill-switch `is_active`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/middlewares/auth.middleware.ts`, `modules/auth/auth.controller.ts` |
| 9 | `Purchase E-Book Sequence` | Sequence 6-lifeline dengan **UML Activation Bars** dari `POST /api/v1/orders` hingga `POST /qr_codes` Xendit dan penyimpanan atomik `orders`/`order_items`/`payments`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/orders/*`, `integrations/payment/xendit.client.ts` |
| 10 | `Payment Webhook Sequence` | Sequence 5-lifeline dengan **UML Activation Bars** dan frame `alt/else` yang membedakan alur `PAID` (atomic tx dan akses) vs `FAILED/EXPIRED` (tanpa akses). | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/payments/*` |
| 11 | `E-Book Access Sequence` | Sequence 5-lifeline dengan **UML Activation Bars** dari permintaan `/ebooks/:id/access-url` hingga stream PDF langsung via Signed URL TTL 300 detik. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/ebook-access/*`, `integrations/storage/supabase-storage.ts` |
| 12 | `Admin Management Sequence` | Sequence 5-lifeline dengan **UML Activation Bars** mencakup upload PDF privat, update bobot SAW, dan pencabutan akses serta `AuditLog`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/admin/*`, `integrations/storage/supabase-storage.ts` |
| 13 | `Class Diagram` | **12 domain entity aktual** (termasuk `Author` & `EbookReview` serta `Ebook.authorId`), 4 enum PostgreSQL, relasi & multiplisitas, serta 4 kelompok service layer lengkap (`«use»`). | `IMPLEMENTED` (`[ADA]`) | `backend/prisma/schema.prisma`, `backend/src/modules/*/*.service.ts` |
| 14 | `Component Diagram` | Struktur komponen aktual monorepo (`mobile/ebook_store` 10 modul, `web/pengunjung-web` 13 rute + APK/`pdfjs`/`gsap` + Vercel Analytics/Speed Insights, `web/admin-web` `/admin/` + Vercel Analytics/Speed Insights, pipeline middleware & `/auth/verified`, 10 modul backend + `upload-pdf-url`, Prisma 12 model, adapter eksternal). | `IMPLEMENTED` (`[ADA]`) | Struktur direktori `backend/src/`, `web/`, `mobile/ebook_store/lib/` |
| 15 | `Deployment Diagram` | Topologi infrastruktur memetakan klien (`Flutter APK`, `pengunjung-web`, `admin-web` + `@vercel/analytics`/`@vercel/speed-insights`), manifest hosting **`vercel.json` Multi-Services (dengan pengecualian `/((?!_vercel/).*)`) & `render.yaml` (`[ADA]`)**, serta layanan cloud live (`Supabase Cloud` 12 tabel & `Xendit Test Mode`); verifikasi URL live produksi tetap `[RENCANA]`. | `IMPLEMENTED` (`[ADA]` cloud, diagram & manifest / `[RENCANA]` live produksi) | `vercel.json`, `render.yaml`, `docs/05-deployment/*`, `docs/00-project/keputusan-terbuka.md` |

### Kategori 03: [`03-database/database-diagrams.drawio`](./03-database/database-diagrams.drawio) (5 Halaman)

| No. | Nama Halaman | Deskripsi Diagram | Status Implementasi | Sumber Codebase Utama |
|---|---|---|---|---|
| 1 | `Conceptual ERD Chen` | Model konseptual notasi Chen murni untuk **12 tabel aktual** (11 entitas konseptual termasuk **`PENULIS`** & **`ULASAN E-BOOK`**, relasi belah ketupat, atribut oval, relasi `M:N` `MEMUAT` sebelum dekomposisi, tanpa FK/tipe SQL). | `IMPLEMENTED` (`[ADA]`) | `backend/prisma/schema.prisma`, `docs/01-design/erd.md` |
| 2 | `Logical ERD Martin Crow's Foot` | Model logis relasional **12 entitas aktual** (termasuk **`Author`** & **`EbookReview`**) menggunakan **Native Draw.io ER Table** (3 kolom terstruktur: `Key | Atribut | Tipe Logis`, editable per sel) dengan notasi Crow's Foot untuk seluruh 15 relasi. | `IMPLEMENTED` (`[ADA]`) | `backend/prisma/schema.prisma` |
| 3 | `Physical ERD PostgreSQL` | Skema fisik PostgreSQL **12 tabel snake_case & 4 migrasi SQL** (termasuk **`authors`** & **`ebook_reviews`**) menggunakan **Native Draw.io ER Table** (`Key/Idx | Kolom | Tipe & Constraint SQL`) lengkap dengan 4 enum, **8 CHECK constraints**, **15 FK**, **3 composite UK**, serta catatan drift `payments.provider`. | `IMPLEMENTED` (`[ADA]`) | `backend/prisma/schema.prisma`, `backend/prisma/migrations/*/migration.sql` |
| 4 | `Database Relationships` | Pemetaan **12 tabel** ke 4 domain fungsional serta **matriks lengkap 15 Foreign Key** (`10 RESTRICT`, `4 CASCADE`, `1 SET NULL`) dan justifikasi aturan integritas referensial. | `IMPLEMENTED` (`[ADA]`) | `backend/prisma/migrations/*/migration.sql` |
| 5 | `Database Normalization Analysis` | Analisis normalisasi `UNF`, `1NF`, `2NF`, hingga `3NF/BCNF` pada seluruh **12 tabel**, verifikasi *functional dependencies*, 8 CHECK, serta audit 5 denormalisasi terkontrol (`unit_price`, `total_amount`, `sales_count`, `rating_avg`, `ebooks.author`, `transactions.user_id`). | `IMPLEMENTED` (`[ADA]`) | `backend/prisma/schema.prisma`, `backend/prisma/migrations/*` |

### Kategori 04: [`04-system-architecture/architecture-diagrams.drawio`](./04-system-architecture/architecture-diagrams.drawio) (9 Halaman)

| No. | Nama Halaman | Deskripsi Diagram | Status Implementasi | Sumber Codebase Utama |
|---|---|---|---|---|
| 1 | `System Architecture Overview` | Arsitektur 4-tier *Client-Server* terpusat (Client Layer, Security/Middleware Pipeline, Application Domain Layer, Persistence dan External Services). | `IMPLEMENTED` (`[ADA]`) | `backend/src/app.ts`, `docs/docs-proyek-ebook-ecommerce.md` |
| 2 | `DFD Context` | Notasi **Yourdon & DeMarco** (proses lingkaran tunggal `0.0`) dengan **6 entitas eksternal** (`Pengunjung`, `Pelanggan`, `Admin`, `Supabase Auth`, `Xendit Payment Gateway`, `Supabase Storage`) dan 12 aliran data seimbang sebagai acuan balancing. | `IMPLEMENTED` (`[ADA]`) | `backend/src/app.ts`, `backend/src/modules/*/*.routes.ts` |
| 3 | `DFD Level 0` | Notasi **Yourdon & DeMarco** (8 lingkaran proses `1.0` s.d. `8.0`, data store dua garis horizontal terbuka `D1` s.d. `D9` mencakup seluruh **12 tabel** aktual termasuk `authors` & `ebook_reviews`, entitas persegi panjang) dengan isolasi penuh Proses `3.0 SPK SAW` dan balancing terhadap `DFD Context`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/*`, `backend/prisma/schema.prisma` |
| 4 | `DFD Level 1` | Notasi **Yourdon & DeMarco** (lingkaran sub-proses `4.1`–`4.3`, `5.1`–`5.2`, `6.1`–`6.2` & data store garis paralel terbuka) mencakup jalur gratis `Rp 0`, checkout & batal, webhook/sync/demo idempoten, Signed URL 300 dtk, dan kontrol admin + `audit_logs`. | `IMPLEMENTED` (`[ADA]`) | `modules/orders/*`, `modules/payments/*`, `modules/ebook-access/*` |
| 5 | `Data Flow and Integration` | Aliran payload JSON, TTL cache (`authCache`, `catalogCache`, `sawCache`), validasi media biner, Prisma `$transaction`, webhook, dan stream PDF Signed URL. | `IMPLEMENTED` (`[ADA]`) | `backend/src/utils/ttl-cache.ts`, `integrations/*`, `app.ts` |
| 6 | `Authentication and Authorization` | Pipeline keamanan 5 lapis: Perimeter HTTP, JWT + `authCache` + Supabase `getUser`, Kill-Switch `isActive`, RBAC `authorize`, dan IDOR Ownership Check. | `IMPLEMENTED` (`[ADA]`) | `backend/src/middlewares/auth.middleware.ts`, `order.service.ts`, `ebook-access.service.ts` |
| 7 | `Payment Lifecycle` | Pemisahan tegas State Machine `PaymentStatus` (4 status dan Idempotent Replay) serta `OrderStatus` (5 status termasuk `CANCELLED`) beserta matriks sinkronisasi. | `IMPLEMENTED` (`[ADA]`) | `schema.prisma`, `order.service.ts`, `payment.service.ts` |
| 8 | `E-Book Access Process` | State Machine `NO_ACCESS` -> `ACTIVE_ACCESS` (hanya setelah `VERIFIED/PAID`) -> `SIGNED_URL_ISSUED` (TTL 300 dtk) -> `SIGNED_URL_EXPIRED`, ditambah `REVOKED` dan `ADMIN_INSPECTION`. | `IMPLEMENTED` (`[ADA]`) | `ebook-access.service.ts`, `admin.service.ts`, `supabase-storage.ts` |
| 9 | `External System Integration` | Kontrak integrasi 3 layanan cloud (`Supabase Auth`, `Supabase Storage` privat/publik, `Xendit QRIS API v2022-07-31` dan webhook) beserta batas keamanan secret server-only. | `IMPLEMENTED` (`[ADA]`) | `config/supabase.ts`, `supabase-storage.ts`, `xendit.client.ts` |

### Kategori 05: [`05-spk/spk-saw.drawio`](./05-spk/spk-saw.drawio) (7 Halaman)

| No. | Nama Halaman | Deskripsi Diagram | Status Implementasi | Sumber Codebase Utama |
|---|---|---|---|---|
| 1 | `SAW System Architecture` | Subsistem SPK SAW *backend-only* (`ADR-0002`), konsumen read-only vs admin RBAC, `sawCache`, serta batas isolasi penuh dari domain transaksi. | `IMPLEMENTED` (`[ADA]`) | `modules/recommendations/*`, `services/saw.service.ts`, `admin.routes.ts` |
| 2 | `SAW Process Flow` | Flowchart matematis lengkap: `validateSawWeights` (`Σw = 1.0`), normalisasi `BENEFIT`/`COST` aman terhadap nilai `0`, skor `V_i`, dan tie-breaker A-Z. | `IMPLEMENTED` (`[ADA]`) | `backend/src/services/saw.service.ts`, `recommendation.service.ts` |
| 3 | `SAW Business Process` | Tata kelola kriteria/bobot oleh Admin (Alur A) dan dukungan keputusan rekomendasi pelanggan (Alur B) terpisah tegas dari transaksi komersial. | `IMPLEMENTED` (`[ADA]`) | `docs/03-business-process/saw-recommendation-workflow.md`, `saw.service.ts` |
| 4 | `SAW Activity Diagram` | Activity Diagram 4-swimlane untuk pembaruan bobot Admin dan permintaan rekomendasi Pelanggan (ditempatkan eksklusif di kategori SPK). | `IMPLEMENTED` (`[ADA]`) | `admin.service.ts`, `recommendation.service.ts`, `saw.service.ts` |
| 5 | `SAW Sequence Diagram` | Sequence Diagram 6-lifeline dengan **UML Activation Bars** mencakup Alur A (`PUT /admin/saw/weights`) dan Alur B (`GET /recommendations/saw`). | `IMPLEMENTED` (`[ADA]`) | `admin-saw.repository.ts`, `recommendation.service.ts`, `saw.service.ts` |
| 6 | `SAW Data Flow` | Notasi **Yourdon & DeMarco** (lingkaran `3.1`–`3.4`, data store garis paralel terbuka `D4`, `D3`, `C1`, dan 3 entitas `Admin`, `Pengunjung`, `Pelanggan`), balanced terhadap Proses `3.0` pada `DFD Level 0` dan terisolasi dari `D5/D6/D7`. | `IMPLEMENTED` (`[ADA]`) | `recommendation.service.ts`, `saw.service.ts`, `ttl-cache.ts` |
| 7 | `SAW Database Relationship` | Struktur fisik `saw_criteria`, `ebooks`, dan `categories` menggunakan **Native Draw.io ER Table** (3 kolom: `Key/Idx | Kolom | Tipe SQL`, editable per sel), pemetaan field dinamis non-FK ke 5 kolom `ebooks`, tabel default `DATA SIMULASI`, dan isolasi terhadap tabel komersial *(tervalidasi pula terhadap data DB aktual di `datasets/saw/dataset_saw.xlsx` & `notebooks/saw/index.ipynb`, 11 Des 2026)*. | `IMPLEMENTED` (`[ADA]`) | `migrations/20261126000000_add_saw_criteria/migration.sql`, `saw.service.ts`, `datasets/saw/dataset_saw.xlsx`, `notebooks/saw/index.ipynb` |

### Kategori 06: [`06-business-intelligence/bi-data-warehouse.drawio`](./06-business-intelligence/bi-data-warehouse.drawio) (5 Halaman)

| No. | Nama Halaman | Deskripsi Diagram | Status Implementasi | Sumber Codebase Utama |
|---|---|---|---|---|
| 1 | `BI and DW System Architecture` | Arsitektur 3 lapis subsistem BI: 3 sub-halaman `web/admin-web` (`/admin/bi/overview`, `/insights`, `/warehouse`), middleware `JWT + RBAC ADMIN + Zod`, `BiService` & `BiEtlService` (`/api/v1/admin/bi/*`), dan dual-schema PostgreSQL Supabase (`public` OLTP 12 tabel vs `dw` Star Schema 8 tabel). | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/bi/*`, `web/admin-web/src/features/business-intelligence/*` |
| 2 | `DW ETL Pipeline Flow` | Alur lengkap Extract paralel dari OLTP `public` -> Transform (`DimDate`, skor & Top-5 SAW via `saw.service.ts`, MDR & net revenue, 6 segmen RFM, funnel harian) -> Load 2 gelombang bulk upsert idempoten (`ON CONFLICT DO UPDATE`) ke `dw` -> audit `dw.etl_run_logs` & `public.audit_logs`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/bi/bi-etl.service.ts`, `bi-analytics.helpers.ts`, `scripts/run-dw-etl.ts` |
| 3 | `DW Star Schema Physical ERD` | Skema fisik **Star Schema** PostgreSQL `schema: dw` menggunakan **Native Draw.io ER Table** (`Key/Idx | Kolom | Tipe SQL`) lengkap untuk **5 Dimensi** (`dim_date`, `dim_category`, `dim_ebook`, `dim_customer`, `dim_payment_method`), **2 Fakta** (`fact_sales`, `fact_order_funnel`), **1 Audit Log** (`etl_run_logs`), 3 enum, dan 6 relasi Crow's Foot. | `IMPLEMENTED` (`[ADA]`) | `backend/prisma/schema.prisma`, `backend/prisma/migrations/20261215000000_add_dw_star_schema/migration.sql` |
| 4 | `BI OLAP and ETL Sequence` | Sequence Diagram 6-lifeline dengan **UML Activation Bars** mencakup Alur A (`POST /api/v1/admin/bi/etl/run`) dan Alur B (`GET /overview`, `/olap/cube`, `/funnel`, `/saw-impact`, `/customers/rfm`, `/forecast`, `/export`). | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/bi/bi.routes.ts`, `bi.controller.ts`, `bi.service.ts`, `bi-etl.service.ts` |
| 5 | `BI Data Flow Diagram` | Notasi **Yourdon & DeMarco** (proses lingkaran `9.1`–`9.4`, data store paralel terbuka `D1..D9` OLTP read-only & `DW1..DW3` Data Warehouse, entitas `Admin` & `CLI Scheduler`) memetakan arus sinkronisasi ETL, query OLAP/ekspor, funnel/SAW impact, serta RFM/forecasting. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/bi/*`, `docs/04-database/data-warehouse.md`, `docs/06-modules/business-intelligence.md` |

---

## 4. Hubungan Antarjenis Diagram dan Referensi Silang

1. **Proses Bisnis (`01-business-process`) -> UML Behavioral (`02-uml`)**:
   - `Combined Actor Business Flowchart` merangkum interaksi 5 aktor secara utuh dan konsisten dengan Use Case, Activity Diagram Pembelian/Pembayaran/Akses, Sequence Diagram Pembayaran, ERD, serta implementasi API dan database.
   - `Customer Flowchart` dan `Admin Management Flow` dipertahankan sebagai pandangan rinci per aktor.
2. **UML Structural (`02-uml`) <-> Database (`03-database`)**:
   - `Class Diagram` selaras 1-ke-1 dengan **12 entitas** pada `Logical ERD Martin Crow's Foot` dan **12 tabel** pada `Physical ERD PostgreSQL` (termasuk `Author` & `EbookReview`).
3. **Architecture dan DFD (`04-system-architecture`) <-> Deployment (`02-uml`)**:
   - **Deployment Diagram tidak diduplikasi**: ditempatkan eksklusif di [`02-uml/uml-diagrams.drawio`](./02-uml/uml-diagrams.drawio) halaman `Deployment Diagram` dan direferensikan silang dari `System Architecture Overview`.
4. **DFD Level 0 (`04-system-architecture`) <-> DFD SAW (`05-spk`)**:
   - Proses `3.0 Rekomendasi SPK SAW` pada `DFD Level 0` didekomposisi secara seimbang (*balanced*) menjadi sub-proses `3.1` hingga `3.4` pada `SAW Data Flow` di [`05-spk/spk-saw.drawio`](./05-spk/spk-saw.drawio).
5. **UML (`02-uml`) <-> SPK SAW (`05-spk`)**:
   - `SAW Activity Diagram` dan `SAW Sequence Diagram` tidak diduplikasi: ditempatkan eksklusif di [`05-spk/spk-saw.drawio`](./05-spk/spk-saw.drawio).

---

## 5. Petunjuk Membuka, Mengedit, dan Mengekspor Multiple Pages di Draw.io

1. **Membuka File:**
   - **Draw.io Web:** Buka `https://app.diagrams.net/` -> pilih *Open Existing Diagram* -> pilih salah satu dari 5 file `.drawio`.
   - **Draw.io Desktop:** Klik *File -> Open from -> Device...* dan pilih file `.drawio`.
   - **VS Code / Antigravity IDE:** Pasang ekstensi *Draw.io Integration* (`hediet.vscode-drawio`), lalu klik langsung file `.drawio`.
2. **Navigasi Multiple Pages:**
   - Klik tab halaman di bagian bawah canvas untuk berpindah antar-diagram secara independen.
3. **Mengekspor untuk Laporan Word/PDF:**
   - Pilih tab halaman -> *File -> Export as -> PNG / SVG / PDF* -> centang **Current Page** (atau *All Pages*) dengan *Zoom 200%*–*300%* agar tajam dan tidak terpotong saat dicetak.

---

## 6. Daftar Diagram yang Tidak Dibuat dan Alasannya

| Diagram | Status | Alasan Teknis / Akademik |
|---|---|---|
| **DFD Level 2** | Tidak dibuat | Dekomposisi hingga DFD Level 1 (`4.1` hingga `6.2`) dan `SAW Data Flow` (`3.1` hingga `3.4`) sudah mencapai tingkat atomik fungsi service/controller aktual. |
| **Deployment Architecture (di `04-system-architecture`)** | Tidak diduplikasi | Ditempatkan eksklusif pada `02-uml/uml-diagrams.drawio` halaman `Deployment Diagram`. |
| **Activity dan Sequence SAW (di `02-uml`)** | Tidak diduplikasi | Ditempatkan eksklusif pada `05-spk/spk-saw.drawio` halaman `SAW Activity Diagram` dan `SAW Sequence Diagram`. |
| **ERD / Flow Snapshot Riwayat SAW** | `PLANNED` (Belum dibuat) | Belum ada tabel penyimpanan historis skor SAW di `schema.prisma` (Keputusan Terbuka #11). |
| **Entitas Terpisah `Publishers`** | `PLANNED` (Belum diputuskan) | Model **`Author`** (`authors`, termasuk kolom `affiliation`) dan **`EbookReview`** (`ebook_reviews`) telah **`[ADA]`** di kode maupun seluruh diagram `.drawio`; yang masih menunggu keputusan tim hanyalah apakah `publishers` memerlukan tabel terpisah di luar `authors.affiliation`. |
| **`00-index.drawio`** | Tidak dibuat | Indeks dokumentasi menggunakan `README.md` ini, bukan file `.drawio` indeks terpisah. |

---

*Laporan audit teknis, hasil Design Refinement, validasi XML, dan inspeksi visual tersedia pada [`diagram-audit-report.md`](./diagram-audit-report.md).*
