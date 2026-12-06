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

const RAW_SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const RAW_SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const SUPABASE_AUTH_CONFIG = {
  url: RAW_SUPABASE_URL.replace(/\/+$/, ''),
  anonKey: RAW_SUPABASE_ANON_KEY,
  isConfigured: Boolean(
    RAW_SUPABASE_URL &&
      RAW_SUPABASE_ANON_KEY &&
      !RAW_SUPABASE_URL.includes('PROJECT_REF') &&
      !RAW_SUPABASE_ANON_KEY.includes('ganti_dengan'),
  ),
} as const;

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

export async function fetchAuthenticatedApi<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    timeoutMs?: number;
  },
): Promise<{ status: number; ok: boolean; body: PublicApiEnvelope<T> | null }> {
  const token = getStoredAccessToken();
  if (!token) {
    return { status: 401, ok: false, body: null };
  }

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
