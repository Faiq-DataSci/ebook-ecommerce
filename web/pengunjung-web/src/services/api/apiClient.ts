import { APP_CONFIG } from '../../constants/app.constants';
import { API_ENDPOINTS } from './endpoints';

export interface ApiHealthStatus {
  reachable: boolean;
  checked: boolean;
  mode: 'SIMULASI_LOKAL' | 'BACKEND_TERHUBUNG';
  checkedAt: string;
}

const IS_REMOTE_API = !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(
  APP_CONFIG.API_BASE_URL,
);
const DEFAULT_HEALTH_TIMEOUT_MS = IS_REMOTE_API ? 25000 : 2500;
const DEFAULT_API_TIMEOUT_MS = IS_REMOTE_API ? 30000 : 8000;

export async function checkBackendHealth(): Promise<ApiHealthStatus> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    DEFAULT_HEALTH_TIMEOUT_MS,
  );

  try {
    const response = await fetch(`${APP_CONFIG.API_BASE_URL}${API_ENDPOINTS.HEALTH}`, {
      method: 'GET',
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    return {
      reachable: response.ok,
      checked: true,
      mode: response.ok ? 'BACKEND_TERHUBUNG' : 'SIMULASI_LOKAL',
      checkedAt: new Date().toISOString(),
    };
  } catch {
    window.clearTimeout(timeoutId);
    return {
      reachable: false,
      checked: true,
      mode: 'SIMULASI_LOKAL',
      checkedAt: new Date().toISOString(),
    };
  }
}

export interface PublicApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown>;
  message?: string;
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ path?: string; message?: string }>;
  };
}

export async function fetchPublicApi<T>(
  path: string,
  timeoutMs = DEFAULT_API_TIMEOUT_MS,
): Promise<{ status: number; ok: boolean; body: PublicApiEnvelope<T> | null }> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const response = await fetch(`${APP_CONFIG.API_BASE_URL}${cleanPath}`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    const body = (await response.json().catch(() => null)) as PublicApiEnvelope<T> | null;
    return {
      status: response.status,
      ok: response.ok,
      body,
    };
  } catch (err) {
    window.clearTimeout(timeoutId);
    throw err;
  }
}

const ACCESS_TOKEN_KEY = 'ebook_store_access_token';
const REFRESH_TOKEN_KEY = 'ebook_store_refresh_token';

