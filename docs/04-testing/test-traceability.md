# Matriks Keterlacakan Pengujian (`Test Traceability`)

> **Status Dokumen:** `[ADA]` (Pemetaan keterlacakan — sinkron dengan acuan operasional [`docs/09-testing/test-traceability.md`](../09-testing/test-traceability.md))
> **Sumber Kebutuhan:** [`requirements.md`](../00-project/requirements.md) | **API:** [`api-spec.yaml`](../02-api/api-spec.yaml)

---

## 1. Matriks Keterlacakan Kebutuhan ke Kasus Uji

| Requirement ID | Proses Bisnis | Modul | Test Case ID | Tipe Test | Endpoint/API Aktual | Dokumen Referensi | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-C01** | `BP-C01` (Registrasi & Login) | Auth | `TC-AUTH-01`–`04` | Unit / Int / E2E | `POST /api/v1/auth/sync`, `GET /auth/verified` | [`test-cases.md`](./test-cases.md) | `[ADA]` (re-run +2 tes `e6e102d` `[RENCANA]`) |
| **FR-C02** | `BP-C01` (Manajemen Profil) | Auth/User | `TC-AUTH-10` | Unit / Int | `GET/PATCH /api/v1/users/me` | [`test-cases.md`](./test-cases.md) | `[ADA]` |
| **FR-C03** | `BP-C02`, `BP-C04` (Katalog & Filter) | Catalog | `TC-CAT-01`, `TC-CAT-04`–`06` | Unit / Int | `GET /api/v1/ebooks`, `GET /api/v1/categories` | [`test-cases.md`](./test-cases.md) | `[ADA]` (`TC-CAT-06` `[RENCANA]`) |
| **FR-C04** | `BP-C03` (Pencarian E-Book) | Catalog | `TC-CAT-03` | Unit / Mobile | `GET /api/v1/ebooks?search=...` | [`test-cases.md`](./test-cases.md) | `[ADA]` |
| **FR-C05** | `BP-C05` (Detail E-Book) | Catalog | `TC-CAT-02`, `TC-CAT-05` | Unit / Int | `GET /api/v1/ebooks/:id` | [`test-cases.md`](./test-cases.md) | `[ADA]` |
| **FR-C06** | `BP-C06` (Rekomendasi SAW) | SPK SAW | `TC-SAW-01`–`16` | Unit / Int / Proof | `GET /api/v1/recommendations/saw` | [`saw-testing.md`](./saw-testing.md) | `[ADA]` (`TC-SAW-14` `[RENCANA]`) |
| **FR-C07** | `BP-C07` (Pembuatan Pesanan) | Order | `TC-ORD-01`–`06` | Unit / Int | `POST /api/v1/orders` (QRIS & gratis `Rp 0`) | [`test-cases.md`](./test-cases.md) | `[ADA]` (`TC-ORD-04` `[RENCANA]`) |
| **FR-C08** | `BP-C08` (Pembayaran & Webhook) | Payment | `TC-PAY-01`–`10` | Unit / Int / E2E | `POST /api/v1/orders`, `POST /api/v1/payments/webhook` | [`webhook-contract.md`](../02-api/webhook-contract.md) | `[ADA]` Test Mode (`TC-PAY-02/09/10` & Live `[RENCANA]`) |
| **FR-C09** | `BP-C09` (Status & Pembatalan Pesanan) | Order/Payment | `TC-ORD-07`, `09`, `TC-PAY-08`–`10` | Unit / Int | `GET /api/v1/orders/:id`, `POST /orders/:id/cancel` | [`test-cases.md`](./test-cases.md) | `[ADA]` (`TC-ORD-09`, `TC-PAY-09/10` `[RENCANA]`) |
| **FR-C10** | `BP-C10` (Riwayat Pembelian) | Order | `TC-ORD-07`, `TC-ORD-08` | Unit / Int | `GET /api/v1/orders/me`, `GET /transactions/my` | [`test-cases.md`](./test-cases.md) | `[ADA]` |
| **FR-C11** | `BP-C11`, `BP-C12` (Akses & Baca PDF) | Ebook Access | `TC-ACC-01`–`05` | Unit / Int / Mobile | `GET /api/v1/ebooks/:id/access-url` | [`test-cases.md`](./test-cases.md) | `[ADA]` (celah `BR-ACC-06` & `TC-ACC-05` `[RENCANA]`) |
| **FR-C12** | Ulasan & Rating | EbookReview | `review-service.test.ts`, `review-routes.test.ts`, `reviews_feature_test.dart` | Unit / Int / Mobile | `GET/POST /ebooks/:id/reviews`, `DELETE .../me` | [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) | `[ADA]` sebagian (pembatasan pembeli sah #6 `[RENCANA]`) |
| **FR-A01** | `BP-A01`, `BP-A02` (Login & RBAC Admin) | Admin Auth | `TC-FOUND-02`, `TC-AUTH-05`, `06`, `TC-ADM-10` | Integration | `GET /api/v1/admin/ping`, seluruh `/admin/*` | [`security-testing.md`](./security-testing.md) | `[ADA]` |
| **FR-A02** | Dashboard Admin | Admin | `TC-ADM-01` | Integration | `GET /api/v1/admin/dashboard` | [`test-cases.md`](./test-cases.md) | `[ADA]` |
| **FR-A03** | `BP-A03` (Kategori & Penulis) | Admin Category/Author | `TC-CAT-07`–`09`, `TC-ADM-02` | Integration | `/api/v1/admin/categories*`, `/admin/authors*` | [`test-cases.md`](./test-cases.md) | `[ADA]` (`TC-CAT-08` `[RENCANA]`) |
| **FR-A04** | `BP-A04`–`08` (Katalog & Upload PDF) | Admin Ebook | `TC-ADM-03` | Integration | `/api/v1/admin/ebooks*`, `upload-cover/pdf/pdf-url` | [`test-cases.md`](./test-cases.md) | `[ADA]` (re-run +4 tes `upload-pdf-url` `[RENCANA]`) |
| **FR-A05** | `BP-A09` (Manajemen Pelanggan) | Admin User | `TC-ADM-04` | Integration | `GET /api/v1/admin/customers`, `PATCH .../status` | [`test-cases.md`](./test-cases.md) | `[ADA]` |
| **FR-A06** | `BP-A10` (Pemantauan Pesanan) | Admin Order | `TC-ADM-05` | Integration | `GET /api/v1/admin/orders*`, `PATCH .../access` | [`test-cases.md`](./test-cases.md) | `[ADA]` |
| **FR-A07** | `BP-A11` (Pemantauan Pembayaran) | Admin Payment | `TC-ADM-06` | Integration | `GET /api/v1/admin/payments` | [`test-cases.md`](./test-cases.md) | `[ADA]` |
| **FR-A08** | `BP-A12` (Audit Transaksi) | Admin Transaction | `TC-ADM-06` | Integration | `GET /api/v1/admin/transactions` | [`test-cases.md`](./test-cases.md) | `[ADA]` |
| **FR-A09** | `BP-A13` (Laporan Penjualan) | Admin Report | `TC-ADM-07` | Integration | `GET /api/v1/admin/reports/sales` | [`test-cases.md`](./test-cases.md) | `[ADA]` |
| **FR-A10** | `BP-A14`, `BP-A15` (Bobot & Audit SAW) | Admin SAW | `TC-ADM-08`, `09`, `TC-SAW-02`–`04`, `16` | Unit & Integration | `GET/PUT /api/v1/admin/saw/weights` | [`saw-testing.md`](./saw-testing.md) | `[ADA]` (snapshot #11 `[RENCANA]`) |
| **FR-A11** | `BP-A16` (Cabut/Pulihkan Akses) | Admin Access | `TC-ACC-06`, `07` | Integration | `PATCH /api/v1/admin/accesses/:id`, `/admin/orders/:id/access` | [`test-cases.md`](./test-cases.md) | `[ADA]` (`TC-ACC-07` `[RENCANA]`) |
| **FR-S01** | Perhitungan Eksklusif Backend | SPK SAW | `TC-SAW-01`, `TC-SAW-14` | Unit & Integration | `GET /api/v1/recommendations/saw` | [`ADR-0002`](../adr/0002-backend-only-saw.md) | `[ADA]` (`TC-SAW-14` `[RENCANA]`) |
| **FR-S02** | Validasi Bobot SAW | SPK SAW | `TC-SAW-02`–`04`, `11` | Unit & Integration | `PUT /api/v1/admin/saw/weights` | [`saw-testing.md`](./saw-testing.md) | `[ADA]` |
| **FR-S03** | Normalisasi Benefit & Cost | SPK SAW | `TC-SAW-05`–`08`, `10`, `12`, `13` | Unit Test | `backend/src/services/saw.service.ts` | [`saw-testing.md`](./saw-testing.md) | `[ADA]` |
| **FR-S04** | Nilai Preferensi & Tie-Breaker | SPK SAW | `TC-SAW-09`, `TC-SAW-15` | Unit Test | `backend/src/services/saw.service.ts` | [`saw-testing.md`](./saw-testing.md) | `[ADA]` |
| **FR-S05** | Snapshot & Immutability *(Terbuka)* | SPK SAW | — *(menunggu Keputusan #11)* | — | `GET /api/v1/admin/saw/audit` `[RENCANA]` | [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) | `[RENCANA]` |
| **FR-S06** | Verifikasi Perhitungan Manual | SPK SAW | `TC-SAW-01` + Excel/Jupyter 11 Des (11/11) | Unit / Proof | `saw.service.ts`, `datasets/saw/`, `notebooks/saw/` | [`perhitungan-manual.md`](../03-saw/perhitungan-manual.md) | `[ADA]` |
| **NFR-01** | Autentikasi & RBAC | Security | `TC-FOUND-02`, `TC-AUTH-05`–`10`, `SEC-01`–`05` | Unit & Integration | Semua endpoint terproteksi | [`security-testing.md`](./security-testing.md) | `[ADA]` (`dbUser.role` `[RENCANA]`) |
| **NFR-02** | Perlindungan File PDF | Security/Storage | `TC-ACC-01`–`05`, `SEC-06`–`07` | Unit / Int / Cloud | `GET /api/v1/ebooks/:id/access-url` | [`security-testing.md`](./security-testing.md) | `[ADA]` (celah `BR-ACC-06` `[RENCANA]`) |
| **NFR-03** | Kredensial & Secret | Security | `SEC-11` (`security-check.mjs` 1028 file) | Static / Audit | `.gitignore`, `.githooks/pre-commit`, `env.ts` | [`security-testing.md`](./security-testing.md) | `[ADA]` lokal / `[RENCANA]` CI |
| **NFR-04** | Validasi Input & Rate Limiting | Middleware | `TC-FOUND-03`, `04`, `SEC-12`, `13` | Unit & Integration | Semua endpoint (`app.ts`) | [`security-testing.md`](./security-testing.md) | `[ADA]` (tes eksplisit 429 & SQLi `[RENCANA]`) |
| **NFR-05** | Latensi API & SAW | Performance | `ttl-cache.test.ts`, 19 `@@index`, `@vercel/speed-insights` | Unit / Telemetry | `/ebooks`, `/recommendations/saw` | [`requirements.md`](../00-project/requirements.md) | `[ADA]` cache & indeks / `[RENCANA]` load test |
| **NFR-06** | Atomisitas & Idempotensi Webhook | Payment | `TC-PAY-06`, `07`, `11`, `SEC-09` | Unit / Int / E2E | `POST /api/v1/payments/webhook` | [`webhook-contract.md`](../02-api/webhook-contract.md) | `[ADA]` (`TC-PAY-11` DB live `[RENCANA]`) |
| **NFR-07** | Presisi Numerik | Data/SAW | `TC-ORD-01`, `02`, `TC-SAW-01`, `13` | Unit / Proof | `/orders`, `/recommendations/saw` | [`saw-testing.md`](./saw-testing.md) | `[ADA]` |
| **NFR-08** | Kepatuhan Kode & Maintainability | Quality | `TC-FOUND-*`, `TC-WEB-01`–`02`, `TC-MOB-01`–`02` | Static / Unit / Int / E2E | Seluruh repo (21+2+26 file) | [`test-results.md`](./test-results.md) | `[ADA]` (re-run 6–13 Des & ESLint backend `[RENCANA]`) |
