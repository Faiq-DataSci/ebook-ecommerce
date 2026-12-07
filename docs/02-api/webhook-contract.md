# Kontrak Webhook Payment Gateway (`Webhook Contract`)

**Status:** `[ADA]` — Endpoint webhook, adapter pembuatan QRIS dinamis **Xendit** (`POST /qr_codes`), verifikasi `x-callback-token` (Xendit) serta `x-webhook-signature` (kontrak internal HMAC-SHA512), pengujian unit/integrasi (**21 file Vitest**, 185/185 tes lulus pada verifikasi 5 Des 2026 + 2 tes callback baru `e6e102d` perlu re-run), serta verifikasi live Xendit Dynamic QRIS Test Mode (`npm run test:cloud` 4/4 lulus 27 Nov 2026) telah terverifikasi di `backend/`.

---

## 1. Tujuan, Endpoint, & Sumber Webhook

- **Tujuan:** Menerima notifikasi status pembayaran secara asinkron dari *payment gateway* nyata, memverifikasi keasliannya, dan memperbarui status transaksi serta hak akses `e-book` secara atomik dan idempoten.
- **Endpoint:** `POST /api/v1/payments/webhook`
- **Sumber Webhook:** Server *payment gateway* eksternal (Xendit QRIS). Endpoint ini **tidak** menggunakan Bearer JWT Pelanggan.
- **Header yang Diperlukan:**
  - `Content-Type: application/json`
  - Salah satu header otentikasi webhook (`payment.controller.ts`, dibandingkan dengan `timingSafeEqual` terhadap `PAYMENT_GATEWAY_WEBHOOK_SECRET` di `.env` `backend/`):
    1. **`x-callback-token`** (mode resmi webhook Xendit QRIS, disertai payload `{ event, data: { reference_id, status, amount, ... } }`), **atau**
    2. **`x-webhook-signature`** (mode kontrak internal HMAC-SHA512 atas `req.rawBody`, disertai payload `{ externalRef, status, amount, orderNumber? }`).

---

## 2. Verifikasi Signature, Validasi Payload, & Pemetaan Status

1. **Verifikasi Signature / Token:** Cocokkan header `x-callback-token` (Xendit) atau hitung HMAC-SHA512 atas `req.rawBody` untuk `x-webhook-signature` menggunakan `PAYMENT_GATEWAY_WEBHOOK_SECRET` via `crypto.timingSafeEqual`. Jika tidak cocok -> tolak `401` (`WEBHOOK_SIGNATURE_INVALID`) dan catat di `AuditLog`.
2. **Validasi Payload (Zod):** Terima format Xendit QR (`event`, `data.reference_id`, `data.status`, `data.amount`) maupun format internal (`externalRef`, `status`, `amount`). Payload cacat -> tolak `400` (`VALIDATION_ERROR`).
3. **Validasi Eksistensi & Kecocokan Nominal:** Jika `externalRef` tidak ditemukan -> tolak `404` (`PAYMENT_NOT_FOUND`). Pastikan `amount` pada webhook sama persis dengan `Payment.amount` di PostgreSQL. Ketidakcocokan -> tolak `400` (`PAYMENT_AMOUNT_MISMATCH`).

### Pemetaan Status Pembayaran Eksternal ke Internal (`schema.prisma`)

| Status Eksternal Gateway | `PaymentStatus` Internal | `OrderStatus` Internal | Aksi Sistem |
|---|---|---|---|
| `SETTLEMENT` / `PAID` / `CAPTURED` | `VERIFIED` | `PAID` | Jalankan transaksi atomik penerbitan `Transaction` + `EbookAccess`. |
| `PENDING` | `PENDING` | `PENDING` | Pertahankan status menunggu; belum ada akses PDF. |
| `DENY` / `CANCEL` / `FAILURE` | `FAILED` | `FAILED` | Tandai gagal; akses PDF tetap terkunci. |
| `EXPIRE` | `EXPIRED` | `EXPIRED` | Tandai kedaluwarsa; akses PDF tetap terkunci. |

---

## 3. Idempotensi & Transaksi Database Atomik

