# Panduan Build & Distribusi Mobile (`Flutter Android — ebook_store`)

**Status:** `[ADA]` (aplikasi `BUKU KITA` 10 modul fitur lengkap, `api_config.dart` `--dart-define`, `dio_client.dart`, `flutter_secure_storage`, `pdfrx ^2.4.8`, & 26 file `*_test.dart`) | `[RENCANA]` (re-run 26 file tes, uji E2E live pada perangkat Android fisik, finalisasi Keputusan #8 `applicationId`, serta signing release `key.properties`/keystore & distribusi APK/AAB produksi)  
**Target Kode:** `mobile/ebook_store/`  
**Referensi Utama:** [`mobile/AGENTS.md`](../../mobile/AGENTS.md), [`mobile/ebook_store/pubspec.yaml`](../../mobile/ebook_store/pubspec.yaml).

---

## 1. Status Konfigurasi Proyek Saat Ini (`[ADA]` vs `[RENCANA]`)

- **Yang Sudah `[ADA]`:**
  - Proyek Flutter `ebook_store` pada `mobile/ebook_store/` (`version: 1.0.0+1`, Dart SDK `^3.12.0`).
  - Dependensi inti di `pubspec.yaml`: `flutter_riverpod ^2.6.1`, `dio ^5.8.0+1`, `flutter_secure_storage ^9.2.4`, `pdfrx ^2.4.8` (in-app PDF reader), dan `device_preview ^1.3.1`.
  - **10 modul fitur lengkap** (`splash`, `auth` + `RegisterVerificationDialog` + guest guard, `home`, `catalog`, `recommendations`, `reviews`, `cart`, `checkout` + `QrMatrixEncoder` + `DemoQrisPaySheet`, `library` + `pdfrx` & progres baca lokal + wishlist, `profile_transactions`), `lib/core/config/api_config.dart` (mendukung `--dart-define=API_BASE_URL=...`, default remote), dan `lib/core/network/dio_client.dart` (*session recovery*).
  - **26 file `*_test.dart`** + `test/helpers/test_fakes.dart` (verifikasi 5–6 Des: 24 file / 136/136 tes lulus & `flutter analyze` 0 isu sebelum +2 file `a71bdbc`).
- **Yang Masih `[RENCANA]`:**
  - Re-eksekusi penuh 26 file `*_test.dart` & uji E2E live pada perangkat Android nyata.
  - Keputusan #8 pada [`keputusan-terbuka.md`](../00-project/keputusan-terbuka.md): Pengesahan akhir merek/logo (`assets/logo/*` & nama `BUKU KITA` sudah ada) dan perubahan `applicationId` non-`com.example`.
  - Konfigurasi signing release Android (`android/key.properties` dan keystore `.jks`/`.keystore` di luar Git) serta distribusi APK/AAB produksi.

---

## 2. Konfigurasi `baseUrl` Lintas Lingkungan (`mobile/AGENTS.md` — `[ADA]`)

Sesuai aturan di [`mobile/AGENTS.md`](../../mobile/AGENTS.md), `lib/core/config/api_config.dart` (`[ADA]`) mendukung konfigurasi target endpoint backend melalui `--dart-define=API_BASE_URL=...`:

| Lingkungan Target | Contoh `baseUrl` | Keterangan |
|---|---|---|
| **Emulator Android (Lokal)** | `http://10.0.2.2:3000/api/v1` | `10.0.2.2` merujuk ke `localhost` host Windows dari dalam emulator Android (`[ADA]`) |
| **Perangkat Fisik (LAN Lokal)** | `http://<IP-LAN-HOST>:3000/api/v1` | Perangkat dan laptop berada pada jaringan LAN yang sama; port `3000` dibuka di firewall lokal (`[ADA]`) |
| **Staging / Production** | `https://<domain-backend>/api/v1` | Wajib menggunakan **HTTPS** (`[ADA]` dukungan `--dart-define` / `[RENCANA]` domain produksi final) |

> **Larangan Keras:** Jangan pernah menyematkan `SUPABASE_SERVICE_ROLE_KEY`, secret payment gateway, atau kredensial privat di kode Dart/Flutter maupun `--dart-define`.

---

## 3. Keamanan Penyimpanan & Konten Digital di Mobile (`[ADA]`)

1. **Penyimpanan Token Sesi (`[ADA]`):** Menggunakan `flutter_secure_storage ^9.2.4` + *session recovery* di `dio_client.dart` untuk menyimpan access/refresh token secara terenkripsi di perangkat.
2. **Akses E-Book PDF (`[ADA]`):** File PDF dari bucket privat `ebooks-private` diakses melalui **signed URL sementara** (`GET /api/v1/ebooks/:id/access-url`, TTL default 300s) dan dirender *in-app* oleh `pdfrx ^2.4.8` *(catatan: perbaikan celah `BR-ACC-06` arsip di backend tetap `[RENCANA]`)*.
3. **Perhitungan SAW (`[ADA]`):** Dilakukan 100% di backend; aplikasi Flutter hanya mengirimkan parameter filter yang diizinkan dan menampilkan hasil peringkat dari API.

---

## 4. Alur Build & Signing Android Target (`[RENCANA]`)

1. **Verifikasi Statis & Unit Test:**
   - `flutter pub get`
   - `flutter analyze`
   - `flutter test`
2. **Konfigurasi Signing Release (`[RENCANA]`):**
   - Buat keystore produksi (`.jks` / `.keystore`) **di luar repository Git**.
   - Simpan referensi path dan kredensial signing pada `android/key.properties` yang **wajib diabaikan Git** (`.gitignore`).
   - Pastikan `applicationId`, `versionCode`, dan `versionName` sesuai dengan Keputusan #8.
3. **Build Artefak Distribusi (`[RENCANA]`):**
   - **APK (pengujian perangkat / distribusi internal):**
     `flutter build apk --release --dart-define=API_BASE_URL=https://<domain-backend>/api/v1`
   - **Android App Bundle / AAB (distribusi Play Store):**
     `flutter build appbundle --release --dart-define=API_BASE_URL=https://<domain-backend>/api/v1`
4. **Uji Asap Pasca-Build (`[RENCANA]`):**
   - Pasang APK release pada perangkat fisik Android, verifikasi koneksi HTTPS ke `/api/v1/health`, alur login, katalog, SPK SAW, checkout, dan pembacaan PDF via signed URL.
