import type {
  CustomerProfile,
  LoginCredentials,
  RegisterPayload,
} from '../types/user.types';
import { isValidEmail, validatePassword } from '../utils/validators';
import {
  clearStoredAuthTokens,
  fetchAuthenticatedApi,
  getStoredAccessToken,
  resolveSupabaseAuthConfig,
  setStoredAccessToken,
  setStoredRefreshToken,
  type ResolvedSupabaseConfig,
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

interface SupabaseAuthUserPayload {
  id: string;
  email?: string;
  created_at?: string;
  identities?: unknown[];
  app_metadata?: { role?: string };
  user_metadata?: { full_name?: string; fullName?: string };
}

interface SupabaseTokenResponse {
  access_token?: string;
  refresh_token?: string;
  session?: {
    access_token?: string;
    refresh_token?: string;
  };
  user?: SupabaseAuthUserPayload;
  identities?: unknown[];
  error_code?: string;
  error_description?: string;
  msg?: string;
  message?: string;
}

interface BackendSyncedUser {
  id: string;
  fullName?: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN';
  isActive?: boolean;
  createdAt?: string;
}

function isNetworkError(err: unknown): boolean {
  return (
    err instanceof TypeError ||
    (err instanceof DOMException && err.name === 'AbortError')
  );
}

function clearLocalSession(): void {
  clearStoredAuthTokens();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}

function signOutSupabaseBestEffort(
  config: ResolvedSupabaseConfig | null,
  accessToken: string | null,
): void {
  if (!config || !accessToken) return;
  void fetch(`${config.url}/auth/v1/logout`, {
    method: 'POST',
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
  }).catch(() => {
    // Best-effort remote sign-out
  });
}

function mapSupabaseAuthError(
  data: SupabaseTokenResponse,
  status: number,
  fallback: string,
): string {
  const errorCode = (data.error_code || '').toLowerCase();
  const rawMessage =
    data.error_description || data.msg || data.message || '';
  const lower = rawMessage.toLowerCase();

  if (
    errorCode === 'email_not_confirmed' ||
    lower.includes('email not confirmed')
  ) {
    return 'Email Anda belum diverifikasi. Silakan buka tautan konfirmasi di kotak masuk email Anda (cek juga folder Spam), lalu coba masuk kembali.';
  }

  if (
    errorCode === 'invalid_credentials' ||
    lower.includes('invalid login credentials')
  ) {
    return 'Email atau kata sandi salah. Silakan periksa kembali kredensial Anda.';
  }

  if (
    errorCode === 'user_already_exists' ||
    lower.includes('already registered') ||
    lower.includes('already exists')
  ) {
    return 'Alamat email ini sudah terdaftar di BUKUKITA. Silakan langsung masuk dengan akun Anda.';
  }

  if (status === 429 || errorCode === 'over_request_rate_limit') {
    return 'Terlalu banyak percobaan. Silakan tunggu beberapa saat lalu coba kembali.';
  }

  return rawMessage || fallback;
}

async function syncBackendProfile(
  config: ResolvedSupabaseConfig,
  accessToken: string,
  refreshToken: string | undefined,
  fallbackUser: {
    id: string;
    email: string;
    fullName: string;
    createdAt: string;
    metadataRole?: string;
  },
  options?: { includeFullNameOnSync?: boolean },
): Promise<CustomerProfile> {
  const trimmedFullName = fallbackUser.fullName.trim();
  const syncBody =
    options?.includeFullNameOnSync && trimmedFullName.length >= 2
      ? { fullName: trimmedFullName }
      : {};

  try {
    const syncRes = await fetchAuthenticatedApi<BackendSyncedUser>(
      API_ENDPOINTS.AUTH_SYNC,
      {
        method: 'POST',
        body: syncBody,
        timeoutMs: 25000,
        accessTokenOverride: accessToken,
        skipAutoRefresh: true,
      },
    );

    if (syncRes.ok && syncRes.body?.data) {
      const user = syncRes.body.data;
      if (user.role === 'ADMIN') {
        clearLocalSession();
        signOutSupabaseBestEffort(config, accessToken);
        throw new Error(
          'Akun ini memiliki peran ADMIN. Silakan masuk melalui aplikasi Admin Web.',
        );
      }

      const profile: CustomerProfile = {
        id: user.id,
        fullName: user.fullName?.trim() || fallbackUser.fullName,
        email: user.email || fallbackUser.email,
        role: 'CUSTOMER',
        createdAt: user.createdAt || fallbackUser.createdAt,
        isSimulation: false,
      };
      setStoredAccessToken(accessToken);
      if (refreshToken) {
        setStoredRefreshToken(refreshToken);
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      return profile;
    }

    clearLocalSession();
    const serverMsg =
      syncRes.body?.error?.message || syncRes.body?.message || '';
    if (syncRes.status === 401 || syncRes.status === 403) {
      signOutSupabaseBestEffort(config, accessToken);
      throw new Error(
        serverMsg ||
          'Akun tidak diizinkan masuk atau sesi autentikasi ditolak backend.',
      );
    }
    if (syncRes.status === 409) {
      throw new Error(
        serverMsg ||
          'Terjadi konflik sinkronisasi data akun. Silakan coba kembali atau hubungi admin.',
      );
    }
    if (syncRes.status === 429) {
      throw new Error(
        serverMsg ||
          'Terlalu banyak percobaan masuk. Silakan tunggu beberapa menit lalu coba kembali.',
      );
    }
    throw new Error(
      serverMsg ||
        `Gagal menyinkronkan profil akun dengan server (HTTP ${syncRes.status}). Silakan coba kembali.`,
    );
  } catch (err) {
    if (!isNetworkError(err)) {
      throw err;
    }
  }

  // Fallback hanya bila backend benar-benar tidak terjangkau (network/timeout).
  if (fallbackUser.metadataRole === 'ADMIN') {
    clearLocalSession();
    signOutSupabaseBestEffort(config, accessToken);
    throw new Error(
      'Akun ini memiliki peran ADMIN. Silakan masuk melalui konsol Admin Web.',
    );
  }

  const profile: CustomerProfile = {
    id: fallbackUser.id,
    fullName: fallbackUser.fullName,
    email: fallbackUser.email,
    role: 'CUSTOMER',
    createdAt: fallbackUser.createdAt,
    isSimulation: false,
  };
  setStoredAccessToken(accessToken);
  if (refreshToken) {
    setStoredRefreshToken(refreshToken);
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  return profile;
}

export const authService = {
  getStoredSession(): CustomerProfile | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CustomerProfile;
      if (!parsed.isSimulation && !getStoredAccessToken()) {
        window.localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },

  async validateStoredSession(): Promise<CustomerProfile | null> {
    const stored = authService.getStoredSession();
    if (!stored || stored.isSimulation) {
      return stored;
    }

    try {
      let res = await fetchAuthenticatedApi<BackendSyncedUser>(
        API_ENDPOINTS.AUTH_ME,
        { method: 'GET', timeoutMs: 12000 },
      );

      if (res.status === 404) {
        res = await fetchAuthenticatedApi<BackendSyncedUser>(
          API_ENDPOINTS.AUTH_SYNC,
          { method: 'POST', body: {}, timeoutMs: 15000 },
        );
      }

      if (res.ok && res.body?.data) {
        const user = res.body.data;
        if (user.role === 'ADMIN') {
          clearLocalSession();
          return null;
        }
        const refreshed: CustomerProfile = {
          id: user.id,
          fullName: user.fullName?.trim() || stored.fullName,
          email: user.email || stored.email,
          role: 'CUSTOMER',
          createdAt: user.createdAt || stored.createdAt,
          isSimulation: false,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(refreshed));
        return refreshed;
      }

      if (res.status === 401 || res.status === 403) {
        clearLocalSession();
        return null;
      }
    } catch {
      // Backend sementara tidak terjangkau -> pertahankan sesi tersimpan
    }

    return stored;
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
    const supabaseConfig = isDemoEmail
      ? null
      : await resolveSupabaseAuthConfig();

    if (supabaseConfig && !isDemoEmail) {
      let response: Response;
      try {
        response = await fetch(
          `${supabaseConfig.url}/auth/v1/token?grant_type=password`,
          {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              apikey: supabaseConfig.anonKey,
            },
            body: JSON.stringify({
              email: normalizedEmail,
              password: credentials.password,
            }),
          },
        );
      } catch {
        throw new Error(
          'Tidak dapat terhubung ke layanan autentikasi. Periksa koneksi internet Anda lalu coba kembali.',
        );
      }

      const data = (await response
        .json()
        .catch(() => ({}))) as SupabaseTokenResponse;

      if (!response.ok || !data.access_token || !data.user) {
        throw new Error(
          mapSupabaseAuthError(
            data,
            response.status,
            'Email atau kata sandi tidak sesuai.',
          ),
        );
      }

      // Role diverifikasi secara otoritatif melalui database backend di /auth/sync
      // (konsisten dengan perbaikan Admin Web); app_metadata hanya fallback saat offline.
      return syncBackendProfile(
        supabaseConfig,
        data.access_token,
        data.refresh_token,
        {
          id: data.user.id,
          email: data.user.email || normalizedEmail,
          fullName:
            data.user.user_metadata?.full_name ||
            data.user.user_metadata?.fullName ||
            normalizedEmail.split('@')[0],
          createdAt: data.user.created_at || new Date().toISOString(),
          metadataRole: data.user.app_metadata?.role,
        },
        { includeFullNameOnSync: false },
      );
    }

    clearStoredAuthTokens();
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

    const supabaseConfig = await resolveSupabaseAuthConfig();

    if (supabaseConfig) {
      let response: Response;
      try {
        response = await fetch(`${supabaseConfig.url}/auth/v1/signup`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            apikey: supabaseConfig.anonKey,
          },
          body: JSON.stringify({
            email: normalizedEmail,
            password: payload.password,
            data: { full_name: trimmedName },
          }),
        });
      } catch {
        throw new Error(
          'Tidak dapat terhubung ke layanan autentikasi. Periksa koneksi internet Anda lalu coba kembali.',
        );
      }

      const data = (await response
        .json()
        .catch(() => ({}))) as SupabaseTokenResponse;

      if (!response.ok) {
        throw new Error(
          mapSupabaseAuthError(
            data,
            response.status,
            'Pendaftaran akun gagal diproses oleh layanan autentikasi.',
          ),
        );
      }

      const accessToken = data.access_token || data.session?.access_token;
      const refreshToken = data.refresh_token || data.session?.refresh_token;
      const authUser = data.user;
      const identities = authUser?.identities ?? data.identities;

      if (!accessToken || !authUser) {
        if (Array.isArray(identities) && identities.length === 0) {
          throw new Error(
            'Alamat email ini sudah terdaftar di BUKUKITA. Silakan langsung masuk dengan akun Anda.',
          );
        }
        throw new Error(
          'Pendaftaran berhasil dicatat. Periksa kotak masuk email Anda (cek juga folder Spam) untuk konfirmasi akun sebelum masuk.',
        );
      }

      return syncBackendProfile(
        supabaseConfig,
        accessToken,
        refreshToken,
        {
          id: authUser.id,
          email: authUser.email || normalizedEmail,
          fullName: trimmedName,
          createdAt: authUser.created_at || new Date().toISOString(),
          metadataRole: authUser.app_metadata?.role,
        },
        { includeFullNameOnSync: true },
      );
    }

    clearStoredAuthTokens();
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
    clearLocalSession();
    void resolveSupabaseAuthConfig().then((config) => {
      signOutSupabaseBestEffort(config, token);
    });
  },

  getDefaultDemoCredentials(): LoginCredentials {
    return {
      email: DEFAULT_DEMO_CUSTOMER.email,
      password: 'password123',
    };
  },
};
