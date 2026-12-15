# Component Diagram

**Status:** `[ADA]` (seluruh 3 aplikasi klien `BUKU KITA`, 10 modul bisnis REST API `backend/` termasuk `upload-pdf-url` & `/auth/verified`, engine SPK SAW, TTL cache, integrasi Supabase Auth/DB/Storage privat & publik, Xendit Dynamic QRIS Test Mode, serta `@vercel/analytics` & `@vercel/speed-insights`) | `[RENCANA]` (verifikasi runtime produksi live, kunci produksi live Xendit, uji E2E live `admin-web`/perangkat `mobile`, audit penetrasi live & RLS detail Supabase).

Dokumen ini memodelkan arsitektur komponen tingkat tinggi sistem **E-Book Store** dan menegaskan batas tanggung jawab keamanan tiap komponen.

> **Keterangan Singkatan:** **REST** = *Representational State Transfer*; **API** = *Application Programming Interface*; **JWT** = *JSON Web Token*; **RBAC** = *Role-Based Access Control*; **SAW** = *Simple Additive Weighting*; **ESM** = *ECMAScript Modules*; **PDF** = *Portable Document Format*; **HTTPS** = *Hypertext Transfer Protocol Secure*.

---

## 1. Diagram Komponen Sistem (`[ADA]` Implementasi Penuh / `[RENCANA]` Produksi Live)

**Deskripsi:** Hubungan antara tiga aplikasi klien (`mobile/ebook_store`, `web/pengunjung-web`, `web/admin-web`), layanan terpusat `backend/`, serta layanan eksternal (**Supabase Auth**, **PostgreSQL Supabase**, **Supabase Storage privat & publik**, dan **Xendit Payment Gateway**).

```mermaid
flowchart TB
    subgraph Clients["Lapisan Klien (Presentasi) [ADA]"]
        MOB["Mobile Pelanggan<br/>mobile/ebook_store<br/>(Flutter + Riverpod + Dio + pdfrx, 10 Modul)<br/>[ADA]"]
        PWEB["Portal Web Pelanggan<br/>web/pengunjung-web<br/>(React + TS + Vite + gsap + pdfjs-dist + Vercel Analytics, 13 Rute)<br/>[ADA]"]
        AWEB["Admin Web<br/>web/admin-web<br/>(React + TS + Vite + Vercel Analytics, Neo-Brutalism /admin/)<br/>[ADA]"]
    end

    subgraph Backend["Lapisan Backend Terpusat (backend/ — Node.js + Express 5 + TS + Zod + Prisma 7 ESM) [ADA]"]
        MW["Middleware Keamanan & Auth Callback<br/>(Helmet, CORS, Rate Limit, Sanitize, No-Store, Zod, JWT/RBAC, /auth/verified)<br/>[ADA]"]
        API_BUS["10 Modul Bisnis REST API + TTL Cache & AuditLog<br/>(Auth, Users, Catalog, Reviews, Orders, Payments, Access, Transactions, Admin CRUD)<br/>[ADA]"]
        SAW_ENG["SPK SAW Engine<br/>(Pure Function + Validasi Bobot + saw_criteria)<br/>[ADA - Backend-Only]"]
        STOR_H["Storage Helper, Signed Upload URL & Signed URL Issuer<br/>(ebooks-private 300s & ebook-covers)<br/>[ADA]"]
    end

    subgraph External["Layanan Data, Autentikasi & Pembayaran"]
        SAUTH["Supabase Auth<br/>(Penerbit Sesi & JWT)<br/>[ADA]"]
        PGDB[("PostgreSQL Supabase<br/>(Prisma 7 — 12 Tabel, 4 Migrasi SQL)<br/>[ADA]")]
        SSTOR["Supabase Storage<br/>Bucket Privat (ebooks-private) & Publik (ebook-covers)<br/>[ADA]"]
        PAYGW["Payment Gateway<br/>(Xendit Dynamic QRIS)<br/>[ADA: Test Mode | RENCANA: Prod Live]"]
    end

    MOB -->|"HTTPS REST + Bearer JWT"| MW
    PWEB -->|"HTTPS REST + Bearer JWT"| MW
    AWEB -->|"HTTPS REST + Bearer JWT (ADMIN)"| MW

    MOB -.->|"Login / Refresh Token"| SAUTH
    PWEB -.->|"Login / Sesi"| SAUTH
    AWEB -.->|"Login / Refresh Token"| SAUTH

    MW --> API_BUS
    API_BUS --> SAW_ENG
    API_BUS --> STOR_H

    MW -->|"Verifikasi JWT"| SAUTH
    API_BUS -->|"Prisma ORM"| PGDB
    SAW_ENG -->|"Baca Bobot & Ebook"| PGDB
    STOR_H -->|"Service Role Key (Server-Only)"| SSTOR
    API_BUS -->|"Buat Dynamic QRIS / Sync"| PAYGW
    PAYGW -->|"Webhook + Signature"| API_BUS

    MOB -.->|"Stream PDF via Signed URL (300s)"| SSTOR
    PWEB -.->|"Stream PDF via Signed URL (300s)"| SSTOR
    AWEB -.->|"Direct Upload PDF via Signed Upload URL"| SSTOR
```

