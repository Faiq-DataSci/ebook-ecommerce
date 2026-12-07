# Kontrak Webhook Payment Gateway (`API Webhook Contract`)

> **Status Dokumen:** `[ADA]` (Dokumentasi kontrak webhook; sumber kanonik terbaru ada pada [`docs/02-api/webhook-contract.md`](../02-api/webhook-contract.md)) | **Implementasi Endpoint:** `[ADA]` (`backend/src/modules/payments/payment.{routes,controller,service,schema}.ts`) | **Verifikasi Gateway Live Produksi:** `[RENCANA]`
> **Sumber Utama:** [`docs/02-api/webhook-contract.md`](../02-api/webhook-contract.md) & [`transaction-workflow.md`](../03-business-process/transaction-workflow.md)

---

## 1. Spesifikasi Endpoint & Autentikasi Dual-Mode

- **Endpoint:** `POST /api/v1/payments/webhook`
- **Sumber Pemanggil:** Server Payment Gateway (**Xendit Dynamic QRIS**) atau integrator internal/pengujian.
- **Mekanisme Keamanan (`payment.controller.ts` & `payment.service.ts`):** Tidak memakai Bearer JWT Pelanggan; menggunakan salah satu dari dua mekanisme dengan pembandingan konstan `crypto.timingSafeEqual`:
  1. **Mode Xendit QRIS:** Header `x-callback-token` dibandingkan terhadap `PAYMENT_GATEWAY_WEBHOOK_SECRET`.
  2. **Mode Internal / Fallback:** Header `x-webhook-signature` (HMAC-SHA512 heksadesimal terhadap *raw body* `req.rawBody`) memakai `PAYMENT_GATEWAY_WEBHOOK_SECRET` (atau fallback `PAYMENT_GATEWAY_SERVER_KEY`).
- **Header Wajib:** `Content-Type: application/json`, ditambah `x-callback-token: <token>` **atau** `x-webhook-signature: <hex-hmac-sha512>`.

---

## 2. Alur Validasi, Idempotensi & Transaksi Atomik (`prisma.$transaction`)

1. **Validasi Payload (Zod — `paymentWebhookSchema`):** Menerima union `internalPaymentWebhookSchema` (`externalRef`, `status`, `amount`, `orderNumber?`) atau `xenditQrWebhookSchema` (`event`, `data: { reference_id, status, amount, ... }`). Jika cacat → `400 VALIDATION_ERROR`.
2. **Verifikasi Kredensial Webhook:** Memeriksa `x-callback-token` (bila header hadir atau payload berformat Xendit) atau `x-webhook-signature` (HMAC-SHA512 terhadap *raw body*). Jika tidak cocok → `401 WEBHOOK_SIGNATURE_INVALID`.
3. **Lookup Pembayaran:** Mencari `Payment` berdasarkan `externalRef` (atau `data.reference_id` Xendit). Jika tidak ditemukan → `404 PAYMENT_NOT_FOUND`.
4. **Pengecekan Idempotensi:** Jika `Payment.status` sudah final (`VERIFIED`, `FAILED`, `EXPIRED`), kembalikan `200 OK` dengan `{ processed: false, idempotentReplay: true, status, message: "DUPLICATE_WEBHOOK: Notifikasi pembayaran sudah diproses sebelumnya" }` tanpa mutasi ulang.
5. **Pencocokan Nominal:** Membandingkan `Number(payload.amount).toFixed(2)` dengan `Number(payment.amount).toFixed(2)`. Jika berbeda → `400 PAYMENT_AMOUNT_MISMATCH`.
6. **Transaksi Atomik saat `VERIFIED` / Lunas:**
   - Update `Payment`: `status = VERIFIED`, `paidAt = now()`.
   - Update `Order`: `status = PAID`.
   - Insert `Transaction` (`orderId`, `paymentId`, `userId`, `transactionCode: TRX-${orderNumber}`, `amount`, `recordedAt`).
   - Untuk setiap `OrderItem`: upsert `EbookAccess` (`isRevoked = false`, `orderId`, `grantedAt`) dan naikkan `Ebook.salesCount`.
   - Invalidasi cache katalog & SAW (`invalidateCatalogAndSawCache()`).
   - Apabila salah satu langkah gagal → *rollback* seluruh transaksi (`no partial commit`).

---

## 3. Pemetaan Status Gateway ke Internal

