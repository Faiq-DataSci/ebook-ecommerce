# Aplikasi Web (`web/`) — E-Book E-Commerce & SPK (Metode SAW)

Direktori `web/` memuat **dua aplikasi web independen** berbasis **React 19 + TypeScript 6 + Vite 8** sesuai arsitektur proyek ([ADR-0007](../docs/adr/0007-pengunjung-web-dipertahankan.md)):

| Aplikasi | Direktori | Aktor | Desain Visual | Status | Dokumentasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Admin Web** | `web/admin-web/` | Admin (`ADMIN`) | Neo-Brutalism (3 Zona Intensitas) | `[ADA]` (UI, integrasi API, 19 test lulus) | [admin-web/README.md](./admin-web/README.md) |
| **Pengunjung Web** | `web/pengunjung-web/` | Pengunjung & Pelanggan (`CUSTOMER`) | Modern Neubrutalism | `[ADA]` (10 rute, layanan API + fallback simulasi) | [pengunjung-web/README.md](./pengunjung-web/README.md) |

---

## Perintah Cepat dari Root Monorepo

```powershell
# Admin Web
npm --prefix web/admin-web install
npm --prefix web/admin-web run dev
npm --prefix web/admin-web run lint
npm --prefix web/admin-web test
npm --prefix web/admin-web run build

# Pengunjung Web
npm --prefix web/pengunjung-web install
npm --prefix web/pengunjung-web run dev
npm --prefix web/pengunjung-web run lint
npm --prefix web/pengunjung-web run typecheck
npm --prefix web/pengunjung-web run build
```

> **Aturan Keamanan:** Dilarang menaruh `SUPABASE_SERVICE_ROLE_KEY`, secret webhook, atau kunci server payment gateway ke variabel `VITE_*`. Otorisasi peran (`ADMIN` / `CUSTOMER`) dan perhitungan SPK SAW tetap ditegakkan di sisi `backend/`.
