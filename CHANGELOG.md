# Changelog

Seluruh perubahan penting pada repository ini dicatat dalam berkas ini menggunakan format [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

> **Catatan:** Proyek belum memiliki rilis versi stabil (`0.1.0` masih dalam tahap pengembangan aktif menuju E2E live & deployment).

## [Unreleased]

### Added
- **Fondasi Monorepo & Keamanan:** Struktur `backend/`, `web/`, `mobile/`, `design/`, `docs/`, `scripts/security-check.mjs`, `.githooks/pre-commit`, `.gitignore`, `.editorconfig`, `AGENTS.md`, `SECURITY.md`, dan `CONTRIBUTING.md`.
- **Backend API (`backend/`):**
  - Express 5 + TypeScript (ESM) + Zod + Prisma 7 (`@prisma/adapter-pg`) + TTL cache (`src/utils/ttl-cache.ts`).
  - Skema Prisma 10 model (`User`, `Category`, `Ebook`, `Order`, `OrderItem`, `Payment`, `Transaction`, `EbookAccess`, `AuditLog`, `SawCriterion`) dengan 2 migrasi (`20261116000000_init`, `20261126000000_add_saw_criteria`) dan skrip seeding `"DATA SIMULASI"`.
  - Modul REST API inti (`auth`, `users`, `catalog`, `orders`, `payments`, `transactions`, `ebook-access`, `recommendations`) serta seluruh modul **Admin CRUD** (`/api/v1/admin/*`) dengan guard `authenticate` + `authorize('ADMIN')`.
  - Integrasi **Xendit Dynamic QRIS** (`xendit.client.ts`), verifikasi webhook (`x-callback-token` & HMAC-SHA512), dan *signed URL* bucket privat Supabase Storage (`ebooks-private`).
  - Engine SPK **Simple Additive Weighting (SAW)** (*backend-only*) di `src/services/saw.service.ts` dengan persistensi kriteria di tabel `saw_criteria`.
  - 19 file suite pengujian Vitest (158 skenario) dan skrip verifikasi cloud live (`scripts/verify-cloud-live.ts`).
- **Admin Web (`web/admin-web/`):**
  - Konsol administrasi **Neo-Brutalism (3 Zona Intensitas)** mencakup Login Supabase + RBAC, Dashboard KPI, Katalog E-Book (tabel/grid + upload PDF/sampul), Kategori, Penulis & Penerbit, Transaksi & Audit Webhook Xendit, Keuangan, Analitik, SPK SAW (Kriteria/Bobot/Matriks), Pelanggan, dan Pengaturan Sistem.
  - Skrip pengujian `test-auth.mjs` & `test-catalog-service.mjs` (19 skenario).
- **Pengunjung Web (`web/pengunjung-web/`):**
  - Etalase pelanggan **Modern Neubrutalism** dengan 10 rute utama (termasuk `/recommendations` SPK SAW), integrasi layanan API backend dengan fallback `"DATA SIMULASI"`, dan alur pembayaran Xendit Dynamic QRIS.
- **Mobile Flutter (`mobile/ebook_store/`):**
  - 9 modul fitur berarsitektur 3 lapis (`splash`, `auth`, `home`, `catalog`, `recommendations`, `cart`, `checkout` Xendit QRIS, `library` dengan *in-app PDF reader* `pdfrx`, dan `profile_transactions`) beserta 20 file pengujian di `test/`.
- **Desain Visual FigCraft (`design/`):**
  - 3 file native `.figcraft` (`admin-web.figcraft`: 21 hal, `pengunjung-web.figcraft`: 18 hal, `ebook-store-mobile.figcraft`: 20 hal — total **59 halaman** + Gabungan) lengkap dengan snapshot preview PNG.

### Changed
- Penyelarasan menyeluruh seluruh file `README.md` (root, `backend/`, `web/`, `web/admin-web/`, `web/pengunjung-web/`, `mobile/`, `mobile/ebook_store/`, `design/admin-web/`) dan dokumentasi inti (`docs/docs-proyek-ebook-ecommerce.md`, `docs/README.md`, `docs/09-testing/test-results.md`, `docs/08-development/project-structure.md`) agar 100% sesuai dengan implementasi dan hasil pengujian aktual.
