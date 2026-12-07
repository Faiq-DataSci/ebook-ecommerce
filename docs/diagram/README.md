# Dokumentasi Diagram Sistem: Sistem Informasi E-Commerce E-Book dan SPK (SAW)

**Status Dokumen:** `[ADA]` — Seluruh 5 file Draw.io (*Multiple Pages*, total **44 halaman** editable XML, termasuk **Combined Actor Business Flowchart**) telah melalui tahap *Design Refinement*, *Layout Optimization*, *Visual Quality Audit*, dan validasi XML/teknis/semantik menyeluruh (snapshot 2 Des 2026: 10 tabel). *Catatan sinkronisasi 7 Des 2026:* `backend/prisma/schema.prisma` kini memiliki **12 tabel & 4 migrasi SQL** (+ `ebook_reviews` & `authors`) serta manifest deploy `vercel.json`/`render.yaml` sudah `[ADA]`; pembaruan visual `.drawio` untuk tambahan terbaru tersebut tetap berstatus `[RENCANA]`.

---

## 1. Tujuan Dokumentasi

Direktori `docs/diagram/` menyediakan dokumentasi diagram teknis dan akademik yang **editable** (bukan gambar screenshot) menggunakan pendekatan *category-based diagram documentation* dengan fitur **Multiple Pages** bawaan Draw.io (`diagrams.net`).

Seluruh diagram disusun dan disempurnakan untuk:
1. Mendukung penyusunan laporan akhir mata kuliah Sistem Informasi (Kelompok 3 — 3DSRA, Prodi Sains Data, Universitas Putra Bangsa, 2026).
2. Menjadi peta visual yang akurat, konsisten, dan dapat ditelusuri (*traceable*) langsung ke source code (`backend/`, `web/`, `mobile/`), skema Prisma (`schema.prisma`), serta migrasi PostgreSQL aktual.
3. Memenuhi standar visual monokrom akademik global: latar putih (`#FFFFFF`), isi bentuk putih (`#FFFFFF`), garis/konektor/teks hitam (`#000000`), font **Times New Roman**, tanpa gradient, shadow, 3D, maupun elemen dekoratif, dengan penamaan ringkas tanpa tanda hubung berlebihan.

---

## 2. Daftar Kategori dan File `.drawio` Utama

Sesuai arsitektur dokumentasi final (maksimal 5 file `.drawio`), seluruh diagram dikelompokkan sebagai berikut:

