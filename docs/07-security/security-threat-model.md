# Model Ancaman (`Security Threat Model — STRIDE`)

**Status:** `[ADA]` (model ancaman STRIDE lintas 7 komponen dengan mitigasi tingkat aplikasi aktif pada sebagian besar ancaman utama `TM-01`–`TM-25`) | `[RENCANA]` (pengujian penetrasi runtime produksi live, WAF/DDoS jaringan, migrasi token web dari `localStorage`, & aktivasi Xendit Production Mode live)  
**Metodologi:** **STRIDE** (*Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege*).

---

## 1. Diagram Trust Boundary Sistem

```mermaid
flowchart LR
    Client["Klien (Mobile / Web) [Untrusted]"] -->|"TB-1: HTTPS + JWT"| API["Backend Express [Gatekeeper]"]
    API -->|"TB-2: HTTPS"| Auth["Supabase Auth [IdP]"]
    API -->|"TB-3: TLS Port 6543"| DB["PostgreSQL Supabase [Private]"]
    API -->|"TB-4: HTTPS Service Role"| Storage["Supabase Storage [Private Bucket]"]
    PG["Payment Gateway [External]"] -->|"TB-5: HTTPS + Signature"| API
```

---

## 2. Analisis Ancaman STRIDE per Komponen

| ID | Komponen | Kategori STRIDE | Ancaman | Dampak | Kontrol | Status Kontrol | Sumber |
|---|---|---|---|---|---|---|---|
| **TM-01** | **Supabase Auth** | Spoofing | Token JWT palsu atau kedaluwarsa | Akses akun tidak sah | Verifikasi via `supabase.auth.getUser(token)` + `AuditLog` | `[ADA]` (`auth.middleware.ts`) | `authentication-and-authorization.md` |
| **TM-02** | **Supabase Auth** | Spoofing | Brute-force / kredensial curian | Pengambilalihan akun | Pesan error generik (`UNAUTHENTICATED`) + `sensitiveEndpointLimiter` di `/api/v1/auth` | `[ADA]` (tuning prod `[RENCANA]`) | `error-catalog.md`, `app.ts` |
| **TM-03** | **Backend Express** | Tampering | Harga pesanan dimanipulasi klien | Kerugian finansial | Hitung `totalAmount` & `unitPrice` dari DB (`order.service.ts`) | `[ADA]` | `business-rules.md` |
| **TM-04** | **Backend Express** | Tampering | Bobot SAW dikirim/diubah klien | Peringkat rekomendasi bias | Tolak/abaikan bobot klien; SAW backend-only (`saw.service.ts`) | `[ADA]` (`ADR-0002`) | `ADR-0002` |
| **TM-05** | **Backend Express** | Information Disclosure | `storagePath` terekspos di API publik | Kebocoran lokasi file privat | DTO publik (`publicEbookSelect`) mengecualikan `storagePath` | `[ADA]` | `security-guidelines.md` |
| **TM-06** | **Backend Express** | Information Disclosure | Stack trace & detail error DB bocor | Mempermudah eksploitasi | `errorHandler` sembunyikan stack trace | `[ADA]` (`error.middleware.ts`) | `error.middleware.ts` |
| **TM-07** | **Backend Express** | Information Disclosure | Pesan error membocorkan email terdaftar | User enumeration | Pesan error autentikasi generik | `[ADA]` | `error-catalog.md` |
| **TM-08** | **Backend Express** | Denial of Service | Request flood pada endpoint sensitif | Layanan lambat / down | `apiRateLimiter` (`/api/v1`) & `sensitiveEndpointLimiter` (`/admin`, `/auth`, `/payments`) | `[ADA]` (WAF & uji 429 `[RENCANA]`) | `rate-limit.middleware.ts`, `app.ts` |
| **TM-09** | **Backend Express** | Elevation of Privilege | `CUSTOMER` mengakses endpoint `/admin/*` | Akses fitur admin ilegal | `authorize('ADMIN')` di seluruh `/api/v1/admin/*` + `AuditLog` | `[ADA]` (`auth.middleware.ts`, `admin.routes.ts`) | `admin.routes.ts` |
| **TM-10** | **Backend Express** | Elevation of Privilege | Pelanggan mengirim `role: "ADMIN"` saat sync/update | Eskalasi hak akses | Skema Zod ketat menolak/mengabaikan `role` & `isActive` di `/auth/sync` & `/users/me` | `[ADA]` | `FR-C02`, `user.schema.ts` |
| **TM-11** | **PostgreSQL Supabase** | Tampering | SQL Injection melalui parameter input | Manipulasi/pencurian data DB | Prisma ORM *parameterized queries* + Zod + `sanitizeRequestBody` | `[ADA]` (uji SQLi eksplisit `TC-SEC-25` `[RENCANA]`) | `database-security.md` |
| **TM-12** | **PostgreSQL Supabase** | Information Disclosure | IDOR: pelanggan membaca order/akses user lain | Kebocoran data transaksi | Filter `userId = req.user.id` di seluruh endpoint pelanggan | `[ADA]` (pentest IDOR live `[RENCANA]`) | `security-guidelines.md` |
| **TM-13** | **PostgreSQL Supabase** | Repudiation | Penghapusan/perubahan catatan transaksi | Hilangnya jejak audit keuangan | `Transaction` immutable + `onDelete: Restrict` + tabel `AuditLog` | `[ADA]` (kebijakan retensi `[RENCANA]`) | `schema.prisma`, `audit-logger.ts` |
| **TM-14** | **Supabase Storage** | Information Disclosure | Bucket PDF bersifat publik / URL permanen | Pembajakan e-book gratis | Bucket `ebooks-private` privat (`public: false`) | `[ADA]` (audit berkala prod `[RENCANA]`) | `AGENTS.md`, `supabase-storage.ts` |
| **TM-15** | **Supabase Storage** | Information Disclosure | Signed URL disebar & berlaku terlalu lama | Akses ilegal berkepanjangan | TTL pendek (`300` detik default) + cek `EbookAccess` (`!isRevoked`) | `[ADA]` (celah `BR-ACC-06` `[RENCANA]`) | `supabase-storage.ts`, `ebook-access.service.ts` |
| **TM-16** | **Supabase Storage** | Tampering | File PDF diganti pihak tidak berwenang / file palsu | Konten rusak / malware | Upload hanya via `ADMIN` (`upload-pdf` `%PDF-` 25 MB & `upload-pdf-url`) | `[ADA]` | `FR-A04`, `admin.routes.ts` |
| **TM-17** | **Payment Gateway** | Spoofing | Webhook palsu dari penyerang | Aktivasi akses e-book gratis | Verifikasi `x-callback-token` & HMAC-SHA512 `timingSafeEqual` + `AuditLog` | `[ADA]` Test Mode / `[RENCANA]` Xendit Live | `webhook-contract.md`, `payment.controller.ts` |
| **TM-18** | **Payment Gateway** | Tampering | Nominal webhook dimanipulasi | Pelunasan kurang bayar | Cocokkan `amount == Payment.amount` (`400 PAYMENT_AMOUNT_MISMATCH`) | `[ADA]` | `webhook-contract.md`, `payment.service.ts` |
| **TM-19** | **Payment Gateway** | Repudiation | Webhook dikirim ulang berkali-kali | Transaksi & akses ganda | Idempotensi (`idempotentReplay: true`) + `@unique` di DB | `[ADA]` | `webhook-contract.md`, `payment.service.ts` |
| **TM-20** | **Payment Gateway** | Denial of Service | Webhook flood | Beban DB tinggi | `sensitiveEndpointLimiter` di `/api/v1/payments` + verifikasi token cepat | `[ADA]` (WAF jaringan `[RENCANA]`) | `security-payment.md`, `app.ts` |
| **TM-21** | **Klien (Mobile/Web)** | Information Disclosure | Token disimpan di storage tidak aman | Pencurian sesi pengguna | `flutter_secure_storage` (mobile `[ADA]`); web masih `localStorage` (`[RENCANA]` migrasi) | `[ADA]` mobile / `[RENCANA]` web | `mobile/AGENTS.md`, `apiClient.ts` |
| **TM-22** | **Klien (Mobile/Web)** | Information Disclosure | Secret ditaruh di `VITE_*` / kode Flutter / Git | Kebocoran `SERVICE_ROLE_KEY` | `.gitignore` + `.githooks/pre-commit` + `scripts/security-check.mjs` (0 kebocoran) | `[ADA]` (CI otomatis `[RENCANA]`) | `AGENTS.md`, `security-check.mjs` |
| **TM-23** | **Klien (Mobile/Web)** | Tampering | Klien memodifikasi UI / hitung SAW lokal | Bypass menu / peringkat palsu | Otorisasi & SAW backend-only | `[ADA]` | `AGENTS.md`, `ADR-0002` |
| **TM-24** | **SAW Service** | Tampering | Bobot tidak valid (`<=0` / total `!= 1.0`) | Peringkat SAW error / bias | Validasi bobot ketat (`400 SAW_CONFIGURATION_INVALID`) | `[ADA]` | `saw-backend-contract.md`, `saw.service.ts` |
| **TM-25** | **SAW Service** | Tampering | Pembagi nol menghasilkan `NaN`/`Infinity` | Crash / output korup | Guard pembagi nol di normalisasi SAW (`saw.service.ts` + 11/11 check 11 Des) | `[ADA]` | `saw-edge-cases.md`, `saw.service.ts` |

