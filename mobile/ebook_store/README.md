# BUKUKITA (`ebook_store`)

Aplikasi mobile Flutter (Android) untuk **Sistem Informasi E-Commerce E-Book & Sistem Pendukung Keputusan (SPK)** berbasis metode **Simple Additive Weighting (SAW)**.

> **Catatan Arsitektur Penting:** Perhitungan skor SAW, validasi otorisasi, verifikasi pembayaran, serta penerbitan *signed URL* untuk file PDF (Supabase Storage bucket privat) dilakukan sepenuhnya di **backend**. Aplikasi mobile hanya mengirim permintaan ke API dan menampilkan hasilnya.

---

## Status Implementasi

### `[ADA]` Sudah Tersedia Saat Ini
- **Arsitektur Modular 3 Lapis (`lib/features/`):** Memisahkan `data/`, `domain/`, dan `presentation/` sesuai panduan [`mobile/AGENTS.md`](../AGENTS.md).
- **9 Modul Fitur Utama:**
  - `splash` — Layar pembuka & pemulihan sesi auto-login.
  - `auth` — Login, Registrasi, validasi form, error banner, dan penyimpanan token aman via `flutter_secure_storage`.
  - `home` — Beranda Light Mode (*Newsprint Palette* `#FFFDF5`), banner kurasi, kategori pilihan, rekomendasi unggulan, rilisan terbaru, dan bottom navigation.
  - `catalog` — Daftar katalog, pencarian, filter kategori & rentang harga (`PriceFilterSheet`), pengurutan, wishlist, dan halaman detail e-book.
  - `recommendations` — Halaman *Best Recommendations* berbasis kurasi/SAW dari backend.
  - `cart` — Keranjang belanja persisten, seleksi massal, ringkasan transaksi, dan empty state.
  - `checkout` — Alur checkout 3 langkah, pemilihan metode pembayaran **Xendit Dynamic QRIS / Virtual Account**, tampilan QRIS dinamis, auto-polling status pembayaran, dan pembatalan pesanan.
  - `library` — Perpustakaan digital (*Pustaka Saya*), pelacakan progres baca (*resume progress*), serta **In-App PDF Reader** berbasis `pdfrx` menggunakan *signed URL* sementara.
  - `profile_transactions` — Profil pengguna, edit profil (`PUT /api/v1/users/me`), riwayat pesanan, detail transaksi, dan logout.
- **State Management & Networking:** `flutter_riverpod` + `dio` (`lib/core/config/api_config.dart`, `lib/core/network/dio_client.dart`).
- **Remote Datasource & Fallback Simulasi:** Datasource remote API sudah tersedia via konfigurasi flag; data simulasi default tetap berlabel `"DATA SIMULASI"` sesuai `AGENTS.md`.
- **Suite Pengujian (`test/`):** **20 file pengujian** unit, widget, dan flow (`splash`, `auth`, `catalog`, `home`, `cart`, `checkout`, `library`, `in_app_pdf_reader`, `reader_resume_progress`, `profile_transactions`, `wishlist_and_search_pdf`, `e2e_remote_flow`).

### `[RENCANA]` Tahap Pengembangan Berikutnya
- Aktivasi mode *remote API* sebagai konfigurasi default produksi menggantikan fallback mock.
- Pengujian *end-to-end* live penuh pada perangkat/emulator Android terhadap backend produksi dan Xendit live/sandbox.
- Build rilis APK produksi yang ditandatangani (*signed release APK*).

---

## Stack & Dependensi Utama

Berdasarkan `pubspec.yaml`:
- **Dart SDK:** `^3.12.0`
- **State Management:** `flutter_riverpod: ^2.6.1`
- **HTTP Client:** `dio: ^5.8.0+1`
- **Secure Storage:** `flutter_secure_storage: ^9.2.4`
- **PDF Reader:** `pdfrx: ^2.4.8`
- **UI Preview:** `device_preview: ^1.3.1`
- **Tipografi Lokal (`assets/fonts/`):** `Syne`, `Space Grotesk`, `Inter`, dan `Space Mono`

---

## Struktur Direktori `lib/`

```text
lib/
├── main.dart                         # Entry point & konfigurasi ProviderScope / DevicePreview
├── app/                              # Root MaterialApp & konfigurasi aplikasi
├── core/                             # ApiConfig, DioClient, constants, utils, shared widgets
├── features/
│   ├── splash/                       # Splash screen & auto-login
│   ├── auth/                         # Login, Register, Token Storage
│   ├── home/                         # Beranda & seksi rekomendasi unggulan
│   ├── catalog/                      # Katalog, Filter, Wishlist, & Detail E-Book
│   ├── recommendations/              # Rekomendasi E-Book Terbaik (kurasi/SAW backend)
│   ├── cart/                         # Keranjang belanja & persistensi
│   ├── checkout/                     # Checkout & pembayaran Xendit QRIS / VA + auto-polling
│   ├── library/                      # Pustaka Saya & In-App PDF Reader (pdfrx)
│   └── profile_transactions/         # Profil, Edit Profil, Riwayat & Detail Pesanan
└── theme/
    ├── app_colors.dart               # Token warna Neubrutalism
    └── app_theme.dart                # Tema Material & helper brutalBox
```

---

## Konfigurasi Lingkungan API

`ApiConfig.baseUrl` di `lib/core/config/api_config.dart` otomatis menyesuaikan target platform (port default `3000`, prefix `/api/v1`):

| Lingkungan | Nilai `baseUrl` | Keterangan |
| :--- | :--- | :--- |
| **Web (Chrome)** | `http://localhost:3000/api/v1` | Otomatis saat `kIsWeb == true` |
| **Emulator Android** | `http://10.0.2.2:3000/api/v1` | Default pada target Android |
| **Perangkat Fisik** | `http://<API_HOST>:3000/api/v1` | Aktifkan dengan `--dart-define` atau `.env.dart.json` |

Contoh menjalankan pada perangkat fisik Android:

```powershell
flutter run --dart-define=USE_PHYSICAL_DEVICE=true --dart-define=API_HOST=192.168.1.100
```

Atau menggunakan template `.env.example.json` (salin ke `.env.dart.json`, jangan commit):

```powershell
flutter run --dart-define-from-file=.env.dart.json
```

> **Keamanan:** Jangan pernah menyimpan *secret*, API key privat, atau Supabase *service role key* di dalam kode Flutter.

---

## Menjalankan & Menguji Proyek

Pastikan Flutter SDK sudah terpasang, lalu jalankan perintah berikut dari direktori `mobile/ebook_store`:

```powershell
# 1. Unduh dependensi
flutter pub get

# 2. Jalankan aplikasi (emulator Android, perangkat fisik, atau Chrome)
flutter run

# 3. Analisis statis (lint)
flutter analyze

# 4. Jalankan seluruh 20 file unit, widget, & flow test
flutter test
```
