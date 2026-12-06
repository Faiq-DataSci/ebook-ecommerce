import crypto from 'node:crypto'
import type { Request, Response } from 'express'

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/**
 * Halaman konfirmasi verifikasi email Supabase Auth untuk rute `GET /` dan
 * `GET /auth/verified`.
 *
 * Ketika Supabase mengarahkan pengguna kembali ke Site URL (`http://localhost:3000`
 * atau `/auth/verified`) setelah mengklik tautan Gmail, halaman ini:
 * 1. Membaca status callback dari query string maupun URL hash fragment
 *    (`#access_token=...`, `#error=...`, `?code=...`).
 * 2. Menyingkirkan token sensitif dari address bar (`history.replaceState`).
 * 3. Secara otomatis menyinkronkan profil pengguna ke PostgreSQL melalui
 *    `POST /api/v1/auth/sync` bila `access_token` tersedia.
 * 4. Menampilkan status verifikasi ramah pengguna (gaya Neo-Brutalism BUKUKITA)
 *    alih-alih JSON 404 `Endpoint GET / tidak ditemukan`.
 */
export function renderAuthCallbackPage(req: Request, res: Response): void {
  const nonce = crypto.randomBytes(16).toString('base64')
  const queryError =
    typeof req.query.error === 'string' ? req.query.error.trim() : ''
  const queryErrorCode =
    typeof req.query.error_code === 'string' ? req.query.error_code.trim() : ''
  const queryErrorDescription =
    typeof req.query.error_description === 'string'
      ? req.query.error_description.trim()
      : ''
  const queryCode =
    typeof req.query.code === 'string' ? req.query.code.trim() : ''
  const queryType =
    typeof req.query.type === 'string' ? req.query.type.trim() : ''

  const hasInitialError = Boolean(queryError || queryErrorCode)
  const isVerifiedPath = req.path === '/auth/verified' || Boolean(queryCode || queryType)

  const initialBadge = hasInitialError
    ? 'VERIFIKASI GAGAL'
    : isVerifiedPath
      ? 'EMAIL TERVERIFIKASI'
      : 'BUKUKITA AUTH PORTAL'
  const initialTitle = hasInitialError
    ? 'Tautan Verifikasi Tidak Valid'
    : isVerifiedPath
      ? 'Email Berhasil Diverifikasi!'
      : 'Server BUKUKITA Aktif'
  const initialMessage = hasInitialError
    ? escapeHtml(
        queryErrorDescription ||
          'Tautan verifikasi email sudah kedaluwarsa atau pernah digunakan. Silakan minta tautan baru dari aplikasi BUKUKITA atau langsung coba masuk.',
      )
    : isVerifiedPath
      ? 'Akun pelanggan Anda telah dikonfirmasi. Silakan kembali ke aplikasi mobile BUKUKITA, lalu masuk menggunakan email dan kata sandi yang baru Anda daftarkan.'
      : 'Backend E-Book Store siap melayani aplikasi mobile & web. Jika Anda baru mengklik tautan verifikasi email dari Gmail, status verifikasi akan diproses otomatis di halaman ini.'
  const initialCardTone = hasInitialError
    ? 'tone-error'
    : isVerifiedPath
      ? 'tone-success'
      : 'tone-info'

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader(
    'Content-Security-Policy',
    `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  )
  res.status(200).type('html').send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verifikasi Akun — BUKUKITA</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background-color: #f8f5ee;
      background-image:
        linear-gradient(to right, rgba(0, 0, 0, 0.05) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(0, 0, 0, 0.05) 1px, transparent 1px);
      background-size: 24px 24px;
      color: #111111;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .card {
      width: 100%;
      max-width: 460px;
      background: #ffffff;
      border: 3px solid #111111;
      box-shadow: 6px 6px 0 #111111;
      padding: 24px;
    }
    .brand {
      display: inline-block;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.08em;
      padding: 4px 10px;
      border: 2px solid #111111;
      background: #ffe03b;
      margin-bottom: 16px;
    }
    .status-box {
      border: 2px solid #111111;
      padding: 16px;
      margin-bottom: 16px;
    }
    .tone-success { background: #a8f0c6; }
    .tone-error { background: #ffb3c1; }
    .tone-info { background: #d9ecff; }
    .badge {
      display: inline-block;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.06em;
      padding: 3px 8px;
      background: #111111;
      color: #ffffff;
      margin-bottom: 10px;
    }
    h1 {
      font-size: 22px;
      font-weight: 900;
      line-height: 1.25;
      margin-bottom: 8px;
    }
    p {
      font-size: 14px;
      line-height: 1.55;
      color: #1f1f1f;
    }
    .sync-note {
      display: none;
      margin-top: 12px;
      padding: 10px 12px;
      background: #ffffff;
      border: 2px solid #111111;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      font-weight: 700;
    }
    .steps {
      border: 2px solid #111111;
      background: #f8f5ee;
      padding: 14px 16px;
      margin-bottom: 16px;
    }
    .steps-title {
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.04em;
      margin-bottom: 8px;
    }
    .steps ol {
      padding-left: 18px;
      font-size: 13px;
      line-height: 1.6;
    }
    .footer {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      color: #555555;
      text-align: center;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="brand">BUKUKITA • E-BOOK STORE</div>
    <section id="statusBox" class="status-box ${initialCardTone}">
      <div id="statusBadge" class="badge">${initialBadge}</div>
      <h1 id="statusTitle">${initialTitle}</h1>
      <p id="statusMessage">${initialMessage}</p>
      <div id="syncNote" class="sync-note"></div>
    </section>
    <section class="steps">
      <div class="steps-title">LANGKAH SELANJUTNYA</div>
      <ol>
        <li>Tutup halaman browser ini dan kembali ke aplikasi <strong>BUKUKITA</strong> di HP Anda.</li>
        <li>Buka halaman <strong>Masuk Akun</strong>, lalu login dengan email &amp; kata sandi yang baru didaftarkan.</li>
      </ol>
    </section>
    <p class="footer">Otorisasi sesi dikelola penuh oleh Supabase Auth &amp; Backend BUKUKITA.</p>
  </main>
  <script nonce="${nonce}">
    (function () {
      var hashRaw = window.location.hash ? window.location.hash.replace(/^#/, '') : '';
      var hashParams = new URLSearchParams(hashRaw);
      var queryParams = new URLSearchParams(window.location.search);

      var errorCode = hashParams.get('error_code') || queryParams.get('error_code') || '';
      var error = hashParams.get('error') || queryParams.get('error') || '';
      var errorDesc = hashParams.get('error_description') || queryParams.get('error_description') || '';
      var accessToken = hashParams.get('access_token') || '';
      var authType = hashParams.get('type') || queryParams.get('type') || '';
      var authCode = queryParams.get('code') || '';

      var box = document.getElementById('statusBox');
      var badge = document.getElementById('statusBadge');
      var title = document.getElementById('statusTitle');
      var message = document.getElementById('statusMessage');
      var syncNote = document.getElementById('syncNote');

      function setTone(toneClass) {
        box.className = 'status-box ' + toneClass;
      }

      function cleanSensitiveUrl() {
        try {
          if (window.location.hash || window.location.search) {
            window.history.replaceState(null, document.title, window.location.pathname);
          }
        } catch (_) {}
      }

      if (error || errorCode) {
        cleanSensitiveUrl();
        setTone('tone-error');
        badge.textContent = 'VERIFIKASI GAGAL';
        title.textContent = errorCode === 'otp_expired'
          ? 'Tautan Verifikasi Sudah Kedaluwarsa'
          : 'Tautan Verifikasi Tidak Valid';
        message.textContent = errorCode === 'otp_expired'
          ? 'Tautan verifikasi email ini sudah kedaluwarsa atau pernah digunakan. Jika akun sudah terkonfirmasi, silakan langsung masuk di aplikasi BUKUKITA, atau minta kirim ulang email verifikasi.'
          : (errorDesc || 'Tautan verifikasi tidak dapat diproses. Silakan minta tautan baru di aplikasi BUKUKITA.');
        return;
      }

      if (accessToken || authCode || authType === 'signup' || authType === 'email') {
        cleanSensitiveUrl();
        setTone('tone-success');
        badge.textContent = 'EMAIL TERVERIFIKASI';
        title.textContent = 'Email Berhasil Diverifikasi!';
        message.textContent = 'Akun BUKUKITA Anda sudah aktif. Silakan kembali ke aplikasi mobile BUKUKITA, lalu masuk menggunakan email dan kata sandi Anda.';

        if (accessToken) {
          syncNote.style.display = 'block';
          syncNote.textContent = 'Menyinkronkan profil akun ke database server...';
          fetch('/api/v1/auth/sync', {
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ' + accessToken,
              'Content-Type': 'application/json'
            },
            body: '{}'
          })
            .then(function (res) {
              if (res.ok) {
                syncNote.textContent = '✓ Profil akun tersinkron ke database BUKUKITA. Siap untuk login!';
              } else {
                syncNote.textContent = '✓ Email terverifikasi. Profil akan otomatis disinkronkan saat Anda login di aplikasi.';
              }
            })
            .catch(function () {
              syncNote.textContent = '✓ Email terverifikasi. Profil akan otomatis disinkronkan saat Anda login di aplikasi.';
            });
        }
      }
    })();
  </script>
</body>
</html>`)
}
