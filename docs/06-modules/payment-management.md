# Modul Pembayaran & Transaksi (`Payment & Transaction Management`)

**Status Implementasi:** `[ADA]` — Adapter **Xendit Dynamic QRIS** (`xendit.client.ts`), inisiasi QRIS tergabung di `POST /api/v1/orders`, webhook idempoten `POST /api/v1/payments/webhook` (`x-callback-token` Xendit + HMAC-SHA512), utilitas `/api/v1/payments/demo-qris/*`, `GET /api/v1/transactions/my`, serta endpoint admin `/api/v1/admin/payments`, `/api/v1/admin/transactions`, dan `/api/v1/admin/orders/:id/simulate-payment` telah diimplementasikan dan lulus pada Vitest (`payment.service.test.ts`, `xendit-payment.test.ts`, `order-payment-routes.test.ts`, `transaction-routes.test.ts`, `admin-routes.test.ts`) serta terverifikasi live Test Mode (`test:cloud` & E2E `pengunjung-web`). *(Rute terpisah `POST /api/v1/payments` & `GET /api/v1/payments/:id` tidak dibuat karena tergabung pada `/api/v1/orders`.)*

---

## A. Ringkasan Modul

- **Cakupan:** Payment Module dan Transaction Module.
- **Status:** `[ADA]` (inisiasi QRIS via `POST /orders`, webhook idempoten, demo QRIS, & riwayat transaksi; rute `/payments` terpisah tidak dibuat -> `[RENCANA]`).
- **Tujuan Modul:** Memproses inisiasi pembayaran untuk pesanan `PENDING`, memverifikasi callback asinkron (*webhook*) dari Payment Gateway secara aman dan idempoten, mencatat `Transaction` resmi, serta memicu penerbitan `EbookAccess` secara atomik.
- **Aktor:** Pelanggan (*Customer*), Admin, dan Sistem/Payment Gateway (Webhook).
- **Aplikasi Target:** `mobile/ebook_store`, `web/pengunjung-web`, `web/admin-web`, `backend/`.

---

## B. Arsitektur Modul

```mermaid
flowchart LR
    Client["Klien (Mobile / Web)"]
    Express["Backend Express (Payment Service & Webhook Handler)"]
    PG["Payment Gateway (Xendit QRIS)"]
    DB["PostgreSQL Supabase (payments, orders, transactions, ebook_accesses)"]

    Client -->|"POST /orders (Inisiasi QRIS) + Bearer JWT"| Express
    Express -->|"Buat instruksi bayar"| PG
    PG -->|"POST /payments/webhook (Signature Header)"| Express
    Express -->|"prisma.$transaction atomik"| DB
```

- **Pemisahan Keamanan Webhook:** Endpoint `POST /api/v1/payments/webhook` tidak memakai JWT pelanggan, melainkan memverifikasi *signature* kriptografis menggunakan `PAYMENT_GATEWAY_WEBHOOK_SECRET`.
- **Atomisitas (`prisma.$transaction`):** Seluruh pembaruan `Payment`, `Order`, pembuatan `Transaction`, penerbitan `EbookAccess`, dan penambahan `Ebook.salesCount` berjalan dalam satu transaksi database.

---

## C. Model Data (`backend/prisma/schema.prisma`)

### 1. Model `Payment` (`@@map("payments")`)

