# Struktur Proyek Monorepo (`Project Structure`)

**Status:** `[ADA]` (seluruh struktur monorepo, modul backend, admin-web, pengunjung-web, mobile, desain FigCraft, & skrip keamanan)  
**Referensi Utama:** [`AGENTS.md`](../../AGENTS.md), [`mobile/AGENTS.md`](../../mobile/AGENTS.md), [`docs/docs-proyek-ebook-ecommerce.md`](../docs-proyek-ebook-ecommerce.md).

---

## 1. Pohon Direktori Root Monorepo (`[ADA]`)

```text
ebook-ecommerce/
├── AGENTS.md                  # Panduan & aturan mutlak agen/pengembangan [ADA]
├── CHANGELOG.md               # Catatan perubahan proyek [ADA]
├── CONTRIBUTING.md            # Aturan branching, commit, & PR [ADA]
├── SECURITY.md                # Kebijakan pelaporan keamanan [ADA]
├── README.md                  # Ringkasan proyek [ADA]
├── .editorconfig              # Konfigurasi format editor [ADA]
├── .gitignore                 # Abaikan .env, node_modules, dist, keystore [ADA]
├── .githooks/                 # Git hook lokal (pre-commit) [ADA]
├── .github/                   # Template & konfigurasi GitHub [ADA]
├── backend/                   # REST API Express 5 + TypeScript + Prisma 7 + Vitest [ADA]
├── web/
│   ├── README.md              # Indeks aplikasi web [ADA]
│   ├── admin-web/             # Dashboard Admin (React 19 + TS 6 + Vite 8, Neo-Brutalism) [ADA]
│   └── pengunjung-web/        # Etalase Pengunjung (React 19 + TS 6 + Vite 8, Neubrutalism) [ADA]
├── mobile/
│   ├── AGENTS.md              # Aturan khusus mobile Flutter [ADA]
│   ├── README.md              # Ringkasan direktori mobile [ADA]
│   └── ebook_store/           # Aplikasi Android (Flutter + Riverpod + Dio + pdfrx) [ADA]
├── design/                    # 3 file FigCraft (.figcraft) & 59 preview PNG lintas platform [ADA]
├── scripts/                   # Skrip utilitas repository (security-check.mjs) [ADA]
└── docs/                      # Dokumentasi sistem terstruktur [ADA]
```

---

## 2. Struktur Detail `backend/` (`[ADA]`)

- `src/app.ts` & `src/server.ts`: Konfigurasi Express 5, middleware keamanan, mounting router `/api/v1/*`, dan entry point server.
- `src/config/`: `env.ts` (validasi Zod env), `prisma.ts` (`PrismaPg` + `Pool`), `supabase.ts` (klien Supabase).
- `src/generated/prisma/`: Prisma Client hasil `npx prisma generate`.
- `src/integrations/`:
  - `payment/xendit.client.ts`: Adapter pembuatan Dynamic QRIS Xendit.
  - `storage/supabase-storage.ts`: Helper bucket privat (`ebooks-private`) dan *signed URL* PDF.
- `src/middlewares/`: `auth.middleware.ts`, `error.middleware.ts`, `not-found.middleware.ts`, `rate-limit.middleware.ts`, `security.middleware.ts`, `upload.middleware.ts`, `validate.middleware.ts`.
- `src/modules/`: Arsitektur modular per domain (`controller`, `routes`, `schema`, `service`, `repository`):
  - `admin/` (beserta `repositories/` untuk author, category, customer, dashboard, ebook, saw, transaction)
  - `auth/`, `catalog/`, `ebook-access/`, `orders/`, `payments/`, `recommendations/`, `reviews/`, `transactions/`, `users/`