**Legenda:**
- Garis solid (`-->`): Alur kontrol utama melalui Backend Express.
- Garis putus-putus (`-.->`): Alur login langsung ke Supabase Auth oleh klien atau pembacaan stream PDF menggunakan *signed URL* sementara yang diterbitkan backend.

---

## 2. Batas Tanggung Jawab Masing-Masing Komponen

| Komponen | Status Aktual | Tanggung Jawab Utama | Batasan Mutlak (Dilarang) |
|---|---|---|---|
| **`mobile/ebook_store`** (Flutter + Riverpod + Dio + `pdfrx`, Android) | `[ADA]` (10 modul, default remote, 26 file tes; E2E perangkat `[RENCANA]`) | Autentikasi pelanggan via Supabase Auth (+ `RegisterVerificationDialog` & auto-refresh 401), penjelajahan katalog, ulasan, rekomendasi SAW, keranjang, checkout QRIS, riwayat, dan *in-app PDF reader* (`pdfrx` + progres lokal). | Dilarang menghitung skor SAW, dilarang menyimpan *service role key* / secret, dilarang mengakses database langsung. |
| **`web/pengunjung-web`** (React + TypeScript + Vite + `gsap` + `pdfjs-dist`) | `[ADA]` (13 rute penuh, TypeScript 100%, `@vercel/analytics` & `@vercel/speed-insights`) | Portal web pelanggan untuk katalog, ulasan, rekomendasi SAW, keranjang, pembelian QRIS, unduh APK, dan *in-app reader* (`pdfjs-dist`, Keputusan #1 `[ADA]`). | Dilarang menaruh secret di `VITE_*`, dilarang menghitung SAW atau mengakses bucket privat langsung. |
| **`web/admin-web`** (React + TypeScript + Vite, Neo-Brutalism `/admin/`) | `[ADA]` (konsol lengkap, `@vercel/analytics` & `@vercel/speed-insights`; E2E live `[RENCANA]`) | Antarmuka manajemen katalog, direct signed upload PDF (`upload-pdf-url`), cover, kategori, penulis, pelanggan, pemantauan order/payment/transaksi, simulasi bayar, laporan, dan bobot SAW. | Penyembunyian menu UI hanya kosmetik; dilarang mengandalkan validasi klien tanpa verifikasi `ADMIN` di backend. |
| **`backend/`** (Express 5 + TS + Zod + Prisma 7 ESM) | `[ADA]` (10 modul bisnis, TTL cache, `AuditLog`, `/auth/verified`, 21 file Vitest / 191 kasus) | **Single source of truth** untuk otorisasi JWT & RBAC, validasi Zod, `helmet`/`rate-limit`/`sanitize`/`no-store`, transaksi DB atomik, jalur gratis Rp 0, verifikasi webhook Xendit, kalkulasi SAW, dan penerbitan *signed URL*. | Tidak mengekspos `storagePath` mentah atau `stack trace` error internal ke klien publik. |
| **Supabase Auth** | `[ADA]` (integrasi live terverifikasi `test:cloud` & `/auth/verified`) | Mengelola registrasi, verifikasi email, login, dan penerbitan JWT pengguna. | Tidak menentukan otorisasi bisnis internal tanpa pengecekan `User.role` & `User.isActive` di backend. |
| **PostgreSQL Supabase** | `[ADA]` (`schema.prisma` 12 model, 4 enum, 4 migrasi SQL, 8 CHECK, seed) | Penyimpanan persisten 12 tabel relasional (`users`, `categories`, `authors`, `ebooks`, `ebook_reviews`, `orders`, `order_items`, `payments`, `transactions`, `ebook_accesses`, `audit_logs`, `saw_criteria`). | Tidak boleh diakses langsung oleh klien (mobile/web) melewati backend API. |
| **Supabase Storage** | `[ADA]` (2 bucket: privat `ebooks-private` & publik `ebook-covers`, live terverifikasi `test:cloud`) | Menyimpan file PDF e-book secara **privat** (maks 25 MB, `%PDF-`, TTL 300s) serta gambar sampul di bucket publik `ebook-covers` (maks 5 MB). | Dilarang menyetel bucket PDF sebagai publik; akses baca hanya via *signed URL* sementara *(gap `BR-ACC-06` `[RENCANA]`)*. |
| **Payment Gateway (Xendit QRIS)** | `[ADA]` (Test Mode + Demo QRIS; kunci produksi live `[RENCANA]`) | Memproses pembayaran Dynamic QRIS nyata dan mengirim notifikasi status via webhook bertanda tangan (`x-callback-token` / HMAC-SHA512). | Status dari klien tidak dipercaya; perubahan `Order -> PAID` hanya sah dari verifikasi backend/webhook. |
