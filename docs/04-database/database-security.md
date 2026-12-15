# Keamanan Basis Data (`Database Security`)

> **Status Dokumen:** `[ADA]` (Dokumentasi kebijakan keamanan data & kontrol aplikasi/DB inti: `schema.prisma`, 8 SQL `CHECK`, `audit_logs`, `auth.middleware.ts`, `ebooks-private` signed URL, `timingSafeEqual` webhook, `security-check.mjs`, `.githooks/pre-commit`) | **Sisa `[RENCANA]`:** Kebijakan RLS detail PostgreSQL Supabase, SOP backup/PITR/restore drill terjadwal, rotasi secret berkala, perbaikan celah `BR-ACC-06`, dan lookup `dbUser.role` pada `auth.middleware.ts:92`.
> **Referensi:** [`AGENTS.md`](../../AGENTS.md), [`business-rules.md`](../03-business-process/business-rules.md), [`ebook-access-workflow.md`](../03-business-process/ebook-access-workflow.md)

---

## 1. Prinsip Arsitektur Keamanan Data

1. **PostgreSQL Supabase Sebagai Penyimpanan Transaksional:** Hanya menyimpan data terstruktur (pengguna, katalog, pesanan, pembayaran, transaksi, hak akses).
2. **Pemisahan Database dan Storage Privat:** File PDF disimpan di Supabase Storage **bucket privat** (bukan di PostgreSQL). Bucket PDF **dilarang** bersifat publik; `Ebook.storagePath` tidak diekspos ke endpoint katalog publik.
3. **Akses Database Eksklusif via Backend & Prisma:** Klien (`mobile/ebook_store`, `web/admin-web`, `web/pengunjung-web`) dilarang terhubung langsung ke PostgreSQL maupun menyimpan kredensial koneksi.
4. **Perlindungan Secret & Kredensial:**
   - Dilarang keras meng-commit `.env`, `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY`, atau secret payment gateway ke repositori Git (`[ADA]` pada `.gitignore`, `.githooks/pre-commit`, `scripts/security-check.mjs`, & validasi `env.ts`).
   - Dilarang menaruh secret pada variabel `VITE_*` di `admin-web`/`pengunjung-web` maupun pada kode Flutter.
5. **Aturan Service Role & *Least Privilege*:** `SUPABASE_SERVICE_ROLE_KEY` hanya boleh dipakai di sisi backend untuk menerbitkan *signed URL* sementara atau administrasi storage privat setelah lolos verifikasi JWT + RBAC + `EbookAccess`.
6. **Perlindungan Data Pribadi Pengguna:** Password tidak disimpan di tabel `users` (dikelola Supabase Auth); query admin dan API publik membatasi field sensitif agar tidak bocor.
7. **Validasi Transaksi & Anti-Duplikasi Webhook:** Pelunasan pesanan hanya dipicu oleh verifikasi signature webhook gateway di backend dengan *idempotency check* + constraint unik `Transaction.orderId` & `Transaction.paymentId` dalam `prisma.$transaction`.

---

## 2. Matriks Aset Data, Ancaman, dan Kontrol

| Aset Data | Ancaman | Kontrol | Penanggung Jawab | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Kredensial DB & `SUPABASE_SERVICE_ROLE_KEY`** | Kebocoran secret via Git, log, atau bundle klien (`VITE_*` / Flutter) | `.gitignore`, `.githooks/pre-commit`, `scripts/security-check.mjs`, validasi env backend (`env.ts`), pemisahan env server-only | Backend & DevOps | `[ADA]` kontrol repo & env / `[RENCANA]` rotasi & audit berkala |
| **File PDF E-Book (`storagePath`)** | Akses ilegal / unduh gratis tanpa membeli e-book | Bucket Supabase Storage privat `ebooks-private` + verifikasi `EbookAccess` (`!isRevoked`) + `GET /api/v1/ebooks/:id/access-url` (TTL 300 dtk) + signed upload `upload-pdf-url` + validasi magic bytes `%PDF-` | Backend (`supabase-storage.ts`, `ebook-access`) | `[ADA]` *(celah `BR-ACC-06` `[RENCANA]`)* |
| **Data Pengguna (`users`)** | Eskalasi peran (`CUSTOMER` -> `ADMIN`) atau kebocoran data pribadi | `User.role` diabaikan dari input publik (`PATCH /users/me`); verifikasi JWT + `authCache` 30 dtk + *kill-switch* `isActive` + `authorize('ADMIN')` | Backend (`auth.middleware.ts`) | `[ADA]` *(lookup `dbUser.role` baris 92 `[RENCANA]`)* |
| **Data Pesanan, Pembayaran & Transaksi** | Manipulasi harga checkout atau transaksi ganda akibat webhook duplikat | Harga dihitung backend (`Ebook.price`), verifikasi webhook `x-callback-token`/HMAC-SHA512 (`timingSafeEqual`), `prisma.$transaction`, `@unique` di `Transaction`, & 5 SQL `CHECK` moneter | Backend & PostgreSQL | `[ADA]` |
| **Data Backup, Recovery, RLS, & Audit Log DB** | Kehilangan data akibat insiden, akses langsung tanpa RLS, atau tidak adanya jejak perubahan sensitif | Tabel `audit_logs` (`AuditLog`) & `recordSecurityEvent` sudah `[ADA]`; kebijakan RLS detail Supabase, backup/PITR/restore drill berkala, dan retensi formal masih `[RENCANA]` | Tim Pengelola / Backend | `[ADA]` `audit_logs` / `[RENCANA]` RLS & SOP backup/DR |
