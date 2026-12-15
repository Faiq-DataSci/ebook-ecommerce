# Keamanan Pembayaran & Webhook (`Payment & Webhook Security`)

**Status:** `[ADA]` pada Test Mode (integrasi **Xendit Dynamic QRIS** via `xendit.client.ts`, inisiasi QRIS tergabung di `POST /api/v1/orders` + jalur gratis `Rp 0`, `POST /api/v1/payments/webhook` dengan verifikasi `x-callback-token` & HMAC-SHA512 `timingSafeEqual`, cek nominal, idempotensi, `prisma.$transaction`, `AuditLog`, serta suite `payment.service.test.ts` & `order-payment-routes.test.ts`) | `[RENCANA]` (aktivasi Xendit Production Mode live, URL webhook HTTPS produksi resmi, & perbaikan drift SQL `payments.provider DEFAULT 'midtrans'`)  
**Sumber:** [`docs/02-api/webhook-contract.md`](../02-api/webhook-contract.md), [`docs/03-business-process/transaction-workflow.md`](../03-business-process/transaction-workflow.md), [`docs/02-api/error-catalog.md`](../02-api/error-catalog.md).

---

## 1. Verifikasi Signature Webhook

- Endpoint `POST /api/v1/payments/webhook` (`[ADA]`) menerima callback dari Payment Gateway (**Xendit Dynamic QRIS**) tanpa JWT pelanggan dan dilindungi `sensitiveEndpointLimiter`.
- Verifikasi mendukung header `x-callback-token` (Xendit) dan/atau signature HMAC-SHA512 terhadap *raw request body* (`req.rawBody`) menggunakan `PAYMENT_GATEWAY_WEBHOOK_SECRET` dengan perbandingan konstan waktu (`crypto.timingSafeEqual`).
- Jika token/signature tidak cocok -> tolak `401 WEBHOOK_SIGNATURE_INVALID` dan catat event ke tabel `audit_logs` (`recordSecurityEvent`).

---

## 2. Validasi Payload & Kecocokan Nominal

1. **Validasi Zod (`[ADA]`):** Payload webhook Xendit maupun generik divalidasi skema Zod di `payment.schema.ts`. Payload cacat -> `400 VALIDATION_ERROR`.
2. **Kecocokan Nominal (`[ADA]`):** `amount` pada payload webhook dibandingkan dengan `Payment.amount` di PostgreSQL. Ketidakcocokan -> `400 PAYMENT_AMOUNT_MISMATCH` dan dicatat ke `audit_logs`.

---

## 3. Idempotensi & Transaksi Atomik (`prisma.$transaction`)

- **Idempotensi (`[ADA]`):** Sebelum melakukan mutasi, `payment.service.ts` memeriksa `Payment.status`. Jika sudah final (`VERIFIED`, `FAILED`, `EXPIRED`), callback diabaikan secara aman dengan respons `200 OK` (`idempotentReplay: true`) tanpa membuat `Transaction` atau `EbookAccess` ganda.
- **Transaksi Atomik saat `VERIFIED` (`[ADA]`):**
  1. Perbarui `Payment`: `status = VERIFIED`, `paidAt = now()`.
  2. Perbarui `Order`: `status = PAID`.
  3. Buat record `Transaction` (`orderId`, `paymentId`, `userId`, `transactionCode`, `amount`).
  4. Untuk tiap `OrderItem`: *upsert* `EbookAccess` (`isRevoked = false`) dan increment `Ebook.salesCount`.
  5. Jika satu langkah gagal -> *rollback* seluruh transaksi (tidak ada *partial commit*).
