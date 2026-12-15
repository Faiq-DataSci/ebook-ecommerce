# Design Traceability Matrix (`design-traceability.md`)

**Status:** `[ADA]` (seluruh matriks keterlacakan desain inti telah terimplementasi pada codebase aktual: 10 modul backend, 12 model Prisma, 3 aplikasi klien, dan 5 file `.drawio`) | `[RENCANA]` (`FR-S05` snapshot SAW #11, pembatasan pembeli sah & moderasi `FR-C12` #6, perbaikan celah `BR-ACC-06` pada `FR-C11`, uji beban formal `NFR-05`, serta re-run pengujian pasca komit 6–13 Des & CI aktif pada `NFR-08`)

Dokumen ini memetakan seluruh ID kebutuhan dari [`docs/00-project/requirements.md`](../00-project/requirements.md) ke artefak desain pada folder `docs/01-design/` agar setiap kebutuhan dapat ditelusuri hingga ke entitas data dan komponen implementasi.

> **Keterangan Singkatan:** **UC** = *Use Case*; **AD** = *Activity Diagram*; **SD** = *Sequence Diagram*; **SAW** = *Simple Additive Weighting*; **RBAC** = *Role-Based Access Control*; **JWT** = *JSON Web Token*.

---

## 1. Matriks Keterlacakan Kebutuhan Fungsional — Pengunjung & Pelanggan (`FR-Cxx`)

| Req ID | Use Case (`use-case-diagram.md` / `use-cases.md`) | Activity Diagram (`activity-diagram.md`) | Sequence Diagram (`sequence-diagram.md`) | Entitas Data (`class-diagram.md`) | Komponen (`component-diagram.md`) | Status |
|---|---|---|---|---|---|---|
| **FR-C01** | `UC-04` / `UC-C01` | AD #1 (Registrasi, `/auth/verified`, & Login) | SD #1 (Login Supabase Auth + JWT) | `User`, `UserRole` | `mobile`, `pengunjung-web`, `backend`, `Supabase Auth` | `[ADA]` |
| **FR-C02** | `UC-05` / `UC-C02` | AD #1 (Sesi Aktif) | SD #1 (`GET/PATCH /users/me`) | `User` | `mobile`, `pengunjung-web`, `backend` | `[ADA]` |
| **FR-C03** | `UC-01` / `UC-C03` | AD #2 (Jelajah Katalog & Filter) | *(CRUD/baca standar — lihat Gap #3)* | `Category`, `Author`, `Ebook` | `mobile`, `pengunjung-web`, `backend`, `PostgreSQL` | `[ADA]` |
| **FR-C04** | `UC-01` / `UC-C04` | AD #2 (Pencarian E-Book) | *(CRUD/baca standar — lihat Gap #3)* | `Ebook`, `Author` | `mobile`, `pengunjung-web`, `backend`, `PostgreSQL` | `[ADA]` |
| **FR-C05** | `UC-02` / `UC-C05` | AD #2 (Detail & Ulasan E-Book) | *(CRUD/baca standar — lihat Gap #3)* | `Ebook`, `Category`, `Author`, `EbookReview` | `mobile`, `pengunjung-web`, `backend` | `[ADA]` |
| **FR-C06** | `UC-03` / `UC-C06` | AD #3 (Rekomendasi SAW) | SD #5 (Permintaan Rekomendasi SAW) | `Ebook`, `SawCriterion` `[ADA]` | `mobile`, `pengunjung-web`, `backend (SAW Engine)` | `[ADA]` *(penguncian #5/#9 `[RENCANA]`)* |
| **FR-C07** | `UC-06` / `UC-C07` | AD #4 (Checkout, Gratis `Rp 0`, & `/cancel`) | SD #2 (Checkout hingga Pembayaran) | `Order`, `OrderItem`, `Ebook`, `EbookAccess` | `mobile`, `pengunjung-web`, `backend`, `PostgreSQL` | `[ADA]` |
| **FR-C08** | `UC-07` / `UC-C08` | AD #5 (Dynamic QRIS Xendit / Demo QRIS) | SD #2 & SD #3 (Gateway + Webhook) | `Order`, `Payment`, `PaymentStatus` | `mobile`, `pengunjung-web`, `backend`, `Xendit QRIS` | `[ADA]` *(Test Mode; Live `[RENCANA]`)* |
| **FR-C09** | `UC-08` / `UC-C09` | AD #5 & AD #6 (Status Payment/Order) | SD #2 & SD #3 | `Order`, `Payment` | `mobile`, `pengunjung-web`, `backend` | `[ADA]` |
| **FR-C10** | `UC-08` / `UC-C09` | AD #7 (Penerbitan Akses & Transaksi) | SD #3 (Webhook Atomik) | `Transaction`, `Order`, `OrderItem` | `mobile`, `pengunjung-web`, `backend`, `PostgreSQL` | `[ADA]` |
| **FR-C11** | `UC-09` / `UC-C10` | AD #8 (Signed URL 300 dtk & In-App Reader) | SD #4 (`GET /ebooks/:id/access-url`) | `EbookAccess`, `Ebook` | `mobile`, `pengunjung-web`, `backend`, `Supabase Storage` | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
| **FR-C12** | `UC-10` / `UC-C11` | *(Belum ada AD khusus; endpoint `[ADA]`)* | `GET/POST/DELETE /ebooks/:id/reviews` `[ADA]` | `EbookReview` `[ADA]`, `Ebook` | `mobile`, `pengunjung-web`, `backend` | `[ADA]` sebagian *(pembatasan pembeli sah/moderasi #6 & kebijakan #7 `[RENCANA]`)* |

---

## 2. Matriks Keterlacakan Kebutuhan Fungsional — Admin (`FR-Axx`)

| Req ID | Use Case (`use-case-diagram.md` / `use-cases.md`) | Activity Diagram (`activity-diagram.md`) | Sequence Diagram (`sequence-diagram.md`) | Entitas Data (`class-diagram.md`) | Komponen (`component-diagram.md`) | Status |
|---|---|---|---|---|---|---|
| **FR-A01** | `UC-11` / `UC-A01` | AD #1 (Login + Role `ADMIN`) | SD #1 (Verifikasi JWT & Role) | `User`, `UserRole` | `admin-web`, `backend`, `Supabase Auth` | `[ADA]` |
| **FR-A02** | `UC-11` / `UC-A08` | *(Agregasi KPI — lihat Gap #3)* | *(Agregasi KPI — lihat Gap #3)* | `Order`, `Transaction`, `Ebook`, `User` | `admin-web`, `backend`, `PostgreSQL` | `[ADA]` |
| **FR-A03** | `UC-12` / `UC-A02` | AD #9 (Kelola Kategori, Penulis, & E-Book) | *(CRUD standar — lihat Gap #3)* | `Category`, `Author` `[ADA]` | `admin-web`, `backend`, `PostgreSQL` | `[ADA]` |
| **FR-A04** | `UC-12` / `UC-A03`, `UC-A04` | AD #9 (Kelola E-Book, `upload-cover`, `upload-pdf-url`) | *(CRUD standar — lihat Gap #3)* | `Ebook`, `Category`, `Author` | `admin-web`, `backend`, `Supabase Storage` | `[ADA]` |
| **FR-A05** | `UC-15` / `UC-A05` | *(CRUD/kill-switch — lihat Gap #3)* | *(CRUD/kill-switch — lihat Gap #3)* | `User`, `Order`, `Transaction`, `AuditLog` | `admin-web`, `backend`, `PostgreSQL` | `[ADA]` |
| **FR-A06** | `UC-14` / `UC-A06` | *(Pantau & simulasi — lihat Gap #3)* | *(Pantau & simulasi — lihat Gap #3)* | `Order`, `OrderItem`, `AuditLog` | `admin-web`, `backend`, `PostgreSQL` | `[ADA]` |
| **FR-A07** | `UC-14` / `UC-A06` | AD #6 (Webhook Pembayaran) | SD #3 (Webhook Payment Gateway) | `Payment`, `Order`, `AuditLog` | `admin-web`, `backend`, `Xendit QRIS` | `[ADA]` |
| **FR-A08** | `UC-14` / `UC-A07` | AD #7 (Pencatatan Transaksi) | SD #3 | `Transaction`, `Payment`, `Order` | `admin-web`, `backend`, `PostgreSQL` | `[ADA]` |
| **FR-A09** | `UC-14` / `UC-A08` | *(Agregasi laporan — lihat Gap #3)* | *(Agregasi laporan — lihat Gap #3)* | `Transaction`, `OrderItem`, `Ebook` | `admin-web`, `backend`, `PostgreSQL` | `[ADA]` |
| **FR-A10** | `UC-13` / `UC-A09` | AD #10 (Ubah Bobot SAW) | *(CRUD bobot — penguncian #5/#9 `[RENCANA]`)* | `SawCriterion` `[ADA]`, `AuditLog` `[ADA]` | `admin-web`, `backend (SAW Engine)` | `[ADA]` *(penguncian #5/#9 `[RENCANA]`)* |
| **FR-A11** | `UC-15` / `UC-A10` | *(Cabut/pulihkan akses — lihat Gap #3)* | *(Cabut/pulihkan akses — lihat Gap #3)* | `EbookAccess`, `AuditLog` | `admin-web`, `backend`, `PostgreSQL` | `[ADA]` |

---

## 3. Matriks Keterlacakan SPK SAW (`FR-Sxx`) & Non-Fungsional (`NFR-xx`)

| Req ID | Use Case | Activity Diagram | Sequence Diagram | Entitas Data | Komponen & Kontrol | Status |
|---|---|---|---|---|---|---|
| **FR-S01** | `UC-03` / `UC-SYS04` | AD #3 | SD #5 | `Ebook`, `SawCriterion` | `backend (SAW Engine)` (Backend-Only, `sawCache`) | `[ADA]` |
| **FR-S02** | `UC-03`, `UC-13` / `UC-A09` | AD #3, AD #10 | SD #5 | `SawCriterion` `[ADA]` | `backend` (Zod & `Σ bobot = 1.0` validation) | `[ADA]` *(penguncian #5/#9 `[RENCANA]`)* |
| **FR-S03** | `UC-03` / `UC-SYS04` | AD #3 | SD #5 | `Ebook`, `SawCriterion` | `backend (SAW Engine)` (Benefit/Cost, aman pembagi nol) | `[ADA]` |
| **FR-S04** | `UC-03` / `UC-SYS04` | AD #3 | SD #5 | `Ebook` | `backend (SAW Engine)` (presisi penuh + tie-breaker A–Z) | `[ADA]` |
| **FR-S05** | *(Opsional #11)* | AD #3 (Opsional #11) | SD #5 (`opt`) | `SawCalculationSnapshot` `[RENCANA]` | `backend`, `PostgreSQL` | `[RENCANA]` |
| **FR-S06** | `UC-03` / `UC-SYS04` | AD #3 | SD #5 | `Ebook`, `SawCriterion` | `backend` (Vitest unit test + pembuktian Excel/Jupyter `dataset_saw.xlsx` & `index.ipynb` 11/11 PASS) | `[ADA]` |
| **NFR-01** | `UC-04`, `UC-11` / `UC-SYS01` | AD #1, AD #9, AD #10 | SD #1, SD #4 | `User`, `UserRole`, `AuditLog` | `backend/src/middlewares/auth.middleware.ts` (JWT Supabase, `authCache` 30 dtk, *kill-switch* `isActive`, `authorize`) | `[ADA]` |
| **NFR-02** | `UC-09`, `UC-12` / `UC-SYS05` | AD #8, AD #9 | SD #4 | `EbookAccess`, `Ebook` | `backend` (`access-url` TTL 300 dtk, `upload-pdf-url`) + `Supabase Storage` bucket privat `ebooks-private` | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
| **NFR-03** | — | — | — | — | `.gitignore`, `.env` backend-only, larangan secret di `VITE_*` & Flutter, `helmet`, `noStoreCacheHeaders` | `[ADA]` |
| **NFR-04** | Semua UC | AD #2, AD #4, AD #9, AD #10 | Semua SD | — | `backend/src/middlewares/validate.middleware.ts`, `sanitize.middleware.ts`, & `rate-limit.middleware.ts` | `[ADA]` |
| **NFR-05** | `UC-01`, `UC-03` | AD #2, AD #3 | SD #5 | `Ebook`, `Order` | `backend`, `PostgreSQL` (pagination, index, `TtlCache`: `authCache`/`catalogCache`/`sawCache`) | `[ADA]` sebagian *(uji beban / load test formal `[RENCANA]`)* |
| **NFR-06** | `UC-07`, `UC-14` / `UC-SYS02`, `UC-SYS03` | AD #6, AD #7 | SD #3 | `Payment`, `Order`, `Transaction`, `EbookAccess`, `AuditLog` | `backend` (`prisma.$transaction` + idempotency + `timingSafeEqual`) | `[ADA]` |
| **NFR-07** | `UC-06`, `UC-03` | AD #3, AD #4 | SD #2, SD #5 | `Ebook`, `Order`, `OrderItem`, `Payment`, `Transaction` | `schema.prisma` (`Decimal(12,2)`) & kalkulasi harga/SAW server-side (`orders.service.ts`, `saw.service.ts`) | `[ADA]` |
| **NFR-08** | — | — | — | — | `backend/tsconfig.json`, `vitest.config.ts`, 21 file/191 tes Vitest, 2 skrip tes `admin-web`, 26 file tes `mobile`, E2E `pengunjung-web` | `[ADA]` sebagian *(re-run pasca komit 6–13 Des, `CI` aktif, & ESLint backend `[RENCANA]`)* |

---

## 4. Gap Dokumentasi & Codebase yang Teridentifikasi

1. **Ulasan & Rating (`FR-C12` / `UC-10`):** Model `EbookReview` (`ebook_reviews`), endpoint `GET/POST/DELETE /api/v1/ebooks/:id/reviews`, serta pemodelan pada `.drawio` (10 Des) sudah `[ADA]`; namun Activity/Sequence Diagram khusus ulasan serta penguncian formal Keputusan #6 (pembatasan pembeli sah & moderasi admin) dan #7 (`ratingAvg = 0`) masih `[RENCANA]`.
2. **Model & Snapshot SAW (`FR-S02`, `FR-S05`, `FR-A10`):** Entitas `SawCriterion` (`saw_criteria`) dan manajemen bobot admin sudah `[ADA]`; entitas yang masih belum ada di `schema.prisma` hanya `SawCalculationSnapshot` (`FR-S05`), yang masih menunggu Keputusan #11 (`[RENCANA]`).
3. **Sequence Diagram Operasional Admin & Katalog Publik (`FR-C03`–`FR-C05`, `FR-A02`–`FR-A06`, `FR-A09`–`FR-A11`):** Belum dibuatkan Sequence Diagram Markdown tersendiri karena berfokus pada operasi CRUD/agregasi standar; Activity Diagram sudah mencakup alur inti katalog (#2) dan manajemen kategori/penulis/e-book (#9), sementara seluruh diagram UML/ERD/DFD/Flowchart telah disinkronkan di 5 file `.drawio` (10 Des 2026).
4. **Manajemen Penulis (`BR-A05` — `[ADA]` Terselesaikan):** Entitas `Author` (`authors`) dan CRUD `/api/v1/admin/authors*` sudah `[ADA]` pada `schema.prisma`, backend, `admin-web`, `class-diagram.md`, dan `.drawio` (kolom string `Ebook.author` tetap dipertahankan untuk kompatibilitas tampilan).
5. **Celah Codebase Aktual (`[RENCANA]`):**
   - **Celah `BR-ACC-06` (`FR-C11` / `NFR-02`):** `backend/src/modules/ebook-access/ebook-access.service.ts:30` masih menolak `!ebook.isActive` dengan `404` meski pembeli memiliki `EbookAccess` aktif.
   - **Drift Default Migrasi `payments.provider`:** Migrasi SQL awal masih memakai `DEFAULT 'midtrans'`, sedangkan `backend/prisma/schema.prisma:155` menggunakan `@default("xendit")`.
