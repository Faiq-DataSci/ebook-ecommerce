# Perlindungan Data & Konten Digital (`Data & PDF Protection`)

**Status:** `[ADA]` (bucket privat `ebooks-private` & publik `ebook-covers`, endpoint `GET /ebooks/:id/access-url` TTL 300s + cek `EbookAccess`, upload PDF `upload-pdf` & `upload-pdf-url`, anti-IDOR `req.user.id`, harga DB server-side, `.gitignore` + `.githooks/pre-commit` + `scripts/security-check.mjs`, `FlutterSecureStorage` mobile, `AuditLog`, dan 12 model `schema.prisma`) | `[RENCANA]` (perbaikan celah `BR-ACC-06` arsip e-book, konfigurasi/verifikasi RLS detail PostgreSQL Supabase, migrasi token web dari `localStorage`, rotasi secret berkala, serta kebijakan retensi & backup/PITR operasional)

---

## 1. Perlindungan File PDF (Supabase Storage Privat)

- **Bucket Privat (`ebooks-private`):** File PDF dilarang disimpan pada bucket publik atau diakses via URL permanen.
- **Signed URL Sementara (`[ADA]`):** `createPrivatePdfSignedUrl(objectPath, expiresInSeconds = 300)` di [`supabase-storage.ts`](../../backend/src/integrations/storage/supabase-storage.ts) digunakan oleh `GET /api/v1/ebooks/:id/access-url` untuk menerbitkan URL bertanda tangan berumur default 300 detik (5 menit), termasuk jalur unggah langsung via `POST /api/v1/admin/ebooks/upload-pdf-url` (`[ADA]`, 7 Des 2026).
- **Verifikasi `EbookAccess` (`[ADA]`):** Sebelum menerbitkan signed URL, `ebook-access.service.ts` memastikan record `(userId, ebookId)` ada dan `isRevoked === false` (dengan bypass inspeksi khusus role `ADMIN`). Jika dicabut (`isRevoked = true`) atau belum membeli -> ditolak `403 FORBIDDEN`.
- **Perlindungan `storagePath` (`[ADA]`):** Kolom `Ebook.storagePath` hanya dipakai internal backend (`publicEbookSelect` tidak mengekspos `storagePath` pada katalog publik maupun detail e-book).
- **Akses Pembeli Lama (`BR-ACC-06` — `[RENCANA]` celah terbuka):** Kebijakan bisnis mewajibkan pembeli sah lama tetap dapat membaca PDF bila e-book diarsipkan (`isActive = false`). **Fakta kode aktual:** `backend/src/modules/ebook-access/ebook-access.service.ts:30` saat ini masih menolak `!ebook.isActive` dengan `404 NOT_FOUND`, sehingga perbaikan celah ini tetap berstatus `[RENCANA]`.

---

## 2. Perlindungan Data Pribadi Pelanggan (PII)

- **Tanpa `password_hash` (`[ADA]`):** Backend tidak menyimpan password maupun hash password karena autentikasi dikelola Supabase Auth.
- **Minimalisasi Eksposur Field (`[ADA]`):** `supabaseUserId` dan data sensitif internal tidak diekspos di respons katalog publik.
- **Anti-IDOR (`[ADA]`):** Query pesanan, pembayaran, transaksi, ulasan, dan akses pelanggan selalu memfilter `userId = req.user.id`.
- **Anti-Enumeration (`[ADA]`):** Pesan error autentikasi dibuat generik (`UNAUTHENTICATED`) tanpa membocorkan apakah suatu email terdaftar.

---

## 3. Perlindungan Secret & Kredensial

- `.gitignore`, `.githooks/pre-commit`, dan [`scripts/security-check.mjs`](../../scripts/security-check.mjs) (`[ADA]`) memblokir file `.env` (kecuali `.env.example`), `*.pem`, `*.key`, `*.keystore`, `*.jks`, `key.properties`, serta pola secret Supabase/Xendit/JWT.
- `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`, `PAYMENT_GATEWAY_SERVER_KEY`, dan `PAYMENT_GATEWAY_WEBHOOK_SECRET` **hanya** berada di backend dan divalidasi oleh `env.ts` `.superRefine` pada `NODE_ENV=production` (`[ADA]`).
- Seluruh secret dilarang keras pada `VITE_*` (`web/*`) maupun kode `mobile/ebook_store`.
- Prosedur rotasi secret berkala berstatus `[RENCANA]`.

