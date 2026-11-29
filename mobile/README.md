# Aplikasi Mobile (`mobile/`) — E-Book E-Commerce & SPK (Metode SAW)

Direktori `mobile/` memuat proyek aplikasi mobile Android berbasis **Flutter** (`mobile/ebook_store/`) beserta panduan pengembangan khusus mobile ([`mobile/AGENTS.md`](./AGENTS.md)).

> **Status:** `[ADA]` — 9 modul fitur utama (`splash`, `auth`, `home`, `catalog`, `recommendations`, `cart`, `checkout`, `library` dengan *in-app PDF reader* berbasis `pdfrx`, dan `profile_transactions`) serta 20 file pengujian di `mobile/ebook_store/test/`. Aktivasi mode *remote API* sebagai default masih `[RENCANA]` (saat ini dapat diaktifkan melalui flag konfigurasi).

---

## Struktur Direktori

```text
mobile/
├── AGENTS.md           # Aturan & konvensi khusus Flutter + Riverpod + Dio
├── README.md           # Dokumen ringkasan ini
└── ebook_store/        # Proyek Flutter utama (lihat ebook_store/README.md)
    ├── lib/            # Source code Dart (app, core, features, theme)
    ├── test/           # 20 file unit, widget, & flow test
    ├── assets/         # Font lokal (Syne, Space Grotesk, Inter, Space Mono) & ikon/gambar
    ├── pubspec.yaml    # Dependensi (flutter_riverpod, dio, flutter_secure_storage, pdfrx, device_preview)
    └── README.md       # Dokumentasi detail aplikasi ebook_store
```

## Perintah Cepat

Jalankan seluruh perintah Flutter di dalam direktori `mobile/ebook_store/`:

```powershell
Push-Location mobile/ebook_store
flutter pub get
flutter analyze
flutter test
flutter run
Pop-Location
```

Untuk dokumentasi lengkap fitur, struktur `lib/`, konfigurasi API (`--dart-define`), dan pengujian, lihat [`mobile/ebook_store/README.md`](./ebook_store/README.md).
