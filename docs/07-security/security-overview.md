# Gambaran Umum Keamanan (`Security Overview`)

**Status:** `[ADA]` (kebijakan `AGENTS.md`, `.gitignore`, `.env.example`, `scripts/security-check.mjs` lulus 1028 file / 0 kebocoran, seluruh kontrol keamanan runtime backend — JWT Supabase + kill-switch `isActive` + RBAC + Zod + `helmet` + CORS + `rate-limit` + `sanitize` + Xendit webhook signature + bucket privat `ebooks-private` + `AuditLog` — terimplementasi dan teruji di Vitest) | `[RENCANA]` (audit penetrasi runtime live, konfigurasi domain HTTPS produksi, dan uji backup/restore operasional)  
**Referensi Utama:** [`AGENTS.md`](../../AGENTS.md), [`security-architecture.md`](../02-architecture/security-architecture.md), [`requirements.md`](../00-project/requirements.md).

> **Catatan Kejujuran Audit:** Seluruh kontrol keamanan tingkat aplikasi dan pemeriksaan statis (`security-check.mjs`, `security-hardening.test.ts`, guard RBAC & webhook) telah `[ADA]` dan teruji otomatis; namun **pengujian penetrasi runtime produksi, hardening domain HTTPS live, dan uji pemulihan backup/restore** masih berstatus `[RENCANA]` sebelum rilis produksi.

---

## 1. Tujuan & Lingkup Keamanan

Dokumen ini menjadi titik masuk (*entry point*) seluruh spesifikasi keamanan untuk **Sistem Informasi E-Commerce E-Book & SPK (SAW)**, mencakup 7 komponen:
1. **Backend API (`backend/`):** Express 5 + TypeScript ESM + Zod + Prisma 7.
2. **Aplikasi Web (`web/admin-web`, `web/pengunjung-web`):** React + Vite.
3. **Aplikasi Mobile (`mobile/ebook_store`):** Flutter + Riverpod + Dio (Android).
4. **Database (`PostgreSQL Supabase`):** Skema Prisma + adapter `PrismaPg`.
5. **Storage (`Supabase Storage`):** Bucket privat `ebooks-private` untuk file PDF.
6. **Payment Gateway:** Integrasi eksternal Xendit Dynamic QRIS & callback webhook (`[ADA]` di Test Mode / `[RENCANA]` produksi).
7. **Modul SPK SAW:** Perhitungan rekomendasi eksklusif di backend (`ADR-0002`).

---

## 2. Matriks Status Kontrol Keamanan (15 Domain)

| # | Domain Keamanan | Mekanisme & Aturan | Status Aktual | Bukti File | Target |
|---|---|---|---|---|---|
| 1 | **Autentikasi** | Supabase Auth + verifikasi Bearer JWT (`getUser`) + kill-switch `isActive` + `/auth/sync` | `[ADA]` | `backend/src/middlewares/auth.middleware.ts`, `modules/auth/` | Audit penetrasi live |
| 2 | **Otorisasi (RBAC)** | Penegakan `UserRole` (`CUSTOMER` / `ADMIN`) di backend pada seluruh rute | `[ADA]` | `auth.middleware.ts`, `admin.routes.ts`, `transaction.routes.ts` | Audit penetrasi live |
| 3 | **Validasi Input** | Validasi `body`, `query`, `params` dengan **Zod** + sanitasi body | `[ADA]` | `validate.middleware.ts`, `security.middleware.ts`, `*.schema.ts` | Konsisten semua endpoint |
| 4 | **Rate Limiting** | Pembatasan laju permintaan (`apiRateLimiter` & `sensitiveEndpointLimiter`) | `[ADA]` | `rate-limit.middleware.ts`, `app.ts` | Tuning trafik produksi |
| 5 | **HTTP Headers (`Helmet`)** | Header keamanan HTTP (`helmet`, `frameguard: deny`, `no-referrer`, `hsts` prod) | `[ADA]` | `backend/src/app.ts`, `security-hardening.test.ts` | Produksi + CSP/HSTS |
| 6 | **CORS** | Whitelist origin dari `CORS_ORIGINS` (`credentials: true`) | `[ADA]` | `backend/src/app.ts`, `env.ts` | Domain HTTPS resmi |
| 7 | **Perlindungan Secret** | `.env` & keystore diabaikan Git; `security-check.mjs` (1028 file, 0 kebocoran) | `[ADA]` | `.gitignore`, `.env.example`, `scripts/security-check.mjs` | Audit pra-rilis bersih |
| 8 | **Pemisahan Klien vs Server** | Larangan secret pada `VITE_*` dan kode Flutter (`flutter_secure_storage` untuk sesi) | `[ADA]` | `AGENTS.md`, `api_config.dart`, `scripts/security-check.mjs` | Audit build & repo |
| 9 | **Perlindungan Data (PII & IDOR)** | Tanpa `password_hash` di DB; filter kepemilikan `req.user.id` pada order/akses/ulasan | `[ADA]` | `schema.prisma`, `order.service.ts`, `ebook-access.service.ts` | Audit penetrasi IDOR live |
| 10 | **Keamanan File PDF** | Bucket privat `ebooks-private` + signed URL sementara (default TTL 300s) | `[ADA]` | `supabase-storage.ts`, `ebook-access.service.ts` | Tanpa bocor `storagePath` |
| 11 | **Validasi Pembayaran** | Verifikasi `x-callback-token` Xendit + HMAC-SHA512, nominal, idempotensi, atomik | `[ADA]` | `payment.controller.ts`, `payment.service.ts` | Kunci produksi Xendit |
| 12 | **Pencegahan Akses Tanpa Hak** | Cek `EbookAccess` aktif (`isRevoked = false`) sebelum signed URL (`403 FORBIDDEN`) | `[ADA]` | `ebook-access.service.ts`, `admin.routes.ts` | E2E live lintas platform |
| 13 | **Sanitasi Error** | Sembunyikan stack trace & query DB; pesan generik `500` | `[ADA]` | `backend/src/middlewares/error.middleware.ts` | Konsisten semua modul |
| 14 | **Audit Log** | Model `AuditLog` + `recordSecurityEvent` untuk auth/role/pembayaran | `[ADA]` | `schema.prisma`, `utils/audit-logger.ts` | Retensi & pemantauan prod |
| 15 | **Backup & Recovery** | Backup otomatis PostgreSQL Supabase & uji restore | `[RENCANA]` | — | PITR & uji berkala |

