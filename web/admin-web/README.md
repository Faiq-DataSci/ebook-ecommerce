# Admin Web — E-Book E-Commerce & SPK (Metode SAW)

Aplikasi web administrasi (`web/admin-web`) untuk pengelolaan toko e-book B2C (*single-seller*) dan pemantauan Sistem Pendukung Keputusan (SPK) rekomendasi e-book menggunakan metode *Simple Additive Weighting* (SAW).

Aplikasi dibangun dengan **React 19 + TypeScript 6 + Vite 8 + `@supabase/supabase-js`**, mengusung arsitektur berbasis fitur (**Feature-Based Modular Architecture**), serta menerapkan desain sistem **Neo-Brutalism (3 Zona Intensitas)** sesuai spesifikasi [`design.md`](../../docs/01-design/ui-ux/design.md).

> **Status:** `[ADA]` — Konsol admin lengkap (Login Supabase + RBAC backend, Dashboard KPI, Katalog E-Book tabel/grid + upload PDF/sampul, Kategori, Penulis & Penerbit, Transaksi & Audit Webhook Xendit QRIS, Keuangan, Analitik, SPK SAW Kriteria/Bobot/Matriks, Pelanggan, dan Pengaturan Sistem), terhubung ke REST API backend dengan fallback otomatis berlabel `"DATA SIMULASI"`. Pengujian skrip `npm test` (19/19 skenario), `npm run lint`, dan `tsc --noEmit` lulus. Uji E2E live penuh masih `[RENCANA]`.

---

## 1. Arsitektur Folder Proyek (Feature-Based Architecture)

Struktur kode diatur dengan prinsip **Separation of Concerns (SoC)**, **High Cohesion**, dan **Loose Coupling**:

```text
web/admin-web/
├── public/                          # Aset statis publik (favicon, icons, manifest)
├── src/
│   ├── app/                         # Shell aplikasi & infrastruktur tata letak global
│   │   ├── layouts/                 # Shell layout admin & subkomponen layout
│   │   │   ├── AdminLayout.tsx      # Pembungkus layout utama (Sidebar + Header + Main Area)
│   │   │   └── components/
│   │   │       ├── AdminHeader.tsx  # Topbar: breadcrumb, pencarian, notifikasi, profil
│   │   │       ├── AdminSidebar.tsx # Sidebar navigasi (desktop rail & mobile drawer)
│   │   │       ├── SidebarDropdown.tsx # Submenu akordeon & flyout
│   │   │       └── SidebarMenuItem.tsx # Item menu tunggal
│   │   ├── navigation/              # Definisi rute, menu, breadcrumb resolver
│   │   │   └── adminNavigation.ts   # Skema menu grup & resolver navigasi
│   │   ├── hooks/                   # Hooks infrastruktur shell
│   │   │   └── useSidebar.ts        # State management collapse, drawer, & history router
│   │   ├── providers/
│   │   │   └── AuthProvider.tsx     # Context sesi autentikasi admin Supabase + RBAC
│   │   └── router/
│   │       └── ProtectedRoute.tsx   # Guard rute khusus ADMIN
│   │
│   ├── features/                    # Modul bisnis independen per domain
│   │   ├── authentication/          # Login Admin, validasi, & hook useAuth
│   │   ├── dashboard/               # Dashboard & Ringkasan KPI Penjualan
│   │   ├── ebooks/                  # Manajemen Katalog E-Book (tabel, grid, form, upload sampul/PDF)
│   │   ├── categories/              # Kategori & Tag Katalog
│   │   ├── authors-publishers/      # Direktori Penulis & Mitra Penerbit
│   │   ├── transactions/            # Operasional Pesanan & Verifikasi Webhook Xendit QRIS
│   │   ├── finance/                 # Akuntansi, Omzet, & Settlement Kas
│   │   ├── analytics/               # Analitik Bisnis & Konversi SAW
│   │   ├── spk-recommendations/     # Kriteria, Bobot, & Matriks Perhitungan SPK SAW
│   │   └── system-management/       # Manajemen Pelanggan (`customers/`) & Pengaturan Sistem (`settings/`)
│   │
│   ├── services/                    # Lapisan integrasi API & Supabase Auth
│   │   ├── api/apiClient.ts         # HTTP client terpusat ke backend Express (`/api/v1`)
│   │   └── supabase/client.ts       # Inisialisasi Supabase client publik (anon key)
│   │
│   ├── shared/                      # Komponen & utilitas bersama lintas modul
│   │   ├── components/ui/           # Komponen antarmuka Neo-Brutalism reusable
│   │   ├── types/                   # Tipe data bersama
│   │   └── utils/formatters.ts      # Fungsi murni (formatRupiah, formatPercent)
│   │
│   ├── styles/                      # Desain token & stylesheet Neo-Brutalism
│   │   ├── tokens.css               # Variabel CSS (warna, border 2px-3px, shadow 3px-4px)
│   │   ├── admin-layout.css
│   │   ├── admin-sidebar.css
│   │   ├── dashboard.css
│   │   ├── catalog.css
│   │   ├── transaction-finance.css
│   │   ├── analytics.css
│   │   ├── system-management.css
│   │   └── spk-matrix.css
│   │
│   ├── App.tsx                      # Root component pengatur router halaman
│   ├── main.tsx                     # React application entry point
│   ├── index.css                    # Pemuatan token global
│   └── vite-env.d.ts                # TypeScript definition untuk Vite client
│
├── scripts/                         # Skrip pengujian unit/service
│   ├── test-auth.mjs                # 10 skenario validasi login & integritas RBAC
│   └── test-catalog-service.mjs     # 9 skenario pemetaan data & payload katalog admin
│
├── index.html                       # HTML Template & Web Fonts
├── package.json                     # Konfigurasi dependensi dan skrip proyek
├── tsconfig.json                    # Root TypeScript configuration
├── tsconfig.app.json                # Strict TypeScript configuration untuk aplikasi
├── tsconfig.node.json               # TypeScript configuration untuk lingkungan Vite
└── vite.config.ts                   # Konfigurasi bundler Vite
```

