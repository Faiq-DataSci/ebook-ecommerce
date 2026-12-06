# API Traceability Matrix (`api-traceability.md`)

**Status:** `[ADA]` (seluruh endpoint inti bisnis, ulasan/rating, & Admin CRUD lengkap terimplementasi di `backend/src/modules/` dan lulus 21 file / 185 tes Vitest) | `[RENCANA]` (pembatasan ulasan hanya pembeli sah #6, snapshot SAW #11, dan uji E2E live penuh untuk `admin-web` & perangkat `mobile`)

Matriks ini memetakan setiap ID kebutuhan dari [`docs/00-project/requirements.md`](../00-project/requirements.md) ke Use Case ([`use-cases.md`](../01-design/use-cases.md)), Endpoint pada [`api-spec.yaml`](./api-spec.yaml), Entitas pada [`schema.prisma`](../../backend/prisma/schema.prisma), serta Kasus Uji pada [`test-cases.md`](../09-testing/test-cases.md).

---

## 1. Matriks Keterlacakan Kebutuhan ke API

| Requirement ID | Use Case | Endpoint | HTTP Method | Role | Request Schema | Response Schema | Entity | Test Case | Status |
|---|---|---|---|---|---|---|---|---|---|
| **FR-C01** | `UC-C01` | `/api/v1/auth/sync`, `/api/v1/auth/public-config` | `POST`, `GET` | `CUSTOMER \| ADMIN` / Publik | `{ fullName?, phone? }` | `UserSuccessResponse` | `User` | `user-auth-routes.test.ts` | `[ADA]` |
| **FR-C02** | `UC-C02` | `/api/v1/users/me` | `GET`, `PATCH` | `CUSTOMER \| ADMIN` | `{ fullName?, phone? }` | `UserSuccessResponse` | `User` | `user-auth-routes.test.ts`, `user.service.test.ts` | `[ADA]` |
| **FR-C03** | `UC-C03` | `/api/v1/categories`, `/api/v1/ebooks` | `GET` | Publik | `PageParam`, `LimitParam`, `categoryId` | `PaginatedEbooksResponse` | `Category`, `Ebook` | `catalog-routes.test.ts`, `catalog.service.test.ts` | `[ADA]` |
| **FR-C04** | `UC-C04` | `/api/v1/ebooks` | `GET` | Publik | `SearchParam`, `PageParam`, `LimitParam` | `PaginatedEbooksResponse` | `Ebook` | `catalog-routes.test.ts` | `[ADA]` |
| **FR-C05** | `UC-C05` | `/api/v1/ebooks/{id}` | `GET` | Publik | `UuidIdParam` | `SuccessResponse` | `Ebook`, `Category` | `catalog-routes.test.ts` | `[ADA]` |
| **FR-C06** | `UC-C06` | `/api/v1/recommendations/saw` | `GET` | Publik | `categoryId?`, `LimitParam` | `SuccessResponse` (`sawScore`, `rank`) | `Ebook`, `SawCriterion` | `saw-routes.test.ts`, `saw.service.test.ts` | `[ADA]` |
| **FR-C07** | `UC-C07` | `/api/v1/orders`, `/api/v1/orders/{id}/cancel` | `POST` | `CUSTOMER` | `{ ebookIds[] }` | `SuccessResponse` | `Order`, `OrderItem`, `Payment`, `Ebook`, `EbookAccess` | `order-payment-routes.test.ts`, `order.service.test.ts` | `[ADA]` |
| **FR-C08** | `UC-C08`, `UC-SYS02` | `POST /api/v1/orders` *(inisiasi QRIS)*, `/api/v1/payments/webhook`, `/api/v1/payments/demo-qris/*` | `POST`, `GET` | `CUSTOMER` / Gateway | `{ ebookIds[] }` / Webhook payload | `SuccessResponse` | `Payment`, `Order`, `Transaction`, `EbookAccess` | `order-payment-routes.test.ts`, `payment.service.test.ts`, `xendit-payment.test.ts` | `[ADA]` *(rute `/payments` terpisah digabung ke `/orders`)* |
| **FR-C09** | `UC-C09` | `/api/v1/orders/me`, `/api/v1/orders/{id}` | `GET` | `CUSTOMER` | `UuidIdParam` / `OrderStatusParam` | `SuccessResponse` | `Order`, `Payment` | `order-payment-routes.test.ts` | `[ADA]` |
| **FR-C10** | `UC-C09`, `UC-SYS03` | `/api/v1/orders/me`, `/api/v1/orders/{id}`, `/api/v1/transactions/my` | `GET` | `CUSTOMER` | `PageParam`, `LimitParam` | `SuccessResponse` | `Transaction`, `Order`, `OrderItem` | `transaction-routes.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **FR-C11** | `UC-C10`, `UC-SYS05` | `/api/v1/ebooks/{id}/access-url` | `GET` | `CUSTOMER` | `UuidIdParam` | `{ signedUrl, expiresInSeconds }` | `EbookAccess`, `Ebook` | `ebook-access.service.test.ts`, `order-payment-routes.test.ts` | `[ADA]` |
| **FR-C12** | `UC-C12` | `/api/v1/ebooks/{id}/reviews`, `/api/v1/ebooks/{id}/reviews/me` | `GET`, `POST`, `DELETE` | Publik / `CUSTOMER \| ADMIN` | `{ rating, title, comment }` | `SuccessResponse` (`summary`, `items`/`review`) | `EbookReview`, `Ebook` | `review-routes.test.ts`, `review-service.test.ts` | `[ADA]` *(pembatasan hanya pembeli sah #6 `[RENCANA]`)* |
| **FR-A01** | `UC-A01`, `UC-SYS01` | `/api/v1/admin/ping`, `/api/v1/admin/*` | `GET` | `ADMIN` | Bearer JWT | `SuccessResponse` | `User`, `UserRole` | `health.test.ts`, `admin-routes.test.ts` | `[ADA]` |
| **FR-A02** | `UC-A08` | `/api/v1/admin/dashboard` | `GET` | `ADMIN` | — | `SuccessResponse` | `Order`, `Transaction`, `Ebook`, `User` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A03** | `UC-A02` | `/api/v1/admin/categories`, `/api/v1/admin/categories/{id}` | `GET`, `POST`, `PATCH`, `PUT`, `DELETE` | `ADMIN` | `{ name, slug?, description?, isActive? }` | `SuccessResponse` | `Category` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A04** | `UC-A03`, `UC-A04` | `/api/v1/admin/ebooks*` (termasuk `upload-cover`, `upload-pdf`), `/api/v1/admin/authors*` | `GET`, `POST`, `PATCH`, `PUT`, `DELETE` | `ADMIN` | `multipart/form-data` / metadata | `SuccessResponse` | `Ebook`, `Category`, `Author` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A05** | `UC-A05` | `/api/v1/admin/customers`, `/api/v1/admin/customers/{id}`, `/{id}/status` | `GET`, `PATCH` | `ADMIN` | `PageParam`, `SearchParam`, `UuidIdParam` | `SuccessResponse` | `User`, `Order` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A06** | `UC-A06` | `/api/v1/admin/orders`, `/api/v1/admin/orders/{id}`, `/{id}/access`, `/{id}/simulate-payment` | `GET`, `PATCH`, `POST` | `ADMIN` | `OrderStatusParam`, `StartDateParam`, `EndDateParam` | `SuccessResponse` | `Order`, `OrderItem`, `Payment` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A07** | `UC-A06` | `/api/v1/admin/payments` | `GET` | `ADMIN` | `PageParam`, `LimitParam` | `SuccessResponse` | `Payment`, `Order` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A08** | `UC-A07` | `/api/v1/admin/transactions` | `GET` | `ADMIN` | `StartDateParam`, `EndDateParam` | `SuccessResponse` | `Transaction` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A09** | `UC-A08` | `/api/v1/admin/reports/sales` | `GET` | `ADMIN` | `StartDateParam`, `EndDateParam`, `groupBy` | `SuccessResponse` | `Transaction`, `OrderItem` | `admin-routes.test.ts` | `[ADA]` |
| **FR-A10** | `UC-A09` | `/api/v1/admin/saw/weights` | `GET`, `PUT` | `ADMIN` | `{ replaceAll?, criteria[] }` (`Σ = 1.0`) | `SuccessResponse` | `SawCriterion` | `saw-routes.test.ts`, `admin-routes.test.ts` | `[ADA]` |
| **FR-A11** | `UC-A10` | `/api/v1/admin/accesses/{id}`, `/api/v1/admin/orders/{id}/access` | `PATCH` | `ADMIN` | `{ isRevoked }` | `SuccessResponse` | `EbookAccess` | `admin-routes.test.ts` | `[ADA]` |
| **FR-S01..S06** | `UC-SYS04` | `/api/v1/recommendations/saw` | `GET` | Publik | `categoryId?`, `LimitParam` | `SuccessResponse` (`sawScore`, `rank`) | `Ebook`, `SawCriterion` *(snapshot `[RENCANA]`)* | `saw.service.test.ts`, `saw-routes.test.ts` | `[ADA]` *(snapshot #11 `[RENCANA]`)* |
| **NFR-01..NFR-08** | `UC-SYS01..05` | Seluruh endpoint `/api/v1/*` | Semua | Sesuai endpoint | Validasi Zod, Bearer JWT, Signature, Helmet, Rate Limit | `SuccessResponse` / `ErrorResponse` | Semua entitas | 21 file / 185 tes Vitest + `security-check.mjs` | `[ADA]` *(audit penetrasi live `[RENCANA]`)* |

---

## 2. Catatan Konsistensi & Gap
1. Seluruh endpoint inti bisnis, ulasan/rating (`FR-C12`), Admin CRUD penulis (`/admin/authors*`), dan kontrol keamanan dasar telah berstatus `[ADA]` di `backend/src/` dan lulus 21 file / 185 tes Vitest.
2. Inisiasi pembayaran Xendit Dynamic QRIS digabung dalam `POST /api/v1/orders` dan pemantauan status melalui `GET /api/v1/orders/:id`; tidak ada rute terpisah `POST /api/v1/payments` atau `GET /api/v1/payments/:id`.
3. Sisa `[RENCANA]`: pembatasan ulasan hanya untuk pembeli sah & moderasi (Keputusan #6), kebijakan formal `ratingAvg = 0` (#7), snapshot historis SAW (#11), dan uji E2E live lintas platform penuh (`admin-web` & perangkat `mobile`).
