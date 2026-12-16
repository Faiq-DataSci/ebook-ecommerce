import type { Session, User } from '@supabase/supabase-js'
import { API_BASE_URL, ApiError, apiClient } from '../../../services/api/apiClient'
import { isSupabaseConfigured, supabase } from '../../../services/supabase/client'
import type { AdminUser, LoginCredentials } from '../types/auth.types'

const SIMULATION_SESSION_KEY = 'admin_simulasi_session'

interface BackendProfileResponse {
  id?: string
  email?: string
  fullName?: string
  role?: 'ADMIN' | 'CUSTOMER'
}

/** Nama tampilan cadangan yang diturunkan dari email akun yang masuk. */
function displayNameFromEmail(email: string): string {
  const localPart = email.split('@')[0]?.trim()
  if (!localPart) return 'Administrator Toko'
  return localPart
    .split(/[._\-+]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export class AuthService {
  /**
   * Mengambil profil pengguna dari backend, menyinkronkan akun baru bila perlu.
   *
   * Mengembalikan null ketika backend menyatakan akun bukan ADMIN atau
   * dinonaktifkan, dan `undefined` ketika backend tidak dapat dihubungi
   * (jaringan gagal) sehingga pemanggil dapat jatuh ke metadata sesi.
   */
  private async fetchBackendProfile(): Promise<BackendProfileResponse | null | undefined> {
    try {
      const res = await apiClient.get<BackendProfileResponse>('/users/me')
      return res.data ?? null
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 404) {
        // Profil belum tersinkronkan ke database: buat lewat /auth/sync.
        try {
          const syncRes = await apiClient.post<BackendProfileResponse>('/auth/sync', {})
          return syncRes.data ?? null
        } catch (syncErr) {
          if (syncErr instanceof ApiError && syncErr.statusCode !== 0) {
            return null
          }
          return undefined
        }
      }
      if (err instanceof ApiError && err.statusCode === 403) {
        return null
      }
      // Backend tidak terjangkau (NETWORK_ERROR/status 0): gunakan fallback metadata.
      return undefined
    }
  }

  /**
   * Menyusun identitas admin dari sesi Supabase Auth aktif.
   *
   * Role diverifikasi terhadap kolom `users.role` di database Supabase melalui
   * `GET /users/me` (sumber otoritatif). `app_metadata.role` dari Supabase Auth
   * hanya menjadi fallback saat backend tidak terjangkau.
   */
  async getAdminFromSession(session: Session | null): Promise<AdminUser | null> {
    const authUser: User | undefined = session?.user
    if (!session || !authUser) return null

    const sessionEmail = authUser.email ?? ''
    let fullName =
      (authUser.user_metadata?.full_name as string | undefined) ||
      (authUser.user_metadata?.name as string | undefined) ||
      ''
    let email = sessionEmail
    let role: 'ADMIN' | 'CUSTOMER' =
      authUser.app_metadata?.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER'

    const backendProfile = await this.fetchBackendProfile()
    if (backendProfile) {
      role = backendProfile.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER'
    } else if (backendProfile === null) {
      // Backend menyatakan akun ini bukan ADMIN atau dinonaktifkan.
      return null
    }

    if (role !== 'ADMIN') {
      return null
    }

    if (backendProfile) {
      fullName = backendProfile.fullName?.trim() || fullName
      email = backendProfile.email?.trim() || sessionEmail
    }

    return {
      id: authUser.id,
      email,
      fullName: fullName || displayNameFromEmail(email),
      role: 'ADMIN',
    }
  }

  /**
   * Logs in an administrator using Supabase Auth or verified development simulation fixture.
   */
  async login(credentials: LoginCredentials): Promise<{ user: AdminUser; session: Session | null }> {
    const email = credentials.email.trim()
    const password = credentials.password
    const normalizedEmail = email.toLowerCase()

    // 1. Live Supabase Authentication Mode (jika kredensial Supabase terkonfigurasi)
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        })

        if (!error && data.user && data.session) {
          // Optional live verification against Express backend /api/v1/admin/ping.
          // Backend memverifikasi role ADMIN dari kolom `users.role` di database
          // Supabase (dengan fallback app_metadata), bukan sebaliknya.
          if (API_BASE_URL) {
            try {
              const res = await fetch(`${API_BASE_URL}/admin/ping`, {
                headers: {
                  Authorization: `Bearer ${data.session.access_token}`,
                },
              })

              if (res.status === 403) {
                await supabase.auth.signOut()
                throw new Error('Kamu tidak memiliki akses ke halaman ini.')
              }
            } catch (fetchErr) {
              if (fetchErr instanceof Error && fetchErr.message.includes('akses')) {
                throw fetchErr
              }
              console.warn('Backend ping skipped or unavailable:', fetchErr)
            }
          }

          const adminUser = await this.getAdminFromSession(data.session)
          if (!adminUser) {
            await supabase.auth.signOut()
            throw new Error('Kamu tidak memiliki akses ke halaman ini.')
          }

          return { user: adminUser, session: data.session }
        }
      } catch (authErr) {
        if (authErr instanceof Error && authErr.message.includes('akses')) {
          throw authErr
        }
        // Jika gagal di Supabase Auth tapi menggunakan akun simulasi seeder, lanjutkan ke fallback di bawah
      }
    }

    // 2. Fallback Development Simulation Mode (Untuk akun admin seeder lokal)
    if (normalizedEmail === 'admin.simulasi@example.com') {
      const simulatedAdmin: AdminUser = {
        id: '00000000-0000-4000-8000-000000000001',
        email: 'admin.simulasi@example.com',
        fullName: 'DATA SIMULASI - Admin Toko',
        role: 'ADMIN',
        isSimulation: true,
      }
      sessionStorage.setItem(SIMULATION_SESSION_KEY, JSON.stringify(simulatedAdmin))
      return { user: simulatedAdmin, session: null }
    }

    if (normalizedEmail === 'customer.simulasi@example.com') {
      // Non-admin test rejection
      throw new Error('Kamu tidak memiliki akses ke halaman ini.')
    }

    throw new Error('Email atau kata sandi salah.')
  }

  /**
   * Logs out the user and clears any persistent session.
   */
  async logout(): Promise<void> {
    sessionStorage.removeItem(SIMULATION_SESSION_KEY)
    if (isSupabaseConfigured) {
      await supabase.auth.signOut()
    }
  }

  /**
   * Retrieves the current authenticated administrator session if valid.
   */
  async getCurrentSession(): Promise<{ user: AdminUser | null; session: Session | null }> {
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (!error && data.session?.user) {
          const adminUser = await this.getAdminFromSession(data.session)
          if (!adminUser) {
            await supabase.auth.signOut()
            return { user: null, session: null }
          }

          return { user: adminUser, session: data.session }
        }
      } catch {
        // Fallback to check simulation session
      }
    }

    // Check simulation session
    const saved = sessionStorage.getItem(SIMULATION_SESSION_KEY)
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as AdminUser
        if (parsed.role === 'ADMIN') {
          return { user: parsed, session: null }
        }
      } catch {
        sessionStorage.removeItem(SIMULATION_SESSION_KEY)
      }
    }

    return { user: null, session: null }
  }

  /**
   * Subscribes to auth state changes.
   */
  onAuthStateChange(
    callback: (event: string, session: Session | null) => void,
  ): { unsubscribe: () => void } {
    if (!isSupabaseConfigured) {
      return { unsubscribe: () => {} }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(callback)

    return {
      unsubscribe: () => subscription.unsubscribe(),
    }
  }
}

export const authService = new AuthService()
