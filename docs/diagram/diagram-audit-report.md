# Diagram Audit Report dan Laporan Design Refinement (`docs/diagram/`)

**Tanggal Audit & Refinement:** 2 Desember 2026 *(Pembaruan Penuh Seluruh 44 Halaman: 10 Desember 2026)*  
**Ruang Lingkup:** Sinkronisasi menyeluruh seluruh **5 file `.drawio` (44 halaman)** terhadap codebase aktual (**12 tabel & 4 migrasi SQL**, 3 aktor utama `Pengunjung` / `Pelanggan` / `Admin`, modul `reviews` & `authors`, jalur e-book gratis `Rp 0`, `/auth/verified`, `/upload-pdf-url`, `syncPendingOrderWithXendit`, Demo/Simulasi QRIS Test Mode, manifest `vercel.json` Multi-Services & `render.yaml`, notasi **Yourdon & DeMarco** pada seluruh 4 halaman DFD, serta pembaruan dokumen [use-case-diagram.md](../01-design/use-case-diagram.md) & [dfd.md](../01-design/dfd.md)).  
**Prinsip Utama:** Menyelaraskan 100% seluruh diagram dokumentasi dengan implementasi codebase aktual tanpa mengubah source code maupun database.

---

## 1. Ringkasan Audit Codebase

