import type {
  CustomerProfile,
  LoginCredentials,
  RegisterPayload,
} from '../types/user.types';
import { isValidEmail, validatePassword } from '../utils/validators';
import {
  fetchAuthenticatedApi,
  getStoredAccessToken,
  setStoredAccessToken,
  SUPABASE_AUTH_CONFIG,
} from './api/apiClient';
import { API_ENDPOINTS } from './api/endpoints';

const STORAGE_KEY = 'ebook_store_sim_customer';

const DEFAULT_DEMO_CUSTOMER: CustomerProfile = {
  id: 'cust-sim-01',
  fullName: 'Rizky Pratama (Akun Contoh)',
  email: 'pelanggan.simulasi@ebookstore.local',
  role: 'CUSTOMER',
  createdAt: '2026-10-01T08:00:00.000Z',
  isSimulation: true,
};

interface SupabaseTokenResponse {
  access_token?: string;
  user?: {
    id: string;
    email?: string;
    created_at?: string;
    app_metadata?: { role?: string };
    user_metadata?: { full_name?: string; fullName?: string };
  };
  error_description?: string;
  msg?: string;
  message?: string;
}

interface BackendSyncedUser {
  id: string;
  fullName?: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN';
  createdAt?: string;
}

async function syncBackendProfile(
  accessToken: string,
  fallbackUser: {
    id: string;
    email: string;
    fullName: string;
    createdAt: string;
  },
): Promise<CustomerProfile> {
  setStoredAccessToken(accessToken);

  try {
    const syncRes = await fetchAuthenticatedApi<BackendSyncedUser>(
      API_ENDPOINTS.AUTH_SYNC,
      {
        method: 'POST',
        body: { fullName: fallbackUser.fullName },
        timeoutMs: 25000,
      },
    );

    if (syncRes.ok && syncRes.body?.data) {
      const user = syncRes.body.data;
      if (user.role === 'ADMIN') {
        setStoredAccessToken(null);
        throw new Error(
          'Akun ini memiliki peran ADMIN. Silakan masuk melalui aplikasi Admin Web.',
        );
      }

      const profile: CustomerProfile = {
        id: user.id,
        fullName: user.fullName || fallbackUser.fullName,
        email: user.email || fallbackUser.email,
        role: 'CUSTOMER',
        createdAt: user.createdAt || fallbackUser.createdAt,
        isSimulation: false,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      return profile;
    }

    if (syncRes.status === 401 || syncRes.status === 403) {
      setStoredAccessToken(null);
      throw new Error(
        syncRes.body?.error?.message ||
          syncRes.body?.message ||
          'Akun tidak diizinkan masuk atau sesi autentikasi ditolak backend.',
      );
    }
  } catch (err) {
    const isNetworkError =
      err instanceof TypeError ||
      (err instanceof DOMException && err.name === 'AbortError');
    if (!isNetworkError) {
      throw err;
    }
  }

  const profile: CustomerProfile = {
    id: fallbackUser.id,
    fullName: fallbackUser.fullName,
    email: fallbackUser.email,
    role: 'CUSTOMER',
    createdAt: fallbackUser.createdAt,
    isSimulation: false,
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  return profile;
}

export const authService = {
  getStoredSession(): CustomerProfile | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as CustomerProfile;
    } catch {
      return null;
    }
  },

  async login(credentials: LoginCredentials): Promise<CustomerProfile> {
    const normalizedEmail = credentials.email.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      throw new Error('Format alamat email tidak valid. Contoh: nama@domain.com');
    }

    const passwordError = validatePassword(credentials.password);
    if (passwordError) {
      throw new Error(passwordError);
    }

    if (normalizedEmail.includes('gagal')) {
      throw new Error(
        'Email atau kata sandi salah (Mode uji error simulasi diaktifkan).',
      );
    }

    const isDemoEmail = normalizedEmail === DEFAULT_DEMO_CUSTOMER.email;

    if (SUPABASE_AUTH_CONFIG.isConfigured && !isDemoEmail) {
      try {
        const response = await fetch(
          `${SUPABASE_AUTH_CONFIG.url}/auth/v1/token?grant_type=password`,
          {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              apikey: SUPABASE_AUTH_CONFIG.anonKey,
            },
            body: JSON.stringify({
              email: normalizedEmail,
              password: credentials.password,
            }),
          },
        );

        const data = (await response
          .json()
          .catch(() => ({}))) as SupabaseTokenResponse;

        if (!response.ok || !data.access_token || !data.user) {
          throw new Error(
            data.error_description ||
              data.msg ||
              data.message ||
              'Email atau kata sandi tidak sesuai.',
          );
        }

        if (data.user.app_metadata?.role === 'ADMIN') {
          throw new Error(
            'Akun ini memiliki peran ADMIN. Silakan masuk melalui konsol Admin Web.',
          );
        }

        return syncBackendProfile(data.access_token, {
          id: data.user.id,
          email: data.user.email || normalizedEmail,
          fullName:
            data.user.user_metadata?.full_name ||
            data.user.user_metadata?.fullName ||
            normalizedEmail.split('@')[0],
          createdAt: data.user.created_at || new Date().toISOString(),
        });
      } catch (err) {
        const isNetworkError = err instanceof TypeError;
        if (!isNetworkError) {
          throw err;
        }
        // Fallback ke DATA SIMULASI hanya bila jaringan Supabase tidak terjangkau
      }
    }

    setStoredAccessToken(null);
    const profile: CustomerProfile = {
      ...DEFAULT_DEMO_CUSTOMER,
      email: normalizedEmail,
      fullName: isDemoEmail
        ? DEFAULT_DEMO_CUSTOMER.fullName
        : `${normalizedEmail.split('@')[0]} (DATA SIMULASI)`,
      isSimulation: true,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    return profile;
  },

  async register(payload: RegisterPayload): Promise<CustomerProfile> {
    const trimmedName = payload.fullName.trim();
    const normalizedEmail = payload.email.trim().toLowerCase();

    if (trimmedName.length < 3) {
      throw new Error('Nama lengkap minimal terdiri dari 3 karakter.');
    }
    if (!isValidEmail(normalizedEmail)) {
      throw new Error('Format alamat email tidak valid.');
    }
    const passwordError = validatePassword(payload.password);
    if (passwordError) {
      throw new Error(passwordError);
    }
    if (payload.password !== payload.confirmPassword) {
      throw new Error('Konfirmasi kata sandi tidak cocok dengan kata sandi.');
    }
    if (!payload.acceptTerms) {
      throw new Error(
        'Anda wajib menyetujui Ketentuan Layanan & Kebijakan Privasi toko.',
      );
    }

    if (SUPABASE_AUTH_CONFIG.isConfigured) {
      try {
        const response = await fetch(
          `${SUPABASE_AUTH_CONFIG.url}/auth/v1/signup`,
          {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              apikey: SUPABASE_AUTH_CONFIG.anonKey,
            },
            body: JSON.stringify({
              email: normalizedEmail,
              password: payload.password,
              data: { full_name: trimmedName },
            }),
          },
        );

        const data = (await response
          .json()
          .catch(() => ({}))) as SupabaseTokenResponse;

        if (!response.ok) {
          throw new Error(
            data.error_description ||
              data.msg ||
              data.message ||
              'Pendaftaran akun gagal diproses oleh layanan autentikasi.',
          );
        }

        if (!data.access_token || !data.user) {
          throw new Error(
            'Pendaftaran berhasil dicatat. Periksa kotak masuk email Anda untuk konfirmasi akun sebelum masuk.',
          );
        }

        return syncBackendProfile(data.access_token, {
          id: data.user.id,
          email: data.user.email || normalizedEmail,
          fullName: trimmedName,
          createdAt: data.user.created_at || new Date().toISOString(),
        });
      } catch (err) {
        const isNetworkError = err instanceof TypeError;
        if (!isNetworkError) {
          throw err;
        }
      }
    }

    setStoredAccessToken(null);
    const profile: CustomerProfile = {
      id: 'cust-sim-01',
      fullName: `${trimmedName} (DATA SIMULASI)`,
      email: normalizedEmail,
      role: 'CUSTOMER',
      createdAt: new Date().toISOString(),
      isSimulation: true,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    return profile;
  },

  logout(): void {
    const token = getStoredAccessToken();
    if (SUPABASE_AUTH_CONFIG.isConfigured && token) {
      void fetch(`${SUPABASE_AUTH_CONFIG.url}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_AUTH_CONFIG.anonKey,
          Authorization: `Bearer ${token}`,
        },
      }).catch(() => {
        // Best-effort remote sign-out
      });
    }
    setStoredAccessToken(null);
    window.localStorage.removeItem(STORAGE_KEY);
  },

  getDefaultDemoCredentials(): LoginCredentials {
    return {
      email: DEFAULT_DEMO_CUSTOMER.email,
      password: 'password123',
    };
  },
};
