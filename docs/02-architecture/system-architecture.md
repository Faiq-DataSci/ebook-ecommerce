# Arsitektur Sistem (`System Architecture`)

**Status:** `[ADA]` (arsitektur target terkunci pada `AGENTS.md`, implementasi fitur bisnis lengkap pada `backend/`, `web/admin-web/`, `web/pengunjung-web/`, & `mobile/ebook_store/`, 12 model/4 migrasi SQL, integrasi Supabase Auth/Storage + `upload-pdf-url` & Xendit Dynamic QRIS Test Mode, SPK SAW backend + bukti Excel/Jupyter 11 Des, `@vercel/analytics`/`@vercel/speed-insights`, serta manifest deploy `vercel.json` & `render.yaml`) | `[RENCANA]` (re-run tes pasca-commit 6–13 Des, uji E2E live penuh `admin-web` & perangkat `mobile`, audit penetrasi live, finalisasi Keputusan #5–#11, & verifikasi runtime URL produksi)

---

## 1. Tujuan & Ruang Lingkup Arsitektur Sistem

Dokumen ini menetapkan arsitektur tingkat tinggi **Sistem Informasi E-Commerce E-Book (`BUKU KITA`) dan SPK (Metode SAW)** untuk menyelaraskan komunikasi antar-komponen, batas keamanan, dan jalur data utama. Ruang lingkup mencakup model *Single-Seller B2C* ([ADR-0001](../adr/0001-single-seller-b2c.md)) dengan **3 aktor manusia** (**Pengunjung** publik, **Pelanggan**, dan **Admin**) tanpa entitas vendor/multi-toko.

---

## 2. Diagram Arsitektur Sistem (`[ADA]`)

```mermaid
flowchart TB
    Customer["Pengunjung & Pelanggan"]
    Admin["Admin"]

    Mobile["Mobile Flutter (BUKU KITA)"]
    VisitorWeb["Portal Web Pengunjung (BUKU KITA)"]
    AdminWeb["Admin Web (/admin)"]

    Backend["Backend Express REST API"]
    Auth["Supabase Auth"]
    Database[("PostgreSQL Supabase (12 Model)")]
    Storage["Supabase Storage\nebooks-private (Privat) & ebook-covers (Publik)"]
    Payment["Payment Gateway (Xendit QRIS)"]

    Customer --> Mobile
    Customer --> VisitorWeb
    Admin --> AdminWeb

    Mobile -->|"HTTPS REST + Bearer JWT"| Backend
    VisitorWeb -->|"HTTPS REST + Bearer JWT"| Backend
    AdminWeb -->|"HTTPS REST + Bearer JWT (ADMIN)"| Backend

    Backend -->|"Verifikasi JWT & Callback"| Auth
    Backend -->|"Prisma 7 ORM"| Database
    Backend -->|"Service Role / Signed URL 300s"| Storage
    Backend -->|"Inisiasi QRIS (POST /orders)"| Payment
    Payment -->|"Webhook + Token/Signature"| Backend
```

> **Penegasan Batas Akses:** Aplikasi klien (`Mobile Flutter`, `Portal Web Pengunjung`, `Admin Web`) **tidak mengakses** PostgreSQL Supabase, `Storage Bucket Privat`, maupun perhitungan `SPK SAW` secara langsung. Seluruh kendali otorisasi, bisnis, transaksi, dan penerbitan `signed URL` terpusat di `Backend Express REST API`.

---

## 3. Komponen Sistem, Tanggung Jawab, & Status Aktual

| Komponen | Tanggung Jawab Utama | Batas Akses | Status Implementasi |
|---|---|---|---|
| **Mobile Flutter (`mobile/ebook_store`)** | Antarmuka Android `BUKU KITA` (**10 modul fitur**): auth + `RegisterVerificationDialog` + session recovery, katalog, ulasan, rekomendasi SAW, keranjang, checkout QRIS (`QrMatrixEncoder`/`DemoQrisPaySheet`), riwayat, dan *in-app PDF reader* (`pdfrx` + simpan progres baca lokal). | Hanya memanggil REST API backend (`api_config.dart` default remote) & login Supabase Auth. | `[ADA]` (26 file tes; 24 file / 136 lulus 5–6 Des, re-run & E2E perangkat `[RENCANA]`) |
| **Portal Web Pengunjung (`web/pengunjung-web`)** | Antarmuka web Pengunjung & Pelanggan `BUKU KITA` (**13 rute**, TypeScript, `MobileBottomNav`, ulasan, `pdfjs-dist`, `AppDownloadSection` APK/QR, transisi `gsap`, `jsqr`/`qrcode`, `@vercel/analytics`/`speed-insights`, perbaikan auth 7 Des & pagination 13 Des, `vercel.json`). | Tidak menyimpan secret di `VITE_*`; hanya via REST API backend (auto same-origin `/api/v1`). | `[ADA]` (18+15 E2E lulus 2 Des) |
| **Admin Web (`web/admin-web`)** | Antarmuka operasional `BUKU KITA Admin Console` di subpath `/admin/` (Neo-Brutalism): kelola katalog/cover/PDF (termasuk signed upload `upload-pdf-url`), kategori, penulis, pelanggan, order/simulator, keuangan, analitik, SAW, & `@vercel/analytics`/`speed-insights` (kotak demo login dihapus di `LoginForm.tsx`). | Proteksi UI bersifat kosmetik; otorisasi ditegakkan backend. | `[ADA]` (19/19 tes lulus 5–6 Des + 2 subtes 7 Des & E2E live `[RENCANA]`) |
| **Backend REST API (`backend/`)** | *Single source of truth*: 10 modul bisnis + Admin CRUD lengkap + `POST /admin/ebooks/upload-pdf-url`, callback verifikasi email `GET /` & `/auth/verified`, verifikasi JWT, `RBAC`, Zod, checkout QRIS, *webhook*, `signed URL` (TTL 300s), `SPK SAW`, & adaptor Vercel/Render. | Satu-satunya komponen yang memegang *service role key* & *webhook secret*. | `[ADA]` (21 file / 191 kasus Vitest: 185 lulus 5 Des + 6 tes baru 6–7 Des perlu re-run) |
| **Supabase Auth** | Registrasi, verifikasi email, login, dan penerbitan `JWT` sesi. | Diverifikasi ulang oleh `backend/` (`authCache` + kill-switch `isActive`). | `[ADA]` (terverifikasi live `test:cloud`) |
| **PostgreSQL Supabase** | Penyimpanan persisten data relasional via Prisma 7 (pool serverless `max:3` di Vercel). | Tidak terekspos langsung ke klien publik. | `[ADA]` (**12 model, 4 enum, & 4 migrasi SQL** ter-commit; `migrate` 2 migrasi terbaru ke DB live belum diverifikasi ulang) |
| **Supabase Storage (`ebooks-private` & `ebook-covers`)** | Penyimpanan PDF privat (`ebooks-private`, maks 25 MB, `%PDF-`) & sampul publik (`ebook-covers`, maks 5 MB). | Akses PDF hanya via `signed URL` TTL **300 detik** dari `backend/`. | `[ADA]` (terverifikasi live `test:cloud`) |
| **Payment Gateway (Xendit Dynamic QRIS)** | Pemrosesan pembayaran daring nyata (Keputusan #3 `[ADA]`) + utilitas Demo QRIS Test Mode. | Status pembayaran sah hanya lewat *webhook* terverifikasi (`x-callback-token` / HMAC-SHA512) di `backend/`. | `[ADA]` Test Mode / `[RENCANA]` produksi live |

---

## 4. Jalur Data Utama, Risiko, & Referensi

- **Jalur Data Utama (`[ADA]`):** (1) Autentikasi Supabase Auth + callback `GET /`/`/auth/verified` -> verifikasi JWT & `/auth/sync` backend; (2) Katalog publik, penulis, & ulasan (`/ebooks/:id/reviews`) tanpa `storagePath`; (3) Unggah sampul publik (`ebook-covers`) & PDF privat (`ebooks-private`) oleh Admin; (4) Rekomendasi `SPK SAW` *backend-only* (`saw_criteria` + `sawCache`); (5) Checkout dengan *snapshot* harga DB + inisiasi Xendit QRIS di `POST /orders` (atau gratis Rp 0) -> *webhook* idempoten -> transaksi atomik `Transaction` + `EbookAccess`; (6) Permintaan `signed URL` sementara (TTL 300 detik) untuk *in-app PDF reader* (`pdfjs-dist`/`pdfrx`).
- **Risiko & Dependensi Utama:** Penyelesaian final Keputusan #5–#11 di [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md) (saat ini `saw_criteria` untuk #9 serta manifest `vercel.json`/`render.yaml` untuk #10 sudah `[ADA]` di kode), perbaikan gap `BR-ACC-06` (`ebook-access.service.ts` L30), audit penetrasi & RLS detail Supabase, serta verifikasi runtime URL produksi.
- **Referensi Terkait:** [`architecture.md`](../01-design/architecture.md) | [`api-spec.yaml`](../02-api/api-spec.yaml) | [`erd.md`](../01-design/erd.md) | [`security-overview.md`](../07-security/security-overview.md) | [`adr/`](../adr/0001-single-seller-b2c.md).
