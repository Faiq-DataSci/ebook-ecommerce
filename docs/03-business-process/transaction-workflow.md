# Alur Pesanan dan Pembayaran (`Order and Payment Workflow`)

**Status:** `[ADA]` — Alur pesanan (`POST /orders`, termasuk e-book gratis Rp 0 & inisiasi Xendit Dynamic QRIS), pembatalan (`POST /orders/:id/cancel`), *webhook* idempoten (`POST /payments/webhook`), transaksi atomik `prisma.$transaction`, pencatatan `Transaction`, dan penerbitan `EbookAccess` telah diimplementasikan dan teruji pada Vitest & E2E live `pengunjung-web`. *Scheduled job* expiry otomatis terpisah dan kunci produksi Xendit saat deployment tetap `[RENCANA]`.

> **Catatan Penamaan Berkas:** Dokumen ini mencakup alur pesanan dan pembayaran (*order-and-payment-workflow*) agar tidak terjadi duplikasi berkas pada `docs/03-business-process/`.

---

## 1. Sequence Diagram Pesanan, Pembayaran, & Webhook (`[ADA]`)

```mermaid
sequenceDiagram
    participant C as Pelanggan
    participant App as Klien (Mobile / Web)
    participant API as Backend Express
    participant DB as PostgreSQL Supabase
    participant PG as Payment Gateway

    C->>App: Konfirmasi checkout
    App->>API: POST /api/v1/orders { ebookIds } + Bearer JWT
    API->>API: Validasi JWT, role CUSTOMER, & Zod
    API->>DB: Cek Ebook aktif, belum punya EbookAccess, & hitung total dari DB
    DB-->>API: Data valid & harga resmi
    alt totalAmount == 0 (E-Book Gratis)
        API->>DB: createFreeOrderTransaction (Order PAID + EbookAccess + salesCount)
        API-->>App: 201 Created (Order PAID & Akses Langsung Aktif)
    else totalAmount > 0 (Berbayar — Xendit Dynamic QRIS)
        API->>PG: Buat Dynamic QRIS (POST /qr_codes) atau Demo QRIS Test Mode
        PG-->>API: qr_string + externalRef + expires_at
        API->>DB: Buat Order (PENDING) + OrderItem (unitPrice snapshot) + Payment (PENDING, qrPayload)
        API-->>App: 201 Created (Detail Order & Instruksi QRIS)
    end

    C->>PG: Selesaikan / batalkan pembayaran
    PG->>API: POST /api/v1/payments/webhook (payload + signature)
    API->>API: Verifikasi signature, validasi payload, & cek idempotensi
    alt Pembayaran terverifikasi (VERIFIED)
        API->>DB: BEGIN prisma.$transaction (Payment VERIFIED, Order PAID, Transaction, EbookAccess)
        DB-->>API: Commit sukses
    else Pembayaran gagal / kedaluwarsa (FAILED / EXPIRED)
        API->>DB: Update Payment & Order -> FAILED / EXPIRED
    end
    API-->>PG: Respons webhook (200 OK)
```

---

## 2. Rincian Langkah Proses Pesanan & Pembayaran (`[ADA]`)

1. **Pembuatan Pesanan (`POST /api/v1/orders`):**
   - **Validasi Autentikasi & Role:** `backend` memverifikasi `JWT` dan memastikan `role = CUSTOMER`.
   - **Validasi E-Book:** Memastikan seluruh `ebookIds` ada, berstatus `isActive = true`, dan Pelanggan **belum** memiliki `EbookAccess` aktif (`!isRevoked`). Jika sudah dimiliki -> tolak `409 CONFLICT`.
   - **Perhitungan Harga & Jalur Gratis `Rp 0` di Backend:** `backend` mengambil `Ebook.price` langsung dari PostgreSQL, menghitung `totalAmount`; apabila `totalAmount == 0`, dijalankan `createFreeOrderTransaction` (langsung `Order PAID` + `EbookAccess`); apabila `> 0`, dibentuk `Order` (`PENDING`, `expiresAt`) beserta `OrderItem` (`unitPrice` *snapshot*) dan langsung menginisiasi Dynamic QRIS. Pesanan `PENDING` dapat dibatalkan via `POST /api/v1/orders/{id}/cancel`.