| Field | Nama Prisma | Tipe | Nullable | Default | Deskripsi | Status |
|---|---|---|---|---|---|---|
| `id` | `id` | `String @id @db.Uuid` | Tidak | `uuid()` | Primary key pembayaran | `[ADA]` (schema) |
| `order_id` | `orderId` | `String @db.Uuid` | Tidak | — | Foreign key ke `Order` | `[ADA]` (schema) |
| `provider` | `provider` | `String @db.VarChar(30)` | Tidak | `"xendit"` *(drift init SQL: `'midtrans'` `[RENCANA]`)* | Penyedia payment gateway | `[ADA]` *(drift default `[RENCANA]`)* |
| `payment_method` | `paymentMethod` | `String @db.VarChar(50)` | Tidak | — | Metode pembayaran (`QRIS`, dll.) | `[ADA]` (schema) |
| `amount` | `amount` | `Decimal @db.Decimal(12, 2)` | Tidak | — | Nominal tagihan (`CHECK amount > 0`) | `[ADA]` (schema) |
| `status` | `status` | `PaymentStatus` | Tidak | `PENDING` | Status pembayaran (`@@index([status])`) | `[ADA]` (schema) |
| `external_ref` | `externalRef` | `String? @unique @db.VarChar(120)` | Ya | `null` | Referensi unik transaksi dari gateway | `[ADA]` (schema) |
| `qr_payload` | `qrPayload` | `Json?` | Ya | `null` | Payload string & metadata Dynamic QRIS | `[ADA]` (schema) |
| `expires_at` | `expiresAt` | `DateTime? @db.Timestamptz()` | Ya | `null` | Batas waktu kedaluwarsa kode QRIS | `[ADA]` (schema) |
| `paid_at` | `paidAt` | `DateTime? @db.Timestamptz()` | Ya | `null` | Waktu pelunasan terverifikasi | `[ADA]` (schema) |
| `created_at` | `createdAt` | `DateTime @db.Timestamptz()` | Tidak | `now()` | Waktu dibuat | `[ADA]` (schema) |
| `updated_at` | `updatedAt` | `DateTime @updatedAt @db.Timestamptz()` | Tidak | `@updatedAt` | Waktu diperbarui | `[ADA]` (schema) |

### 2. Model `Transaction` (`@@map("transactions")`)

| Field | Nama Prisma | Tipe | Nullable | Default | Deskripsi | Status |
|---|---|---|---|---|---|---|
| `id` | `id` | `String @id @db.Uuid` | Tidak | `uuid()` | Primary key transaksi | `[ADA]` (schema) |
| `order_id` | `orderId` | `String @unique @db.Uuid` | Tidak | — | Foreign key unik ke `Order` | `[ADA]` (schema) |
| `payment_id` | `paymentId` | `String @unique @db.Uuid` | Tidak | — | Foreign key unik ke `Payment` | `[ADA]` (schema) |
| `user_id` | `userId` | `String @db.Uuid` | Tidak | — | Foreign key ke `User` | `[ADA]` (schema) |
| `transaction_code` | `transactionCode` | `String @unique @db.VarChar(50)` | Tidak | — | Kode transaksi resmi unik | `[ADA]` (schema) |
| `amount` | `amount` | `Decimal @db.Decimal(12, 2)` | Tidak | — | Nominal tercatat | `[ADA]` (schema) |
| `recorded_at` | `recordedAt` | `DateTime @default(now()) @db.Timestamptz()` | Tidak | `now()` | Waktu pencatatan transaksi | `[ADA]` (schema) |

- **Enum `PaymentStatus`:** `PENDING`, `VERIFIED`, `FAILED`, `EXPIRED`.
- **Constraint & Indeks:** `Payment.externalRef` `@unique`; `Transaction.orderId` `@unique`, `Transaction.paymentId` `@unique`, `transactionCode` `@unique`; `@@index([orderId])` & `@@index([status])` pada `Payment`; `@@index([userId])` & `@@index([recordedAt])` pada `Transaction`; SQL `CHECK (amount > 0)` pada `payments` dan `transactions`.

---

## D. Endpoint API

| Endpoint | Method | Authentication | Authorization | Deskripsi | Status |
|---|---|---|---|---|---|
| `/api/v1/payments` | `POST` | Bearer JWT | `CUSTOMER` | *(Rancangan awal; aktual tergabung di `POST /api/v1/orders`)* | `[RENCANA]` *(digabung ke `/orders` `[ADA]`)* |
| `/api/v1/payments/:id` | `GET` | Bearer JWT | `CUSTOMER` | *(Rancangan awal; aktual dipantau via `GET /api/v1/orders/:id`)* | `[RENCANA]` *(via `/orders/:id` `[ADA]`)* |
| `/api/v1/payments/webhook` | `POST` | Signature Header | `PAYMENT_GATEWAY` | Callback verifikasi pembayaran asinkron (`x-callback-token` / HMAC-SHA512) | `[ADA]` |
| `/api/v1/payments/demo-qris/status`, `/lookup`, `/pay` | `GET` / `POST` | Publik / Test Mode | Demo / Non-Produksi | Utilitas simulator Demo QRIS Test Mode (diblokir `403 DEMO_PAYMENT_DISABLED` di production) | `[ADA]` |
| `/api/v1/transactions/my` | `GET` | Bearer JWT | `CUSTOMER` | Riwayat transaksi resmi pelanggan | `[ADA]` |
| `/api/v1/admin/payments` | `GET` | Bearer JWT | `ADMIN` | Daftar seluruh pembayaran | `[ADA]` |
| `/api/v1/admin/transactions` | `GET` | Bearer JWT | `ADMIN` | Daftar transaksi resmi (filter tanggal) | `[ADA]` |
| `/api/v1/admin/orders/:id/simulate-payment` | `POST` | Bearer JWT | `ADMIN` | Simulasi pelunasan/kedaluwarsa/pembatalan pesanan pada Test Mode | `[ADA]` |