- `src/services/saw.service.ts`: Engine perhitungan SPK SAW (*backend-only*).
- `src/utils/`: `app-error.ts`, `audit-logger.ts`, `response.ts`, `ttl-cache.ts`.
- `prisma/`: `schema.prisma` (12 model), `migrations/` (`20261116000000_init/`, `20261126000000_add_saw_criteria/`, `20261203000000_add_ebook_reviews/`, `20261203120000_add_authors/`), `seed.ts`, `seed-data.ts`.
- `scripts/verify-cloud-live.ts`: Skrip verifikasi konektivitas live Supabase & Xendit (`npm run test:cloud`).
- `tests/`: **21 file test Vitest** (`health.test.ts`, 13 file di `tests/unit/`, 7 file di `tests/integration/`).

---

## 3. Struktur `web/` & `mobile/` (`[ADA]`)

- **`web/admin-web/`:**
  - `src/app/` (`layouts/`, `navigation/`, `hooks/`, `providers/`, `router/`), `src/features/` (`authentication`, `dashboard`, `ebooks`, `categories`, `authors-publishers`, `transactions`, `finance`, `analytics`, `spk-recommendations`, `system-management`), `src/services/` (`api/`, `supabase/`), `src/shared/`, `src/styles/`, dan `scripts/` (`test-auth.mjs`, `test-catalog-service.mjs`).
- **`web/pengunjung-web/`:**
  - `src/app/` (`App.tsx`, `router.tsx` — 13 rute, `providers/`), `src/components/` (termasuk `MobileBottomNav.tsx`), `src/features/` (`home`, `catalog`, `recommendations`, `book-detail`, `cart`, `checkout`, `auth`, `library` + `PdfPageCanvas.tsx`, `orders`), `src/services/` (`api/`, `auth/book/order/payment/review/demoQris.service.ts`), `src/data/`, `src/hooks/`, `src/types/`, `src/utils/` (termasuk `decodeQrFromImage.ts`), `src/constants/`, `src/styles/`.
- **`mobile/ebook_store/`:**
  - `lib/app/`, `lib/core/` (`config/api_config.dart`, `network/dio_client.dart`, `widgets/storefront_*.dart`), `lib/theme/`, dan `lib/features/` (**10 modul**: `splash`, `auth`, `home`, `catalog`, `recommendations`, `reviews`, `cart`, `checkout`, `library`, `profile_transactions`), serta `test/` (**24 file `*_test.dart`, 136 tes**).

---

## 4. Struktur `design/` & `docs/` (`[ADA]`)

- **`design/`:** `admin-web/` (21 halaman + Gabungan), `pengunjung-web/` (18 halaman + Gabungan), `mobile-app/` (20 halaman + Gabungan).
- **`docs/`:**
  - `00-project/` (requirements, project-plan, keputusan-terbuka)
  - `01-project-overview/` (ringkasan bisnis, ruang lingkup, metrik sukses)
  - `01-design/` (architecture, ERD, DFD, use case, sequence, class, UI/UX `design.md`)
  - `02-architecture/` & `02-api/` (arsitektur teknis & kontrak OpenAPI `api-spec.yaml`)
  - `03-business-process/` & `03-saw/` (alur proses bisnis & spesifikasi matematis SAW)
  - `04-database/`, `04-testing/`, & `09-testing/` (desain DB & strategi/kasus/hasil uji)
  - `05-api/` & `05-deployment/` (dokumentasi endpoint awal & panduan deployment)
  - `06-modules/`, `07-security/`, `08-development/`, `10-maintenance/`, `adr/`

---

## 5. Konvensi Penamaan File
- **Backend:** Modular `src/modules/<domain>/<domain>.{routes,controller,service,repository,schema}.ts`, middleware `kebab-case.middleware.ts`, import relatif wajib berekstensi `.js` (ESM).
- **Web (`admin-web` & `pengunjung-web`):** Komponen React `PascalCase.tsx`, utilitas/service `camelCase.ts`, fitur terkelompok di `src/features/<domain>/`.
- **Mobile (`ebook_store`):** File Dart `snake_case.dart`, arsitektur 3 lapis (`data/`, `domain/`, `presentation/`) di `lib/features/<domain>/`.
