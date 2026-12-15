# Matriks Keterlacakan API (`API Traceability`)

> **Status Dokumen:** `[ADA]` (Dokumentasi pemetaan keterlacakan; sumber kanonik terbaru ada pada [`docs/02-api/api-traceability.md`](../02-api/api-traceability.md))
> **Referensi:** [`requirements.md`](../00-project/requirements.md), [`api-spec.yaml`](../02-api/api-spec.yaml), [`test-cases.md`](../09-testing/test-cases.md)

---

## 1. Matriks Keterlacakan Kebutuhan ke Endpoint API

| Requirement ID | Modul | Endpoint | HTTP Method | Role | Test Case / Suite | Dokumen Referensi | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| **FR-C01** | Auth | `/api/v1/auth/public-config`, `/api/v1/auth/sync`, `GET /`, `GET /auth/verified` | `GET`, `POST` | Publik / `CUSTOMER` / `ADMIN` | `TC-AUTH-01`–`04`, `user-auth-routes.test.ts` | [`api-authentication.md`](./api-authentication.md) | `[ADA]` |
| **FR-C02** | Profile | `/api/v1/users/me` | `GET`, `PATCH` | `CUSTOMER` / `ADMIN` | `TC-AUTH-10` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-C03** | Catalog | `/api/v1/ebooks`, `/api/v1/categories` | `GET` | Publik | `TC-CAT-01`, `TC-CAT-04`–`06` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-C04** | Catalog | `/api/v1/ebooks?search=` | `GET` | Publik | `TC-CAT-03` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-C05** | Catalog | `/api/v1/ebooks/:id` | `GET` | Publik | `TC-CAT-02`, `TC-CAT-05` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-C06** | SPK SAW | `/api/v1/recommendations/saw` | `GET` | Publik | `TC-SAW-01`–`16`, `saw-routes.test.ts`, `dataset_saw.xlsx` & `index.ipynb` (11/11 PASS) | [`api-saw-contract.md`](./api-saw-contract.md) | `[ADA]` |
| **FR-C07** | Order | `/api/v1/orders` *(termasuk QRIS Xendit & free Rp 0)* | `POST` | `CUSTOMER` | `TC-ORD-01`–`06`, `order-payment-routes.test.ts`, `order.service.test.ts` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-C08** | Payment | `/api/v1/payments/webhook`, `/api/v1/payments/demo-qris/*` *(inisiasi QRIS tergabung di `POST /orders`)* | `POST`, `GET` | `PAYMENT_GATEWAY` / Demo | `TC-PAY-01`–`11`, `order-payment-routes.test.ts`, `payment.service.test.ts` | [`api-webhook-contract.md`](./api-webhook-contract.md) | `[ADA]` |
| **FR-C09** | Order | `/api/v1/orders/me`, `/api/v1/orders/:id`, `/api/v1/orders/:id/cancel` | `GET`, `POST` | `CUSTOMER` | `TC-ORD-07`–`09`, `TC-PAY-08`–`10` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-C10** | Transaction | `/api/v1/transactions/my` | `GET` | `CUSTOMER` | `TC-ORD-07`, `TC-ORD-08`, `transaction-routes.test.ts` | [`api-gap-register.md`](./api-gap-register.md) | `[ADA]` |
| **FR-C11** | Ebook Access | `/api/v1/ebooks/:id/access-url` | `GET` | `CUSTOMER` / `ADMIN` | `TC-ACC-01`–`05`, `ebook-access.service.test.ts` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` *(gap `BR-ACC-06` arsip `[RENCANA]`)* |
| **FR-C12** | EbookReview | `/api/v1/ebooks/:id/reviews`, `/api/v1/ebooks/:id/reviews/me` | `GET`, `POST`, `DELETE` | Publik / `CUSTOMER` / `ADMIN` | `review-routes.test.ts` | [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) (#6, #7) | `[ADA]` endpoint & klien / `[RENCANA]` kebijakan #6 & #7 |
| **FR-A01** | Admin Auth | `/api/v1/auth/sync`, `/api/v1/admin/ping` | `POST`, `GET` | `ADMIN` | `TC-FOUND-02`, `TC-AUTH-05`, `06` | [`api-authentication.md`](./api-authentication.md) | `[ADA]` |
| **FR-A02** | Admin Dashboard | `/api/v1/admin/dashboard` | `GET` | `ADMIN` | `TC-ADM-01` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-A03** | Admin Category | `/api/v1/admin/categories`, `/api/v1/admin/categories/:id`, `/api/v1/admin/categories/:id/status` | `GET`, `POST`, `PATCH`, `PUT`, `DELETE` | `ADMIN` | `TC-CAT-07`–`09`, `TC-ADM-02`, `admin-routes.test.ts` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-A04** | Admin Ebook & Author | `/api/v1/admin/ebooks*` (`upload-cover`, `upload-pdf-url`, `upload-pdf`, `:id/status`), `/api/v1/admin/authors*` | `GET`, `POST`, `PATCH`, `PUT`, `DELETE` | `ADMIN` | `TC-ADM-03`, `admin-routes.test.ts` (60) | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-A05** | Admin User | `/api/v1/admin/customers`, `/api/v1/admin/customers/:id`, `/api/v1/admin/customers/:id/status` | `GET`, `PATCH` | `ADMIN` | `TC-ADM-04`, `admin-routes.test.ts` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-A06** | Admin Order | `/api/v1/admin/orders`, `/api/v1/admin/orders/:id`, `/:id/access`, `/:id/simulate-payment` | `GET`, `PATCH`, `POST` | `ADMIN` | `TC-ADM-05`, `admin-routes.test.ts` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-A07** | Admin Payment | `/api/v1/admin/payments` | `GET` | `ADMIN` | `TC-ADM-06` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-A08** | Admin Transaction | `/api/v1/admin/transactions` | `GET` | `ADMIN` | `TC-ADM-06` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-A09** | Admin Report | `/api/v1/admin/reports/sales` | `GET` | `ADMIN` | `TC-ADM-07` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **FR-A10** | Admin SAW | `/api/v1/admin/saw/weights` | `GET`, `PUT` | `ADMIN` | `TC-ADM-08`, `09`, `TC-SAW-16` | [`api-saw-contract.md`](./api-saw-contract.md) | `[ADA]` |
| **FR-A11** | Admin Access | `/api/v1/admin/accesses/:id` | `PATCH` | `ADMIN` | `TC-ACC-06`, `07` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` |
| **NFR-01** | Security | Seluruh endpoint terproteksi (`auth.middleware.ts`, `helmet`, `sanitizeRequestBody`, `noStoreCacheHeaders`) | Semua | `CUSTOMER` / `ADMIN` | `SEC-01`–`05` | [`api-authentication.md`](./api-authentication.md) | `[ADA]` |
| **NFR-02** | Storage PDF | `/api/v1/ebooks/:id/access-url`, `/api/v1/admin/ebooks/upload-pdf-url`, `/api/v1/admin/ebooks/upload-pdf` | `GET`, `POST` | `CUSTOMER` / `ADMIN` | `SEC-06`, `SEC-07`, `admin-routes.test.ts` | [`api-endpoints.md`](./api-endpoints.md) | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
| **NFR-03** | Security | Konvensi API (tanpa secret/field privat di response; `security-check.mjs`) | Semua | Publik / Auth | `SEC-11` | [`api-conventions.md`](./api-conventions.md) | `[ADA]` |
| **NFR-04** | Validation & Limit | Seluruh endpoint (`validate.middleware.ts` Zod + `rate-limit.middleware.ts`) | Semua | Semua | `TC-FOUND-03`, `04`, `SEC-12` | [`api-error-catalog.md`](./api-error-catalog.md) | `[ADA]` |
| **NFR-06** | Atomicity | `/api/v1/payments/webhook` & `POST /api/v1/orders` (free Rp 0) | `POST` | `PAYMENT_GATEWAY` / `CUSTOMER` | `TC-PAY-06`, `07`, `11` | [`api-webhook-contract.md`](./api-webhook-contract.md) | `[ADA]` |
| **NFR-07** | Precision | `/api/v1/recommendations/saw`, `/api/v1/orders` | `GET`, `POST` | Publik / `CUSTOMER` | `TC-ORD-01`, `02`, `TC-SAW-01` | [`api-conventions.md`](./api-conventions.md) | `[ADA]` |
| **NFR-08** | Quality | Seluruh endpoint (`typecheck`, ESM `.js`, `/health`, 21 suite / 191 kasus test backend) | Semua | Semua | `TC-FOUND-01`, `05` | [`api-overview.md`](./api-overview.md) | `[ADA]` *(ESLint backend & re-run 6–13 Des `[RENCANA]`)* |
