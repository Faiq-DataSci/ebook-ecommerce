function resolveApiBaseUrl(): string {
  const configured = (
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'
  ).trim();

  if (typeof window !== 'undefined') {
    const pageHost = window.location.hostname;
    const isLocalPage = pageHost === 'localhost' || pageHost === '127.0.0.1';
    const pointsToLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(
      configured,
    );

    // Saat dibuka dari HP lewat IP Wi-Fi lokal atau tunnel HTTPS, gunakan proxy relatif /api/v1
    if (!isLocalPage && pointsToLocalhost) {
      return '/api/v1';
    }
  }

  return configured.replace(/\/+$/, '');
}

export const APP_CONFIG = {
  SYSTEM_NAME: 'Sistem Informasi E-Commerce E-Book',
  BRAND_NAME: 'BUKU KITA',
  SIMULATION_LABEL: 'DATA SIMULASI',
  API_BASE_URL: resolveApiBaseUrl(),
  CATALOG_PAGE_SIZE: 6,
} as const;