| Format / Status Eksternal Gateway | `PaymentStatus` Internal | `OrderStatus` Internal | Aksi Sistem |
| :--- | :--- | :--- | :--- |
| Xendit: `event` `qr_code.paid` / `qr.payment.succeeded` atau `data.status` `SUCCEEDED` / `COMPLETED` / `PAID` / `SETTLEMENT` <br> Internal: `VERIFIED` / `PAID` / `SETTLEMENT` / `CAPTURED` | `VERIFIED` | `PAID` | Jalankan `prisma.$transaction`: buat `Transaction`, upsert `EbookAccess`, naikkan `salesCount`, invalidasi cache |
| `PENDING` *(atau status non-final lain)* | `PENDING` | `PENDING` | Tidak ada perubahan akses |
| Xendit: `event` `qr.payment.failed` atau `data.status` `FAILED` / `CANCELLED` / `CANCELED` / `DENY` <br> Internal: `FAILED` / `DENY` / `CANCEL` | `FAILED` | `FAILED` | Tandai gagal; tidak ada `Transaction` / `EbookAccess` |
| Xendit: `event` `qr.payment.expired` atau `data.status` `EXPIRED` / `INACTIVE` <br> Internal: `EXPIRED` | `EXPIRED` | `EXPIRED` | Tandai kedaluwarsa; tidak ada `Transaction` / `EbookAccess` |

---

## 4. Diagram Sequence Webhook (`[ADA]`)

```mermaid
sequenceDiagram
    participant GW as Payment Gateway (Xendit / Internal)
    participant BE as Backend Webhook
    participant DB as PostgreSQL (Prisma)

    GW->>BE: POST /api/v1/payments/webhook (x-callback-token / x-webhook-signature)
    BE->>BE: Validasi Zod + Verifikasi Token/Signature (timingSafeEqual)
    alt Token / Signature Tidak Valid
        BE-->>GW: 401 WEBHOOK_SIGNATURE_INVALID
    else Valid
        BE->>DB: Cari Payment by externalRef
        alt Tidak Ditemukan
            BE-->>GW: 404 PAYMENT_NOT_FOUND
        else Sudah Final (Idempoten)
            BE-->>GW: 200 OK (idempotentReplay: true)
        else Nominal Tidak Cocok
            BE-->>GW: 400 PAYMENT_AMOUNT_MISMATCH
        else Status VERIFIED / PAID
            BE->>DB: prisma.$transaction (Payment, Order, Transaction, EbookAccess, salesCount)
            BE-->>GW: 200 OK (processed: true)
        end
    end
```

---

## 5. Contoh Payload (`DATA SIMULASI`) & Test Case Wajib

### Format Xendit QRIS (`x-callback-token`)
```json
{
  "event": "qr.payment",
  "data": {
    "reference_id": "DATA-SIMULASI-GW-20261114-001",
    "status": "SUCCEEDED",
    "amount": 75000
  }
}
```

### Format Internal (`x-webhook-signature`)
```json
{
  "externalRef": "DATA-SIMULASI-GW-20261114-001",
  "orderNumber": "ORD-DATA-SIMULASI-001",
  "status": "VERIFIED",
  "amount": "75000.00"
}
```

**9 Skenario Uji Webhook (`webhook-contract.md` — teruji pada [`order-payment-routes.test.ts`](../../backend/tests/integration/order-payment-routes.test.ts) & [`payment.service.test.ts`](../../backend/tests/unit/payment.service.test.ts)):**
1. Token/signature tidak valid → `401 WEBHOOK_SIGNATURE_INVALID`.
2. Payload tidak lengkap → `400 VALIDATION_ERROR`.
3. `externalRef` tidak ditemukan → `404 PAYMENT_NOT_FOUND` & nominal berbeda → `400 PAYMENT_AMOUNT_MISMATCH`.
4. `VERIFIED` / `SUCCEEDED` pertama → atomik membuat `Transaction` + `EbookAccess` + increment `salesCount`.
5. `VERIFIED` duplikat → `200 OK` idempoten (`idempotentReplay: true`).
6. `FAILED` → update status tanpa `EbookAccess`.
7. `EXPIRED` → update status tanpa `EbookAccess`.
8. `PENDING` → status tetap `PENDING`.
9. Error DB saat insert → *rollback* seluruh transaksi (`no partial commit`).