2. **Inisiasi Pembayaran Dynamic QRIS (Tergabung di `POST /api/v1/orders`):**
   - Rute terpisah `POST /api/v1/payments` tidak dibuat; saat checkout berbayar, `backend` langsung memanggil **Xendit Dynamic QRIS** (`POST /qr_codes`, Test Mode `[ADA]`, Live `[RENCANA]`) atau mendukung **Demo QRIS Test Mode** (`/api/v1/payments/demo-qris/*`), menyimpan `Payment` (`PENDING`, `externalRef`, `qrPayload`), dan mengembalikan instruksi QRIS ke klien.
3. **Skenario Status Pembayaran:**
   - **Tertunda (`PENDING`):** Pelanggan belum menyelesaikan pembayaran; akses PDF tetap terkunci.
   - **Berhasil (`VERIFIED`):** Dikonfirmasi melalui *webhook* resmi Payment Gateway (atau sinkronisasi `syncPendingOrderWithXendit` via `GET /api/v1/orders/{id}`).
   - **Gagal (`FAILED`) / Kedaluwarsa (`EXPIRED`):** Pembayaran ditolak atau batas waktu habis; tidak ada `Transaction` maupun `EbookAccess` yang diterbitkan.
4. **Webhook, Idempotensi, & Transaksi Atomik (`POST /api/v1/payments/webhook`):**
   - **Validasi Signature:** Verifikasi `x-callback-token` / HMAC-SHA512 (`timingSafeEqual`); tolak `401 WEBHOOK_SIGNATURE_INVALID` bila tidak cocok.
   - **Idempotensi:** Jika `Payment.status` sudah final (`VERIFIED`, `FAILED`, `EXPIRED`), kembalikan `200 OK` (`data.idempotentReplay: true`) tanpa mutasi ulang.
   - **Transaksi Atomik (`prisma.$transaction`):** Ketika status gateway terverifikasi `VERIFIED`, `backend` secara atomik: (a) memperbarui `Payment.status = VERIFIED` & `paidAt`, (b) memperbarui `Order.status = PAID`, (c) membuat `Transaction` (`transactionCode`, `amount`), dan (d) melakukan *upsert* `EbookAccess` (`isRevoked = false`) + increment `Ebook.salesCount`.
   - **Pembaruan Status ke Klien:** Klien memantau status terbaru melalui `GET /api/v1/orders/{id}` *(rute terpisah `GET /api/v1/payments/{id}` tidak dibuat)*.

---

## 3. Tabel Transisi Status (`OrderStatus` & `PaymentStatus` dari `schema.prisma`)

| Entitas | Status Awal | Peristiwa | Status Berikutnya | Validasi | Status Dokumentasi |
|---|---|---|---|---|---|
| **`Order`** | `—` | Pelanggan checkout valid | `PENDING` | JWT valid, e-book aktif & belum dimiliki, harga dari DB | `[ADA]` |
| **`Order`** | `PENDING` | Webhook payment `VERIFIED` | `PAID` | Signature valid, nominal cocok, transaksi atomik sukses | `[ADA]` |
| **`Order`** | `PENDING` | Webhook payment `FAILED` | `FAILED` | Signature valid dari gateway | `[ADA]` |
| **`Order`** | `PENDING` | Batas waktu `expiresAt` habis / webhook `EXPIRE` | `EXPIRED` | Cek waktu server / webhook gateway | `[ADA]` |
| **`Order`** | `PENDING` | Pelanggan membatalkan sebelum bayar | `CANCELLED` | Kepemilikan order & status masih `PENDING` | `[ADA]` |
| **`Payment`** | `—` | Inisiasi pembayaran ke gateway | `PENDING` | Order milik user, status `PENDING`, belum kedaluwarsa | `[ADA]` |
| **`Payment`** | `PENDING` | Webhook gateway sukses (`SETTLEMENT/PAID`) | `VERIFIED` | Signature valid, nominal sama, belum final (idempoten) | `[ADA]` |
| **`Payment`** | `PENDING` | Webhook gateway ditolak (`DENY/FAILURE`) | `FAILED` | Signature valid | `[ADA]` |
| **`Payment`** | `PENDING` | Webhook gateway kedaluwarsa (`EXPIRE`) | `EXPIRED` | Signature valid | `[ADA]` |