- **Catatan Rancangan Lama (`POST /api/v1/payments` — Deprecated):** Pada implementasi aktual, inisiasi Dynamic QRIS dilakukan otomatis melalui `POST /api/v1/orders` dan pemantauan status melalui `GET /api/v1/orders/:id`. Contoh skema payload terpisah di rancangan awal disimpan sebagai referensi arsip bila kelak dipisah.

---

## E. Alur Proses Bisnis

Mengacu pada `BP-C08`, `BP-C09`, dan [`transaction-workflow.md`](../03-business-process/transaction-workflow.md) serta [`sequence-diagram.md`](../01-design/sequence-diagram.md) bagian 3:

```mermaid
sequenceDiagram
    participant PG as Payment Gateway
    participant API as Backend Express
    participant DB as PostgreSQL Supabase

    PG->>API: POST /api/v1/payments/webhook (payload + signature header)
    API->>API: Verifikasi signature (PAYMENT_GATEWAY_WEBHOOK_SECRET)
    alt Signature tidak valid
        API-->>PG: 401 WEBHOOK_SIGNATURE_INVALID
    else Signature valid
        API->>API: Validasi payload Zod & cek status Payment saat ini
        alt Payment sudah final (idempoten)
            API-->>PG: 200 OK (data.idempotentReplay: true)
        else Payment masih PENDING
            alt Gateway status VERIFIED & nominal cocok
                API->>DB: BEGIN prisma.$transaction (Payment VERIFIED, Order PAID, Transaction, EbookAccess, salesCount++)
                DB-->>API: Commit sukses
                API-->>PG: 200 OK
            else Gateway status FAILED / EXPIRED
                API->>DB: Update Payment & Order -> FAILED / EXPIRED
                API-->>PG: 200 OK
            end
        end
    end
```

---

## F. Aturan Bisnis & Validasi

| ID | Aturan | Entitas | Validasi | Dampak Bila Dilanggar | Sumber | Status |
|---|---|---|---|---|---|---|
| **BR-PAY-01** | Bayar hanya untuk order `PENDING` milik sendiri | `Order`, `Payment` | Cek `order.userId === req.user.id`, `status === PENDING`, belum lewat `expiresAt` | `403` / `409 CONFLICT` / `409 PAYMENT_EXPIRED` | `transaction-workflow.md` | `[ADA]` |
| **BR-PAY-02** | `Payment.amount` harus sama dengan `Order.totalAmount` | `Payment` | Ambil dari `Order.totalAmount` | Konsistensi nominal | `business-rules.md` | `[ADA]` |
| **BR-PAY-03** | Verifikasi signature webhook | Webhook | Cocokkan `x-callback-token` / HMAC-SHA512 via `timingSafeEqual` | `401 WEBHOOK_SIGNATURE_INVALID` | `webhook-contract.md` | `[ADA]` |
| **BR-PAY-04** | Validasi payload & nominal webhook | Webhook | Zod + cek `gatewayAmount == Payment.amount` | `400 VALIDATION_ERROR` / `PAYMENT_AMOUNT_MISMATCH` | `error-catalog.md` | `[ADA]` |
| **BR-PAY-05** | Webhook bersifat idempoten | `Payment` | Jika status sudah final -> tidak ada mutasi | `200 OK` (`idempotentReplay: true`) | `NFR-06` | `[ADA]` |
| **BR-PAY-06** | Transaksi database atomik & rollback penuh | `Payment`, `Order`, `Transaction`, `EbookAccess` | `prisma.$transaction(...)` | Tidak ada partial commit | `NFR-06` | `[ADA]` |
| **BR-PAY-07** | Integritas audit `Transaction` (immutable) | `Transaction` | `orderId @unique`, `paymentId @unique`, `transactionCode @unique`, tidak dihapus | 1 order = 1 transaksi resmi | `schema.prisma` | `[ADA]` schema |

---

