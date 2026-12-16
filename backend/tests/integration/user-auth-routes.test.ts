import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../src/app.js'
import { prisma } from '../../src/config/prisma.js'
import * as supabaseConfig from '../../src/config/supabase.js'
import { userService } from '../../src/modules/users/user.service.js'

describe('Auth & User Routes Integration', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })
  it('GET /api/v1/auth/public-config returns only public Supabase auth config without exposing secrets', async () => {
    const res = await request(app).get('/api/v1/auth/public-config')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toHaveProperty('supabaseUrl')
    expect(res.body.data).toHaveProperty('supabaseAnonKey')
    expect(res.body.data).toHaveProperty('isConfigured')
    expect(typeof res.body.data.isConfigured).toBe('boolean')
    expect(res.body.data).not.toHaveProperty('serviceRoleKey')
    expect(res.body.data).not.toHaveProperty('SUPABASE_SERVICE_ROLE_KEY')
    expect(res.body.data).not.toHaveProperty('databaseUrl')
    expect(Object.keys(res.body.data).sort()).toEqual([
      'isConfigured',
      'supabaseAnonKey',
      'supabaseUrl',
    ])
  })

  it('POST /api/v1/auth/sync returns 401 when no token is provided', async () => {
    const res = await request(app).post('/api/v1/auth/sync').send({})
    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('UNAUTHENTICATED')
  })

  it('GET /api/v1/users/me returns 401 when no token is provided', async () => {
    const res = await request(app).get('/api/v1/users/me')
    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('UNAUTHENTICATED')
  })

  it('PATCH /api/v1/users/me returns 401 when no token is provided', async () => {
    const res = await request(app).patch('/api/v1/users/me').send({ fullName: 'Budi' })
    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('UNAUTHENTICATED')
  })

  it('POST /api/v1/auth/sync successfully synchronizes authenticated user profile', async () => {
    const mockSupabaseAdmin = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'supa-user-123',
              email: 'budi@example.com',
              app_metadata: { role: 'CUSTOMER' },
            },
          },
          error: null,
        }),
      },
    }
    vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockSupabaseAdmin as any)

    const mockSyncedUser = {
      id: '00000000-0000-4000-8000-000000000099',
      supabaseUserId: 'supa-user-123',
      fullName: 'Budi Santoso',
      email: 'budi@example.com',
      phone: '081234567890',
      role: 'CUSTOMER' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    vi.spyOn(userService, 'syncUser').mockResolvedValue(mockSyncedUser as any)

    const res = await request(app)
      .post('/api/v1/auth/sync')
      .set('Authorization', 'Bearer valid-test-token')
      .send({
        fullName: 'Budi Santoso',
        phone: '081234567890',
      })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.fullName).toBe('Budi Santoso')
    expect(res.body.message).toBe('Profil pengguna berhasil disinkronkan')
  })

  it('POST /api/v1/auth/sync reconciles existing email record with a new verified Supabase user ID instead of failing with 409', async () => {
    const mockSupabaseAdmin = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'supa-user-new-uuid',
              email: 'budi@example.com',
              email_confirmed_at: '2026-12-16T07:00:00.000Z',
              app_metadata: { role: 'CUSTOMER' },
            },
          },
          error: null,
        }),
      },
    }
    vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockSupabaseAdmin as any)

    const existingUserWithOldSupaId = {
      id: '00000000-0000-4000-8000-000000000099',
      supabaseUserId: 'supa-user-old-uuid',
      fullName: 'Budi Santoso',
      email: 'budi@example.com',
      phone: '081234567890',
      role: 'CUSTOMER' as const,
      isActive: true,
      createdAt: new Date('2026-11-01T00:00:00.000Z'),
      updatedAt: new Date('2026-11-01T00:00:00.000Z'),
    }

    vi.spyOn(prisma.user, 'findUnique').mockResolvedValueOnce(null)
    vi.spyOn(prisma.user, 'findFirst').mockResolvedValueOnce(existingUserWithOldSupaId)
    const updateSpy = vi.spyOn(prisma.user, 'update').mockResolvedValueOnce({
      ...existingUserWithOldSupaId,
      supabaseUserId: 'supa-user-new-uuid',
    })

    const res = await request(app)
      .post('/api/v1/auth/sync')
      .set('Authorization', 'Bearer valid-reconcile-token')
      .send({})

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.id).toBe(existingUserWithOldSupaId.id)
    expect(res.body.data.supabaseUserId).toBe('supa-user-new-uuid')
    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: existingUserWithOldSupaId.id },
      data: {
        supabaseUserId: 'supa-user-new-uuid',
        email: 'budi@example.com',
      },
    })
  })

  it('GET /api/v1/users/me returns profile for authenticated user', async () => {
    const mockSupabaseAdmin = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'supa-user-123',
              email: 'budi@example.com',
              app_metadata: { role: 'CUSTOMER' },
            },
          },
          error: null,
        }),
      },
    }
    vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockSupabaseAdmin as any)

    const mockProfile = {
      id: '00000000-0000-4000-8000-000000000099',
      supabaseUserId: 'supa-user-123',
      fullName: 'Budi Santoso',
      email: 'budi@example.com',
      phone: '081234567890',
      role: 'CUSTOMER' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    vi.spyOn(userService, 'getCurrentUser').mockResolvedValue(mockProfile as any)

    const res = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer valid-test-token')

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.email).toBe('budi@example.com')
    expect(res.body.message).toBe('Profil pengguna ditemukan')
  })

  it('PATCH /api/v1/users/me validates request body and rejects empty payloads', async () => {
    const mockSupabaseAdmin = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'supa-user-123',
              email: 'budi@example.com',
              app_metadata: { role: 'CUSTOMER' },
            },
          },
          error: null,
        }),
      },
    }
    vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockSupabaseAdmin as any)

    const res = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', 'Bearer valid-test-token')
      .send({})

    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('PATCH /api/v1/users/me updates profile successfully when valid', async () => {
    const mockSupabaseAdmin = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'supa-user-123',
              email: 'budi@example.com',
              app_metadata: { role: 'CUSTOMER' },
            },
          },
          error: null,
        }),
      },
    }
    vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue(mockSupabaseAdmin as any)

    const mockUpdatedUser = {
      id: '00000000-0000-4000-8000-000000000099',
      supabaseUserId: 'supa-user-123',
      fullName: 'Budi Santoso Diperbarui',
      email: 'budi@example.com',
      phone: '081299998888',
      role: 'CUSTOMER' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    vi.spyOn(userService, 'updateProfile').mockResolvedValue(mockUpdatedUser as any)

    const res = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', 'Bearer valid-test-token')
      .send({
        fullName: 'Budi Santoso Diperbarui',
        phone: '081299998888',
      })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.fullName).toBe('Budi Santoso Diperbarui')
    expect(res.body.message).toBe('Profil berhasil diperbarui')
  })

  it('GET / serves HTML verification landing page instead of 404 NOT_FOUND', async () => {
    const res = await request(app).get('/')

    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('text/html')
    expect(res.headers['cache-control']).toContain('no-store')
    expect(res.text).toContain('BUKUKITA')
    expect(res.text).toContain('/api/v1/auth/sync')
  })

  it('GET /auth/verified displays verified status and handles error query safely', async () => {
    const okRes = await request(app).get('/auth/verified?type=signup')
    expect(okRes.status).toBe(200)
    expect(okRes.text).toContain('EMAIL TERVERIFIKASI')
    expect(okRes.text).toContain('Email Berhasil Diverifikasi!')

    const errRes = await request(app).get(
      '/?error=access_denied&error_code=otp_expired&error_description=%3Cscript%3Ealert(1)%3C%2Fscript%3E',
    )
    expect(errRes.status).toBe(200)
    expect(errRes.text).toContain('VERIFIKASI GAGAL')
    expect(errRes.text).not.toContain('<script>alert(1)</script>')
    expect(errRes.text).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
  })
})
