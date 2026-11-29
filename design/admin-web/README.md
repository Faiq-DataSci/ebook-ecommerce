# Admin Web Design (FigCraft) — `[ADA]` Lengkap (Tahap 1–5)

Dokumen desain visual FigCraft hasil rekonstruksi *code-to-design* lengkap dari seluruh antarmuka Admin Web di [web/admin-web/src/](file:///D:/Semester%203/Sistem%20Informasi/Project/ebook-ecommerce/web/admin-web/src).

## File Utama
- `admin-web.figcraft` — Dokumen native FigCraft lengkap (**22 halaman** termasuk `00 — Gabungan` + `01` s.d. `21`, **12.049 node**, **21 variabel desain**, **1 logo**; siap dibuka di FigCraft Desktop).
- `previews/` — 21 snapshot render PNG (`01` s.d. `21`) untuk verifikasi visual tiap halaman.

## Daftar Lengkap 16 Halaman `[ADA]`

### Tahap 1 — Fondasi, Shell, Login & Dashboard
1. **01 — Design Tokens (`1440x1180`)**: Koleksi variabel `Neubrutalism Tokens` + artboard palet, tipografi, border, shadow, dan primitif UI.
2. **02 — Shell Layout (`1440x900` & `72x900`)**: `AdminSidebar` expanded & collapsed + `AdminHeader` (`64px`) + slot `.main-content`.
3. **03 — Login Page (`1440x900`)**: `.login-card-wrapper` (`1040x580`), Zona A (`481px`) & Zona C (`553px`).
4. **04 — Dashboard Page (`1440x2160`)**: Shell + Welcome Banner + 4 KPI Cards + Stacked Bar Sales Chart + Live Stream Transaksi + Pintasan Cepat + Top Bestselling + Aktivitas & Notifikasi.

### Tahap 2 — Katalog & Produk
5. **05 — E-Book Catalog Page (`1440x1460`)**: Koleksi E-Book, badge `API LIVE`, 4 KPI cards, filter bar + category shelf, tabel 8 kolom + paginasi.
6. **06 — Category Catalog Page (`1440x1120`)**: Kategori & Tag, 4 KPI cards, filter bar, tabel 6 kolom + paginasi.
7. **07 — Author & Publisher Page (`1440x1280`)**: Penulis & Penerbit, 4 KPI cards, tabs `Direktori Penulis / Mitra Penerbit`, tabel 7 kolom + paginasi.

### Tahap 3 — Transaksi & Keuangan
8. **08 — Orders & Transactions Page (`1440x1300`)**: Semua Pesanan, 4 KPI cards beraksen atas 5px, filter bar + quick chips, tabel 9 kolom (`EbookAccess`) + paginasi.
9. **09 — Payment & Webhook Page (`1440x1580`)**: Verifikasi & Webhook (diselaraskan 1:1 dengan **Xendit QRIS Callback**), `WebhookSimulatorCard` + terminal console `x-callback-token` (`POST /api/v1/payments/webhook`), 3 KPI cards, filter bar + Quick Filter Chips (`Semua / Terverifikasi / Pending / Expired / Gagal`), dan tabel 9 kolom audit callback (`Provider: Xendit QRIS`, `Xendit Callback Valid`, tombol `Payload JSON`).
10. **10 — Finance & Omzet Page (`1440x1100`)**: Laporan Omzet & Beban Gateway, 4 KPI finansial, `Distribusi Saluran & Tarif MDR`, dan tabel `Transaksi Masuk Terbaru`.

### Tahap 4 — Intelijen & Sistem
11. **11 — Analytics Page (`1440x1920`)**: Analitik Bisnis & Penjualan, period bar, 5 Executive KPI cards, grafik tren 14 hari, Corong Konversi, Kontribusi Kategori + banner korelasi SAW, dan tabel Performa E-Book Teratas.
12. **12 — SPK SAW Matrix Page (`1440x1620`)**: Audit Matriks SAW, 3 kartu referensi kriteria (`C1`–`C3`), panel rumus matematis Cost/Benefit & `V_i`, tabel Matriks Keputusan (X) & Normalisasi (R), serta kartu peringkat teratas (`#1`–`#3`).
13. **13 — Customers & Users Page (`1440x1160`)**: Pelanggan & User, banner `DATA SIMULASI`, 4 KPI cards, toolbar filter, dan tabel 6 kolom akun pengguna + paginasi.
14. **14 — System Settings Page (`1440x940`)**: Pengaturan Sistem, 4 tab (`Umum`, `Akun Admin`, `Sistem`, `Keamanan`), panel Identitas Platform (`READ-ONLY`), dan Konfigurasi Profil Toko Dinamis.

### Tahap 5 — Formulir, Modal & Drawer
15. **15 — EbookForm & Live Preview (`1440x1340`)**: Form 3 tahap (Metadata, Harga & SPK SAW, Aset Sampul Publik & PDF Bucket Privat) + Sticky `EbookLivePreview`.
16. **16 — Modals & Drawers Kit (`1440x1630`)**: `OrderDetailModal` (`800px` dengan `EbookAccessControlPanel` & `OrderWebhookTimeline`), `SawWeightEditModal` (`520px`), `CustomerDetailDrawer` (`520px`), dan `CategoryFormDialog` mode Ubah Kategori (`640px`).

### Tambahan — Dialog Tambah Kategori `[ADA]`
### Halaman 18 — Dialog Tambah Penulis `[ADA]`
- **Halaman 18** (`18 — Author Form Dialog`): frame `Author & Publisher Page + Tambah Penulis Dialog (1440x1280)` — halaman Penulis & Penerbit + scrim 60% + `AuthorFormModal` (`520px`, border 3px, shadow 8px): Nama Lengkap & Gelar, Email Kontak Resmi, Afiliasi / Bidang Keahlian, Biografi Singkat (opsional), toggle Status Penulis, tombol Batal / Simpan Penulis. Preview: `previews/18-author-form-dialog.png`. Sumber: `features/authors-publishers/components/AuthorFormModal.tsx`.

- **Halaman 17** (`17 — Category Form Dialog`): frame `Category Catalog Page + Tambah Kategori Dialog (1440x1120)` — halaman Kategori & Tag + scrim 60% + `CategoryFormDialog` mode **Tambah Kategori Baru** (`640px`, border 4px, shadow 8px): badge `DATA SIMULASI`, Nama & Slug (2 kolom), Deskripsi, toggle Status Aktivasi, tombol Batal / Simpan Kategori. Preview: `previews/17-category-form-dialog.png`.
- **Halaman 19** (`19 — Raw Webhook Payload Modal`): frame `Payment & Webhook Page + RawWebhookModal (1440x1580)` — halaman Verifikasi & Webhook (Xendit QRIS) + scrim 60% + `RawWebhookModal` (`720px`, border 4px, shadow 10px): judul `Raw Callback JSON: #PAY-992144810`, blok JSON payload Xendit QRIS, panel verifikasi `x-callback-token`, tombol `Salin JSON Payload` & `Tutup`. Preview: `previews/19-raw-webhook-payload-modal.png`. Sumber: `features/transactions/components/RawWebhookModal.tsx`.
- **Halaman 20** (`20 — SPK Kriteria & Bobot Page`): frame `SPK Kriteria & Bobot Page — Desktop (1440x1160)` — tab pertama `Kriteria & Bobot` dari `SpkRecommendationPage.tsx` dengan sidebar `SPK & Rekomendasi -> Kriteria & Bobot` aktif, breadcrumb `ADMIN / KRITERIA & BOBOT`, `SawWeightSummaryBar` valid (`Total Bobot Aktif: 1,00 • 4 Kriteria Aktif — VALID`) + 4 tombol aksi (`Edit Banyak Kriteria`, `+ Tambah Kriteria`, `Simpan Konfigurasi`, `Reset Default`), tabel 8 kolom `SawCriteriaTablePanel` (C1–C4: `COST`/`BENEFIT`, `Bobot (w)`, `Persentase`, `AKTIF`, `Ubah Bobot`) + baris total `1.00 / 100% / Lolos Validasi Σ w = 1.0`, serta kartu aturan *Backend-Only SAW*. Preview: `previews/20-spk-kriteria-bobot-page.png`.
- **Halaman 21** (`21 — E-Book Catalog Card Grid Page`): frame `E-Book Catalog Card Grid Page — Desktop (1440x1540)` — mode tampilan **Kartu** (`displayMode === 'GRID'`, `EbookCardGrid.tsx`) pada halaman Koleksi E-Book dengan switcher `Tabel | Kartu` aktif kuning di `Kartu`, grid 3 kolom × 2 baris (6 `catalog-card-item` ber-cover `#F3EFE0`, badge `Aktif`/`Arsip` & `{pageCount} Hal`, chip kategori, jumlah terjual, 5 kotak rating persegi, harga mono, tombol `Edit` & `Arsipkan`/`Aktifkan`), serta bar paginasi. Preview: `previews/21-ebook-catalog-card-grid-page.png`.
- Sumber: `web/admin-web/src/features/categories/components/CategoryFormDialog.tsx` + `styles/catalog.css`. Font Space Grotesk/Space Mono belum terpasang di mesin render, jadi preview memakai font pengganti.