---

## 4. Integritas Data Transaksional (`schema.prisma`)

- **Harga dari DB (`[ADA]`):** `order.service.ts` menghitung `Order.totalAmount` langsung dari `Ebook.price` di database (termasuk jalur gratis `Rp 0`), dan `OrderItem.unitPrice` (`Decimal(12,2)`) menyimpan snapshot harga saat checkout.
- **Immutability `Transaction` & `AuditLog` (`[ADA]`):** Catatan `Transaction` tidak memiliki endpoint update/delete dan setiap event keamanan/transaksi sensitif dicatat ke tabel `audit_logs` via `recordSecurityEvent`.
- **Constraint Unik & `CHECK` SQL (`[ADA]`):** `@@unique([orderId, ebookId])` pada `OrderItem`, `@@unique([userId, ebookId])` pada `EbookAccess`, `@@unique([userId, ebookId])` pada `EbookReview`, `Transaction.orderId @unique`, `Transaction.paymentId @unique`, `Payment.externalRef @unique`, serta **8 SQL `CHECK` constraints** pada migrasi Prisma.
- **Proteksi Penghapusan (`[ADA]`):** Relasi `onDelete: Restrict` mencegah penghapusan permanen data yang sudah berelasi transaksi (non-hard-delete).

---

## 5. Data Retention, RLS, & Backup (`[RENCANA]`)

- Kebijakan retensi data pelanggan, mekanisme penghapusan akun/anonymization, file SQL & verifikasi policy **Row Level Security (RLS)** detail PostgreSQL Supabase, serta jadwal backup harian + Point-in-Time Recovery (PITR) dan uji restore operasional masih berstatus `[RENCANA]`.

---

## 6. Matriks Aset Data & Kontrol

| Aset Data | Lokasi | Ancaman Utama | Kontrol | Status |
|---|---|---|---|---|
| **File PDF E-Book** | Supabase Storage (`ebooks-private`) | Akses tanpa bayar, kebocoran URL | Bucket privat + cek `EbookAccess` + signed URL 300s + `upload-pdf-url` + `pdfrx`/`pdfjs-dist` | `[ADA]` (perbaikan celah `BR-ACC-06` `[RENCANA]`) |
| **Data Pengguna (PII)** | PostgreSQL (`users`) | IDOR, kebocoran email/profil | Filter `req.user.id`, tanpa `password_hash`, kill-switch `isActive`, error generik | `[ADA]` (kebijakan retensi & RLS detail `[RENCANA]`) |
| **Data Transaksi** | PostgreSQL (`orders`, `payments`, `transactions`) | Manipulasi harga, duplikasi, partial commit | Hitung DB, `Decimal(12,2)`, 8 `CHECK` SQL, `prisma.$transaction`, `Restrict` | `[ADA]` (drift `payments.provider` `[RENCANA]`) |
| **Secret & Keys** | Env Manager Backend | Kebocoran via Git / `VITE_*` / Flutter | `.gitignore`, `.githooks/pre-commit`, `security-check.mjs`, `env.ts` `.superRefine` | `[ADA]` kontrol statis / `[RENCANA]` rotasi berkala |
| **Token JWT** | Klien (`flutter_secure_storage` / `localStorage` Web) | Pencurian token di perangkat | `flutter_secure_storage` + session recovery (mobile `[ADA]`); web masih `localStorage` | `[ADA]` mobile / `[RENCANA]` web non-`localStorage` & HTTPS prod |
| **Bobot & Skor SAW** | PostgreSQL (`saw_criteria`) & `saw.service.ts` | Manipulasi peringkat oleh klien | SAW murni di backend (`ADR-0002`), validasi admin Zod, `sawCache` 45s | `[ADA]` (penguncian #5/#7/#9/#11 `[RENCANA]`) |
