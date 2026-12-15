# Ketertelusuran Proses Bisnis (Process Traceability)

> **Status Dokumen:** `[ADA]` (Dokumentasi pemetaan ketertelusuran diselaraskan penuh dengan [`requirements.md`](../00-project/requirements.md) dan [`api-spec.yaml`](../02-api/api-spec.yaml)) | **Implementasi Fitur:** `[ADA]` (seluruh proses inti Pengunjung, Pelanggan, Admin, SAW, & manifest deploy `vercel.json`/`render.yaml` terimplementasi; sisa `[RENCANA]`: perbaikan celah `BR-ACC-06`, pembatasan pembeli sah #6, snapshot SAW #11, re-run tes 6–13 Des, uji E2E live `admin-web` & perangkat mobile, audit penetrasi live, serta verifikasi runtime URL produksi)
> **Sumber Kebenaran Utama:** [`requirements.md`](../00-project/requirements.md), [`api-spec.yaml`](../02-api/api-spec.yaml), [`schema.prisma`](../../backend/prisma/schema.prisma), [`test-cases.md`](../09-testing/test-cases.md)

Dokumen ini memetakan keterkaitan menyeluruh dari **Kebutuhan (`Requirement ID`)** ke **Proses Bisnis (`BP-*`)**, **Aktor**, **Modul & Endpoint Aktual**, **Entitas Prisma**, **Test Case**, dan **Status Implementasi**.

---

## 1. Pemetaan Kebutuhan Fungsional Pengunjung & Pelanggan (`FR-C*`)

| Requirement ID | ID Proses | Nama Proses | Aktor | Modul Terkait | Endpoint API Aktual (`api-spec.yaml`) | Entitas Prisma | Test Case | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-C01** | `BP-C01` | Registrasi, Verifikasi Email, & Login | Pengunjung, Pelanggan | Auth (Supabase Auth), Mobile, Web | Supabase Auth, `GET /`, `GET /auth/verified`, `GET /api/v1/auth/public-config`, `POST /api/v1/auth/sync` | `User` | `TC-AUTH-01`–`09`, `user-auth-routes.test.ts` | `[ADA]` |
| **FR-C02** | `BP-C01` *(profil)* | Melihat & Memperbarui Profil Pelanggan | Pelanggan | Users, Mobile, Web | `GET /api/v1/users/me`, `PATCH /api/v1/users/me` | `User` | `user-auth-routes.test.ts`, `user.service.test.ts` | `[ADA]` |
| **FR-C03** | `BP-C02`, `BP-C04` | Penelusuran Katalog & Filter Kategori | Pengunjung, Pelanggan | Catalog, Mobile, Web | `GET /api/v1/categories`, `GET /api/v1/ebooks` | `Category`, `Ebook`, `Author` | `TC-CAT-01`, `catalog-routes.test.ts` | `[ADA]` |
| **FR-C04** | `BP-C03` | Pencarian E-Book | Pengunjung, Pelanggan | Catalog, Mobile, Web | `GET /api/v1/ebooks?search=...` | `Ebook`, `Author` | `catalog-routes.test.ts` | `[ADA]` |
| **FR-C05** | `BP-C05` | Melihat Detail E-Book | Pengunjung, Pelanggan | Catalog, Mobile, Web | `GET /api/v1/ebooks/:id` | `Ebook`, `Category`, `Author` | `catalog-routes.test.ts` | `[ADA]` |
| **FR-C06** | `BP-C06` | Mendapatkan Rekomendasi SPK SAW | Pengunjung, Pelanggan | Recommendations (SAW), Mobile, Web | `GET /api/v1/recommendations/saw` | `Ebook`, `SawCriterion` | `TC-SAW-01`–`15`, `saw-routes.test.ts`, `dataset_saw.xlsx` & `index.ipynb` | `[ADA]` *(penguncian #5/#9 `[RENCANA]`)* |
| **FR-C07** | `BP-C07` | Membuat & Membatalkan Pesanan (*Checkout*, termasuk Gratis `Rp 0`) | Pelanggan | Orders, Mobile, Web | `POST /api/v1/orders`, `POST /api/v1/orders/:id/cancel` | `Order`, `OrderItem`, `Ebook`, `EbookAccess` | `TC-ORD-01`–`08`, `order-payment-routes.test.ts` | `[ADA]` |
| **FR-C08** | `BP-C08` | Pembayaran Dynamic QRIS & Webhook | Pelanggan, Payment Gateway | Payments, Webhook, Mobile, Web | Inisiasi QRIS via `POST /api/v1/orders`, `POST /api/v1/payments/webhook`, `/api/v1/payments/demo-qris/*` | `Payment`, `Order`, `Transaction`, `EbookAccess` | `TC-PAY-03`–`08`, `payment.service.test.ts`, `xendit-payment.test.ts` | `[ADA]` *(Xendit Test Mode; Live `[RENCANA]`)* |
| **FR-C09** | `BP-C09`, `BP-C10` | Memantau Status Pesanan & Pembayaran | Pelanggan | Orders, Mobile, Web | `GET /api/v1/orders/me`, `GET /api/v1/orders/:id` | `Order`, `Payment` | `order-payment-routes.test.ts` | `[ADA]` |
| **FR-C10** | `BP-C10` | Melihat Riwayat Transaksi Resmi | Pelanggan | Transactions, Mobile, Web | `GET /api/v1/transactions/my` | `Transaction`, `Order`, `OrderItem` | `transaction-routes.test.ts` | `[ADA]` |
| **FR-C11** | `BP-C11`, `BP-C12` | Minta Signed URL & Baca PDF In-App Reader | Pelanggan | Ebook Access, Supabase Storage, `pdfrx`/`pdfjs-dist` | `GET /api/v1/ebooks/:id/access-url` *(TTL 300 dtk)* | `EbookAccess`, `Ebook` | `TC-ACC-01`–`06`, `ebook-access.service.test.ts` | `[ADA]` *(celah `BR-ACC-06` arsip `[RENCANA]`)* |
| **FR-C12** | `BP-C05` *(ulasan)* | Membaca, Menulis, & Menghapus Ulasan E-Book | Pengunjung, Pelanggan | Reviews, Mobile, Web | `GET/POST /api/v1/ebooks/:id/reviews`, `DELETE /api/v1/ebooks/:id/reviews/me` | `EbookReview`, `Ebook` | `review-routes.test.ts`, `review-service.test.ts` | `[ADA]` sebagian *(pembatasan pembeli sah/moderasi #6 & #7 `[RENCANA]`)* |

---

## 2. Pemetaan Kebutuhan Fungsional Admin (`FR-A*`)

| Requirement ID | ID Proses | Nama Proses | Aktor | Modul Terkait | Endpoint API Aktual (`api-spec.yaml`) | Entitas Prisma | Test Case | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-A01** | `BP-A01`, `BP-A02` | Autentikasi, Verifikasi Role `ADMIN`, & Profil Admin | Admin | Auth, Admin Web | Supabase Auth, `POST /api/v1/auth/sync`, `GET/PATCH /api/v1/users/me`, `GET /api/v1/admin/ping` | `User`, `AuditLog` | `health.test.ts`, `admin-routes.test.ts`, `test-auth.mjs` | `[ADA]` |
| **FR-A02** | `BP-A13` | Melihat Dashboard KPI Admin | Admin | Admin Dashboard, Admin Web | `GET /api/v1/admin/dashboard` | `Order`, `Transaction`, `Ebook`, `User` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A03** | `BP-A03` | Mengelola Kategori & Penulis (CRUD) | Admin | Admin Catalog/Authors, Admin Web | `/api/v1/admin/categories*`, `/api/v1/admin/authors*` | `Category`, `Author` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A04** | `BP-A04`–`BP-A08` | Mengelola Katalog E-Book, Arsip, & Unggah Sampul/PDF | Admin | Admin Catalog, Storage, Admin Web | `/api/v1/admin/ebooks*`, `PATCH .../status`, `POST /admin/ebooks/upload-cover`, `POST /admin/ebooks/upload-pdf-url`, `POST /admin/ebooks/upload-pdf` | `Ebook`, `Category`, `Author` | `admin-routes.test.ts` (60), `test-catalog-service.mjs` | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
| **FR-A05** | `BP-A09` | Memantau & Mengelola Status Pelanggan (*Kill-Switch*) | Admin | Admin Customers, Admin Web | `GET /api/v1/admin/customers`, `/:id`, `PATCH /:id/status` | `User`, `AuditLog` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A06** | `BP-A10` | Memantau Pesanan & Simulasi Test Mode | Admin | Admin Orders, Admin Web | `GET /api/v1/admin/orders`, `/:id`, `POST /:id/simulate-payment` | `Order`, `OrderItem`, `Payment` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A07** | `BP-A11` | Memantau Pembayaran | Admin | Admin Payments, Admin Web | `GET /api/v1/admin/payments` | `Payment`, `Order` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A08** | `BP-A12` | Memantau Transaksi | Admin | Admin Transactions, Admin Web | `GET /api/v1/admin/transactions` | `Transaction`, `Payment` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A09** | `BP-A13` | Melihat Ringkasan Laporan Penjualan | Admin | Admin Reports, Admin Web | `GET /api/v1/admin/reports/sales` | `Order`, `Transaction`, `Ebook` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A10** | `BP-A14`, `BP-A15` | Mengatur Bobot Kriteria SAW & Audit Hasil | Admin | Admin SAW, Admin Web | `GET/PUT /api/v1/admin/saw/weights` `[ADA]`; `GET /api/v1/admin/saw/audit` `[RENCANA]` (#11) | `SawCriterion` `[ADA]`, `SawCalculationSnapshot` `[RENCANA]` | `saw-routes.test.ts`, `admin-routes.test.ts` | `[ADA]` bobot & pratinjau / `[RENCANA]` snapshot #11 |
| **FR-A11** | `BP-A16` | Mencabut atau Memulihkan `EbookAccess` | Admin | Admin Access, Admin Web | `PATCH /api/v1/admin/accesses/:id`, `PATCH /api/v1/admin/orders/:id/access` | `EbookAccess`, `AuditLog` | `admin-routes.test.ts` | `[ADA]` |

---

## 3. Pemetaan Kebutuhan Fungsional SPK SAW (`FR-S*`) & Non-Fungsional (`NFR-*`)

| Requirement ID | Proses / Cakupan Terkait | Aktor / Komponen | Mekanisme Teknis Aktual | Referensi Dokumen | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-S01** | `BP-C06`, `BP-A14` | Backend (`saw.service.ts`) | Perhitungan SAW murni di backend; bobot klien publik ditolak/diabaikan ([ADR-0002](../adr/0002-backend-only-saw.md)) | [`saw-recommendation-workflow.md`](./saw-recommendation-workflow.md) | `[ADA]` |
| **FR-S02** | `BP-A14`, `BP-C06` | Backend (`saw_criteria`, Zod) | Validasi ketat bobot aktif `w_j > 0` dan `Σ w_j = 1.0` (`400 SAW_CONFIGURATION_INVALID`) | [`criteria-and-weights.md`](../03-saw/criteria-and-weights.md) | `[ADA]` *(penguncian #5/#9 `[RENCANA]`)* |
| **FR-S03** | `BP-C06` | Backend (`normalizeSawMatrix`) | Normalisasi Benefit/Cost aman pembagi nol (`Cost 0 -> 1.0`, bebas `NaN`/`Infinity`, `< 0 -> 400 SAW_DATA_INVALID`) | [`normalization-rules.md`](../03-saw/normalization-rules.md) | `[ADA]` *(kebijakan #7/#9 `[RENCANA]`)* |
| **FR-S04** | `BP-C06` | Backend (`calculateSawScores`) | Preferensi $V_i$ presisi penuh, `displayScore` 3 desimal, *tie-breaker* judul A–Z lalu `ebookId` | [`saw-method.md`](../03-saw/saw-method.md) | `[ADA]` |
| **FR-S05** | `BP-A15` | Backend & PostgreSQL | Penyimpanan *snapshot* historis SAW (`SawCalculationSnapshot`, `GET /admin/saw/audit`) | [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) (#11) | `[RENCANA]` |
| **FR-S06** | `BP-C06` | Backend & Bukti Live | `saw.service.test.ts` (14 tes) + `saw-routes.test.ts` (6 tes) + bukti Excel/Python 11 Des (`dataset_saw.xlsx`, `index.ipynb` 11/11 PASS) | [`saw-test-specification.md`](../03-saw/saw-test-specification.md) | `[ADA]` |
| **NFR-01** | Autentikasi, Otorisasi, & RBAC | Backend (`auth.middleware.ts`) | Verifikasi JWT Supabase (`authCache` 30 dtk), *kill-switch* `isActive`, `authorize('ADMIN')`, `audit_logs` | [`security-architecture.md`](../02-architecture/security-architecture.md) | `[ADA]` *(audit penetrasi live `[RENCANA]`)* |
| **NFR-02** | Proteksi Konten PDF Privat | Backend & Supabase Storage | Bucket privat `ebooks-private`, `GET /ebooks/:id/access-url` (TTL 300 dtk), `upload-pdf-url`, `storagePath` tersembunyi | [`ebook-access-workflow.md`](./ebook-access-workflow.md) | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
| **NFR-03** | Perlindungan Secret & Kredensial | Seluruh Repo & Backend | `.gitignore`, `.githooks/pre-commit`, `security-check.mjs`, `helmet`, `noStoreCacheHeaders`, tanpa secret di klien | [`business-rules.md`](./business-rules.md) | `[ADA]` |
| **NFR-04** | Validasi Input & Rate Limiting | Backend (`app.ts`) | `validate.middleware.ts` (Zod), `sanitizeRequestBody`, `apiRateLimiter` & `sensitiveEndpointLimiter` terpasang aktif di `app.ts` | [`exception-and-alternative-flows.md`](./exception-and-alternative-flows.md) | `[ADA]` |
| **NFR-05** | Kinerja & Latensi Endpoint | Backend & PostgreSQL | Pagination, 19 `@@index`, `TtlCache` (`authCache`/`catalogCache`/`sawCache`), `@vercel/speed-insights` | [`database-indexing.md`](../04-database/database-indexing.md) | `[ADA]` sebagian *(uji beban / load test formal `[RENCANA]`)* |
| **NFR-06** | Atomisitas & Idempotensi Transaksi | Backend & PostgreSQL | Webhook `timingSafeEqual` + idempotensi + `prisma.$transaction` + constraint unik `Transaction` & `EbookAccess` | [`transaction-workflow.md`](./transaction-workflow.md) | `[ADA]` |
| **NFR-07** | Presisi Moneter & Ketersediaan | Backend, Prisma, Manifest Deploy | `Decimal(12,2)`, `GET /api/v1/health`, manifest `vercel.json` & `render.yaml` (`[ADA]`); verifikasi runtime URL produksi live (`[RENCANA]`) | [`deployment-architecture.md`](../02-architecture/deployment-architecture.md) | `[ADA]` presisi & manifest / `[RENCANA]` live produksi |
| **NFR-08** | Kualitas, Keterujian, & UI | Backend, Web, Mobile | 21 file / 191 kasus Vitest, `admin-web` 19+2 subtes, E2E `pengunjung-web`, 26 file tes Flutter, Neo-Brutalism 3 klien + 63 hal FigCraft | [`test-results.md`](../09-testing/test-results.md) | `[ADA]` sebagian *(re-run 6–13 Des, ESLint backend, CI aktif, & E2E live `[RENCANA]`)* |
