# Data Flow Documentation

**Status:** `[ADA]` (seluruh 6 aliran data bisnis inti telah terimplementasi pada `backend/`, `web/admin-web`, `web/pengunjung-web`, dan `mobile/ebook_store`) | `[RENCANA]` (snapshot historis SAW Keputusan #11, perbaikan celah `BR-ACC-06`, dan mode produksi Xendit Live). Data contoh yang dicantumkan tetap berlabel `"DATA SIMULASI"`. Tidak ada kredensial, token nyata, URL database, atau isi `.env` yang disertakan.

Dokumen ini mendokumentasikan aliran data untuk **6 proses utama**, lengkap dengan klasifikasi data sensitif, sumber, tujuan, validasi, dan kontrol akses.

> **Keterangan Singkatan:** **JWT** = *JSON Web Token*; **RBAC** = *Role-Based Access Control*; **SAW** = *Simple Additive Weighting*; **PDF** = *Portable Document Format*; **URL** = *Uniform Resource Locator*; **TTL** = *Time-to-Live*.

---

## 1. Diagram Aliran Data Lintas Sistem (`[ADA]`)

**Deskripsi:** Gambaran menyeluruh perpindahan data antar-aktor, aplikasi klien, Backend Express, layanan Supabase, dan Payment Gateway.

```mermaid
flowchart LR
    C["Pelanggan / Admin"] -->|"1. Kredensial Login"| SAUTH["Supabase Auth"]
    SAUTH -->|"2. JWT Sesi"| C
    C -->|"3. Request + Bearer JWT"| API["Backend Express (Zod + RBAC)"]
    API -->|"4. Query / Mutasi Tervalidasi"| DB[("PostgreSQL Supabase")]
    API -->|"5. Inisiasi Bayar"| PG["Payment Gateway"]
    PG -->|"6. Webhook + Signature"| API
    API -->|"7. Minta Signed URL (Service Role)"| ST["Supabase Storage Privat (PDF)"]
    ST -->|"8. Signed URL TTL Singkat"| API
    API -->|"9. Signed URL / Hasil SAW / Metadata"| C
```

---

## 2. Rincian Aliran Data per Proses (`[ADA]` Inti / `[RENCANA]` Celah & Opsional)

### 2.1 Autentikasi dan Token (`[ADA]`)
- **Alur:** Klien -> Supabase Auth (login/register, verifikasi email kembali ke `GET /` & `GET /auth/verified`) -> Klien menerima JWT -> Klien mengirim `Authorization: Bearer <JWT>` ke Backend Express (`POST /api/v1/auth/sync`, `GET /api/v1/users/me`, dan endpoint terproteksi lainnya) -> Backend memverifikasi JWT ke Supabase Auth (`authCache` 30 detik) dan menyinkronkan `users` di PostgreSQL.
- **Sumber Data:** Input email/password di klien; klaim `sub` & `email` dari Supabase Auth.
- **Tujuan Data:** Header `Authorization` ke backend; tabel `users` (`supabaseUserId`, `role`, `isActive`).
- **Data Sensitif:** Password (tidak pernah dikirim/disimpan di backend aplikasi), Access Token & Refresh Token (tersimpan di *secure storage* pada mobile dan `localStorage` Supabase client pada web), `SUPABASE_SERVICE_ROLE_KEY` (hanya di backend `.env`).
- **Validasi & Kontrol Akses:** Middleware `authenticate` & `authorize` memverifikasi JWT (`401` jika tidak valid) dan memeriksa *kill-switch* `isActive` + `role` (`403` jika tidak berwenang).

### 2.2 Data Katalog, Penulis, dan Ulasan E-Book (`[ADA]`)
- **Alur:**
  - *Tulis (Admin):* Admin Web -> CRUD `/api/v1/admin/categories`, `/api/v1/admin/authors`, `/api/v1/admin/ebooks` -> Backend validasi Zod -> Unggah sampul (`POST /api/v1/admin/ebooks/upload-cover` ke bucket publik `ebook-covers`) & unggah PDF ke bucket privat `ebooks-private` melalui *signed upload URL* (`POST /api/v1/admin/ebooks/upload-pdf-url` untuk menghindari batas payload 4,5 MB Vercel) atau `POST /api/v1/admin/ebooks/upload-pdf` -> Simpan metadata & `storagePath` ke PostgreSQL.
  - *Baca (Publik/Pelanggan):* Klien -> `GET /api/v1/ebooks`, `GET /api/v1/categories`, `GET /api/v1/ebooks/:id/reviews` -> Backend kueri PostgreSQL (`isActive = true`, `catalogCache`) -> Kembalikan metadata publik & ulasan. Pelanggan terautentikasi juga dapat mengirim/menghapus ulasan melalui `POST/DELETE /api/v1/ebooks/:id/reviews` (`ebook_reviews`, `isVerifiedPurchase`).
- **Data Sensitif / Internal:** `storagePath` (path objek PDF di bucket privat) **wajib disaring** agar tidak pernah bocor pada respons katalog publik.
- **Validasi & Kontrol Akses:** Operasi tulis katalog wajib `ADMIN`; operasi baca publik divalidasi parameter paginasi/search via Zod.
- **Contoh Payload Katalog (`"DATA SIMULASI"`):**
  `{ "id": "00000000-0000-0000-0000-000000000001", "title": "DATA SIMULASI - Pengantar Sains Data", "price": "75000.00", "ratingAvg": "4.50", "salesCount": 12 }`

### 2.3 Pembuatan dan Pembatalan Pesanan (*Order*) (`[ADA]`)
- **Alur:** Klien -> `POST /api/v1/orders` (`{ ebookIds }`) -> Backend validasi Zod -> Backend mengambil `Ebook.price` dari PostgreSQL -> Backend mengecek `EbookAccess` -> Jika `totalAmount == 0`, jalankan `createFreeOrderTransaction` (langsung `Order PAID`, `Payment VERIFIED`, `Transaction`, dan `EbookAccess`); jika berbayar, inisiasi Xendit Dynamic QRIS dan simpan `Order` (`PENDING`) + `OrderItem` (`unitPrice` snapshot) + `Payment` (`PENDING`). Pesanan tertunda dapat dibatalkan via `POST /api/v1/orders/:id/cancel`.
- **Sumber & Tujuan:** Daftar `ebookIds` dari klien; `unitPrice` dan `totalAmount` bersumber dari PostgreSQL dan disimpan ke `orders` & `order_items`.
- **Data Sensitif:** Identitas pemesan (`userId`), rincian harga dan `totalAmount`.
- **Validasi & Kontrol Akses:** Wajib role `CUSTOMER`; nominal harga dari klien **tidak pernah dipercaya**; duplikasi kepemilikan ditolak (`409 Conflict`).

### 2.4 Pembayaran dan Webhook Payment Gateway (`[ADA]` Test Mode; Live `[RENCANA]`)
- **Alur:**
  - *Inisiasi & Sinkronisasi:* Inisiasi Dynamic QRIS dilakukan langsung oleh `POST /api/v1/orders` ke Xendit (atau *Demo QRIS* Test Mode `/api/v1/payments/demo-qris/*`); klien dapat menyinkronkan status tertunda via `GET /api/v1/orders/:id` (`syncPendingOrderWithXendit`).
  - *Webhook:* Xendit Payment Gateway -> `POST /api/v1/payments/webhook` -> Backend verifikasi `x-callback-token`/HMAC-SHA512 (`timingSafeEqual`) -> Cek idempotensi -> Transaksi DB atomik (`Payment -> VERIFIED`, `Order -> PAID`, buat `Transaction`, aktifkan `EbookAccess`, increment `salesCount`) + catat `audit_logs`.
- **Data Sensitif:** *Webhook token/secret* gateway (hanya di backend), `externalRef`, `transactionCode`, nominal pembayaran.
- **Validasi & Kontrol Akses:** Hanya webhook dengan token/*signature* sah yang diproses; pengiriman ulang webhook tidak memicu mutasi ganda (*idempoten*).

### 2.5 Akses Konten PDF (*Signed URL* Privat) (`[ADA]`, celah `BR-ACC-06` `[RENCANA]`)
- **Alur:** Klien (*In-App PDF Reader* `pdfrx`/`pdfjs-dist`) -> `GET /api/v1/ebooks/:id/access-url` -> Backend verifikasi JWT -> Cek `EbookAccess` (`userId`, `ebookId`, `isRevoked = false`) -> Backend meminta *signed URL* sementara (TTL 300 detik) ke Supabase Storage bucket privat (`ebooks-private`) -> Kembalikan `{ signedUrl, expiresInSeconds }` -> Klien membaca PDF di dalam aplikasi.
- **Kebijakan Keamanan Mutlak (Keputusan #4 `[ADA]`):**
  - File PDF **tidak tersedia untuk unduhan publik bebas** dan bucket Storage `ebooks-private` wajib berstatus **privat**.
  - *Signed URL* hanya diterbitkan oleh backend menggunakan *service role* setelah verifikasi kepemilikan aktif, dengan masa berlaku (*TTL*) 300 detik.
  - *(Catatan Celah Aktual `BR-ACC-06` `[RENCANA]`: `backend/src/modules/ebook-access/ebook-access.service.ts:30` saat ini masih menolak `!ebook.isActive` dengan `404`.)*

### 2.6 Konfigurasi dan Hasil Rekomendasi SAW (`[ADA]`, snapshot #11 `[RENCANA]`)
- **Alur:**
  - *Konfigurasi (Admin):* Admin Web -> `PUT /api/v1/admin/saw/weights` -> Validasi Zod (`bobot > 0`, `Σ bobot = 1.0`) -> Simpan ke `saw_criteria`, bersihkan `sawCache`, dan catat `audit_logs`.
  - *Rekomendasi (Publik/Pelanggan):* Klien -> `GET /api/v1/recommendations/saw` -> Backend baca bobot aktif dari `saw_criteria` (`sawCache`) & matriks `Ebook` aktif -> Hitung normalisasi Benefit/Cost & skor $V_i$ -> (Opsional Keputusan #11 `[RENCANA]`: simpan snapshot) -> Kembalikan `{ ebookId, title, sawScore, rank, breakdown }`.
- **Validasi & Kontrol Akses:** Bobot dari klien publik ditolak/diabaikan ([ADR-0002](../adr/0002-backend-only-saw.md)); hanya `ADMIN` yang dapat mengubah konfigurasi bobot.

---

## 3. Matriks Ringkasan Klasifikasi Data Sensitif

| Aset Data | Klasifikasi | Lokasi Penyimpanan | Boleh Dikirim ke Klien? |
|---|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, Secret Gateway | **Rahasia Kritikal** | Backend `.env` (diabaikan Git) | **Tidak Pernah** |
| File PDF E-Book Asli | **Konten Terproteksi** | Supabase Storage Bucket Privat | **Tidak** (hanya via *Signed URL* TTL singkat untuk pemilik `EbookAccess`) |
| `Ebook.storagePath` | **Internal Backend** | PostgreSQL (`ebooks`) | **Tidak** |
| JWT Access Token Pengguna | **Rahasia Sesi** | Memori / *Secure Storage* (Mobile) / `localStorage` Supabase Client (Web) | Hanya milik pengguna bersangkutan |
| `Order`, `Payment`, `Transaction` | **Pribadi / Finansial** | PostgreSQL | Hanya milik `userId` terkait atau `ADMIN` |
