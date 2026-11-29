# Storefront Web E-Book (`web/pengunjung-web`)

Antarmuka web etalase pelanggan (*Customer Storefront*) untuk **Sistem Informasi E-Commerce E-Book & SPK (SAW)** dengan identitas visual **Modern Neubrutalism** berbasis **React 19 + TypeScript 6 + Vite 8**.

---

## 1. Status Implementasi (`AGENTS.md`)

- **Antarmuka Etalase Pelanggan (`web/pengunjung-web`):** `[ADA]`
  - Mencakup **10 rute utama pelanggan** (termasuk halaman Rekomendasi SPK SAW `/recommendations`), sistem desain token `nb-*`, komponen UI Neubrutalism, kontrol akses rute pelanggan (`ProtectedCustomerRoute`), halaman 404, serta alur transaksi **Xendit Dynamic QRIS** dan pembukaan hak akses baca PDF bersyarat (`paid` & `completed`).
  - Lapisan layanan di `src/services/` (`book.service.ts`, `order.service.ts`, `payment.service.ts`, `auth.service.ts`, `api/apiClient.ts`, `api/endpoints.ts`) terhubung ke endpoint REST API backend dengan fallback otomatis berlabel eksplisit **`"DATA SIMULASI"`** jika backend tidak aktif.
  - `npm run lint` dan `npm run typecheck` lulus tanpa error.
- **Uji Integrasi E2E Live Penuh:** `[RENCANA]`
  - Verifikasi *end-to-end* live lintas layanan (`pengunjung-web` -> `backend` -> Supabase & Xendit) masih dalam tahap rencana.
- **Aplikasi Mobile Android (`mobile/ebook_store`):** `[ADA]` (9 modul fitur di `mobile/ebook_store/`); tombol unduh APK pada beranda etalase web masih berupa pratinjau manifes rilis berlabel `"DATA SIMULASI"` (`[RENCANA]` rilis APK produksi).

---

## 2. Batasan Lingkup (*Scope Constraints*)

1. **Toko Tunggal B2C (*Single-Store Digital Bookstore*):** Bukan *multi-vendor marketplace*.
2. **Khusus Pengunjung & Pelanggan:** Tidak memuat rute, menu, maupun komponen *Admin Dashboard*.
3. **SPK SAW Backend-Only:** Halaman `/recommendations` hanya menampilkan peringkat dan transparansi skor SAW yang dihitung di `backend/`; klien tidak menghitung skor akhir atau mengirim bobot mentah ke server.
4. **Pembelian Langsung (*Direct Single-Book Order*):** Pemesanan dilakukan langsung dari halaman detail e-book.
5. **Hak Akses Baca Bersyarat:** E-Book di **Pustaka Saya (`/library`)** hanya dapat dibuka apabila status pembayaran terverifikasi lunas (`paid`) dan `EbookAccess` aktif dari backend.

---

## 3. Daftar Layar & Rute (`[ADA]`)