- **Jalur Gratis `Rp 0` (`[ADA]`):** Untuk pesanan bernilai total `Rp 0`, `order.service.ts` menjalankan `createFreeOrderTransaction` secara atomik tanpa memanggil Xendit (`Order.PAID`, `EbookAccess`, `salesCount`).
- **Pembatasan Endpoint Demo (`[ADA]`):** Utilitas `GET/POST /api/v1/payments/demo-qris/*` dan `POST /api/v1/admin/orders/:id/simulate-payment` hanya aktif pada mode pengembangan/Test Mode (`!PAYMENT_GATEWAY_IS_PRODUCTION`).

---

## 4. Integritas Harga & Pemetaan Status

- `Order.totalAmount` dihitung dari `Ebook.price` di database; `Payment.amount` harus sama dengan `Order.totalAmount`.

| Status Gateway | `PaymentStatus` | `OrderStatus` | Aksi Sistem |
|---|---|---|---|
| `SETTLEMENT` / `PAID` / `CAPTURED` | `VERIFIED` | `PAID` | Transaksi atomik + terbitkan `EbookAccess` |
| `PENDING` | `PENDING` | `PENDING` | Tetap menunggu; akses PDF terkunci |
| `DENY` / `CANCEL` / `FAILURE` | `FAILED` | `FAILED` | Tandai gagal; akses PDF terkunci |
| `EXPIRE` | `EXPIRED` | `EXPIRED` | Tandai kedaluwarsa; akses PDF terkunci |

---

## 5. Ancaman & Kontrol Pembayaran

| Ancaman | Dampak | Kontrol | Status |
|---|---|---|---|
| **Webhook palsu (spoofing)** | Akses e-book gratis | Verifikasi `x-callback-token` & HMAC-SHA512 `timingSafeEqual` + `AuditLog` | `[ADA]` (Test Mode) / `[RENCANA]` (Xendit Live) |
| **Nominal dimanipulasi** | Kerugian pendapatan | Cek `gatewayAmount == Payment.amount` (`400 PAYMENT_AMOUNT_MISMATCH`) | `[ADA]` |
| **Webhook duplikat** | Transaksi ganda | Cek status final (`idempotentReplay: true`) + `@unique` di DB | `[ADA]` |
| **Race condition / Partial commit** | Order `PAID` tanpa `EbookAccess` | `prisma.$transaction` + unique constraint | `[ADA]` |
| **Harga dimanipulasi klien** | Checkout harga murah | Hitung `totalAmount` dari `Ebook.price` di DB (`order.service.ts`) | `[ADA]` |
| **Akses / batalkan order milik orang lain** | IDOR pesanan & pembayaran | Cek `order.userId === req.user.id` pada `GET /orders/:id` & `POST /orders/:id/cancel` | `[ADA]` |

---

## 6. Diagram Sekuen Webhook (`[ADA]`)

```mermaid
sequenceDiagram
    participant PG as Payment Gateway (Xendit)
    participant API as Backend Express
    participant DB as PostgreSQL Supabase

    PG->>API: POST /api/v1/payments/webhook (payload + x-callback-token / signature)
    API->>API: Verifikasi token/HMAC-SHA512 (timingSafeEqual)
    alt Signature / token tidak valid
        API-->>PG: 401 WEBHOOK_SIGNATURE_INVALID (+ AuditLog)
    else Signature valid
        API->>API: Validasi payload (Zod)
        API->>DB: Cari Payment by externalRef & cek nominal
        alt Tidak ditemukan / nominal beda
            API-->>PG: 404 NOT_FOUND / 400 PAYMENT_AMOUNT_MISMATCH
        else Payment sudah final (Idempoten)
            API-->>PG: 200 OK (idempotentReplay: true)
        else Status gateway == SETTLEMENT/PAID/SUCCEEDED
            API->>DB: BEGIN prisma.$transaction (Payment, Order, Transaction, EbookAccess, salesCount)
            DB-->>API: COMMIT
            API-->>PG: 200 OK
        else Status gateway == FAILED / EXPIRED
            API->>DB: Update Payment & Order -> FAILED / EXPIRED
            API-->>PG: 200 OK
        end
    end
```
