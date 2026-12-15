# Prinsip Arsitektur (`Architecture Principles`)

**Status:** `[ADA]` (seluruh 12 prinsip telah terkunci pada `AGENTS.md` + 7 ADR dan diterapkan pada modul bisnis `backend/`, `web/`, serta `mobile/`; sisa `[RENCANA]` hanya audit penetrasi live & verifikasi produksi)

Dokumen ini menetapkan **12 prinsip arsitektur wajib** yang memandu seluruh keputusan desain dan implementasi proyek.

---

## Daftar Prinsip Arsitektur

| Prinsip | Penjelasan | Penerapan | Risiko Bila Dilanggar | Status |
|---|---|---|---|---|
| **1. Backend sebagai Sumber Otoritas Bisnis** | Seluruh otorisasi, kalkulasi harga, status pesanan, dan aturan bisnis ditegakkan di `backend/`. | Middleware `authenticate` + `authorize`, perhitungan `totalAmount` dari DB di `order.service.ts`. | Manipulasi harga, bypass akses admin, atau inkonsistensi antar klien. | `[ADA]` |
| **2. *Security by Default*** | Endpoint non-publik tertutup secara default kecuali diizinkan eksplisit dengan token & role sah. | `helmet`, `CORS`, Zod `validate.middleware.ts`, `apiRateLimiter` & `sensitiveEndpointLimiter`, `sanitizeRequestBody`, `noStoreCacheHeaders`, penyaringan `storagePath`. | Kebocoran data pelanggan, IDOR, atau eksekusi aksi ilegal. | `[ADA]` |
| **3. SAW Hanya di Backend** | Perhitungan normalisasi dan skor preferensi `SPK SAW` dilarang dilakukan di klien ([ADR-0002](../adr/0002-backend-only-saw.md)). | Fungsi murni `saw.service.ts` + persistensi `saw_criteria` + validasi ketat bobot aktif `w_j > 0` & `Σ = 1.0`. | Manipulasi bobot oleh klien dan perbedaan skor antar platform. | `[ADA]` |
| **4. Storage PDF Privat** | File PDF `e-book` disimpan pada `ebooks-private`, hanya diakses via `signed URL` sementara setelah cek `EbookAccess` (atau `ADMIN`). | `GET /api/v1/ebooks/:id/access-url` + `createPrivatePdfSignedUrl` (TTL default **300 detik**) & bucket sampul publik `ebook-covers`. | Pembajakan dan unduhan bebas konten PDF berbayar. | `[ADA]` |
| **5. *Data Integrity Over Convenience*** | Integritas historis data lebih diutamakan daripada penghapusan cepat atau jalan pintas skema. | `unitPrice` snapshot di `OrderItem`, `onDelete: Restrict`, 4 migrasi SQL + 8 SQL `CHECK`, `DELETE /admin/ebooks/:id` tolak `409` bila pernah dibeli, & arsip `PATCH .../status`. | Riwayat pembelian rusak atau nilai transaksi historis berubah. | `[ADA]` *(catatan gap `BR-ACC-06` baca arsip `[RENCANA]`)* |
| **6. Kontrak API Terdokumentasi** | Setiap endpoint dirancang dan disinkronkan di OpenAPI 3.1 dan dokumen kontrak. | [`api-spec.yaml`](../02-api/api-spec.yaml) dan [`webhook-contract.md`](../02-api/webhook-contract.md). | Ketidakselarasan kontrak antara `backend`, `web`, dan `mobile`. | `[ADA]` |
| **7. Status Dokumentasi Berdasarkan Bukti** | Label `[ADA]` hanya diberikan bila kode dan verifikasinya benar-benar ada di repository. | Pemisahan tegas `[ADA]` vs `[RENCANA]` di seluruh `docs/`. | Klaim palsu yang menyesatkan tim maupun penilai akademik. | `[ADA]` |
| **8. *Separation of Concerns*** | Pemisahan tanggung jawab antar lapisan (Router, Middleware, Controller, Service, Repository) dan antar aplikasi klien. | 10 modul berlapis di `backend/src/modules/` serta pemisahan `admin-web`, `pengunjung-web`, `ebook_store`. | Kode monolitik sulit diuji dan rawan efek samping lintas modul. | `[ADA]` |
| **9. *Error Handling* Konsisten** | Seluruh kesalahan dipetakan ke format JSON seragam tanpa membocorkan detail internal/stack trace. | `AppError` + `errorHandler` (`error.middleware.ts`) + [`error-catalog.md`](../02-api/error-catalog.md). | Kebocoran informasi database dan penanganan error tidak konsisten di klien. | `[ADA]` |
| **10. *Testability* & *Traceability*** | Setiap kebutuhan harus dapat ditelusuri ke desain, kode, dan pengujian otomatis. | Matriks keterlacakan + 21 file / 191 kasus Vitest backend (185 lulus 5 Des + 6 tes baru 6–7 Des), 19 tes `admin-web` (+2 subtes `upload-pdf-url`), E2E `pengunjung-web`, bukti SAW Excel/Python 11/11 PASS, & 26 file tes Flutter (24 file/136 lulus 5–6 Des). | Fitur tidak teruji atau kebutuhan bisnis hilang saat implementasi. | `[ADA]` *(re-run pasca-commit 6–13 Des `[RENCANA]`)* |
| **11. Idempotensi untuk Proses Pembayaran** | Pemrosesan *webhook* berulang tidak boleh menggandakan transaksi maupun hak akses. | Cek status final `Payment` (`idempotentReplay: true`), kunci unik `orderId`/`paymentId`, & `prisma.$transaction` di `payment.service.ts`. | Pencatatan ganda di laporan penjualan atau akses korup. | `[ADA]` |
| **12. Dokumentasi sebagai Bagian *Definition of Done*** | Perubahan fitur wajib disertai pembaruan status dokumen dan laporan hasil verifikasi nyata. | Format laporan 5 butir pada `AGENTS.md`. | Dokumentasi tertinggal jauh dari kondisi kode aktual. | `[ADA]` |
