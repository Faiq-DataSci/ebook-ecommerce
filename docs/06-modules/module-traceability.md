# Matriks Keterlacakan Modul (`Module Traceability`)

**Status:** `[ADA]` (pemetaan dokumentasi lintas artefak; seluruh modul bisnis inti, ulasan/rating, & Admin CRUD lengkap termasuk penulis & `upload-pdf-url` telah `[ADA]` — 21 file / 191 kasus Vitest, `admin-web` 19+2 subtes, `mobile` 26 file, bukti SAW Excel/Python 11/11 PASS) | `[RENCANA]` (re-run tes 6–13 Des, perbaikan celah `BR-ACC-06`, pembatasan ulasan hanya pembeli sah #6, snapshot SAW #11, ESLint backend, dan uji E2E live penuh untuk `admin-web` & perangkat `mobile`)
**Referensi Utama:** [`requirements.md`](../00-project/requirements.md), [`api-spec.yaml`](../02-api/api-spec.yaml), [`process-traceability.md`](../03-business-process/process-traceability.md), [`test-cases.md`](../09-testing/test-cases.md), [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma).

---

## 1. Keterlacakan Kebutuhan Fungsional Pelanggan (`FR-C01` — `FR-C12`)

| Requirement ID | Modul | Endpoint API | Proses Bisnis (`BP-*`) | Test Case | Entitas Prisma | Status |
|---|---|---|---|---|---|---|
| **FR-C01** | Authentication (`authentication.md`) | `GET /auth/public-config`, `POST /api/v1/auth/sync`, callback `GET /` & `/auth/verified` | `BP-C01` | `TC-AUTH-01`, `TC-AUTH-02`, `user-auth-routes.test.ts` (10) | `User` | `[ADA]` |
| **FR-C02** | Authentication (`authentication.md`) | `GET/PATCH /api/v1/users/me` | `BP-C01` | Auth & Profile Tests | `User` | `[ADA]` |
| **FR-C03** | E-Book Catalog (`ebook-catalog.md`) | `GET /api/v1/categories`, `GET /api/v1/ebooks` | `BP-C02`, `BP-C04` | `TC-CAT-01` | `Category`, `Ebook` | `[ADA]` |
| **FR-C04** | E-Book Catalog (`ebook-catalog.md`) | `GET /api/v1/ebooks?search=` | `BP-C03` | `TC-CAT-01` | `Ebook` | `[ADA]` |
| **FR-C05** | E-Book Catalog (`ebook-catalog.md`) | `GET /api/v1/ebooks/:id` | `BP-C05` | `TC-CAT-01` | `Ebook`, `Category` | `[ADA]` |
| **FR-C06** | E-Book Catalog / SAW (`ebook-catalog.md`) | `GET /api/v1/recommendations/saw` | `BP-C06` | `TC-SAW-01` s.d. `TC-SAW-16` | `Ebook`, `Category` | `[ADA]` |
| **FR-C07** | Order Management (`order-management.md`) | `POST /api/v1/orders`, `POST /api/v1/orders/:id/cancel` | `BP-C07` | `order.service.test.ts`, `order-payment-routes.test.ts` | `Order`, `OrderItem`, `Ebook` | `[ADA]` |
| **FR-C08** | Payment Management (`payment-management.md`) | `POST /api/v1/orders` *(inisiasi QRIS)*, `POST /api/v1/payments/webhook`, `/payments/demo-qris/*` | `BP-C08` | `payment.service.test.ts`, `xendit-payment.test.ts` | `Payment`, `Order`, `Transaction` | `[ADA]` *(rute `/payments` terpisah digabung ke `/orders`)* |
| **FR-C09** | Order & Payment (`order-management.md`, `payment-management.md`) | `GET /api/v1/orders/me`, `GET /api/v1/orders/:id` | `BP-C09`, `BP-C10` | `order-payment-routes.test.ts` | `Order`, `Payment` | `[ADA]` *(status pembayaran dipantau via `/orders/:id`)* |
| **FR-C10** | Payment & E-Book Access (`payment-management.md`, `ebook-access.md`) | `GET /api/v1/transactions/my`, `GET /api/v1/orders/me` | `BP-C10` | `transaction-routes.test.ts` | `Transaction`, `Order` | `[ADA]` |
| **FR-C11** | E-Book Access (`ebook-access.md`) | `GET /api/v1/ebooks/:id/access-url` | `BP-C11`, `BP-C12` | `ebook-access.service.test.ts`, `in_app_pdf_reader_test.dart` | `EbookAccess`, `Ebook` | `[ADA]` *(celah `BR-ACC-06` arsip `[RENCANA]`)* |
| **FR-C12** | E-Book Catalog / Reviews (`ebook-catalog.md`) | `GET/POST /api/v1/ebooks/:id/reviews`, `DELETE .../reviews/me` | — | `review-routes.test.ts`, `review-service.test.ts`, `reviews_feature_test.dart` | `EbookReview` (`[ADA]`) | `[ADA]` (backend, pengunjung-web, & mobile; pembatasan pembeli sah #6 `[RENCANA]`) |

---

## 2. Keterlacakan Kebutuhan Fungsional Admin (`FR-A01` — `FR-A11`)

| Requirement ID | Modul | Endpoint API | Proses Bisnis (`BP-*`) | Test Case | Entitas Prisma | Status |
|---|---|---|---|---|---|---|
| **FR-A01** | Authentication & Admin (`authentication.md`, `admin-dashboard.md`) | `GET /api/v1/admin/ping`, `POST /api/v1/auth/sync` | `BP-A01` | `TC-AUTH-03` | `User` | `[ADA]` |
| **FR-A02** | Admin Dashboard (`admin-dashboard.md`) | `GET /api/v1/admin/dashboard` | `BP-A13` | Admin Dashboard Tests | `Order`, `Transaction`, `Ebook`, `User` | `[ADA]` |
| **FR-A03** | E-Book Catalog (`ebook-catalog.md`) | `GET/POST/PATCH/PUT/DELETE /api/v1/admin/categories*` | `BP-A03` | `admin-routes.test.ts` | `Category` | `[ADA]` |
| **FR-A04** | E-Book Catalog (`ebook-catalog.md`) | `GET/POST/PATCH/PUT/DELETE /api/v1/admin/ebooks*` (+ `upload-cover`, `upload-pdf-url`, `upload-pdf`), `/admin/authors*` | `BP-A04`—`BP-A08` | `admin-routes.test.ts` (60), `test-catalog-service.mjs` | `Ebook`, `Author` | `[ADA]` |
| **FR-A05** | Authentication (`authentication.md`) | `GET /api/v1/admin/customers*`, `PATCH /admin/customers/:id/status` | `BP-A09` | `admin-routes.test.ts` | `User` | `[ADA]` |
| **FR-A06** | Order Management (`order-management.md`) | `GET /api/v1/admin/orders*`, `PATCH .../access`, `POST .../simulate-payment` | `BP-A10` | `admin-routes.test.ts` | `Order`, `OrderItem` | `[ADA]` |
| **FR-A07** | Payment Management (`payment-management.md`) | `GET /api/v1/admin/payments` | `BP-A11` | `admin-routes.test.ts` | `Payment` | `[ADA]` |
| **FR-A08** | Payment Management (`payment-management.md`) | `GET /api/v1/admin/transactions` | `BP-A12` | `admin-routes.test.ts` | `Transaction` | `[ADA]` |
| **FR-A09** | Admin Dashboard (`admin-dashboard.md`) | `GET /api/v1/admin/reports/sales` | `BP-A13` | `admin-routes.test.ts` | `Transaction`, `Order`, `OrderItem` | `[ADA]` |
| **FR-A10** | E-Book Catalog / SAW (`ebook-catalog.md`) | `GET/PUT /api/v1/admin/saw/weights` | `BP-A14` | `saw-routes.test.ts`, `admin-routes.test.ts` | `SawCriterion` (`saw_criteria`) | `[ADA]` |
| **FR-A11** | E-Book Access (`ebook-access.md`) | `PATCH /api/v1/admin/accesses/:id`, `PATCH /api/v1/admin/orders/:id/access` | `BP-A16` | `admin-routes.test.ts` | `EbookAccess` | `[ADA]` |

---

## 3. Keterlacakan Kebutuhan SAW (`FR-S01` — `FR-S06`) & Non-Fungsional (`NFR-01` — `NFR-08`)

| Requirement ID | Modul | Endpoint API | Proses Bisnis (`BP-*`) | Test Case | Entitas Prisma | Status |
|---|---|---|---|---|---|---|
| **FR-S01** | E-Book Catalog / SAW (`ebook-catalog.md`) | `GET /api/v1/recommendations/saw` | `BP-C06` | `TC-SAW-01` | `Ebook` | `[ADA]` |
| **FR-S02** | E-Book Catalog / SAW (`ebook-catalog.md`) | `PUT /api/v1/admin/saw/weights` | `BP-A14` | `saw-routes.test.ts` | `SawCriterion` | `[ADA]` |
| **FR-S03** | E-Book Catalog / SAW (`ebook-catalog.md`) | `GET /api/v1/recommendations/saw` | `BP-C06` | `saw.service.test.ts` | `Ebook`, `SawCriterion` | `[ADA]` |
| **FR-S04** | E-Book Catalog / SAW (`ebook-catalog.md`) | `GET /api/v1/recommendations/saw` | `BP-C06` | `saw.service.test.ts` | `Ebook` | `[ADA]` |
| **FR-S05** | E-Book Catalog / SAW (`ebook-catalog.md`) | *Snapshot SAW (Keputusan #11)* | `BP-C06` | `TC-SAW-14`..`15` | Snapshot SAW (`[RENCANA]`) | `[RENCANA]` |
| **FR-S06** | E-Book Catalog / SAW (`ebook-catalog.md`) | `GET /api/v1/recommendations/saw` | `BP-C06` | `saw.service.test.ts`, `dataset_saw.xlsx` & `index.ipynb` (11/11 PASS) | `Ebook`, `SawCriterion` | `[ADA]` |
| **NFR-01** | Authentication & Admin | Seluruh endpoint terproteksi | `BP-C01`, `BP-A01` | `admin-routes.test.ts`, `user-auth-routes.test.ts` | `User` | `[ADA]` *(audit penetrasi live `[RENCANA]`)* |
| **NFR-02** | E-Book Access & Catalog | `GET /api/v1/ebooks/:id/access-url`, `POST /api/v1/admin/ebooks/upload-pdf-url` | `BP-C11`, `BP-C12`, `BP-A08` | `ebook-access.service.test.ts`, `admin-routes.test.ts`, `test:cloud` | `EbookAccess`, `Ebook` | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
| **NFR-03** | Seluruh Modul | — | — | `scripts/security-check.mjs` (1028 file, 0 kebocoran) | — | `[ADA]` |
| **NFR-04** | Seluruh Modul | Seluruh endpoint | — | `validate.test.ts`, `security-hardening.test.ts` | — | `[ADA]` (middleware `helmet`, Zod, `rate-limit`, `sanitize` terpasang di `app.ts`) |
| **NFR-05** | E-Book Catalog & Order | `GET /ebooks`, `GET /recommendations/saw` | `BP-C02`..`BP-C06` | `ttl-cache.test.ts` *(load test produksi `[RENCANA]`)* | `Ebook`, `Order` | `[ADA]` TTL cache / `[RENCANA]` load test |
| **NFR-06** | Payment Management | `POST /api/v1/payments/webhook` | `BP-C08` | `payment.service.test.ts`, `xendit-payment.test.ts` | `Payment`, `Order`, `Transaction`, `EbookAccess` | `[ADA]` |
| **NFR-07** | Order, Payment, Catalog/SAW | `/orders`, `/payments/webhook`, `/recommendations/saw` | `BP-C06`..`BP-C08` | `order.service.test.ts`, `saw.service.test.ts` | `Ebook`, `Order`, `Payment`, `Transaction` | `[ADA]` |
| **NFR-08** | Seluruh Modul Backend | Seluruh endpoint | — | `tsc --noEmit`, `vitest run` (**21 file / 191 kasus**: 185 lulus 5 Des + 6 baru 6–7 Des) | Seluruh 12 model | `[ADA]` *(ESLint backend & re-run 6–13 Des `[RENCANA]`)* |
