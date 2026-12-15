# Modul Dashboard Admin & Laporan Penjualan (`Admin Dashboard & Sales Reporting`)

**Status Implementasi:** `[ADA]` (endpoint backend `/api/v1/admin/ping`, `/api/v1/admin/dashboard`, `/api/v1/admin/reports/sales`, `/api/v1/admin/orders*`, `/api/v1/admin/payments`, `/api/v1/admin/transactions`, `/api/v1/admin/customers*` pada `admin-routes.test.ts` — 60 tes: 56 lulus 5 Des + 4 tes `upload-pdf-url` 7 Des menunggu re-run; UI konsol Neo-Brutalism `web/admin-web` dengan `@vercel/analytics`/`@vercel/speed-insights` terhubung API + fallback `"DATA SIMULASI"`, lulus `lint`, `build`, & 19/19 tes 5–6 Des + 2 subtes 7 Des; manifest deploy `/admin` tersedia) | `[RENCANA]` (re-run tes 6–13 Des, uji E2E live penuh `admin-web`, & verifikasi runtime URL produksi).

---

## A. Ringkasan Modul

- **Cakupan:** Admin Dashboard Module dan Sales Reporting Module.
- **Status:** `[ADA]` (backend + `web/admin-web`; uji E2E live penuh `[RENCANA]`).
- **Tujuan Modul:** Menyediakan ringkasan metrik operasional toko e-book serta laporan penjualan periodik (harian/bulanan dan e-book terlaris) khusus untuk role `ADMIN` berdasarkan data transaksi resmi di backend.
- **Aktor:** Admin.
- **Aplikasi Target:** `web/admin-web`, `backend/`.

---

## B. Arsitektur Modul

```mermaid
flowchart LR
    AdminWeb["Admin Web (React + TypeScript + Vite)"]
    Express["Backend Express (authorize('ADMIN') + Aggregation Service)"]
    DB["PostgreSQL Supabase (orders, order_items, payments, transactions, ebooks, users)"]

    AdminWeb -->|"GET /admin/ping [ADA], /admin/dashboard, /admin/reports/sales"| Express
    Express -->|"Verifikasi JWT + Role ADMIN"| Express
    Express -->|"Prisma _count, _sum, groupBy (Hanya PAID / Transaction)"| DB
```

- Seluruh agregasi metrik dilakukan di backend menggunakan Prisma (`_count`, `_sum`, `groupBy`).
- Otorisasi wajib ditegakkan di backend (`authorize('ADMIN')`); menyembunyikan menu di `web/admin-web` tidak dianggap kontrol keamanan.

---

## C. Model Data (`backend/prisma/schema.prisma`)

Modul ini **tidak menambah model database baru**, melainkan mengagregasi model yang sudah `[ADA]` di `schema.prisma`:

- `Order` & `OrderItem` (status `PAID`, `PENDING`, `FAILED`, `EXPIRED`, `CANCELLED`; `totalAmount` & `unitPrice` bertipe `Decimal(12,2)`).
- `Payment` (`status`, `paymentMethod`, `paidAt`).
- `Transaction` (`amount` bertipe `Decimal(12,2)`, `recordedAt`, `transactionCode`) — sumber utama pendapatan sah.
- `Ebook` (`isActive`, `salesCount`, `title`) & `User` (`role`, `isActive`).
- `EbookAccess` (pemantauan kepemilikan/pencabutan akses).

---

## D. Endpoint API

| Endpoint | Method | Authentication | Authorization | Deskripsi | Status |
|---|---|---|---|---|---|
| `/api/v1/admin/ping` | `GET` | Bearer JWT | `ADMIN` | Uji konektivitas & otorisasi admin | `[ADA]` |
| `/api/v1/admin/dashboard` | `GET` | Bearer JWT | `ADMIN` | Ringkasan statistik operasional | `[ADA]` |
| `/api/v1/admin/reports/sales` | `GET` | Bearer JWT | `ADMIN` | Laporan penjualan (`startDate`, `endDate`, `groupBy`) | `[ADA]` |
| `/api/v1/admin/payments` | `GET` | Bearer JWT | `ADMIN` | Daftar seluruh pembayaran | `[ADA]` |
| `/api/v1/admin/transactions` | `GET` | Bearer JWT | `ADMIN` | Daftar transaksi resmi | `[ADA]` |
| `/api/v1/admin/orders` | `GET` | Bearer JWT | `ADMIN` | Daftar seluruh pesanan | `[ADA]` |
| `/api/v1/admin/customers` | `GET` | Bearer JWT | `ADMIN` | Daftar pelanggan | `[ADA]` |

### Contoh Kontrak (`GET /api/v1/admin/reports/sales` — `[ADA]`)
- **Zod Query:** `{ startDate: z.coerce.date(), endDate: z.coerce.date(), groupBy: z.enum(['day', 'month']).default('day') }` dengan validasi `startDate <= endDate`.
- **Response `200 OK` (`"DATA SIMULASI"`):**
  ```json
  {
    "success": true,
    "message": "Laporan penjualan berhasil diambil",
    "data": {
      "summary": {
        "totalRevenue": "1500000.00",
        "totalTransactions": 20,
        "totalUnitsSold": 24
      },
      "series": [
        { "period": "DATA SIMULASI - 2026-11-01", "revenue": "750000.00", "transactions": 10 }
      ]
    }
  }
  ```

