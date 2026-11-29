# Mobile App Design (FigCraft — Flutter `ebook_store`) — `[ADA]` Lengkap (Tahap 1–5)

Dokumen desain visual FigCraft hasil rekonstruksi *code-to-design* menyeluruh dan diselaraskan 1:1 dengan implementasi terbaru aplikasi mobile Flutter [mobile/ebook_store/lib/](file:///D:/Semester%203/Sistem%20Informasi/Project/ebook-ecommerce/mobile/ebook_store/lib).

## File Utama
- `ebook-store-mobile.figcraft` — Dokumen native FigCraft lengkap (**21 halaman** termasuk `00 — Gabungan` + `01` s.d. `20`, **2.791 node**, **15 variabel**, **1 gambar logo asli `app_logo.png`**; siap dibuka di FigCraft Desktop).
- `previews/` — Snapshot render PNG tiap halaman untuk verifikasi visual (`01` s.d. `20`).

## Daftar Halaman `[ADA]`

### Master Overview
0. **00 — Gabungan**: Kanvas master overview yang memuat seluruh 20 artboard mobile & kit referensi secara berdampingan.

### Tahap 1 — Design System, Splash & Autentikasi
1. **01 — Mobile Design Tokens & UI Kit (`1200x880`)**: Koleksi variabel `Mobile Neubrutalism`, `AppColors`, `AppTheme`, primitives, dan `BottomNavBar`.
2. **02 — Splash Screen (`390x884`)**: `SplashHeader`, `SplashHeroCard` dengan logo asli `app_logo.png`, `SplashFooter` status 100% siap.
3. **03 — Login Screen (`390x884`)**: Disamakan 1:1 dengan `login_form_zone_c.dart` — `LoginNavBar` (`BUKUKITA`), `LoginHeroZoneA`, `LoginFormZoneC` (tanpa kotak autofill `DATA SIMULASI`), `LoginRegisterCard`, `LoginFooter`.
4. **04 — Register Screen (`390x1040`)**: `RegisterNavBar`, `RegisterHeroZoneA`, `RegisterFormZoneC` (4 field bertag mono, kekuatan sandi 4-bar, checkbox aturan bisnis).

### Tahap 2 — Eksplorasi Katalog & Rekomendasi Kurasi
5. **05 — Home Screen (`390x1360`)**: Disamakan 1:1 dengan `home_screen.dart` — `HomeHeader` (`BUKUKITA`, tanpa `DATA SIMULASI`), sapaan `Halo, Rina`, `HomeSearchBar`, `HomeBanner` (`PILIHAN KURASI` + `LIHAT REKOMENDASI E-BOOK TERBAIK`), `CategorySection`, `FeaturedBooksSection` (`Rekomendasi E-Book Terbaik` berbadge `PILIHAN TERBAIK` + kategori, tombol `LIHAT DETAIL BUKU` & `+ BELI`), grid 2×2 `Rilisan Terbaru` tanpa skor SAW, `BottomNavBar`.
6. **06 — Catalog Screen (`390x1120`)**: Disamakan 1:1 dengan `catalog_screen.dart` & `catalog_result_bar.dart` — `CatalogHeader` tanpa `DATA SIMULASI`, `CatalogSearchBar`, `CategoryPillsBar`, `CatalogToolbar` (`Urut: Terpopuler`), `ActiveFilterChips`, `■ HASIL: 12 E-BOOK`, grid 2×2 `EbookCard` tanpa skor SAW, `BottomNavBar`.
7. **07 — E-Book Detail Screen (`390x960`)**: Disamakan 1:1 dengan `ebook_detail_screen.dart` — AppBar + Wishlist, cover 2:3 terpusat, chip kategori lavender, judul & penulis, pil harga kuning + kotak rating putih, grid metadata 3 kolom (`Halaman`, `Tahun Terbit`, `Terjual`), kartu `Sinopsis E-Book` (tanpa seksi skor SAW maupun ulasan), sticky bottom bar (`HARGA TOTAL` + `+ KERANJANG`).
8. **08 — Best Recommendations Screen (`390x1140`)**: Pengganti total `SAW Ranking Screen` sesuai `best_recommendations_screen.dart` & `recommended_ebook_card.dart` — header `REKOMENDASI E-BOOK TERBAIK` (`PILIHAN KURASI UNTUKMU`), filter kategori horizontal, 4 `RecommendedEbookCard` (`#1 TERBAIK` strip kuning s.d. `PILIHAN #4`, tombol `DETAIL BUKU` & `+ BELI`).

### Tahap 3 — Keranjang, Checkout Xendit & Pustaka PDF Reader
9. **09 — Cart Screen (`390x920`)**: Disamakan 1:1 dengan `cart_screen.dart` — `CartHeader` (tanpa tombol debug), `CartDigitalNotice` biru `INFORMASI PRODUK DIGITAL`, `CartBulkSelectionBar`, 2 `CartItemCard` (hanya badge kategori, tanpa SAW), `CartSummarySection` (`RINGKASAN TRANSAKSI` + `ESTIMASI TOTAL`, tanpa `CartPromoSection`), sticky `CartBottomCheckoutBar` (`TOTAL ESTIMASI` + `CHECKOUT ->`).
10. **10 — Checkout Screen (`390x1140`)**: Disamakan 1:1 dengan `checkout_screen.dart` & `payment_gateway_card.dart` — AppBar `CHECKOUT & PEMBAYARAN`, `CheckoutStepper` (`1. Tinjau`, `2. Bayar`, `3. Selesai`), `OrderSummaryCard` (`Biaya Layanan Gateway: Rp 0 (Gratis)`), `PaymentGatewayCard` (`METODE PEMBAYARAN (XENDIT)`: QRIS, BCA VA, Mandiri VA, BNI VA + verifikasi server-side), tombol pink `BATALKAN PESANAN`, bottom CTA `BAYAR SEKARANG`.
11. **11 — Library Screen (Pustaka Saya) (`390x980`)**: Disamakan 1:1 dengan `library_screen.dart` — Header `PERPUSTAKAAN DIGITAL` + `ZONA B` (tanpa `DATA SIMULASI`), filter tab, 3 `LibraryBookCard` dengan progress baca & badge `AKSES AKTIF • SIGNED URL`, `BottomNavBar`.
12. **12 — In-App PDF Reader Screen (`390x884`)**: Disamakan 1:1 dengan `in_app_pdf_reader_screen.dart` — `InAppPdfReaderToolbar` (kontrol zoom `-`, `100%`, `+` tanpa tombol cari/unduh), strip `SIGNED URL AKTIF`, kanvas halaman PDF berdiagram + watermark `HAK AKSES RESMI // BUCKET PRIVAT SUPABASE`, kontrol navigasi halaman bawah.

### Tahap 4 — Riwayat Pesanan, Detail Transaksi & Profil
13. **13 — Order History Screen (`390x960`)**: Disamakan 1:1 dengan `order_history_screen.dart` — Header `RIWAYAT PESANAN` (daftar datar tanpa filter chips & tanpa `DATA SIMULASI`), 4 `OrderCard` representatif (`LUNAS`, `MENUNGGU` dengan baris 2 tombol `LANJUT BAYAR` kuning + `BATALKAN` pink, `GAGAL`, `KEDALUWARSA`).
14. **14 — Order Detail Screen (`390x960`)**: `ProfileAppBar`, status lunas & verifikasi webhook, daftar e-book, rincian pembayaran, tombol `Buka E-Book di Pustaka Saya`.
15. **15 — Profile & Transactions Screen (`390x1080`)**: Disamakan 1:1 dengan `profile_transactions_screen.dart` & `about_app_section.dart` — `ProfileHeaderCard` kuning, `AboutAppSection` (`BukuKita — Platform Toko E-Book & Perpustakaan Digital.`, tanpa SAW & tanpa `DATA SIMULASI`), filter & daftar pesanan terbaru, `BottomNavBar`.
16. **16 — Edit Profile Screen (`390x844`)**: `ProfileAppBar`, form `INFORMASI PENGGUNA` (`Nama Lengkap`, `Email` terkunci, `Nomor Telepon`), catatan sinkronisasi `PUT /api/v1/users/me`, tombol `SIMPAN PERUBAHAN`.

### Tahap 5 — Checkout Step 3 States & Interactive Dialogs Kit
17. **17 — Checkout Pending QRIS & States (`1240x1040`)**: 3 layar Step 3 berdampingan — **Pending** (`PaymentGatewayPendingCard`: Xendit Dynamic QRIS + `STRING QRIS DINAMIS` + `SALIN` + auto-polling + `CEK STATUS PEMBAYARAN` + `BATALKAN PESANAN`), **Paid** (`PEMBAYARAN TERVERIFIKASI!` + CTA Pustaka/Riwayat), dan **Cancelled** (`PESANAN DIBATALKAN` + `KEMBALI KE KERANJANG`).
18. **18 — Mobile Dialogs & Sheets Kit (`1240x920`)**: Rekonstruksi 1:1 dialog & bottom sheet interaktif di kode — `CancelOrderConfirmDialog`, `CartClearConfirmDialog`, `LogoutConfirmDialog`, `RegisterSuccessDialog`, dan `PriceFilterSheet`.
19. **19 — Cart Empty State (`390x920`)**: Rekonstruksi 1:1 `CartStateViews.buildEmptyState` (`cart_state_views.dart`) — `CartHeader`, banner status `Keranjang kosong • Subtotal Rp 0` + `0 ITEM`, kartu hero dengan ilustrasi keranjang mekanis geometris (`_EmptyCartIllustrationPainter`) + `KERANJANG ANDA MASIH KOSONG` + tombol `JELAJAHI KATALOG E-BOOK ->`, serta kartu `RINGKASAN TRANSAKSI` zero-state (`BELUM ADA ITEM`, `Rp 0`, tombol nonaktif `CHECKOUT (0 BUKU)`).
20. **20 — Mobile Empty States Kit (`1240x920`)**: 3 layar empty & no-result state berdampingan — `LibraryEmptyState` (`[ RAK BUKU KOSONG ]` + `Jelajahi katalog`), `OrdersEmptyState` (`Belum Ada Pesanan` + `Jelajahi Katalog`), serta `CatalogStateViews` (`TIDAK DITEMUKAN` / `HAPUS FILTER & PENCARIAN` dan `KATALOG KOSONG` / `Belum Ada E-Book`).