---

## 3. Matriks Risiko Prioritas

| ID | Ancaman | Probabilitas | Dampak | Skor Risiko | Prioritas Mitigasi | Status |
|---|---|---|---|---|---|---|
| **TM-17** | Webhook palsu (tanpa signature) | Tinggi | Kritis | Kritis | **P1 (Wajib sebelum rilis)** | `[ADA]` Test Mode / `[RENCANA]` Xendit Live |
| **TM-22** | Secret bocor di `VITE_*` / Flutter / Git | Sedang | Kritis | Kritis | **P1 (Wajib di setiap commit)** | `[ADA]` (hook & `security-check.mjs`) / `[RENCANA]` CI |
| **TM-03** | Manipulasi harga checkout dari klien | Tinggi | Tinggi | Tinggi | **P1 (Wajib di Order Service)** | `[ADA]` |
| **TM-12** | IDOR pada order/payment/akses PDF | Tinggi | Tinggi | Tinggi | **P1 (Wajib di seluruh endpoint)** | `[ADA]` (pentest live `[RENCANA]`) |
| **TM-08** | Request flood (tanpa rate limiter aktif) | Sedang | Tinggi | Tinggi | **P2 (`rate-limit.middleware.ts` + WAF)** | `[ADA]` di `app.ts` / `[RENCANA]` WAF & uji 429 |
| **TM-04** | Manipulasi bobot SAW oleh klien | Sedang | Sedang | Sedang | **P2 (Backend-only `ADR-0002`)** | `[ADA]` |
