# Matriks Keterlacakan Pengujian (`Test Traceability`)

**Status:** `[ADA]` (pemetaan & implementasi pengujian mayoritas `FR`/`NFR` pada 21 file backend, 2 skrip `admin-web`, E2E `pengunjung-web`, 26 file mobile, & bukti SAW 11 Des) | `[RENCANA]` (re-run pasca-commit 6–13 Des, `FR-S05` #11, celah `BR-ACC-06`, pembatasan ulasan #6, load test `NFR-05`, & pentest live)  
**Referensi Utama:** [`requirements.md`](../00-project/requirements.md), [`test-cases.md`](./test-cases.md), [`test-saw.md`](./test-saw.md), [`test-security.md`](./test-security.md), [`test-integration.md`](./test-integration.md).

---

## Matriks Keterlacakan `FR-*` & `NFR-*` ke Test Case

| Requirement ID | Proses Bisnis | Modul | Test Case ID | Tipe Test | Endpoint / API | Dokumen Referensi | Status |
|---|---|---|---|---|---|---|---|
| **FR-C01** | `BP-C01` | Authentication | `TC-AUTH-01..04` | Unit / Int / E2E | `POST /api/v1/auth/sync`, `GET /auth/verified` | `test-cases.md` | `[ADA]` (re-run +2 tes `e6e102d` `[RENCANA]`) |
| **FR-C02** | `BP-C01` | Authentication | `TC-AUTH-10` | Unit / Int | `GET/PATCH /api/v1/users/me` | `test-cases.md` | `[ADA]` |
| **FR-C03** | `BP-C02`, `BP-C04` | E-Book Catalog | `TC-CAT-01`, `04`–`06` | Unit / Int | `GET /categories`, `GET /ebooks` | `test-cases.md` | `[ADA]` (`TC-CAT-06` `[RENCANA]`) |
| **FR-C04** | `BP-C03` | E-Book Catalog | `TC-CAT-03` | Unit / Mobile | `GET /api/v1/ebooks?search=` | `test-cases.md` | `[ADA]` |
| **FR-C05** | `BP-C05` | E-Book Catalog | `TC-CAT-02` | Unit / Int | `GET /api/v1/ebooks/:id` | `test-cases.md` | `[ADA]` |
| **FR-C06** | `BP-C06` | Catalog / SAW | `TC-SAW-01..16` | Unit / Int / Proof | `GET /api/v1/recommendations/saw` | `test-saw.md` | `[ADA]` (`TC-SAW-14` `[RENCANA]`) |
| **FR-C07** | `BP-C07` | Order | `TC-ORD-01..06` | Unit / Int | `POST /api/v1/orders` (QRIS & gratis `Rp 0`) | `test-cases.md` | `[ADA]` (`TC-ORD-04` `[RENCANA]`) |
| **FR-C08** | `BP-C08` | Payment | `TC-PAY-01..06` | Unit / Int / E2E | `POST /orders`, `POST /payments/webhook` | `test-cases.md` | `[ADA]` Test Mode (`TC-PAY-02` & Live `[RENCANA]`) |
| **FR-C09** | `BP-C09`, `BP-C10` | Order & Payment | `TC-ORD-07..09`, `TC-PAY-07..11` | Unit / Int | `GET /orders/:id`, `POST /orders/:id/cancel` | `test-cases.md` | `[ADA]` (`TC-ORD-09`, `TC-PAY-09..11` `[RENCANA]`) |
| **FR-C10** | `BP-C10` | Order & Access | `TC-ORD-07` | Integration | `GET /orders/me`, `/transactions/my` | `test-cases.md` | `[ADA]` |
| **FR-C11** | `BP-C11`, `BP-C12` | E-Book Access | `TC-ACC-01..07` | Unit / Int / Mobile | `GET /ebooks/:id/access-url` | `test-cases.md` | `[ADA]` (celah `BR-ACC-06` & `TC-ACC-05/07` `[RENCANA]`) |
| **FR-C12** | `BP-C13` | Catalog / Reviews | `TC-REV-01` | Unit / Int / Mobile | `GET/POST /ebooks/:id/reviews`, `DELETE .../me` | `test-cases.md` | `[ADA]` sebagian (pembatasan pembeli sah #6 `[RENCANA]`) |
| **FR-A01** | `BP-A01` | Auth & Admin | `TC-AUTH-05..06`, `TC-ADM-11`, `TC-FOUND-02` | Integration | `GET /admin/ping`, seluruh `/admin/*` | `test-cases.md` | `[ADA]` |
| **FR-A02** | `BP-A13` | Admin Dashboard | `TC-ADM-01` | Integration | `GET /api/v1/admin/dashboard` | `test-cases.md` | `[ADA]` |
| **FR-A03** | `BP-A03` | Catalog | `TC-CAT-07..09`, `TC-ADM-02` | Integration | `/api/v1/admin/categories*`, `/admin/authors*` | `test-cases.md` | `[ADA]` (`TC-CAT-08` `[RENCANA]`) |
| **FR-A04** | `BP-A04`–`A08` | Catalog | `TC-ADM-03` | Integration | `/api/v1/admin/ebooks*`, `upload-cover/pdf/pdf-url` | `test-cases.md` | `[ADA]` (re-run +4 tes `upload-pdf-url` `[RENCANA]`) |
| **FR-A05** | `BP-A09` | Authentication | `TC-ADM-04` | Integration | `GET /api/v1/admin/customers*`, `PATCH .../status` | `test-cases.md` | `[ADA]` |
| **FR-A06** | `BP-A10` | Order | `TC-ADM-05` | Integration | `GET /api/v1/admin/orders*`, `PATCH .../access`, `simulate-payment` | `test-cases.md` | `[ADA]` |
| **FR-A07** | `BP-A11` | Payment | `TC-ADM-06` | Integration | `GET /api/v1/admin/payments` | `test-cases.md` | `[ADA]` |
| **FR-A08** | `BP-A12` | Payment | `TC-ADM-07` | Integration | `GET /api/v1/admin/transactions` | `test-cases.md` | `[ADA]` |
| **FR-A09** | `BP-A13` | Admin Dashboard | `TC-ADM-08` | Integration | `GET /api/v1/admin/reports/sales` | `test-cases.md` | `[ADA]` |
| **FR-A10** | `BP-A14` | Catalog / SAW | `TC-ADM-09..10`, `TC-SAW-16` | Integration | `GET/PUT /api/v1/admin/saw/weights` | `test-cases.md`, `test-saw.md` | `[ADA]` |
| **FR-A11** | `BP-A16` | E-Book Access | `TC-ACC-06..07` | Integration | `PATCH /api/v1/admin/accesses/:id`, `/admin/orders/:id/access` | `test-cases.md` | `[ADA]` (`TC-ACC-07` `[RENCANA]`) |
| **FR-S01** | `BP-C06` | SAW | `TC-SAW-01`, `TC-SAW-14` | Unit / Int | `GET /api/v1/recommendations/saw` | `test-saw.md` | `[ADA]` (`TC-SAW-14` `[RENCANA]`) |
| **FR-S02** | `BP-A14` | SAW | `TC-SAW-02..04` | Unit / Int | `PUT /api/v1/admin/saw/weights` | `test-saw.md` | `[ADA]` |
| **FR-S03** | `BP-C06` | SAW | `TC-SAW-05..08`, `10..13` | Unit | `backend/src/services/saw.service.ts` | `test-saw.md` | `[ADA]` |
| **FR-S04** | `BP-C06` | SAW | `TC-SAW-09`, `TC-SAW-15` | Unit | `backend/src/services/saw.service.ts` | `test-saw.md` | `[ADA]` |
| **FR-S05** | `BP-A15` | SAW | *Keputusan #11* | — | `GET /api/v1/admin/saw/audit` | `test-gap-register.md` | `[RENCANA]` |
| **FR-S06** | `BP-C06` | SAW | `TC-SAW-01` + Excel/Jupyter 11 Des (11/11) | Unit / Proof | `saw.service.ts`, `datasets/saw/`, `notebooks/saw/` | `test-saw.md` | `[ADA]` |
| **NFR-01** | `BP-C01`, `BP-A01` | Security / Auth | `TC-SEC-01..06` | Integration | Seluruh terproteksi | `test-security.md` | `[ADA]` (`dbUser.role` & `TC-SEC-04/06` `[RENCANA]`) |
| **NFR-02** | `BP-C11`, `BP-C12` | Security / Access | `TC-SEC-10..14` | Unit / Int / Cloud | `GET /ebooks/:id/access-url` | `test-security.md` | `[ADA]` (celah `BR-ACC-06` `[RENCANA]`) |
| **NFR-03** | — | Security | `TC-SEC-19..22` | Static Audit / Unit | `scripts/security-check.mjs`, `.githooks/pre-commit` | `test-security.md` | `[ADA]` (CI & rotasi `[RENCANA]`) |
| **NFR-04** | — | Security / API | `TC-SEC-23..26` | Unit / Int | Seluruh endpoint | `test-security.md` | `[ADA]` (`TC-SEC-23` 429 & `TC-SEC-25` SQLi `[RENCANA]`) |
| **NFR-05** | `BP-C02`..`C06` | Performance | Pagination, `ttl-cache.test.ts`, 19 `@@index` | Unit / Load | `/ebooks`, `/recommendations/saw` | `test-results.md` | `[ADA]` cache & indeks / `[RENCANA]` load test |
| **NFR-06** | `BP-C08` | Payment | `TC-PAY-06..07`, `TC-INT-03..04` | Unit / Int / E2E | `POST /payments/webhook` | `test-integration.md` | `[ADA]` (`TC-INT-04` DB rollback live `[RENCANA]`) |
| **NFR-07** | `BP-C06`..`C08` | SAW & Order | `TC-SAW-01`, `13`, `TC-ORD-02` | Unit / Proof | `/orders`, `/recommendations/saw` | `test-saw.md` | `[ADA]` |
| **NFR-08** | — | Quality / Code | `TC-FOUND-*`, `TC-WEB-*`, `TC-MOB-*` (21+2+26 file) | Static / Unit / Int / E2E | — | `test-results.md` | `[ADA]` (re-run 6–13 Des & ESLint backend `[RENCANA]`) |