| No. | Kategori | File `.drawio` | Jumlah Halaman | Status Modul |
|---|---|---|---|---|
| 01 | Business Process | [`01-business-process/business-process.drawio`](./01-business-process/business-process.drawio) | 8 halaman | `IMPLEMENTED` (`[ADA]`) |
| 02 | UML Diagrams | [`02-uml/uml-diagrams.drawio`](./02-uml/uml-diagrams.drawio) | 15 halaman | `IMPLEMENTED` / `PARTIALLY IMPLEMENTED` (Manifest deploy `[ADA]`; diagram & live produksi `[RENCANA]`) |
| 03 | Database Diagrams | [`03-database/database-diagrams.drawio`](./03-database/database-diagrams.drawio) | 5 halaman | `IMPLEMENTED` (`[ADA]`) |
| 04 | System Architecture dan Data Flow | [`04-system-architecture/architecture-diagrams.drawio`](./04-system-architecture/architecture-diagrams.drawio) | 9 halaman | `IMPLEMENTED` (`[ADA]`) |
| 05 | SPK Metode SAW | [`05-spk/spk-saw.drawio`](./05-spk/spk-saw.drawio) | 7 halaman | `IMPLEMENTED` (`[ADA]`, bobot final menunggu Keputusan #9) |
| **Total** | **5 Kategori** | **5 File `.drawio`** | **44 Halaman** | **Tervalidasi XML, Teknis, Semantik, dan Inspeksi Visual** |

---

## 3. Daftar Seluruh Halaman, Deskripsi, Status, dan Sumber Codebase

### Kategori 01: [`01-business-process/business-process.drawio`](./01-business-process/business-process.drawio) (8 Halaman)

| No. | Nama Halaman | Deskripsi Diagram | Status Implementasi | Sumber Codebase Utama |
|---|---|---|---|---|
| 1 | `Business Process Overview` | Gambaran menyeluruh proses bisnis *Single-Seller B2C* lintas 4 zona (Pelanggan, Backend REST API, Supabase dan Xendit, Admin) dengan pemisahan konseptual SPK SAW. | `IMPLEMENTED` (`[ADA]`) | `docs/docs-proyek-ebook-ecommerce.md`, `backend/src/app.ts` |
| 2 | `Combined Actor Business Flowchart` | Flowchart gabungan seluruh aktor dalam 5 swimlane (`Pengunjung`, `Pelanggan`, `Sistem E-Commerce`, `Payment Gateway Xendit`, dan `Admin` paralel independen) mencakup 5 tahap utama dan 7 percabangan kondisi alternatif. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/*`, `web/*`, `mobile/ebook_store/lib/features/*` |
| 3 | `Customer Flowchart` | Alur end-to-end pelanggan dari katalog/SAW, autentikasi, checkout order, pembayaran Xendit QRIS, hingga baca PDF via Signed URL in-app reader. | `IMPLEMENTED` (`[ADA]`) | `mobile/ebook_store/lib/features/*`, `web/pengunjung-web/src/app/router.tsx` |
| 4 | `Admin Management Flow` | Alur operasional admin terproteksi `authenticate` dan `authorize('ADMIN')` untuk 5 modul operasional beserta invalidasi cache dan audit log. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/admin/admin.routes.ts`, `admin.service.ts`, `web/admin-web/src/App.tsx` |
| 5 | `Purchase Flowchart` | Detail proses pembuatan pesanan server-side, anti-duplikasi akses, kalkulasi total dari DB, request Xendit Dynamic QRIS, transaksi DB atomik, dan pembatalan (`CANCELLED`). | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/orders/order.service.ts`, `order.repository.ts`, `xendit.client.ts` |
| 6 | `Payment Flowchart` | Detail pemrosesan webhook pembayaran idempoten (verifikasi `x-callback-token`/HMAC-SHA512 `timingSafeEqual`, validasi nominal, cabang atomik `PAID` vs `FAILED/EXPIRED`). | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/payments/payment.service.ts`, `payment.routes.ts` |
| 7 | `E-Book Access Flowchart` | Detail validasi JWT dan kill-switch, pemeriksaan `EbookAccess` (`!isRevoked`), inspeksi `ADMIN`, dan penerbitan Signed URL 300 detik dari bucket privat `ebooks-private`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/ebook-access/ebook-access.service.ts`, `supabase-storage.ts` |
| 8 | `BPMN Business Process` | Kolaborasi BPMN 2.0 (4 Pool, Start/Intermediate/End Event, Exclusive Gateway `X`, Sequence Flow dan Message Flow) untuk alur inti komersial dan pengawasan admin. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/*`, `docs/03-business-process/*` |

### Kategori 02: [`02-uml/uml-diagrams.drawio`](./02-uml/uml-diagrams.drawio) (15 Halaman)

| No. | Nama Halaman | Deskripsi Diagram | Status Implementasi | Sumber Codebase Utama |
|---|---|---|---|---|
| 1 | `Use Case Diagram` | 13 Use Case utama untuk aktor `Pelanggan` dan `Admin` serta 3 aktor eksternal (`Supabase Auth`, `Xendit`, `Supabase Storage Privat`) lengkap dengan `<<include>>` dan `<<extend>>`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/*/*.routes.ts`, `docs/01-design/use-case-diagram.md` |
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
| 13 | `Class Diagram` | 10 domain entity snapshot 2 Des 2026, 4 enum, relasi dan multiplisitas, serta 4 kelompok service layer *(catatan: `schema.prisma` aktual kini 12 model + `Author` & `EbookReview`; pembaruan diagram `[RENCANA]`)*. | `IMPLEMENTED` (`[ADA]` snapshot / `[RENCANA]` +2 model) | `backend/prisma/schema.prisma`, `backend/src/modules/*/*.service.ts` |
| 14 | `Component Diagram` | Struktur komponen monorepo (`mobile/ebook_store`, `web/pengunjung-web`, `web/admin-web`, pipeline middleware, modul backend, adapter eksternal). | `IMPLEMENTED` (`[ADA]`) | Struktur direktori `backend/src/`, `web/`, `mobile/ebook_store/lib/` |
| 15 | `Deployment Diagram` | Topologi infrastruktur memisahkan layanan cloud live (`Supabase Cloud`, `Xendit Test Mode`) dari hosting Node Backend dan SPA Web *(catatan 7 Des: manifest `vercel.json` Multi-Services & `render.yaml` sudah `[ADA]` di repo; pembaruan diagram & verifikasi live produksi masih `[RENCANA]`)* | `PARTIALLY IMPLEMENTED` (`[ADA]` cloud & manifest / `[RENCANA]` diagram & live produksi) | `vercel.json`, `render.yaml`, `docs/05-deployment/*`, `docs/00-project/keputusan-terbuka.md` |

### Kategori 03: [`03-database/database-diagrams.drawio`](./03-database/database-diagrams.drawio) (5 Halaman)

| No. | Nama Halaman | Deskripsi Diagram | Status Implementasi | Sumber Codebase Utama |
|---|---|---|---|---|
| 1 | `Conceptual ERD Chen` | Model konseptual notasi Chen murni (entitas persegi panjang, relasi belah ketupat, atribut oval, relasi `M:N` `MEMUAT` sebelum dekomposisi, tanpa FK/tipe SQL). | `IMPLEMENTED` (`[ADA]`) | `backend/prisma/schema.prisma`, `docs/01-design/erd.md` |
| 2 | `Logical ERD Martin Crow's Foot` | Model logis relasional 10 entitas (snapshot 2 Des 2026; `schema.prisma` aktual kini 12 model termasuk `Author` & `EbookReview`) menggunakan **Native Draw.io ER Table** (3 kolom terstruktur: `Key | Atribut | Tipe Logis`, editable per sel) dengan notasi Crow's Foot (`ERmandOne`, `ERzeroToOne`, `ERoneToMany`, `ERzeroToMany`) dan resolusi `OrderItem`. | `IMPLEMENTED` (`[ADA]` snapshot / `[RENCANA]` +2 entitas) | `backend/prisma/schema.prisma` |
| 3 | `Physical ERD PostgreSQL` | Skema fisik PostgreSQL 10 tabel snake_case (snapshot 2 Des 2026; migrasi aktual kini 4 file & 12 tabel + `ebook_reviews` & `authors`) menggunakan **Native Draw.io ER Table** (3 kolom terstruktur: `Key/Idx | Kolom | Tipe & Constraint SQL`, editable per sel) lengkap dengan tipe SQL, 4 enum, 7 `CHECK` constraints, index, `ON DELETE`, serta catatan drift default `payments.provider`. | `IMPLEMENTED` (`[ADA]` snapshot / `[RENCANA]` +2 tabel) | `backend/prisma/schema.prisma`, `backend/prisma/migrations/*/migration.sql` |
| 4 | `Database Relationships` | Pemetaan 10 tabel (snapshot 2 Des 2026; aktual 12 tabel) ke 4 domain fungsional serta matriks lengkap Foreign Key dan justifikasi aturan integritas referensial. | `IMPLEMENTED` (`[ADA]` snapshot / `[RENCANA]` +2 tabel) | `backend/prisma/migrations/*/migration.sql` |
| 5 | `Database Normalization Analysis` | Analisis normalisasi `UNF`, `1NF`, `2NF`, hingga `3NF/BCNF`, verifikasi *functional dependencies*, serta audit denormalisasi terkontrol dan gap skema. | `IMPLEMENTED` (`[ADA]`) | `backend/prisma/schema.prisma`, `backend/prisma/migrations/*` |

### Kategori 04: [`04-system-architecture/architecture-diagrams.drawio`](./04-system-architecture/architecture-diagrams.drawio) (9 Halaman)

| No. | Nama Halaman | Deskripsi Diagram | Status Implementasi | Sumber Codebase Utama |
|---|---|---|---|---|
| 1 | `System Architecture Overview` | Arsitektur 4-tier *Client-Server* terpusat (Client Layer, Security/Middleware Pipeline, Application Domain Layer, Persistence dan External Services). | `IMPLEMENTED` (`[ADA]`) | `backend/src/app.ts`, `docs/docs-proyek-ebook-ecommerce.md` |
| 2 | `DFD Context` | Proses tunggal `0.0` dengan 5 entitas eksternal dan 10 aliran data seimbang sebagai acuan balancing. | `IMPLEMENTED` (`[ADA]`) | `backend/src/app.ts`, `backend/src/modules/*/*.routes.ts` |
| 3 | `DFD Level 0` | Dekomposisi seimbang 7 proses (`1.0` hingga `7.0`) dan 8 data store (`D1` hingga `D8`) dengan isolasi proses `3.0 SPK SAW`. | `IMPLEMENTED` (`[ADA]`) | `backend/src/modules/*`, `backend/prisma/schema.prisma` |
| 4 | `DFD Level 1` | Dekomposisi seimbang subsistem transaksi, pembayaran, dan akses PDF (`4.1` hingga `4.3`, `5.1` hingga `5.2`, `6.1` hingga `6.2`). | `IMPLEMENTED` (`[ADA]`) | `modules/orders/*`, `modules/payments/*`, `modules/ebook-access/*` |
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
| 6 | `SAW Data Flow` | Dekomposisi seimbang Proses `3.0` (dari DFD Level 0) menjadi `3.1` hingga `3.4`, data store `D3`, `D4`, `C1`, dan batas isolasi `D5/D6/D7`. | `IMPLEMENTED` (`[ADA]`) | `recommendation.service.ts`, `saw.service.ts`, `ttl-cache.ts` |
| 7 | `SAW Database Relationship` | Struktur fisik `saw_criteria`, `ebooks`, dan `categories` menggunakan **Native Draw.io ER Table** (3 kolom: `Key/Idx | Kolom | Tipe SQL`, editable per sel), pemetaan field dinamis non-FK ke 5 kolom `ebooks`, tabel default `DATA SIMULASI`, dan isolasi terhadap tabel komersial. | `IMPLEMENTED` (`[ADA]`) | `migrations/20261126000000_add_saw_criteria/migration.sql`, `saw.service.ts` |

---

## 4. Hubungan Antarjenis Diagram dan Referensi Silang

1. **Proses Bisnis (`01-business-process`) -> UML Behavioral (`02-uml`)**:
   - `Combined Actor Business Flowchart` merangkum interaksi 5 aktor secara utuh dan konsisten dengan Use Case, Activity Diagram Pembelian/Pembayaran/Akses, Sequence Diagram Pembayaran, ERD, serta implementasi API dan database.
   - `Customer Flowchart` dan `Admin Management Flow` dipertahankan sebagai pandangan rinci per aktor.
2. **UML Structural (`02-uml`) <-> Database (`03-database`)**:
   - `Class Diagram` selaras 1-ke-1 dengan 10 entitas pada `Logical ERD Martin Crow's Foot` dan 10 tabel pada `Physical ERD PostgreSQL` (snapshot 2 Des 2026; pembaruan serentak untuk `Author` & `EbookReview` agar mencapai 12 model `schema.prisma` dijadwalkan pada pembaruan `.drawio` berikutnya).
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
| **ERD / Flow Modul Ulasan (`Review`)** | `PLANNED` (Belum dibuat) | Tabel `ebook_reviews` & endpoint ulasan kini `[ADA]` di backend, namun diagram belum dibuat (Keputusan Terbuka #6). |
| **ERD / Flow Snapshot Riwayat SAW** | `PLANNED` (Belum dibuat) | Belum ada tabel penyimpanan historis skor SAW di `schema.prisma` (Keputusan Terbuka #11). |
| **ERD Entitas Terpisah `Authors` dan `Publishers`** | `PLANNED` (Diagram belum dibuat; `authors` sudah `[ADA]` di kode) | Model **`Author`** (`authors`, migrasi `20261203120000_add_authors`) + FK opsional `ebooks.author_id` + CRUD `/api/v1/admin/authors*` sudah **`[ADA]`** di backend & `admin-web` (mendampingi kolom string `ebooks.author`). Yang masih `PLANNED` adalah pembaruan visual `.drawio` untuk `authors` dan keputusan apakah `publishers` memerlukan tabel terpisah di luar `authors.affiliation`. |
| **`00-index.drawio`** | Tidak dibuat | Indeks dokumentasi menggunakan `README.md` ini, bukan file `.drawio` indeks terpisah. |

---

*Laporan audit teknis, hasil Design Refinement, validasi XML, dan inspeksi visual tersedia pada [`diagram-audit-report.md`](./diagram-audit-report.md).*
