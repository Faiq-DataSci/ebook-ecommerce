# Arsitektur Data (`Data Architecture`)

**Status:** `[ADA]` (definisi **12 model & 4 enum** pada [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma), **4 migrasi SQL** ter-commit di `backend/prisma/migrations/`, seeder `"DATA SIMULASI"`, & 2 bucket Supabase Storage `ebooks-private` dan `ebook-covers`) | `[RENCANA]` (model snapshot historis SAW #11, pembatasan ulasan pembeli sah #6, & verifikasi ulang `migrate` 2 migrasi terbaru ke DB live)

---

## 1. Sumber Data & Pemisahan Penyimpanan

- **Basis Data Transaksional (`[ADA]`):** **PostgreSQL Supabase** (diakses via **Prisma 7** + `@prisma/adapter-pg` dengan pool adaptif `max: process.env.VERCEL ? 3 : 10`) menyimpan 12 tabel relasional dan 4 enum (`UserRole`, `OrderStatus`, `PaymentStatus`, `SawCriterionType`).
- **Penyimpanan File Objek (`[ADA]` — 2 Bucket Supabase Storage):**
  1. **Bucket Privat (`ebooks-private`):** menyimpan berkas PDF `e-book` (maks 25 MB, validasi magic bytes `%PDF-`), diakses hanya melalui *signed URL* sementara (**TTL default 300 detik**); PostgreSQL hanya menyimpan `storagePath`.
  2. **Bucket Publik (`ebook-covers`):** menyimpan gambar sampul `e-book` (maks 5 MB, JPEG/PNG/WebP dengan validasi magic bytes), dikembalikan sebagai public HTTPS `coverUrl`.

---

## 2. Domain Data & Kepemilikan

| Domain Data | Entitas Utama | Pemilik Data | Operasi Utama | Retensi atau Aturan | Status |
|---|---|---|---|---|---|
| **Pengguna** | `User` (`users`) | Supabase Auth (identitas) & Backend (profil/role) | Sinkronisasi profil, cek role & kill-switch `isActive` | `supabaseUserId` & `email` unik; non-hard-delete | `[ADA]` |
| **Kategori** | `Category` (`categories`) | Admin | CRUD kategori, filter katalog | `slug` & `name` unik; `onDelete: Restrict` terhadap `Ebook` | `[ADA]` |
| **Penulis** | `Author` (`authors`) | Admin | CRUD master penulis (`name`, `email?`, `affiliation`, `bio?`), sinkronisasi ke `Ebook.author` | `name` & `email` unik; `onDelete: Restrict` terhadap `Ebook.authorId` | `[ADA]` |
| **Katalog E-Book** | `Ebook` (`ebooks`) | Admin | CRUD metadata, arsip (`PATCH .../status`), baca publik | `storagePath` disembunyikan dari API publik; `price` `Decimal(12,2)`; `DELETE` tolak `409` bila ada order/access | `[ADA]` |
| **Pesanan & Item** | `Order`, `OrderItem` | Pelanggan (pembuat) & Backend (kalkulasi) | Buat order (+ QRIS / gratis Rp 0), *snapshot* `unitPrice`, batal `CANCELLED` | `totalAmount` & `unitPrice` diambil dari DB; `@@unique([orderId, ebookId])` | `[ADA]` |
| **Pembayaran** | `Payment` (`payments`) | Backend & Payment Gateway (Xendit) | Inisiasi QRIS (`qrPayload`), update status via *webhook* | `externalRef` `@unique`, `provider` `@default("xendit")` *(catatan drift SQL init `'midtrans'`)* | `[ADA]` |
| **Transaksi Resmi** | `Transaction` (`transactions`) | Backend | Pencatatan buku besar saat `Payment` `VERIFIED` | `orderId` & `paymentId` unik (1-to-1) cegah duplikasi; SQL `CHECK (amount > 0)` | `[ADA]` |
| **Hak Akses E-Book** | `EbookAccess` (`ebook_accesses`) | Backend & Admin (kontrol `isRevoked`) | Aktivasi atomik saat `PAID`, cek baca, cabut/pulihkan akses | `@@unique([userId, ebookId])`; *catatan gap `BR-ACC-06`: `ebook-access.service.ts` L30 menolak baca saat `isActive = false`* | `[ADA]` |
| **Log Audit Keamanan** | `AuditLog` (`audit_logs`) | Backend (`audit-logger.ts`) | Pencatatan event keamanan, mutasi akses/bobot, & penolakan otorisasi | `actorId` opsional (`onDelete: SetNull`); indeks `(entityType, entityId)` & `createdAt` | `[ADA]` |
| **File PDF & Sampul** | `ebooks-private` (privat) & `ebook-covers` (publik) | Admin (unggah) & Backend (issuer/cleanup) | Unggah sampul, unggah PDF via `upload-pdf-url` (signed upload langsung ke Storage) atau `upload-pdf`, terbit `signed URL` TTL **300 detik**, `deleteEbookStorageAssets` | PDF tidak pernah dibuka publik; validasi magic bytes PDF & gambar | `[ADA]` |
| **Konfigurasi Kriteria SAW** | `SawCriterion` (`saw_criteria`) | Admin / Backend SAW | Simpan kriteria & bobot (`w_j > 0` aktif, `Σ = 1.0`), 5 field valid | Default 3 kriteria simulasi (C1–C3); bukti DB live 11 Des memakai 4 aktif `C1..C4` + 1 nonaktif `C5` (`dataset_saw.xlsx`, `index.ipynb`); penguncian final #5/#9 masih `[RENCANA]` | `[ADA]` |
| **Snapshot Historis SAW** | `SawCalculationSnapshot` | Backend SAW | Simpan snapshot peringkat historis per eksekusi | Menunggu Keputusan #11 | `[RENCANA]` |
| **Ulasan & Rating** | `EbookReview` (`ebook_reviews`) | Pelanggan/Admin yang login (`isVerifiedPurchase` dari `EbookAccess`) | Beri rating `1–5` (`CHECK 1..5`), `UNIQUE(userId, ebookId)`, & hitung ulang `ratingAvg` | Pembatasan hanya pembeli sah & moderasi masih Keputusan #6 | `[ADA]` sebagian |

---

## 3. Aturan Integritas, Privasi, & Risiko Data

1. **Integritas Relasi:** `onDelete: Restrict` menjaga riwayat pembelian dan `EbookAccess` tetap utuh ketika katalog diarsipkan (`isActive = false`).
2. **Keamanan Data Pribadi Pelanggan:** Endpoint pelanggan wajib memfilter berdasarkan `req.user.id` dari `JWT` terverifikasi (anti-IDOR) dan tidak mengembalikan data pribadi pengguna lain.
3. **Presisi Moneter & Larangan Harga Klien:** Seluruh nominal uang menggunakan `Decimal(12,2)`; `backend/` dilarang memercayai harga atau total pesanan dari request klien.
4. **Risiko Data Duplikat Akibat Webhook:** Ditangani melalui pengecekan status final (`idempotensi`) dan batasan unik `orderId`/`paymentId` pada `Transaction` serta `(userId, ebookId)` pada `EbookAccess`.

> **Catatan Sinkronisasi (`[ADA]`):** Seluruh dokumen pada `docs/04-database/` dan `docs/01-design/` (serta 5 file `.drawio`) telah diselaraskan penuh dengan **12 model & 4 migrasi SQL** pada `schema.prisma`.
