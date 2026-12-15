# Arsitektur Integrasi (`Integration Architecture`)

**Status:** `[ADA]` (integrasi runtime penuh backend terhadap Supabase Auth, PostgreSQL 12 model/4 migrasi, 2 bucket Supabase Storage, Xendit Dynamic QRIS Test Mode, serta ketiga aplikasi klien `admin-web`, `pengunjung-web`, dan `mobile/ebook_store`) | `[RENCANA]` (aktivasi kunci produksi live Xendit & uji E2E live lintas platform penuh)

---

## 1. Matriks Integrasi Sistem

| Integrasi | Arah Data | Mekanisme | Data Utama | Kontrol Keamanan | Kegagalan yang Ditangani | Status |
|---|---|---|---|---|---|---|
| **Supabase Auth** | Klien -> Auth; Backend <-> Auth | SDK Supabase di klien; `getUser(token)` + `authCache` di `backend/`; callback `GET /` & `/auth/verified` | Email, `JWT`, `supabaseUserId`, `app_metadata.role` | Verifikasi JWT (`401`), kill-switch `isActive` (`403`), CSP nonce callback | Token kedaluwarsa, token palsu, akun nonaktif, auto-refresh 401 mobile | `[ADA]` |
| **PostgreSQL Supabase** | Backend <-> DB | Prisma 7 + `@prisma/adapter-pg` (pool adaptif `max:3` di Vercel) | 12 model (`User`, `Category`, `Author`, `Ebook`, `Order`, `OrderItem`, `Payment`, `Transaction`, `EbookAccess`, `AuditLog`, `SawCriterion`, `EbookReview`) | Koneksi hanya dari `backend/` (`.env`); *prepared queries* Prisma | Rollback `prisma.$transaction`, penolakan relasi `Restrict` (`409`) | `[ADA]` |
| **Supabase Storage (`ebooks-private` & `ebook-covers`)** | Backend <-> Storage; Browser Admin -> Storage (signed upload); Klien <- Storage | Service Role API di server; `signed URL` TTL **300 detik** (baca PDF), *signed upload URL* (`POST /admin/ebooks/upload-pdf-url` untuk bypass batas payload 4,5 MB Vercel), & public URL (sampul) | File PDF (maks 25 MB, `%PDF-`), sampul (maks 5 MB, JPEG/PNG/WebP), `storagePath` | Bucket PDF **privat**; cek `EbookAccess` (`!isRevoked`) atau `ADMIN` sebelum terbit `signed URL` | Gagal unggah (`500 STORAGE_UPLOAD_FAILED`), gagal signed upload URL (`500 STORAGE_UPLOAD_URL_FAILED`), gagal `signed URL` (`500 STORAGE_ERROR`), akses ditolak (`403 FORBIDDEN`) | `[ADA]` |
| **Payment Gateway (Xendit Dynamic QRIS)** | Backend <-> Xendit; Xendit -> Backend | Native `fetch` (`xendit.client.ts`), *Webhook* HTTP, `syncPendingOrderWithXendit`, & `/payments/demo-qris/*` | `orderNumber`, `amount`, `externalRef`, `qrPayload`, status bayar | Verifikasi `x-callback-token` / `x-webhook-signature` (`timingSafeEqual`), cek nominal (`PAYMENT_AMOUNT_MISMATCH`), idempotensi, transaksi atomik | *Signature* invalid (`401`), duplikat *webhook* (`200 idempotentReplay`), demo di produksi (`403 DEMO_PAYMENT_DISABLED`) | `[ADA]` *(Test Mode; produksi live `[RENCANA]`)* |
| **Klien Mobile (`ebook_store`)** | Mobile <-> Backend | Dio REST JSON + *Bearer JWT* (`api_config.dart` default remote) | Katalog, ulasan, rekomendasi SAW, order, `qrPayload` (QRIS encoder Dart), `signedUrl` (`pdfrx`) | `flutter_secure_storage`, auto-refresh 401, tanpa secret/kalkulasi SAW di Flutter | Error jaringan, `401` session recovery, `signedUrl` expired | `[ADA]` |
| **Klien Web Pengunjung** | Web <-> Backend | Fetch REST JSON + *Bearer JWT* (auto same-origin `/api/v1`, timeout adaptif remote `25s`/`30s`) | Katalog 13 rute, ulasan, rekomendasi SAW, order, demo QRIS scanner (`jsqr`/`qrcode`), `signedUrl` (`pdfjs-dist`) | Tanpa secret di `VITE_*`, proteksi CORS di `app.ts` | Error validasi `400`, `403` akses ditolak, fallback `"DATA SIMULASI"` offline | `[ADA]` |
| **Admin Web** | Admin Web <-> Backend (+ direct signed upload ke Storage) | Fetch REST JSON + *Bearer JWT* (`ADMIN`, subpath `/admin/`, auto same-origin `/api/v1`, direct PUT PDF via `upload-pdf-url`) | CRUD kategori/penulis/e-book/cover/PDF, pelanggan, order/simulator, laporan, bobot SAW | Wajib role `ADMIN` di `backend/` (menu UI hanya kosmetik) | Non-admin (`403`), konflik hapus (`409`), gagal signed upload (`500 STORAGE_UPLOAD_URL_FAILED`), fallback `"DATA SIMULASI"` offline | `[ADA]` |