| Komponen | Lokasi | Teknologi Terverifikasi | Temuan Implementasi Aktual | Status |
|---|---|---|---|---|
| **Backend REST API** | `backend/src/` | Node.js, Express, TypeScript (ESM), Zod, Prisma 7 (`@prisma/adapter-pg`), Helmet, CORS, Rate Limit, Multer | **10 modul aktif** (`auth` termasuk halaman callback verifikasi email `GET /` & `GET /auth/verified` di `auth-verification-page.ts`, `users`, `catalog`, `reviews`, `ebook-access`, `orders`, `payments`, `transactions`, `recommendations`, `admin` termasuk `authors` & direct signed upload PDF `POST /admin/ebooks/upload-pdf-url`), TTL cache (`authCache`, `catalogCache`, `sawCache`), security audit logger, integrasi **Xendit Dynamic QRIS** (`xendit.client.ts`), **Supabase Auth**, **Supabase Storage** privat (`ebooks-private`) & publik (`ebook-covers`), serta adaptasi serverless Vercel (`export default app`, `build:vercel`, `scripts/write-dist-pkg.mjs`, pool `max:3`) & Render (`render.yaml`); **21 file Vitest / 191 kasus uji aktual** (185/185 tes lulus 5 Des 2026 + 2 tes callback `e6e102d` 6 Des + 4 tes `upload-pdf-url` `d7b8919` 7 Des perlu re-run). | `IMPLEMENTED` |
| **Admin Web** | `web/admin-web/src/` | React, TypeScript, Vite, `@vercel/analytics`, `@vercel/speed-insights` (Neo-Brutalism) | Konsol `BUKU KITA Admin Console` di subpath `/admin/` (`vite.config.ts` `base: '/admin/'`, `outDir: 'dist/admin'`, `vercel.json`, auto same-origin `/api/v1`): Login Supabase Auth & ProtectedRoute RBAC (kotak `login-simulation-hint` / tombol 1-klik dihapus pada `LoginForm.tsx` commit `32bf68e`), Dashboard KPI, Katalog E-Book (upload cover & direct signed upload PDF `/admin/ebooks/upload-pdf-url` + live preview), Kategori, **Penulis** terhubung `/admin/authors`, Transaksi/Verifikasi + simulator pembayaran, Keuangan, Analitik, SPK SAW, Pelanggan, Pengaturan, serta telemetri `@vercel/analytics` & `@vercel/speed-insights` (8 Des); `lint`, `build`, & 19/19 tes PASS (5–6 Des + 2 subtes baru `d7b8919` perlu re-run); fallback `"DATA SIMULASI"` di layanan operasional & `auth.service.ts` masih tersedia saat backend offline. | `IMPLEMENTED` (Uji E2E live `PLANNED`) |
| **Web Pengunjung** | `web/pengunjung-web/src/` | React, TypeScript, Vite, React Router, `gsap`, `motion`, `pdfjs-dist`, `@vercel/analytics`, `@vercel/speed-insights` | Etalase `BUKU KITA` **13 rute lengkap** (`Home` + `AppDownloadSection` unduh APK Android & QR menggantikan `PromotionalSection`, `Catalog`, `Recommendations`, `BookDetail` + ulasan, `Cart`, `Checkout`, `DemoQrisScanner`, `Login`, `Register`, `Library` + PDF canvas `pdfjs-dist` tanpa `LibraryAccessRulesCard`, `Account`, `Orders`, `OrderDetail`), `MobileBottomNav`, sistem animasi intro/transisi halaman `src/components/transition/` (`gsap`), telemetri `@vercel/analytics` & `@vercel/speed-insights` (8 Des), perbaikan layout Login/Register (7 Des) & pagination katalog (13 Des), 4 env opsional APK `VITE_ANDROID_APK_*`, timeout API adaptif remote, `vercel.json` (`/((?!_vercel/).*)`), `ProtectedCustomerRoute`, fallback `"DATA SIMULASI"`, serta E2E simulasi 18/18 & live 15/15 PASS (2 Des 2026). | `IMPLEMENTED` |
| **Mobile App** | `mobile/ebook_store/lib/` | Flutter, Dart, Riverpod, Dio, `pdfrx`, `flutter_secure_storage` | Aplikasi `BUKU KITA` **10 modul fitur** (`splash`, `auth` + guest guard + `RegisterVerificationDialog` + session expiry auto-refresh di `dio_client.dart`, `home`, `catalog`, `recommendations`, `reviews`, `cart`, `checkout` + `QrMatrixEncoder` + `DemoQrisPaySheet`, `library` dengan in-app PDF reader `pdfrx`, simpan progres baca lokal `reader_local_datasource.dart`, & wishlist, `profile_transactions`); seluruh datasource default terhubung remote REST API/Supabase (`api_config.dart`); kini **26 file `*_test.dart`** (+ `test/helpers/test_fakes.dart`; verifikasi terakhir 5–6 Des: `flutter analyze` 0 isu & 24 file / 136/136 PASS sebelum +2 file `a71bdbc` ditambahkan). | `IMPLEMENTED` (Re-run 26 file & Uji E2E live perangkat `PLANNED`) |
| **Modul SPK SAW** | `backend/src/services/saw.service.ts` dan `modules/recommendations/` | TypeScript pure engine, tabel `saw_criteria`, Excel & Python proof | Berjalan 100% di backend (`ADR-0002`); validasi bobot `Σw = 1.0`, normalisasi `BENEFIT`/`COST` tahan edge-case `0`, presisi penuh, tie-breaker deterministik Judul A-Z dan ID A-Z, isolasi penuh dari transaksi, serta tervalidasi pada data aktual DB live melalui [`datasets/saw/dataset_saw.xlsx`](../../datasets/saw/dataset_saw.xlsx) & [`notebooks/saw/index.ipynb`](../../notebooks/saw/index.ipynb) (11 Des 2026). | `IMPLEMENTED` (Kriteria final menunggu Keputusan #9) |

---

## 2. Ringkasan Audit Database

Sumber verifikasi langsung: [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma), [`20261116000000_init/migration.sql`](../../backend/prisma/migrations/20261116000000_init/migration.sql), [`20261126000000_add_saw_criteria/migration.sql`](../../backend/prisma/migrations/20261126000000_add_saw_criteria/migration.sql), [`20261203000000_add_ebook_reviews/migration.sql`](../../backend/prisma/migrations/20261203000000_add_ebook_reviews/migration.sql), dan [`20261203120000_add_authors/migration.sql`](../../backend/prisma/migrations/20261203120000_add_authors/migration.sql).

- **Total Tabel Fisik:** **12 tabel** (telah disinkronkan penuh di seluruh 5 file `.drawio` pada 10 Des 2026: `users`, `categories`, `authors`, `ebooks`, `ebook_reviews`, `orders`, `order_items`, `payments`, `transactions`, `ebook_accesses`, `audit_logs`, `saw_criteria`) melalui **4 migrasi SQL** (`20261116000000_init`, `20261126000000_add_saw_criteria`, `20261203000000_add_ebook_reviews`, `20261203120000_add_authors`).
- **Total PostgreSQL Enum:** **4 enum** (`UserRole`, `OrderStatus`, `PaymentStatus`, `SawCriterionType`).
- **Total Foreign Key:** **15 FK** (seluruhnya `ON UPDATE CASCADE`; **10 `ON DELETE RESTRICT`**, **4 `ON DELETE CASCADE`** pada `order_items.order_id`, `payments.order_id`, `ebook_reviews.ebook_id`, `ebook_reviews.user_id`, dan **1 `ON DELETE SET NULL`** pada `audit_logs.actor_id`).
- **Composite Unique Constraints Kritis:** **3 constraint** — `order_items(order_id, ebook_id)`, `ebook_accesses(user_id, ebook_id)`, dan `ebook_reviews(user_id, ebook_id)`.
- **Domain Integrity CHECK Constraints:** **8 constraint** (`ebooks.price >= 0`, `ebooks.rating_avg BETWEEN 0 AND 5`, `ebooks.sales_count >= 0`, `orders.total_amount >= 0`, `order_items.unit_price >= 0`, `payments.amount > 0`, `transactions.amount > 0`, dan `ebook_reviews.rating BETWEEN 1 AND 5`).
- **Normalisasi:** Memenuhi **3NF** (dan BCNF pada mayoritas tabel entitas inti) dengan 5 denormalisasi terkontrol yang terjustifikasi (`order_items.unit_price`/`orders.total_amount`, `ebooks.sales_count`, `ebooks.rating_avg`, `ebooks.author` legacy string, dan `transactions.user_id`).

---

## 3. Hasil Design Refinement, Layout Optimization, dan Penambahan Halaman

### A. Perbandingan Kuantitatif Sebelum vs Sesudah Refinement

| Metrik Kualitas Visual & Teknis | Sebelum Refinement (43 Halaman) | Sesudah Refinement (44 Halaman) | Keterangan |
|---|---:|---:|---|
| Jumlah File `.drawio` | 5 file | **5 file** | Struktur kategori tetap terjaga |
| Jumlah Halaman Editable | 43 halaman | **44 halaman** | +1 halaman baru: `Combined Actor Business Flowchart` |
| Total Vertices / Edges | 780 / 732 | **1785 / 842** *(per sinkronisasi 12 tabel 10 Des 2026)* | Termasuk **Native Draw.io ER Table** (`shape=table`/`tableRow`/`partialRectangle`) pada Logical ERD Martin, Physical ERD PostgreSQL, dan SAW Database Relationship, ditambah UML Activation Bars & 5 swimlane Combined Flowchart |
| Sheet Lama / Duplikat / Tidak Digunakan | Tidak diaudit | **0 sheet tersisa** | Audit menyeluruh seluruh 5 file `.drawio` & repositori: seluruh 44 halaman aktif unik; desain kotak HTML lama pada Logical ERD, Physical ERD, dan SAW DB telah diganti langsung di tempat (*in-place*) |
| Teks Padat / Terpotong (*Cramped Text*) | 8 sel (7 BPMN, 1 Chen ERD) | **0 sel** | 100% teratasi via label eksternal BPMN dan ukuran diamond memadai |
| Konektor Menembus Objek (*Edge Crossings*) | 40 konektor | **0 konektor** | 100% teratasi via port anchoring (`exitX/Y`, `entryX/Y`) & koridor routing |
| Tanda Hubung Berlebihan (` - ` / ` — `) | 132 kemunculan | **0 kemunculan** | Seluruh nama halaman, judul, subjudul, dan label dirapikan (istilah resmi seperti `E-Book` & `Crow's Foot` dipertahankan) |
| UML Sequence Activation Bars | 0 dari 6 Sequence Diagram | **6 dari 6 Sequence Diagram** | Seluruh Sequence Diagram (UML & SAW) kini memiliki Activation Bar proporsional |
| Excess Bottom Whitespace (`padB > 85px`) | 5 halaman (`119–267 px`) | **0 halaman (`45–54 px`)** | Auto-fit canvas dengan margin seimbang `45–54 px` |

### B. Rincian Perbaikan per Kategori

1. **`01-business-process/business-process.drawio` (8 halaman — 7 disempurnakan + 1 baru):**
   - Menambahkan halaman **`Combined Actor Business Flowchart`** dengan 5 swimlane vertikal (`Pengunjung`, `Pelanggan`, `Sistem E-Commerce`, `Payment Gateway Xendit`, `Admin` paralel independen), 5 tahap utama, dan 7 percabangan keputusan alternatif (`Login Berhasil?`, `E-Book Tersedia?`, `Data Pesanan Valid?`, `Status Pembayaran?`, `Pesanan Kedaluwarsa?`, `Pemberian Akses Berhasil?`, `Memiliki Akses dan !isRevoked?`).
   - Memperlebar gutter horizontal `Business Process Overview` (`75–90 px`) dan meluruskan seluruh konektor vertikal lintas-lane (`getUser`, `Baca ebooks dan saw_criteria`, `Atomic Tx`, `Request QRIS`, `Webhook Status`, `createSignedUrl`).
   - Memperbaiki label event BPMN 2.0 agar ditempatkan di luar lingkaran event, memindahkan label gateway (`Lunas?`, `Status Webhook?`) ke atas belah ketupat (`label_above=True`), memperlebar jarak antar-task (`115 px`), dan meluruskan Message Flow `GET /access-url` secara ortogonal.
2. **`02-uml/uml-diagrams.drawio` (15 halaman diperbaiki):**
   - Menambahkan **UML Activation Bars** (`width=12px`) beserta jarak kolom minimal `305 px` dan jarak vertikal `58 px` pada seluruh 5 Sequence Diagram agar header fragment `alt`/`opt`/`else` tidak pernah menyentuh label pesan pertama.
   - Menghilangkan seluruh 18 konektor yang menembus objek pada `Use Case Diagram`, `Admin Activity Diagram`, `Class Diagram`, `Component Diagram`, dan `Deployment Diagram`, serta merapikan koridor `UC-09 -> Verifikasi JWT` agar berjalan rapi di bawah `UC-11` dan sejajar di koridor kanan (`x=1092`).
   - Memperlebar gutter horizontal `Class Diagram` menjadi `90 px`, menyelaraskan konektor horizontal (`OrderItem <-> Ebook <-> Category`), dan meluruskan posisi kelas Service tepat di bawah entitas target.
3. **`03-database/database-diagrams.drawio` (5 halaman diperbaiki):**
   - Meningkatkan **`Logical ERD Martin Crow's Foot`** (`Key | Atribut | Tipe Logis`) dan **`Physical ERD PostgreSQL`** (`Key/Idx | Kolom | Tipe & Constraint SQL`) dari kotak HTML tunggal lama menjadi **Native Draw.io ER Table** (`shape=table` + `shape=tableRow` + 3 kolom `partialRectangle` editable per sel), menggantikan desain lama langsung di tempat tanpa menyisakan sheet lama.
   - Memperlebar jarak horizontal antartabel pada `Physical ERD PostgreSQL` menjadi `120 px`, meluruskan seluruh relasi FK horizontal, memberi margin kiri `85 px` agar koridor luar `users -> ebook_accesses` tidak pernah terpotong, dan memangkas ruang kosong bawah menjadi `48–53 px`.
4. **`04-system-architecture/architecture-diagrams.drawio` (9 halaman diperbaiki):**
   - Menghilangkan seluruh 15 crossing pada `System Architecture Overview`, `DFD Level 0`, `DFD Level 1`, `Data Flow and Integration`, dan `External System Integration`.
   - Memisahkan koridor label `Insert Payment` dan `Update Order` pada `DFD Level 0`, menyempurnakan routing ortogonal ber-waypoint pada `Payment Lifecycle` (`State Machine A` & `State Machine B`), dan memperketat canvas `E-Book Access Process` (`padB=45 px`).
5. **`05-spk/spk-saw.drawio` (7 halaman diperbaiki):**
   - Meningkatkan **`SAW Database Relationship`** (`saw_criteria`, `ebooks`, `categories`) menjadi **Native Draw.io ER Table** 3 kolom (`Key/Idx | Kolom | Tipe SQL`) dengan gutter `135–145 px` dan konektor horizontal sejajar sempurna, menggantikan kotak HTML lama secara langsung di tempat.
   - Menambahkan **UML Activation Bars** pada `SAW Sequence Diagram`, menghilangkan seluruh 5 crossing pada `SAW System Architecture`, dan memangkas ruang kosong bawah `SAW Database Relationship` menjadi `45 px`.

---

## 4. Diagram yang Tidak Dibuat dan Alasannya

1. **DFD Level 2** — Dekomposisi hingga DFD Level 1 (`4.1`–`6.2`) dan `SAW Data Flow` (`3.1`–`3.4`) sudah mencapai granularitas fungsi aktual.
2. **Deployment Architecture pada `04-system-architecture`** — Tidak diduplikasi; ditempatkan eksklusif di `02-uml/uml-diagrams.drawio` (`Deployment Diagram`).
3. **Activity dan Sequence SAW pada `02-uml`** — Tidak diduplikasi; ditempatkan eksklusif di `05-spk/spk-saw.drawio`.
4. **Diagram Snapshot Riwayat SAW & Entitas Terpisah `Publishers`** — *Pembaruan 10 Des 2026:* Model **`EbookReview`** dan **`Author`** (termasuk modul `reviews` & `/admin/authors`) kini sudah **`IMPLEMENTED`** di kode **maupun** seluruh 5 file `.drawio`; yang tetap `PLANNED` (belum dibuat) hanyalah diagram **Snapshot Riwayat SAW** (Keputusan #11) dan tabel terpisah **`Publishers`** (saat ini diwakili kolom `authors.affiliation`).
5. **`00-index.drawio`** — Tidak dibuat; indeks dikelola di [`README.md`](./README.md).

---

## 5. Perbedaan Implementasi Aktual vs Dokumentasi Lama (Temuan Semantik Tidak Diubah Diam-Diam)

Seluruh temuan berikut **tidak diubah secara sepihak** selama visual refinement, melainkan dicatat jujur untuk keputusan developer:

| No. | Lokasi / Artefak | Dokumentasi Lama / UI | Implementasi Aktual (Bukti Codebase) | Status Klasifikasi |
|---|---|---|---|---|
| **G-01** | `payments.provider` default DDL | `migrations/20261116000000_init/migration.sql` baris 91 menetapkan `DEFAULT 'midtrans'`. | `schema.prisma` baris 155 menetapkan `@default("xendit")` dan integrasi aktif memakai `xendit.client.ts`. | `PARTIALLY IMPLEMENTED` (Drift Migrasi) |
| **G-02** | Penulis dan Penerbit (`AuthorPublisherPage`) | `web/admin-web` memiliki modul `authors-publishers` dan `use-cases.md` menyinggung penulis terpisah. | *Pembaruan 10 Des 2026:* Model `Author` (`authors`) + relasi opsional `Ebook.authorId`, CRUD `/api/v1/admin/authors*`, integrasi `admin-web` (`author.service.ts`), **serta seluruh 5 file `.drawio`** sudah **`IMPLEMENTED`**; yang masih `PLANNED` hanya keputusan apakah `publishers` perlu tabel terpisah di luar `authors.affiliation`. | `IMPLEMENTED` (Entitas terpisah `publishers` `PLANNED`) |
| **G-03** | Struktur Tabel Pengguna dan Detail Pesanan | `docs/04-database/` lama memakai `customers`, `admins` (`password_hash`), dan `order_details`. | Implementasi aktual memakai tabel tunggal `users` (`supabase_user_id`, `UserRole`) dan `order_items`. | `IMPLEMENTED` (Dokumen lama perlu sinkronisasi) |
| **G-04** | Kontrak Endpoint Auth dan SAW | `docs/05-api/api-endpoints.md` lama menulis `/auth/register`, `/auth/login`, `/ebooks/:id/access`, `/ebooks/recommendations`. | Implementasi aktual memakai Supabase Auth + `/api/v1/auth/sync`, `/api/v1/ebooks/:id/access-url`, dan `/api/v1/recommendations/saw`. | `IMPLEMENTED` (Dokumen lama perlu sinkronisasi) |
| **G-05** | Jumlah Kriteria dan Bobot SAW | `keputusan-terbuka.md` #9 mencatat konflik 4 vs 5 kriteria. | `saw.service.ts` menyediakan default `SIMULATION_SAW_CRITERIA` 3 kriteria (`0.40/0.35/0.25`) dengan dukungan 5 field dinamis di `saw_criteria`. | `PARTIALLY IMPLEMENTED` (Menunggu Keputusan #9) |
| **G-06** | Mobile Remote Datasource dan Hosting Cloud | Roadmap Fase 3–4 merencanakan default remote mobile dan hosting backend produksi. | *Pembaruan 10 Des 2026:* Mobile `ebook_store` kini **default terhubung remote REST API & Supabase Auth** (`api_config.dart`, `IMPLEMENTED`), manifest hosting **Vercel Multi-Services** (`vercel.json`, `web/*/vercel.json`) & **Render Blueprint** (`render.yaml`) sudah **`IMPLEMENTED`**, serta **`Deployment Diagram` `.drawio`** telah disinkronkan (`IMPLEMENTED` pada 10 Des 2026); verifikasi runtime URL produksi live & keputusan final #10 tetap `PLANNED`. | `PARTIALLY IMPLEMENTED` (Mobile remote, manifest deploy & `Deployment Diagram` `IMPLEMENTED`; live produksi `PLANNED`) |
| **G-07** | Kebijakan Akses Unduhan & Arsip E-Book | Narasi konseptual menyebut "membaca atau mengunduh e-book" serta pembeli lama tetap membaca e-book terarsip. | Implementasi aktual (ADR-0006 & `ebook-access.service.ts`) mengunci akses pada **In-App PDF Reader via Signed URL sementara 300 dtk tanpa unduhan bebas**. *Catatan gap aktual (`BR-ACC-06`):* `ebook-access.service.ts` baris 30 saat ini menolak `!ebook.isActive` dengan `404`, sehingga izin baca e-book terarsip bagi pembeli lama belum aktif di backend. | `PARTIALLY IMPLEMENTED` (Signed URL 300 dtk `IMPLEMENTED`; izin baca arsip `PLANNED`) |

---

## 6. Hasil Validasi XML, Teknis, Semantik, dan Inspeksi Visual

### A. Validasi XML dan Teknis (Otomatis via `drawio_validator.py` pada 5 File Final)

| File `.drawio` | Halaman | Vertices | Edges | Cramped Text | Edge Crossings | Spaced Hyphens | XML & Bounds | Status |
|---|---:|---:|---:|---:|---:|---:|---|---|
| `01-business-process/business-process.drawio` | 8 | 229 | 233 | 0 | 0 | 0 | Valid, 0 overflow, 0 overlap (7 Flowchart + BPMN disinkronkan 10 Des 2026) | **PASS** |
| `02-uml/uml-diagrams.drawio` | 15 | 303 | 262 | 0 | 0 | 0 | Valid, 0 overflow, 0 overlap (Use Case 3 aktor, Class 12 model, Component, Deployment, Activity & Sequence + urutan tab rapi 10 Des 2026) | **PASS** |
| `03-database/database-diagrams.drawio` | 5 | 870 | 89 | 0 | 0 | 0 | Valid, 0 overflow, 0 overlap (Seluruh 5 ERD & Analisis Normalisasi 12 tabel, 15 FK, 8 CHECK — Native ER Table) | **PASS** |
| `04-system-architecture/architecture-diagrams.drawio` | 9 | 149 | 161 | 0 | 0 | 0 | Valid, 0 overflow, 0 overlap (DFD Context/0/1 Yourdon-DeMarco + Architecture/Lifecycle/Integration 12 tabel) | **PASS** |
| `05-spk/spk-saw.drawio` | 7 | 234 | 97 | 0 | 0 | 0 | Valid, 0 overflow, 0 overlap (SAW Data Flow Yourdon-DeMarco + konsistensi Pengunjung/Pelanggan & ebook_reviews) | **PASS** |
| **Total** | **44** | **1785** | **842** | **0** | **0** | **0** | **5/5 Valid, 44/44 CLEAN, 0 sheet lama/duplikat, 0 bug guillemet `<<>>`** | **PASS** |

### B. Hasil Audit Pembersihan Sheet & Inspeksi Visual Render (Putaran 1–3)

- **Audit Pembersihan Sheet & File Lama:**
  - Seluruh repositori dipindai secara rekursif (`Get-ChildItem -Recurse -Filter "*.drawio"`): hanya terdapat tepat **5 file `.drawio` kanonik** di `docs/diagram/` (0 duplikat `.drawio`). *(Catatan jujur audit 14 Des 2026: terdapat 5 file backup tersembunyi `.$.drawio.bkp` di `docs/diagram/01..05/` yang ikut ter-commit di Git dan dapat dibersihkan terpisah.)*
  - Seluruh 44 tab halaman di dalam 5 file `.drawio` dipindai XML-nya: **0 sheet kosong, 0 sheet tidak digunakan, dan 0 sheet desain lama yang tertinggal**. Seluruh pembaruan desain (termasuk penggantian kotak HTML lama menjadi **Native Draw.io ER Table** pada `Logical ERD Martin Crow's Foot`, `Physical ERD PostgreSQL`, dan `SAW Database Relationship`) dilakukan secara *in-place* sehingga tidak menyisakan tab lama.
- **Metode Inspeksi Visual:** Rendering gambar PNG beresolusi tinggi (1400 px width, menggunakan font sistem `Times New Roman` `times.ttf`) langsung dari XML final kelima file `.drawio` menggunakan skrip render Python Pillow (`render_drawio_preview.py`), karena eksekusi headless Electron `draw.io.exe --export` dibatasi oleh lingkungan sandbox OS.
- **Temuan Inspeksi Visual Putaran 1–3 yang Langsung Diperbaiki:**
  1. Pada `Payment Webhook Sequence`: header `alt/else` terlalu dekat dengan pesan pertama dan lebar kolom agak rapat -> diperlebar `col_w >= 305 px`, `row_gap >= 58 px`, clearance header fragment `+40 px`.
  2. Pada `Logical ERD Martin Crow's Foot`, `Physical ERD PostgreSQL`, dan `SAW Database Relationship`: kotak tabel HTML tunggal lama diganti penuh dengan **Native Draw.io ER Table** 3 kolom editable per sel, gutter diperlebar (`120–145 px`), relasi horizontal diluruskan sejajar, dan margin kiri `Physical ERD` ditambah agar koridor `users -> ebook_accesses` bebas terpotong.
  3. Pada `DFD Level 0`: label `Insert Payment PENDING` dan `Update Status Order` bertumpuk di koridor tengah -> koridor waypoint dipisahkan (`x=770` vs `x=880`).
  4. Pada `Combined Actor Business Flowchart`: label `Ya` di lane Admin agak mepet garis pemisah lane -> digeser masuk ke `x=1506`.
  5. Pada `SAW System Architecture`: ruang antara sub-kolom layanan dan engine agak sempit untuk label `validate`/`invalidate` -> gutter diperlebar +40 px.
  6. Pada `Business Process Overview` & `BPMN Business Process`: gutter horizontal diperlebar, seluruh konektor vertikal antar-lane diluruskan, label gateway `Lunas?` & `Status Webhook?` diletakkan di atas belah ketupat (`label_above=True`), dan jalur `GET /access-url` dibuat ortogonal bersih.
  7. Pada `Use Case Diagram`, `Class Diagram`, & `Payment Lifecycle`: jalur `UC-09 -> Verifikasi JWT` dialihkan ke bawah `UC-11` dan koridor kanan (`x=1092`), gutter horizontal `Class Diagram` diperlebar menjadi `90 px` dengan kelas Service lurus vertikal, dan seluruh cabang transisi `PaymentStatus`/`OrderStatus` diberi waypoint ortogonal rapi.
- **Keterbatasan Visual yang Perlu Diketahui:**
  - Pada beberapa halaman padat seperti `DFD Level 0` (30 aliran data) dan `Physical ERD PostgreSQL` (12 tabel lengkap), ekspor untuk dokumen Word/PDF disarankan menggunakan orientasi **Landscape** (A4/A3) atau *Fit to 1 Page Wide* pada Draw.io agar teks 10 pt tetap tajam saat dicetak.
  - Ekspor native Draw.io Desktop ke PDF langsung (`draw.io.exe --export --format pdf`) dapat dijalankan langsung oleh pengguna di Windows Desktop di luar sandbox jika ingin mencetak seluruh halaman sekaligus.

### C. Validasi Semantik (12 Kriteria)

Seluruh 12 kriteria semantik tetap **PASS** tanpa perubahan makna sistem: Chen ERD konseptual murni, Martin Crow's Foot logis relasional, Physical ERD sesuai migrasi & `schema.prisma`, Use Case sesuai RBAC, Activity & Combined Actor Flowchart memiliki percabangan lengkap, Sequence memiliki Activation Bars & urutan pesan aktual, Class & Component sesuai codebase, DFD *balanced* Context -> Level 0 -> Level 1 -> SAW, `PaymentStatus` & `OrderStatus` terpisah tegas, `EbookAccess` tidak pernah diberikan sebelum pembayaran `VERIFIED/PAID`, serta modul SPK SAW terisolasi penuh dari transaksi.

---

## 7. Temuan yang Membutuhkan Keputusan Developer / Kelompok

1. **Sinkronisasi Migrasi Default `payments.provider` (Prioritas Tinggi):** Tambahkan migrasi `ALTER TABLE "payments" ALTER COLUMN "provider" SET DEFAULT 'xendit';` (G-01).
2. **Keputusan Entitas Terpisah `publishers` (Prioritas Rendah):** Seluruh 5 file `.drawio` kini telah disinkronkan penuh dari 10 tabel menjadi **12 tabel** (termasuk `authors` dan `ebook_reviews`). Tim hanya perlu memutuskan apakah `publishers` memerlukan tabel terpisah di luar `authors.affiliation`.
3. **Penguncian Keputusan Terbuka #5, #6, #7, #9, #10, #11:** Preset bobot SAW (#5), pembatasan pembeli sah & moderasi ulasan (#6–#7, model `EbookReview` sudah `IMPLEMENTED`), jumlah kriteria SAW final (#9), platform hosting backend (#10), dan snapshot historis SAW (#11).
4. **Pembaruan Dokumen Lama (`docs/04-database/` dan `docs/05-api/`):** Menyelaraskan dokumen tahap awal dengan implementasi aktual Supabase Auth, tabel `users`, dan endpoint aktif (`G-03`, `G-04`).