function stripQuotes(raw: string): string {
  let value = raw.trim();
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

function isUsableSupabaseValue(value: string): boolean {
  const trimmed = stripQuotes(value);
  if (!trimmed) return false;
  if (
    trimmed.includes('PROJECT_REF') ||
    trimmed.includes('your-project-ref') ||
    trimmed.includes('ganti_dengan') ||
    trimmed.includes('your-public')
  ) {
    return false;
  }
  return true;
}

const RAW_SUPABASE_URL = stripQuotes(import.meta.env.VITE_SUPABASE_URL || '');
const RAW_SUPABASE_ANON_KEY = stripQuotes(
  import.meta.env.VITE_SUPABASE_ANON_KEY || '',
);

export const SUPABASE_AUTH_CONFIG = {
  url: RAW_SUPABASE_URL.replace(/\/+$/, ''),
  anonKey: RAW_SUPABASE_ANON_KEY,
  isConfigured: Boolean(
    isUsableSupabaseValue(RAW_SUPABASE_URL) &&
      isUsableSupabaseValue(RAW_SUPABASE_ANON_KEY),
  ),
} as const;

export interface ResolvedSupabaseConfig {
  url: string;
  anonKey: string;
}

let cachedSupabaseConfig: ResolvedSupabaseConfig | null =
  SUPABASE_AUTH_CONFIG.isConfigured
    ? { url: SUPABASE_AUTH_CONFIG.url, anonKey: SUPABASE_AUTH_CONFIG.anonKey }
    : null;
let inFlightPublicConfig: Promise<ResolvedSupabaseConfig | null> | null = null;

/**
 * Mengembalikan konfigurasi publik Supabase Auth dari build env (`VITE_*`),
 * atau otomatis mengambilnya dari `GET /api/v1/auth/public-config` pada backend
 * agar pengunjung-web selalu selaras dengan proyek Supabase Auth backend.
 */
export async function resolveSupabaseAuthConfig(): Promise<ResolvedSupabaseConfig | null> {
  if (cachedSupabaseConfig) {
    return cachedSupabaseConfig;
  }

  if (inFlightPublicConfig) {
    return inFlightPublicConfig;
  }

  inFlightPublicConfig = (async () => {
    try {
      const res = await fetchPublicApi<{
        supabaseUrl?: string;
        supabaseAnonKey?: string;
        isConfigured?: boolean;
      }>(API_ENDPOINTS.AUTH_PUBLIC_CONFIG);

      if (res.ok && res.body?.data) {
        const remoteUrl = stripQuotes(res.body.data.supabaseUrl || '').replace(
          /\/+$/,
          '',
        );
        const remoteAnonKey = stripQuotes(res.body.data.supabaseAnonKey || '');
        if (
          isUsableSupabaseValue(remoteUrl) &&
          isUsableSupabaseValue(remoteAnonKey)
        ) {
          cachedSupabaseConfig = { url: remoteUrl, anonKey: remoteAnonKey };
          return cachedSupabaseConfig;
        }
      }
    } catch {
      // Backend tidak terjangkau -> biarkan pemanggil menangani fallback
    }
    return null;
  })();

  try {
    return await inFlightPublicConfig;
  } finally {
    inFlightPublicConfig = null;
  }
}

export function getStoredAccessToken(): string | null {
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAccessToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function getStoredRefreshToken(): string | null {
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredRefreshToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(REFRESH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearStoredAuthTokens(): void {
  setStoredAccessToken(null);
  setStoredRefreshToken(null);
}

let inFlightRefresh: Promise<string | null> | null = null;

async function refreshAccessToken(failedToken: string): Promise<string | null> {
  const currentStored = getStoredAccessToken();
  if (currentStored && currentStored !== failedToken) {
    return currentStored;
  }

  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    const refreshToken = getStoredRefreshToken();
    if (!refreshToken) return null;

    const config = await resolveSupabaseAuthConfig();
    if (!config) return null;

    try {
      const response = await fetch(
        `${config.url}/auth/v1/token?grant_type=refresh_token`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            apikey: config.anonKey,
          },
          body: JSON.stringify({ refresh_token: refreshToken }),
        },
      );

      const data = (await response.json().catch(() => null)) as {
        access_token?: string;
        refresh_token?: string;
      } | null;

      if (!response.ok || !data?.access_token) {
        return null;
      }

      setStoredAccessToken(data.access_token);
      if (data.refresh_token) {
        setStoredRefreshToken(data.refresh_token);
      }
      return data.access_token;
    } catch {
      return null;
    }
  })();

  try {
    return await inFlightRefresh;
  } finally {
    inFlightRefresh = null;
  }
}

async function executeAuthenticatedRequest<T>(
  path: string,
  token: string,
  options?: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    timeoutMs?: number;
  },
): Promise<{ status: number; ok: boolean; body: PublicApiEnvelope<T> | null }> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    options?.timeoutMs ?? DEFAULT_API_TIMEOUT_MS,
  );

  try {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const response = await fetch(`${APP_CONFIG.API_BASE_URL}${cleanPath}`, {
      method: options?.method ?? 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    const body = (await response.json().catch(() => null)) as PublicApiEnvelope<T> | null;
    return { status: response.status, ok: response.ok, body };
  } catch (err) {
    window.clearTimeout(timeoutId);
    throw err;
  }
}

export async function fetchAuthenticatedApi<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    timeoutMs?: number;
    accessTokenOverride?: string;
    skipAutoRefresh?: boolean;
  },
): Promise<{ status: number; ok: boolean; body: PublicApiEnvelope<T> | null }> {
  const token = options?.accessTokenOverride ?? getStoredAccessToken();
  if (!token) {
    return { status: 401, ok: false, body: null };
  }

  const firstResult = await executeAuthenticatedRequest<T>(path, token, options);
  if (firstResult.status !== 401 || options?.skipAutoRefresh) {
    return firstResult;
  }

  const refreshedToken = await refreshAccessToken(token);
  if (!refreshedToken) {
    return firstResult;
  }

  return executeAuthenticatedRequest<T>(path, refreshedToken, options);
}
