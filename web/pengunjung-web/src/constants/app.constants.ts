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

const DEFAULT_ANDROID_APP_VERSION = 'v1.0.0';
const DEFAULT_ANDROID_APK_FILENAME = 'BukuKita-v1.0.0-android.apk';
const DEFAULT_ANDROID_APK_URL =
  'https://github.com/Faiq-DataSci/ebook-ecommerce/releases/download/v1.0.0/BukuKita-v1.0.0-android.apk';
const DEFAULT_ANDROID_APK_SIZE = '73,6 MB';

function resolveAndroidAppRelease() {
  const customUrl = (import.meta.env.VITE_ANDROID_APK_URL || '').trim();
  const isValidCustomUrl =
    customUrl.length > 0 &&
    (/^https?:\/\//i.test(customUrl) || customUrl.startsWith('/'));

  const downloadUrl = isValidCustomUrl ? customUrl : DEFAULT_ANDROID_APK_URL;
  const version =
    (import.meta.env.VITE_ANDROID_APP_VERSION || '').trim() ||
    DEFAULT_ANDROID_APP_VERSION;
  const fileName =
    (import.meta.env.VITE_ANDROID_APK_FILENAME || '').trim() ||
    DEFAULT_ANDROID_APK_FILENAME;
  const customSize = (import.meta.env.VITE_ANDROID_APK_SIZE || '').trim();
  const fileSize =
    customSize || (isValidCustomUrl ? null : DEFAULT_ANDROID_APK_SIZE);

  return {
    VERSION: version,
    FILE_NAME: fileName,
    DOWNLOAD_URL: downloadUrl,
    FILE_SIZE: fileSize,
    PLATFORM: 'Android (.apk)',
  } as const;
}

export const APP_CONFIG = {
  SYSTEM_NAME: 'Sistem Informasi E-Commerce E-Book',
  BRAND_NAME: 'BUKU KITA',
  SIMULATION_LABEL: 'DATA SIMULASI',
  API_BASE_URL: resolveApiBaseUrl(),
  CATALOG_PAGE_SIZE: 6,
  ANDROID_APP: resolveAndroidAppRelease(),
} as const;