---

## E. Alur Proses Bisnis

Mengacu pada `BP-A09`–`BP-A13` di [`admin-workflow.md`](../03-business-process/admin-workflow.md):

1. Admin masuk ke `web/admin-web` menggunakan Supabase Auth (`BP-A01`).
2. Frontend memanggil `GET /api/v1/admin/dashboard` atau `GET /api/v1/admin/reports/sales` dengan Bearer JWT.
3. Backend memverifikasi JWT dan `role === 'ADMIN'`.
4. Backend mengagregasi transaksi (`Transaction`) dan pesanan `PAID`, lalu mengembalikan ringkasan metrik dan seri waktu ke `admin-web`.

---

## F. Aturan Bisnis & Validasi

| ID | Aturan | Entitas | Validasi | Dampak Bila Dilanggar | Sumber | Status |
|---|---|---|---|---|---|---|
| **BR-ADM-01** | Hanya role `ADMIN` diizinkan | `User` | `authorize('ADMIN')` | `403 FORBIDDEN` | `auth.middleware.ts` | `[ADA]` |
| **BR-ADM-02** | Order non-`PAID` bukan pendapatan | `Order`, `Transaction` | Hitung pendapatan hanya dari `Transaction` / `Order.PAID` | Akurasi laporan keuangan | `business-rules.md` | `[ADA]` |
| **BR-ADM-03** | Validasi rentang tanggal laporan | Query | `startDate <= endDate` | `400 VALIDATION_ERROR` | `api-spec.yaml` | `[ADA]` |
| **BR-ADM-04** | `groupBy` hanya `day` atau `month` | Query | `z.enum(['day', 'month'])` | `400 VALIDATION_ERROR` | `api-spec.yaml` | `[ADA]` |
| **BR-ADM-05** | Data placeholder UI berlabel `"DATA SIMULASI"` | UI Admin | Konvensi `AGENTS.md` | Kejujuran status data | `AGENTS.md` | `[ADA]` aturan |

---

## G. State Machine

Modul ini bersifat **read-only agregasi** sehingga tidak memiliki state machine tersendiri; modul membaca status dari `OrderStatus`, `PaymentStatus`, `Ebook.isActive`, dan `User.isActive`.

---

## H. Penanganan Error (`docs/02-api/error-catalog.md`)

| Kode Error | HTTP | Kondisi | Pesan Aman | Status |
|---|---:|---|---|---|
| `VALIDATION_ERROR` | `400` | Format tanggal salah, `startDate > endDate`, atau `groupBy` invalid | `"Input tidak valid."` | `[ADA]` (`error.middleware.ts`) |
| `UNAUTHENTICATED` / `UNAUTHORIZED` | `401` | Token tidak ada atau kedaluwarsa | `"Autentikasi diperlukan atau sesi telah kedaluwarsa."` | `[ADA]` mekanisme |
| `FORBIDDEN` | `403` | Pengguna ber-role `CUSTOMER` mengakses endpoint `/admin/*` | `"Anda tidak memiliki hak akses untuk operasi ini."` | `[ADA]` (`auth.middleware.ts`) |

---

## I. Pertimbangan Keamanan

- Seluruh endpoint `/api/v1/admin/*` wajib memakai `authenticate` + `authorize('ADMIN')`.
- Respons dashboard/laporan tidak boleh membocorkan `storagePath` maupun data rahasia gateway.

---

## J. Integrasi dengan Modul Lain

- Mengagregasi data dari **Authentication (User)**, **E-Book Catalog**, **Order Management**, **Payment & Transaction Management**, dan **E-Book Access**.

---

## K. Ketergantungan Keputusan Terbuka

- Endpoint backend dan UI Neo-Brutalism `web/admin-web` (`/admin/`) telah selesai dibangun sesuai urutan `Backend -> Admin Web -> Mobile` (`ADR-0003`) dan `docs/01-design/ui-ux/design.md` (`[ADA]`); sisa terbuka mencakup penguncian formal merek/logo (#8) dan hosting/domain produksi final (#10) (`[RENCANA]`).

---

## L. Test Case Referensi

- `TC-AUTH-03`: Pelanggan mengakses `/api/v1/admin/*` ditolak dengan `403 Forbidden` (`[ADA]` — teruji pada `health.test.ts` & `admin-routes.test.ts`, 60 tes: 56 lulus 5 Des + 4 tes `upload-pdf-url` 7 Des menunggu re-run).

---

## M. Status Implementasi

- **`[ADA]`:** Seluruh endpoint `/api/v1/admin/ping`, `/dashboard`, `/reports/sales`, `/orders*`, `/payments`, `/transactions`, `/customers*`, middleware `authenticate` + `authorize('ADMIN')`, seluruh halaman konsol Neo-Brutalism pada `web/admin-web` (`@vercel/analytics`/`speed-insights`), serta manifest deploy `vercel.json` (`/admin`) & `web/admin-web/vercel.json`.
- **`[RENCANA]`:** Re-run suite tes pasca 7 Des, uji E2E live penuh untuk `web/admin-web`, dan verifikasi runtime URL produksi live.