---

## 3. Alur Keamanan Lintas Komponen (`[ADA]`)

```mermaid
sequenceDiagram
    participant Client as Klien (Mobile / Web)
    participant Auth as Supabase Auth
    participant API as Backend API (Express)
    participant DB as PostgreSQL Supabase
    participant Storage as Storage Privat

    Client->>Auth: Login (email, password)
    Auth-->>Client: Access Token (JWT)
    Client->>API: Request + Header Authorization: Bearer JWT
    API->>Auth: Verifikasi token (supabase.auth.getUser) [ADA]
    Auth-->>API: Klaim pengguna (id, email, app_metadata.role)
    API->>DB: Validasi isActive, EbookAccess, & audit_logs [ADA] (lookup dbUser.role [RENCANA])
    DB-->>API: Hasil validasi
    API->>Storage: Buat signed URL sementara (Service Role) [ADA]
    Storage-->>API: Signed URL (TTL singkat)
    API-->>Client: Signed URL sementara
```

---

## 4. Ringkasan 7 Kebijakan Keamanan Utama (`AGENTS.md`)

1. **SAW hanya di backend (`ADR-0002`):** Bobot dan perhitungan peringkat tidak pernah dipercayakan ke klien.
2. **Otorisasi di backend:** Token + role (`CUSTOMER` / `ADMIN`) ditegakkan di server; menyembunyikan menu di UI hanya kosmetik.
3. **Bucket PDF privat + signed URL sementara:** File PDF tidak pernah dipublikasikan via URL statis permanen.
4. **Tidak ada secret di repository:** `.env`, service role key, dan kunci gateway dilarang di Git, `VITE_*`, maupun kode Flutter.
5. **Data simulasi berlabel `"DATA SIMULASI"`:** Seluruh contoh payload/UI placeholder wajib ditandai eksplisit.
6. **Status dokumentasi jujur:** Hanya komponen dengan bukti nyata di repository yang berstatus `[ADA]`.
7. **Urutan pengerjaan terkunci:** `Backend -> Admin Web -> Mobile`.

---

## 5. Daftar Dokumen Keamanan (`docs/07-security/`)

| Dokumen | Fokus | Status |
|---|---|---|
| [`security-overview.md`](./security-overview.md) | Gambaran umum, matriks 15 domain, & kebijakan inti | `[ADA]` kontrol aplikasi / `[RENCANA]` prod & pentest |
| [`security-guidelines.md`](./security-guidelines.md) | Pedoman praktis pengembangan aman (Backend, Web, Mobile) | `[ADA]` aturan & implementasi / `[RENCANA]` audit prod |
| [`security-architecture.md`](./security-architecture.md) | Arsitektur berlapis, 7 *trust boundary*, mediator backend, matriks port | `[ADA]` kontrol & integrasi / `[RENCANA]` prod live |
| [`security-authentication.md`](./security-authentication.md) | Supabase Auth vs Backend, RBAC, `401` vs `403`, anti-IDOR, `/auth/sync` | `[ADA]` aktif / `[RENCANA]` `dbUser.role` & non-`localStorage` |
| [`security-data-protection.md`](./security-data-protection.md) | Proteksi PDF, PII, secret, integritas transaksi, & data retention | `[ADA]` kontrol kode / `[RENCANA]` `BR-ACC-06`, RLS, retensi/backup |
| [`security-payment.md`](./security-payment.md) | Keamanan pembayaran, signature webhook, idempotensi, & atomisitas | `[ADA]` Test Mode / `[RENCANA]` Xendit produksi live |
| [`security-api-hardening.md`](./security-api-hardening.md) | Zod, Helmet, CORS, rate limiting, sanitasi error, anti-injection, TLS | `[ADA]` aktif di `app.ts` / `[RENCANA]` TLS & domain prod |
| [`security-saw.md`](./security-saw.md) | Keamanan SPK SAW, anti-tampering bobot, & proteksi data internal | `[ADA]` engine, DB, API, test, bukti 11 Des / `[RENCANA]` #5,#7,#9,#11 |
| [`security-threat-model.md`](./security-threat-model.md) | Model ancaman STRIDE per komponen & matriks risiko | `[ADA]` mitigasi kode (17 ancaman) / `[RENCANA]` pentest live |
| [`security-audit-checklist.md`](./security-audit-checklist.md) | Checklist audit pra-rilis, pasca-rilis, & template hasil audit | `[ADA]` kontrol & scan statis / `[RENCANA]` audit live & pasca-rilis |
| [`security-traceability.md`](./security-traceability.md) | Keterlacakan `NFR-01`–`NFR-08`, `AGENTS.md`, & keputusan ke bukti | `[ADA]` pemetaan & implementasi / `[RENCANA]` beban & prod live |
| [`security-gap-register.md`](./security-gap-register.md) | Register kesenjangan keamanan aktual & keputusan terbuka | `[ADA]` register audit (11 gap tertutup; sisa prod & celah spesifik `[RENCANA]`) |