## G. State Machine (`PaymentStatus`)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Inisiasi pembayaran
    PENDING --> VERIFIED : Webhook gateway sukses (SETTLEMENT / PAID)
    PENDING --> FAILED : Webhook gateway ditolak (DENY / FAILURE)
    PENDING --> EXPIRED : Webhook EXPIRE / batas waktu habis
```

---

## H. Penanganan Error (`docs/02-api/error-catalog.md`)

| Kode Error | HTTP | Kondisi | Pesan Aman | Status |
|---|---:|---|---|---|
| `VALIDATION_ERROR` | `400` | Body inisiasi atau payload webhook tidak valid | `"Input tidak valid."` | `[ADA]` (`error.middleware.ts`) |
| `PAYMENT_AMOUNT_MISMATCH` *(rancangan: `PAYMENT_VERIFICATION_FAILED`)* | `400` | Nominal dari gateway tidak cocok dengan tagihan | `"Nominal pembayaran tidak sesuai."` | `[ADA]` (`payment.service.ts`) |
| `WEBHOOK_SIGNATURE_INVALID` | `401` | Token/signature kriptografis webhook tidak valid | `"Token callback / tanda tangan webhook tidak valid."` | `[ADA]` (`payment.controller.ts`) |
| `DEMO_PAYMENT_DISABLED` | `403` | Endpoint Demo QRIS dipanggil pada mode produksi | `"Mode demo QRIS tidak aktif."` | `[ADA]` (`payment.service.ts`) |
| `PAYMENT_EXPIRED` *(rancangan: `ORDER_EXPIRED`)* | `409` | Tagihan/order sudah melewati `expiresAt` | `"Batas waktu pembayaran pesanan telah berakhir."` | `[ADA]` (`payment.service.ts`) |
| `PAYMENT_NOT_PENDING` *(rancangan: `PAYMENT_PENDING`)* | `409` | Pembayaran tidak berada dalam status `PENDING` | `"Pembayaran sudah tidak berstatus menunggu."` | `[ADA]` (`payment.service.ts`) |
| `idempotentReplay: true` *(rancangan: `DUPLICATE_WEBHOOK`)* | `200` | Webhook dikirim ulang setelah status final | `"Notifikasi pembayaran sudah diproses sebelumnya."` | `[ADA]` (`payment.service.ts`) |

---

## I. Pertimbangan Keamanan

- `PAYMENT_GATEWAY_SERVER_KEY` dan `PAYMENT_GATEWAY_WEBHOOK_SECRET` hanya berada di backend (`env.ts`).
- Webhook wajib memverifikasi token/signature (`timingSafeEqual`) sebelum membaca status transaksi.
- Pencegahan IDOR pada `GET /api/v1/orders/:id` dan `GET /api/v1/transactions/my` berdasarkan `req.user.id`.

---

## J. Integrasi dengan Modul Lain

- Membaca data tagihan dari **Order Management**.
- Mengaktifkan hak akses di **E-Book Access** dan memperbarui `Ebook.salesCount` di **E-Book Catalog**.
- Menjadi sumber data pendapatan resmi untuk **Admin Dashboard**.

---

## K. Ketergantungan Keputusan Terbuka

- Provider Payment Gateway (**Xendit Dynamic QRIS**) dan adapter `xendit.client.ts` sudah `[ADA]` dan terverifikasi pada Xendit Test Mode; konfigurasi produksi live mengikuti tahap deployment (`[RENCANA]`).

---

## L. Test Case Referensi

- `TC-PAY-01` & `TC-PAY-02`: Teruji pada `payment.service.test.ts` (6 tes), `xendit-payment.test.ts` (14 tes), & `order-payment-routes.test.ts` (13 tes) (`[ADA]`).

---

## M. Status Implementasi

- **`[ADA]`:** Model `Payment`, `Transaction`, enum `PaymentStatus`, adapter Xendit Dynamic QRIS (`xendit.client.ts`), inisiasi QRIS pada `POST /api/v1/orders`, `POST /api/v1/payments/webhook`, `/api/v1/payments/demo-qris/*`, `GET /api/v1/transactions/my`, `/api/v1/admin/payments`, `/api/v1/admin/transactions`, dan `/api/v1/admin/orders/:id/simulate-payment`.
- **`[RENCANA]`:** Rute terpisah `POST /api/v1/payments` & `GET /api/v1/payments/:id` (jika dibutuhkan nanti) serta konfigurasi kunci produksi Xendit saat deployment.