| No | Layar | Rute | Akses | Deskripsi |
| :- | :--- | :--- | :--- | :--- |
| 1 | **Storefront Homepage** | `/` | Publik | Hero editorial, eksplorasi kategori, e-book pilihan, koleksi terbaru, alur hak akses, dan seksi unduh aplikasi Android (`#download-app`). |
| 2 | **E-Book Catalog** | `/catalog` | Publik | Pencarian *debounced*, filter kategori/harga/rating, pengurutan, tampilan grid/list, dan paginasi. |
| 3 | **SPK SAW Recommendations** | `/recommendations` | Publik | Daftar peringkat rekomendasi e-book hasil kalkulasi SAW backend, filter kategori/Top-N, visualisasi kontribusi kriteria, dan modal transparansi perhitungan. |
| 4 | **E-Book Detail** | `/books/:id` | Publik | Rincian e-book, ulasan pembaca, buku terkait, dan panel pembuatan pesanan langsung. |
| 5 | **Customer Login** | `/login` | Publik | Formulir masuk pelanggan dengan validasi, kontrol visibilitas kata sandi, dan tombol akun demo simulasi. |
| 6 | **Customer Registration** | `/register` | Publik | Formulir pendaftaran pelanggan baru dengan indikator kekuatan kata sandi dan validasi. |
| 7 | **My E-Books Library** | `/library` | Pelanggan (`CUSTOMER`) | Pustaka digital pelanggan dengan pemisahan e-book aktif (`paid`) vs terkunci (`pending`/`failed`/`expired`), pratinjau baca PDF, dan *Signed URL*. |
| 8 | **Customer Account** | `/account` | Pelanggan (`CUSTOMER`) | Profil pelanggan terdaftar, ringkasan metrik pustaka & transaksi, transaksi terbaru, serta kontrol keluar/reset simulasi. |
| 9 | **Purchase History** | `/orders` | Pelanggan (`CUSTOMER`) | Ringkasan metrik pesanan, filter status pembayaran, tabel desktop, dan kartu responsif mobile. |
| 10 | **Transaction Detail** | `/orders/:id` | Pelanggan (`CUSTOMER`) | Rincian pesanan, **Xendit Dynamic QRIS** (QR payload & cek status), lini masa transaksi, serta simulator status pembayaran (`DATA SIMULASI`). |

---

## 4. Struktur Direktori (`src/`)

```text
src/
├── app/
│   ├── App.tsx
│   ├── router.tsx              # 10 rute utama + ProtectedCustomerRoute + NotFoundPage
│   └── providers/
│       └── AppProviders.tsx
├── components/
│   ├── ui/                     # Button, Input, Badge, Card, Modal, Spinner
│   ├── layout/                 # Navbar, NavbarFlyoutDrawer, Footer, MainLayout, AuthLayout
│   └── shared/                 # BookCard, CategoryCard, SearchBar, Pagination, PriceDisplay, EmptyState, Breadcrumb, ScrollProgressRail
├── features/
│   ├── home/                   # HeroSection, CategorySection, FeaturedBooks, PromotionalSection, HomePage
│   ├── catalog/                # CatalogFilters, SortSelector, BookGrid, CatalogSkeleton, useCatalog, CatalogPage
│   ├── recommendations/        # RecommendationHeader, FilterBar, RankCard, SawCalculationDetailModal, RecommendationsPage
│   ├── book-detail/            # BookInformation, PurchasePanel, BookReviewsSection, BookDetailPage
│   ├── auth/                   # LoginForm, RegisterForm, AccountPage, useAuth, LoginPage, RegisterPage
│   ├── library/                # PurchasedBookCard, EbookReaderModal, LibraryPage
│   └── orders/                 # OrderTable, PaymentStatus (Xendit QRIS), TransactionSummary, PurchaseHistoryPage, TransactionDetailPage
├── services/
│   ├── api/                    # apiClient.ts, endpoints.ts
│   ├── auth.service.ts
│   ├── book.service.ts
│   ├── order.service.ts
│   └── payment.service.ts
├── data/                       # Dataset fallback berlabel "DATA SIMULASI"
├── hooks/                      # useDebounce.ts, dll.
├── types/                      # book.types.ts, user.types.ts, order.types.ts, payment.types.ts
├── utils/                      # formatCurrency.ts, formatDate.ts, validators.ts
├── constants/                  # routes.ts, app.constants.ts
└── styles/                     # variables.css, globals.css, utilities.css
```

---

## 5. Perintah Pengembangan & Verifikasi

Pastikan berada di direktori `web/pengunjung-web`:

```powershell
# Menjalankan server pengembangan lokal (Vite)
npm run dev

# Memeriksa tipe TypeScript (tsconfig.app.json & tsconfig.node.json)
npm run typecheck

# Memeriksa kualitas kode dengan ESLint
npm run lint

# Membuat bundel produksi di folder dist/
npm run build
```
