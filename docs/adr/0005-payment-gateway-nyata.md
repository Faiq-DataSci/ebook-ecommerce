# ADR-0005: Integrasi Payment Gateway Nyata

## Status
Diterima

- **Status Keputusan:** Diterima (Keputusan #3 `[ADA]` di `keputusan-terbuka.md`)
- **Status Implementasi:** `[ADA]` di Test Mode (adapter Xendit Dynamic QRIS `xendit.client.ts`, inisiasi QRIS tergabung di `POST /api/v1/orders`, `POST /api/v1/payments/webhook` dengan verifikasi `x-callback-token` + HMAC-SHA512 `timingSafeEqual`, cek nominal, idempotensi, `prisma.$transaction`, utilitas `/payments/demo-qris/*`, & suite tes pembayaran) | `[RENCANA]` (aktivasi Xendit Production Mode live & migrasi perbaikan drift `payments.provider DEFAULT 'midtrans'`)
- **Tanggal Keputusan:** 2026-11-14
- **Tanggal Pembaruan:** 2026-12-14
- **Pemutus:** Pemilik Proyek & Tim Pengembang
- **Pengganti:** Tidak ada

## Konteks
Proyek ini membangun sistem informasi e-commerce e-book yang harus memproses pembayaran transaksi pembelian secara kredibel. Mengandalkan simulasi pembayaran lokal tanpa integrasi penyedia pembayaran tidak mencerminkan alur e-commerce nyata dan tidak menguji penanganan *callback webhook*, verifikasi signature, maupun atomisitas pembaruan status pesanan. Layanan payment gateway Indonesia (Xendit Dynamic QRIS) menyediakan mode *sandbox* untuk pengujian aman serta webhook otomatis untuk berbagai metode pembayaran.

### Faktor yang Mempengaruhi
- Kredibilitas akademik dan kesesuaian alur sistem dengan praktik e-commerce produksi.
- Kebutuhan pembaruan status pembayaran otomatis dan aman melalui *webhook* server-to-server.
- Perlindungan transaksi dari manipulasi status pembayaran di sisi klien.

### Stakeholder
- **Pemilik Proyek & Dosen Pembimbing:** Menginginkan alur transaksi pembayaran nyata yang terverifikasi.
- **Tim Pengembang:** Membutuhkan kontrak API pembayaran dan webhook yang jelas untuk diuji di mode sandbox.
- **Pelanggan & Admin:** Membutuhkan kejelasan status pembayaran (`PENDING`, `VERIFIED`, `FAILED`, `EXPIRED`) dan catatan transaksi resmi.

## Alternatif yang Dipertimbangkan

### Alternatif 1: Integrasi Payment Gateway Nyata (Xendit QRIS)
- **Deskripsi:** Backend berkomunikasi dengan REST API payment gateway (mode sandbox saat pengembangan/uji) dan menerima callback webhook resmi untuk memfinalisasi pesanan.
- **Kelebihan:** Alur pembayaran realistis, mendukung banyak metode pembayaran, memiliki mekanisme verifikasi signature webhook, dan kredibel untuk demonstrasi akademik.
- **Kekurangan:** Ketergantungan pada layanan gateway eksternal, kompleksitas penanganan webhook/idempotensi, dan biaya transaksi bila diaktifkan di mode live.
- **Status:** Dipilih

### Alternatif 2: Simulasi Pembayaran Internal (Tombol "Bayar Langsung Sukses")
- **Deskripsi:** Klien memanggil endpoint backend yang langsung mengubah status pesanan menjadi `PAID` tanpa penyedia pembayaran.
- **Kelebihan:** Sangat cepat diimplementasikan tanpa integrasi eksternal.
- **Kekurangan:** Tidak kredibel sebagai sistem e-commerce, tidak menguji keamanan webhook, dan rentan terhadap pola manipulasi status dari klien.
- **Status:** Ditolak

### Alternatif 3: Transfer Bank Manual + Verifikasi Bukti oleh Admin
- **Deskripsi:** Pelanggan mengunggah bukti transfer dan Admin menyetujui secara manual.
- **Kelebihan:** Tidak perlu API payment gateway.
- **Kekurangan:** Akses e-book digital tidak dapat terbuka otomatis (*real-time*), beban kerja manual admin tinggi, dan tidak scalable.
- **Status:** Ditolak

## Keputusan
Sistem menggunakan integrasi **payment gateway nyata (Xendit QRIS)** sejak awal pengembangan (berjalan pada mode *sandbox* saat pengujian), dengan kewajiban verifikasi signature webhook, pemeriksaan nominal, idempotensi, dan eksekusi atomik di backend.

### Alasan
1. Menjamin status `Order.PAID`, pembuatan `Transaction`, dan pemberian `EbookAccess` hanya dipicu oleh bukti pembayaran sah dari gateway, bukan klaim klien.
2. Membentuk rancangan arsitektur transaksi yang siap pakai (*production-grade*) dengan perlindungan atomisitas dan idempotensi.

## Konsekuensi

### Positif
- Alur pembayaran dan rekonsiliasi transaksi bersifat otomatis dan kredibel.
- Mendukung beragam kanal pembayaran yang disediakan payment gateway.
- Menguji keandalan transaksi atomik (`prisma.$transaction`) dan penanganan duplikasi webhook.

### Negatif
- Menambah kompleksitas pengujian lokal karena webhook dari gateway membutuhkan URL HTTPS publik (atau tunnel/simulasi payload terverifikasi di integration test).
- Ketergantungan pada ketersediaan API dan kebijakan penyedia gateway terpilih.

### Netral
- Kolom `Payment.externalRef` digunakan untuk menyimpan referensi transaksi dari payment gateway.

## Dampak Teknis

### Arsitektur
- Pola komunikasi asinkron (`[ADA]`): Klien -> Backend (`POST /api/v1/orders` yang sekaligus menginisiasi Xendit Dynamic QRIS via `POST /qr_codes`, atau langsung lunas untuk pesanan gratis `Rp 0`) -> Webhook Callback (`POST /api/v1/payments/webhook`) dan sinkronisasi status via `GET /api/v1/orders/:id`.

### Database
- Model `Payment` (`provider`, `externalRef @unique`, `qrPayload`, `amount`, `status: PaymentStatus`, `expiresAt`, `paidAt`) dan `Transaction` (`orderId @unique`, `paymentId @unique`, `transactionCode @unique`, `recordedAt`) sudah tersedia di `backend/prisma/schema.prisma` (`[ADA]`). *(Catatan drift `[RENCANA]`: SQL `init` masih memuat `DEFAULT 'midtrans'` untuk `payments.provider` sedangkan `schema.prisma` memakai `@default("xendit")`.)*

### API
- Inisiasi pembayaran Xendit QRIS tergabung di `POST /api/v1/orders` (`[ADA]`; rute `/payments` terpisah tidak dipakai), callback publik `POST /api/v1/payments/webhook` (`[ADA]`), serta utilitas demo `GET /payments/demo-qris/status`, `POST /payments/demo-qris/lookup`, `POST /payments/demo-qris/pay` (`[ADA]` khusus Test Mode).

### Keamanan
- Webhook memverifikasi `x-callback-token` (Xendit) dan signature HMAC-SHA512 memakai `timingSafeEqual` dengan `PAYMENT_GATEWAY_WEBHOOK_SECRET`, memeriksa kecocokan `Payment.amount` vs `Order.totalAmount`, menerapkan idempotensi terhadap pengiriman ulang webhook (`idempotentReplay: true`), dan membungkus pembaruan dalam `prisma.$transaction` (`[ADA]`).

### Pengujian
- Suite unit & integrasi `backend/tests/unit/payment.service.test.ts` dan `backend/tests/integration/order-payment-routes.test.ts` memverifikasi skenario sukses, gagal, kedaluwarsa, signature invalid, nominal tidak cocok, dan replay idempoten (`[ADA]`; uji transaksi uang asli pada mode produksi live `[RENCANA]`).

### Deployment
- Membutuhkan `PAYMENT_GATEWAY_SERVER_KEY` dan `PAYMENT_GATEWAY_WEBHOOK_SECRET` yang disimpan eksklusif di environment backend (`env.ts` `[ADA]`), serta URL webhook HTTPS publik pada hosting backend.

## Referensi Silang
- **Kebutuhan:** `FR-C07`, `FR-C08`, `FR-C09`, `FR-C10`, `NFR-06` pada [`requirements.md`](../00-project/requirements.md)
- **Dokumen Arsitektur:** [`integration-architecture.md`](../02-architecture/integration-architecture.md), [`architecture-decisions-summary.md`](../02-architecture/architecture-decisions-summary.md)
- **Dokumen Desain:** [`webhook-contract.md`](../02-api/webhook-contract.md), [`transaction-workflow.md`](../03-business-process/transaction-workflow.md)
- **Dokumen Modul:** [`payment-management.md`](../06-modules/payment-management.md)
- **Keputusan Terbuka:** [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) (#3 `[ADA]`)
- **ADR Terkait:** [`ADR-0004`](./0004-supabase-auth.md), [`ADR-0006`](./0006-pdf-storage-privat-signed-url.md)
- **Bukti Teknis:** [`backend/src/integrations/payment/xendit.client.ts`](../../backend/src/integrations/payment/xendit.client.ts), [`backend/src/modules/payments/payment.service.ts`](../../backend/src/modules/payments/payment.service.ts), [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) (`Payment`, `Transaction`, `PaymentStatus`), [`backend/src/config/env.ts`](../../backend/src/config/env.ts)

## Catatan
Penyedia payment gateway yang diimplementasikan adalah **Xendit Dynamic QRIS** (`PAYMENT_GATEWAY_PROVIDER=xendit`, adapter REST `xendit.client.ts` tanpa SDK pihak ketiga) dan sudah aktif pada **Test Mode** (`[ADA]`). Aktivasi mode produksi live (`PAYMENT_GATEWAY_IS_PRODUCTION=true`) beserta pendaftaran URL webhook produksi tetap berstatus `[RENCANA]`.