---

## 2. Penjelasan Tanggung Jawab Folder

| Folder | Tanggung Jawab |
| :--- | :--- |
| `src/app/` | Mengelola *app shell*, routing navigation resolver, layout wrapper (`AdminLayout`), sidebar, dan header global. Folder ini tidak memuat business logic spesifik fitur bisnis. |
| `src/features/` | Mengelompokkan kode berdasarkan domain fitur bisnis. Setiap sub-folder fitur bersifat modular dan mandiri (memiliki `components/`, `pages/`, `types/`, dan `data/` sendiri). |
| `src/shared/components/ui/` | Berisi komponen antarmuka umum yang benar-benar digunakan lintas fitur (misal: `ConfirmDialog`, `Toast`, `Pagination`, `StatusBadge`). |
| `src/shared/utils/` | Fungsi utilitas murni (*pure functions*) tanpa dependensi state, seperti pemformatan Rupiah dan tanggal. |
| `src/shared/types/` | Definisi TypeScript antarmuka bersama yang dipakai lintas domain (misal: navigasi dan rute). |
| `src/styles/` | Desain token Neo-Brutalism (Zona A, B, C) yang terpusat agar konsistensi border hitam, bayangan kaku, dan palet warna tetap terjaga. |

---

## 3. Standar Penamaan & Clean Code

- **Komponen React**: Wajib menggunakan `PascalCase` (contoh: `OrderDetailModal.tsx`, `ConfirmDialog.tsx`).
- **Fungsi & Variabel**: Wajib menggunakan `camelCase` (contoh: `formatRupiah`, `handleToggleAccess`).
- **Tipe Data / Interface**: Wajib menggunakan `PascalCase` (contoh: `OrderRecord`, `SettlementRecord`).
- **File Data / Utilities**: Wajib menggunakan `camelCase` (contoh: `formatters.ts`, `catalogData.ts`).
- **Prinsip Separation of Concerns**:
  1. Halaman (`pages/`) bertugas mengatur komposisi komponen dan alur rute.
  2. Komponen fitur (`components/`) menangani UI spesifik domain.
  3. Formatter dan logika matematika murni diletakkan di `shared/utils/`.
  4. Hindari membuat file berukuran raksasa; pecah komponen modal atau section kompleks menjadi sub-komponen terpisah di folder `components/` milik fitur terkait.

---

## 4. Panduan Pengembangan

### A. Cara Menambahkan Fitur Baru

1. Buat folder baru di bawah `src/features/<nama-fitur>/`.
2. Siapkan struktur internal fitur sesuai kebutuhan:
   ```text
   src/features/<nama-fitur>/
   ├── components/    # Komponen spesifik fitur
   ├── data/          # Dataset simulasi / mock awal
   ├── types/         # Interface & type TypeScript domain
   └── pages/         # Halaman utama fitur
   ```
3. Daftarkan path rute baru di `src/app/navigation/adminNavigation.ts` pada grup yang sesuai (`ADMIN_NAVIGATION_GROUPS`).
4. Hubungkan halaman baru ke switch-case di `src/App.tsx`.

### B. Cara Menambahkan Komponen Reusable

1. Jika komponen digunakan oleh **lebih dari dua domain berbeda**, letakkan di `src/shared/components/ui/<NamaKomponen>.tsx`.
2. Pastikan komponen menggunakan token Neo-Brutalism (`var(--nb-border-25)`, `var(--nb-shadow-sm)`).
3. Ekspor komponen melalui `src/shared/components/ui/index.ts` agar dapat di-import secara ringkas:
   ```tsx
   import { ConfirmDialog, StatusBadge } from '../../../shared/components/ui'
   ```

### C. Integrasi Service API & Backend (`[ADA]`)

Integrasi ke backend Express (`/api/v1`) dan Supabase Auth tersedia di:
1. `src/services/api/apiClient.ts` — HTTP client terpusat dengan injeksi *bearer token* sesi admin.
2. `src/services/supabase/client.ts` — Klien Supabase publik untuk autentikasi admin.
3. File service per domain di dalam masing-masing folder fitur (`src/features/<domain>/services/`).
4. Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` atau secret server di variabel `VITE_*`.

---

## 5. Cara Menjalankan Project

Pastikan Node.js (v20+ disarankan) telah terinstal.

```powershell
# 1. Masuk ke direktori admin-web
cd web/admin-web

# 2. Menjalankan server pengembangan (Hot Module Replacement)
npm run dev

# 3. Menjalankan pengujian unit/service (19 skenario: auth + catalog service)
npm test

# 4. Menjalankan pemeriksaan linting kode (ESLint)
npm run lint

# 5. Menjalankan pemeriksaan typecheck TypeScript & build produksi Vite
npm run build

# 6. Pratinjau hasil build produksi secara lokal
npm run preview
```

---

## 6. Kepatuhan Aturan Data Simulasi

Sesuai ketentuan **`AGENTS.md`**:
- Seluruh data yang belum terhubung ke endpoint REST API produksi backend wajib diberi tanda/label eksplisit **`"DATA SIMULASI"`**.
- Tidak diperbolehkan membuat tombol tanpa aksi; seluruh tombol interaktif telah dilengkapi dialog konfirmasi atau notifikasi toast.
