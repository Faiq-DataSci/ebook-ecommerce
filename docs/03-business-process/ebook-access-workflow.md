# Alur Akses PDF E-Book (`E-Book Access Workflow`)

**Status:** `[ADA]` (keputusan #4 `bucket privat` + *in-app PDF reader*, helper `createPrivatePdfSignedUrl`, model `EbookAccess`, endpoint `GET /api/v1/ebooks/{id}/access-url` + validasi `EbookAccess`/`isRevoked` & bypass `ADMIN`, bucket privat `ebooks-private` live terverifikasi, serta *in-app PDF reader* `pdfjs-dist` di `web/pengunjung-web` & `pdfrx` di `mobile/ebook_store`) | `[RENCANA]` (perbaikan celah baca arsip `BR-ACC-06` pada `ebook-access.service.ts:30` & uji E2E live perangkat Android)

---

## 1. Diagram Aktivitas Akses PDF (`[ADA]`)

```mermaid
flowchart TD
    Start(["Pelanggan memilih e-book"]) --> Request["Klien meminta access URL ke backend"]
    Request --> VerifyToken{"JWT valid & akun aktif?"}
    VerifyToken -->|"Tidak"| Unauthorized["Respons 401 / 403"]
    VerifyToken -->|"Ya"| VerifyAccess{"EbookAccess tersedia?"}
    VerifyAccess -->|"Tidak"| Denied["Respons 403 (FORBIDDEN)"]
    VerifyAccess -->|"Ya"| Revoked{"Akses dicabut (isRevoked)?"}
    Revoked -->|"Ya"| Denied
    Revoked -->|"Tidak"| SignedUrl["Backend membuat signed URL sementara (TTL singkat)"]
    SignedUrl --> Reader["Klien membuka PDF di in-app reader"]
    Reader --> End(["Selesai"])
    Unauthorized --> End
    Denied --> End
```

---

## 2. Langkah Proses & Penanganan Kasus Khusus (`[ADA]`)

1. **Pelanggan Login & Memilih E-Book:** Pelanggan terautentikasi membuka pustaka pribadi dan memilih `e-book` yang sudah lunas.
2. **Permintaan ke Backend:** Klien mengirim `GET /api/v1/ebooks/{id}/access-url` dengan `Authorization: Bearer <JWT>`.
3. **Verifikasi JWT & Status Akun:** Backend memvalidasi `JWT` via Supabase Auth (`401` jika tidak valid) dan memeriksa `User.isActive` (`403` jika akun dinonaktifkan).
4. **Verifikasi `EbookAccess` & `isRevoked`:** Backend memeriksa record `ebook_accesses` untuk pasangan `(userId, ebookId)` (kecuali bypass inspeksi `ADMIN`). Jika belum pernah membeli (`EbookAccess` tidak ada) atau `isRevoked == true`, backend mengembalikan `403 FORBIDDEN` *(alias rancangan awal: `EBOOK_ACCESS_DENIED`)*. *(Catatan celah `BR-ACC-06` `[RENCANA]`: `ebook-access.service.ts:30` saat ini masih mengembalikan `404 NOT_FOUND` bila `!ebook.isActive`.)*
5. **Penerbitan `Signed URL` Sementara:** Backend mengambil `Ebook.storagePath` internal lalu memanggil Supabase Storage API (*service role*) untuk membuat `signed URL` berumur pendek (default `300` detik pada `supabase-storage.ts`; gagal storage -> `500 STORAGE_ERROR`).
6. **Pembacaan di *In-App Reader*:** Klien memuat stream PDF dari `signed URL` di dalam *in-app PDF reader* tanpa menyediakan tombol unduh bebas atau URL permanen.
7. **Penanganan `Signed URL` Kedaluwarsa:** Apabila `signed URL` melewati TTL saat sesi baca berlangsung, klien meminta `signed URL` baru ke backend (selama `EbookAccess` masih aktif).

---

## 3. Keamanan, Risiko, & Referensi Kebijakan

- **Larangan URL Publik Permanen:** File PDF berada di **Supabase Storage `bucket privat`**; `storagePath` tidak pernah dikembalikan pada respons API.
- **Risiko Utama:** Kebocoran tautan jika TTL terlalu panjang atau bucket disetel publik -> dimitigasi dengan TTL singkat dan audit konfigurasi bucket.
- **Referensi Kebijakan:** [`security-architecture.md`](../02-architecture/security-architecture.md) | [`security-guidelines.md`](../07-security/security-guidelines.md) | [`ebook-access.md`](../06-modules/ebook-access.md).
