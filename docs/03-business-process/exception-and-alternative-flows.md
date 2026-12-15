# Alur Pengecualian dan Alternatif (`Exception and Alternative Flows`)

**Status:** `[ADA]` (seluruh penanganan pengecualian autentikasi, otorisasi, katalog, checkout, pembayaran/webhook idempoten, akses PDF privat, & SAW terimplementasi di `backend/src/` dan teruji di Vitest; catatan nama kode aktual lihat [`error-catalog.md`](../02-api/error-catalog.md))

Seluruh pesan untuk klien bersifat generik dan aman (tidak membocorkan query SQL, keberadaan email, *stack trace*, *secret*, maupun `storagePath`).

---

## Tabel Pengecualian & Kegagalan Lintas Proses

| ID | Proses | Kondisi | Dampak | Respons Sistem | Pesan untuk Klien | Status |
|---|---|---|---|---|---|---|
| **EX-01** | Auth / Semua Terproteksi | Token tidak ada atau tidak valid | Akses ditolak | `401` (`UNAUTHENTICATED` / `UNAUTHORIZED`) | `"Autentikasi diperlukan atau sesi telah kedaluwarsa."` | `[ADA]` (`UNAUTHENTICATED`) |
| **EX-02** | Admin / Kepemilikan | Role tidak memiliki akses (`CUSTOMER` ke `/admin/*` atau bukan pemilik resource) | Operasi diblokir | `403 FORBIDDEN` | `"Anda tidak memiliki hak akses untuk operasi ini."` | `[ADA]` (`auth.middleware.ts`) |
| **EX-03** | Auth / Semua | Akun nonaktif (`User.isActive == false`) | Pengguna tidak dapat bertransaksi | `403 FORBIDDEN` | `"Akun Anda sedang dinonaktifkan."` | `[ADA]` |
| **EX-04** | Katalog / Order | E-book tidak aktif atau tidak ditemukan | Produk tidak dapat dilihat/dipesan | `404 NOT_FOUND` | `"E-book tidak ditemukan atau sudah tidak tersedia."` | `[ADA]` |
| **EX-05** | Katalog / Admin | Kategori tidak ditemukan | Filter atau CRUD gagal | `404 NOT_FOUND` | `"Kategori tidak ditemukan."` | `[ADA]` |
| **EX-06** | Checkout | Keranjang atau daftar `ebookIds` kosong | Pesanan tidak dibuat | `400 VALIDATION_ERROR` | `"Daftar e-book pesanan tidak boleh kosong."` | `[ADA]` |
| **EX-07** | Checkout | E-book sudah dimiliki pelanggan (`EbookAccess` aktif) | Mencegah pembelian ganda | `409 CONFLICT` | `"Anda sudah memiliki akses untuk salah satu e-book yang dipilih."` | `[ADA]` |
| **EX-08** | Checkout | Total harga dari klien tidak cocok / dimanipulasi | Nilai klien diabaikan/ditolak | Backend menghitung ulang dari `Ebook.price` di DB | *(Harga resmi DB digunakan; atau `400` bila invalid)* | `[ADA]` |
| **EX-09** | Pembayaran | Pembayaran berstatus non-pending / duplikat | Akses PDF tetap terkunci | `200` status `PENDING` / `409 PAYMENT_NOT_PENDING` *(rancangan: `PAYMENT_PENDING`)* | `"Pembayaran masih menunggu konfirmasi / tidak berstatus PENDING."` | `[ADA]` |
| **EX-10** | Pembayaran | Pembayaran gagal (`FAILED`) | Order gagal, tanpa `EbookAccess` | Update `Payment` & `Order -> FAILED` | `"Pembayaran gagal diproses. Silakan coba lagi."` | `[ADA]` |
| **EX-11** | Pembayaran | Pembayaran kedaluwarsa (`EXPIRED`) | Order tidak dapat dibayar | Update `Order -> EXPIRED` / `409 PAYMENT_EXPIRED` *(rancangan: `ORDER_EXPIRED`)* | `"Batas waktu pembayaran pesanan telah berakhir."` | `[ADA]` |
| **EX-12** | Webhook | Signature webhook tidak valid | Webhook ditolak, log keamanan dicatat | `401 WEBHOOK_SIGNATURE_INVALID` | `"Signature webhook tidak valid."` | `[ADA]` |
| **EX-13** | Webhook | Webhook duplikat untuk status final | Tidak ada mutasi ganda (idempoten) | `200 OK` (`data.idempotentReplay: true`; rancangan: `DUPLICATE_WEBHOOK`) | `"Notifikasi pembayaran sudah diproses sebelumnya."` | `[ADA]` |
| **EX-14** | Webhook | Data webhook / nominal tidak cocok | Tidak ada pembaruan status | `400 PAYMENT_AMOUNT_MISMATCH` / `404 PAYMENT_NOT_FOUND` *(rancangan: `PAYMENT_VERIFICATION_FAILED`)* | `"Nominal atau data pembayaran tidak sesuai."` | `[ADA]` |
| **EX-15** | Akses PDF | Akses e-book belum tersedia (belum membeli) | PDF tidak dapat dibuka | `403 FORBIDDEN` *(rancangan: `EBOOK_ACCESS_DENIED`)* | `"Anda tidak memiliki akses aktif untuk e-book ini."` | `[ADA]` |
| **EX-16** | Akses PDF | Akses e-book dicabut (`isRevoked == true`) | PDF diblokir meski pernah beli | `403 FORBIDDEN` *(rancangan: `EBOOK_ACCESS_DENIED`)* | `"Akses e-book Anda sedang dicabut."` | `[ADA]` |
| **EX-17** | Akses PDF | `Signed URL` kedaluwarsa saat membaca | Stream storage ditolak | Klien meminta ulang `GET /ebooks/{id}/access-url` | `"Sesi baca sementara berakhir, memuat ulang akses..."` | `[ADA]` |
| **EX-18** | Storage / Akses & Upload PDF | Bucket/file PDF gagal diakses atau signed upload URL gagal dibuat | Gagal menerbitkan URL baca/upload | `500 STORAGE_ERROR` / `STORAGE_UPLOAD_FAILED` / `STORAGE_UPLOAD_URL_FAILED` *(rancangan: `SIGNED_URL_GENERATION_FAILED`)* | `"Gagal menyiapkan akses atau unggah file e-book."` | `[ADA]` |
| **EX-19** | Admin / SAW | Bobot SAW tidak valid (`!= 1.0` atau `<= 0`) atau nilai kandidat negatif | Perubahan bobot / kalkulasi ditolak | `400 SAW_CONFIGURATION_INVALID` / `400 SAW_DATA_INVALID` | `"Konfigurasi bobot atau data kriteria SAW tidak valid."` | `[ADA]` |
| **EX-20** | SAW | Katalog kandidat SAW kosong | Tidak ada alternatif dihitung | `200 OK` dengan array `[]` | `"Belum ada e-book tersedia untuk direkomendasikan."` | `[ADA]` |
| **EX-21** | Semua | Kegagalan database atau layanan eksternal | Transaksi di-*rollback*, tidak ada *partial commit* | `500 INTERNAL_SERVER_ERROR` / `502` + log internal | `"Terjadi kesalahan internal pada server."` | `[ADA]` |