---

## 2. Prinsip Mediator Backend
- **Mediator Tunggal:** `backend/` menjadi satu-satunya mediator ke PostgreSQL dan Supabase Storage.
- **Webhook & Atomisitas:** *Webhook* gateway masuk ke `backend/`, diverifikasi token/signature-nya, lalu memperbarui `Payment`, `Order`, `Transaction`, dan `EbookAccess` secara atomik.
- **Penerbitan `Signed URL` & SAW:** Hanya `backend/` yang menerbitkan `signed URL` sementara (TTL default 300 detik) dan menghitung peringkat `SPK SAW` dari data valid di database.

---

## 3. Sequence Diagram Integrasi Kunci (`[ADA]`)

### 3.1 Checkout Hingga Pembayaran Berhasil & 3.2 Webhook Payment Gateway

```mermaid
sequenceDiagram
    actor P as Pelanggan
    participant C as Klien (Mobile / Web)
    participant API as Backend Express
    participant DB as PostgreSQL Supabase
    participant PG as Payment Gateway (Xendit QRIS)

    P->>C: Checkout e-book
    C->>API: POST /api/v1/orders { ebookIds }
    API->>DB: Ambil harga Ebook & validasi anti-duplikasi EbookAccess
    alt totalAmount == 0 (E-Book Gratis)
        API->>DB: Transaksi atomik Order PAID + EbookAccess + salesCount
        API-->>C: 201 Order PAID (akses aktif langsung)
    else totalAmount > 0 (Berbayar)
        API->>PG: Buat Xendit Dynamic QRIS (POST /qr_codes)
        PG-->>API: qr_string + reference_id (externalRef) + expires_at
        API->>DB: Simpan Order (PENDING) + OrderItem + Payment (PENDING, qrPayload)
        API-->>C: 201 { order, payment (qrPayload) }
        P->>PG: Selesaikan pembayaran QRIS (atau Demo QRIS Test Mode)
        PG->>API: POST /api/v1/payments/webhook (payload + x-callback-token / x-webhook-signature)
        API->>API: Verifikasi token/HMAC-SHA512 & cek idempotensi
        API->>DB: BEGIN prisma.$transaction (Payment VERIFIED, Order PAID, Transaction, EbookAccess)
        API-->>PG: 200 OK
    end
```

### 3.3 Permintaan Signed URL & 3.4 Permintaan Rekomendasi SAW

```mermaid
sequenceDiagram
    actor P as Pelanggan
    participant C as Klien (In-App Reader / UI)
    participant API as Backend Express
    participant DB as PostgreSQL Supabase
    participant ST as Storage Privat (ebooks-private)

    P->>C: Minta baca PDF e-book
    C->>API: GET /api/v1/ebooks/{id}/access-url + Bearer JWT
    API->>DB: Cek EbookAccess (!isRevoked) atau ADMIN & storagePath
    API->>ST: createSignedUrl(storagePath, 300)
    ST-->>API: Signed URL sementara (TTL 300 detik)
    API-->>C: 200 { ebookId, title, signedUrl, expiresInSeconds: 300 }

    P->>C: Buka Rekomendasi SAW
    C->>API: GET /api/v1/recommendations/saw
    API->>DB: Ambil kriteria/bobot aktif (saw_criteria) & Ebook aktif (via sawCache)
    API->>API: Normalisasi & hitung V_i = Sum(w*r) + tie-breaker A-Z
    API-->>C: 200 { data: [...], meta: { total, limit, activeCriteria } }
```