- **Prinsip Idempotensi:** Sebelum melakukan mutasi, `backend/` memeriksa `Payment.status`. Apabila status sudah final (`VERIFIED`, `FAILED`, atau `EXPIRED`), permintaan ulang dianggap **duplikat idempoten** dan langsung dibalas respons sukses **`200 OK`** dengan `data.idempotentReplay: true` (alias konseptual: `DUPLICATE_WEBHOOK`, bukan `error.code`) tanpa menulis `Transaction` atau `EbookAccess` lagi.
- **Transaksi Atomik (`prisma.$transaction`) saat Status = `VERIFIED`:**
  1. Perbarui `Payment`: `status = VERIFIED`, `paidAt = now()`.
  2. Perbarui `Order`: `status = PAID`.
  3. Buat record `Transaction` (`orderId`, `paymentId`, `userId`, `transactionCode`, `amount`).
  4. Untuk setiap `OrderItem`: *upsert* `EbookAccess` (`userId`, `ebookId`, `orderId`, `isRevoked = false`) dan naikkan `Ebook.salesCount`.
  5. Jika salah satu langkah gagal -> *rollback* seluruh transaksi.

---

## 4. Diagram Sequence Webhook (`[ADA]`)

```mermaid
sequenceDiagram
    participant PG as Payment Gateway (Xendit / Internal)
    participant API as Backend Express
    participant DB as PostgreSQL Supabase

    PG->>API: POST /api/v1/payments/webhook (payload + x-callback-token / x-webhook-signature)
    API->>API: Verifikasi token/HMAC-SHA512 (timingSafeEqual)
    alt Signature / token tidak valid
        API-->>PG: 401 WEBHOOK_SIGNATURE_INVALID
    else Signature / token valid
        API->>API: Validasi & normalisasi payload (Zod)
        API->>DB: Cari Payment by externalRef & cek nominal
        alt Tidak ditemukan / nominal beda
            API-->>PG: 404 PAYMENT_NOT_FOUND / 400 PAYMENT_AMOUNT_MISMATCH
        else Payment sudah final (Idempoten)
            API-->>PG: 200 OK (data.idempotentReplay: true)
        else Status gateway == SETTLEMENT/PAID/CAPTURED/VERIFIED
            API->>DB: BEGIN prisma.$transaction
            API->>DB: Update Payment (VERIFIED) & Order (PAID)
            API->>DB: Insert Transaction & Upsert EbookAccess + salesCount
            API->>DB: COMMIT
            API-->>PG: 200 OK (Processed)
        else Status gateway == FAILED / EXPIRED
            API->>DB: Update Payment & Order -> FAILED / EXPIRED
            API-->>PG: 200 OK (Updated)
        end
    end
```

---

## 5. Contoh Payload (`"DATA SIMULASI"`)

### Format Xendit QRIS Webhook (`x-callback-token`)
```json
{
  "event": "qr.payment",
  "data": {
    "reference_id": "DATA-SIMULASI-GW-20261114-001",
    "status": "SUCCEEDED",
    "amount": 75000,
    "qr_id": "qr_data_simulasi_001"
  }
}
```

### Format Internal Webhook (`x-webhook-signature` HMAC-SHA512)
```json
{
  "externalRef": "DATA-SIMULASI-GW-20261114-001",
  "orderNumber": "ORD-DATA-SIMULASI-001",
  "status": "VERIFIED",
  "amount": "75000.00",
  "paidAt": "2026-11-14T04:30:00.000Z"
}
```

---

## 6. Daftar Test Case Webhook Wajib (`[ADA]` — Teruji di `payment.service.test.ts`, `xendit-payment.test.ts`, & `order-payment-routes.test.ts`)

1. **Signature / token tidak valid** -> respons `401 WEBHOOK_SIGNATURE_INVALID`, status `Order`/`Payment` tidak berubah.
2. **Payload tidak lengkap / format nominal salah** -> respons `400 VALIDATION_ERROR`.
3. **Referensi tidak ditemukan / nominal webhook berbeda dengan `Payment.amount`** -> respons `404 PAYMENT_NOT_FOUND` / `400 PAYMENT_AMOUNT_MISMATCH`.
4. **Pembayaran `VERIFIED` pertama kali** -> `Payment -> VERIFIED`, `Order -> PAID`, `Transaction` & `EbookAccess` tercipta atomik (`TC-PAY-01`).
5. **Webhook `VERIFIED` dikirim dua kali (duplikat)** -> respons `200 OK` (`data.idempotentReplay: true`), tidak ada duplikasi `Transaction` atau `EbookAccess` (`TC-PAY-02`).
6. **Status `FAILED` dan `EXPIRED`** -> `Payment` & `Order` diperbarui sesuai status tanpa menerbitkan `EbookAccess`.
7. **Status `PENDING`** -> status tetap `PENDING`, tidak ada mutasi akses.
8. **Simulasi error DB saat insert `EbookAccess`** -> seluruh transaksi di-*rollback* (*no partial commit*).
