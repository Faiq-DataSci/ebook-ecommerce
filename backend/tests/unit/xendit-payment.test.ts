import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../src/app.js'
import * as supabaseConfig from '../../src/config/supabase.js'
import {
  createXenditDynamicQris,
  getXenditQrisPayments,
  isXenditTestMode,
} from '../../src/integrations/payment/xendit.client.js'
import { adminService } from '../../src/modules/admin/admin.service.js'
import {
  normalizeWebhookPayload,
  paymentWebhookSchema,
} from '../../src/modules/payments/payment.schema.js'
import { PaymentService, paymentService } from '../../src/modules/payments/payment.service.js'
import { AppError } from '../../src/utils/app-error.js'

describe('Xendit QRIS Adapter & Webhook Support', () => {
  const originalServerKey = process.env.PAYMENT_GATEWAY_SERVER_KEY
  const originalBaseUrl = process.env.PAYMENT_GATEWAY_BASE_URL
  const originalWebhookSecret = process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET
  const originalIsProduction = process.env.PAYMENT_GATEWAY_IS_PRODUCTION

  afterEach(() => {
    vi.restoreAllMocks()
    process.env.PAYMENT_GATEWAY_SERVER_KEY = originalServerKey
    process.env.PAYMENT_GATEWAY_BASE_URL = originalBaseUrl
    process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET = originalWebhookSecret
    if (originalIsProduction === undefined) {
      delete process.env.PAYMENT_GATEWAY_IS_PRODUCTION
    } else {
      process.env.PAYMENT_GATEWAY_IS_PRODUCTION = originalIsProduction
    }
  })

  it('createXenditDynamicQris sends Basic Auth + api-version 2022-07-31 and returns qrString', async () => {
    process.env.PAYMENT_GATEWAY_SERVER_KEY = 'xnd_development_test_key_123'
    process.env.PAYMENT_GATEWAY_BASE_URL = 'https://api.xendit.co'

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        id: 'qr_test_001',
        reference_id: 'PAY-ORD-001',
        qr_string: '00020101021226660014ID.XENDIT.TEST',
        status: 'ACTIVE',
        amount: 75000,
        currency: 'IDR',
        channel_code: 'ID_QRIS',
        expires_at: '2026-11-29T10:00:00.000Z',
      }),
    } as Response)

    const result = await createXenditDynamicQris({
      referenceId: 'PAY-ORD-001',
      amount: 75000,
      expiresAt: new Date('2026-11-29T10:00:00.000Z'),
    })

    expect(result.qrId).toBe('qr_test_001')
    expect(result.qrString).toBe('00020101021226660014ID.XENDIT.TEST')
    expect(result.channelCode).toBe('ID_QRIS')

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.xendit.co/qr_codes',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'api-version': '2022-07-31',
          Authorization: `Basic ${Buffer.from('xnd_development_test_key_123:').toString('base64')}`,
        }),
      }),
    )
  })

  it('createXenditDynamicQris throws 502 AppError when Xendit returns error', async () => {
    process.env.PAYMENT_GATEWAY_SERVER_KEY = 'xnd_development_invalid'
    process.env.PAYMENT_GATEWAY_BASE_URL = 'https://api.xendit.co'

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({
        error_code: 'INVALID_API_KEY',
        message: 'API key is invalid',
      }),
    } as Response)

    await expect(
      createXenditDynamicQris({
        referenceId: 'PAY-ORD-ERR',
        amount: 15000,
      }),
    ).rejects.toThrow(AppError)
  })

  it('verifyXenditCallbackToken validates exact timing-safe token match', () => {
    const service = new PaymentService()
    const secret = 'xendit-callback-token-secret-2026'

    expect(service.verifyXenditCallbackToken(secret, secret)).toBe(true)
    expect(service.verifyXenditCallbackToken('wrong-token', secret)).toBe(false)
    expect(service.verifyXenditCallbackToken(undefined, secret)).toBe(false)
  })

  it('normalizes Xendit qr_code.paid webhook payload to internal PAID format', () => {
    const parsed = paymentWebhookSchema.parse({
      event: 'qr_code.paid',
      business_id: 'biz-123',
      data: {
        id: 'qr_123',
        reference_id: 'PAY-ORD-2026-01',
        status: 'COMPLETED',
        amount: 50000,
        currency: 'IDR',
      },
    })

    const normalized = normalizeWebhookPayload(parsed)
    expect(normalized).toEqual({
      externalRef: 'PAY-ORD-2026-01',
      status: 'PAID',
      amount: 50000,
    })
  })

  it('POST /api/v1/payments/webhook rejects invalid x-callback-token with 401', async () => {
    process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET = 'expected-xendit-token'

    const res = await request(app)
      .post('/api/v1/payments/webhook')
      .set('x-callback-token', 'wrong-xendit-token')
      .send({
        event: 'qr_code.paid',
        data: {
          reference_id: 'PAY-ORD-2026-01',
          status: 'COMPLETED',
          amount: 50000,
        },
      })

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('WEBHOOK_SIGNATURE_INVALID')
  })

  it('POST /api/v1/payments/webhook accepts valid Xendit QRIS callback and processes payment', async () => {
    process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET = 'expected-xendit-token'

    const processSpy = vi.spyOn(paymentService, 'processWebhook').mockResolvedValue({
      processed: true,
      status: 'VERIFIED',
      message: 'Pembayaran berhasil diverifikasi dan hak akses e-book telah diberikan',
    })

    const res = await request(app)
      .post('/api/v1/payments/webhook')
      .set('x-callback-token', 'expected-xendit-token')
      .send({
        event: 'qr_code.paid',
        data: {
          id: 'qr_abc123',
          reference_id: 'PAY-ORD-2026-99',
          status: 'COMPLETED',
          amount: 75000,
          currency: 'IDR',
        },
      })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.status).toBe('VERIFIED')
    expect(processSpy).toHaveBeenCalledWith({
      externalRef: 'PAY-ORD-2026-99',
      status: 'PAID',
      amount: 75000,
    })
  })

  it('getXenditQrisPayments fetches QR payment list from Xendit API 2022-07-31', async () => {
    process.env.PAYMENT_GATEWAY_SERVER_KEY = 'xnd_development_test_key_123'
    process.env.PAYMENT_GATEWAY_BASE_URL = 'https://api.xendit.co'

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 'qrpy_001',
          qr_id: 'qr_test_001',
          reference_id: 'PAY-ORD-001',
          amount: 75000,
          currency: 'IDR',
          status: 'SUCCEEDED',
          channel_code: 'ID_DANA',
          created: '2026-12-02T10:00:00.000Z',
        },
      ],
    } as Response)

    const list = await getXenditQrisPayments('qr_test_001')
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({
      id: 'qrpy_001',
      qrId: 'qr_test_001',
      referenceId: 'PAY-ORD-001',
      status: 'SUCCEEDED',
      amount: 75000,
    })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.xendit.co/qr_codes/qr_test_001/payments',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          'api-version': '2022-07-31',
        }),
      }),
    )
  })

  it('isXenditTestMode disables demo simulation when gateway is configured for production', () => {
    process.env.PAYMENT_GATEWAY_IS_PRODUCTION = 'false'
    process.env.PAYMENT_GATEWAY_SERVER_KEY = 'xnd_development_key'
    expect(isXenditTestMode()).toBe(true)

    process.env.PAYMENT_GATEWAY_IS_PRODUCTION = 'true'
    expect(isXenditTestMode()).toBe(false)

    process.env.PAYMENT_GATEWAY_IS_PRODUCTION = 'false'
    process.env.PAYMENT_GATEWAY_SERVER_KEY = 'xnd_production_live_key'
    expect(isXenditTestMode()).toBe(false)
  })

  it('GET /api/v1/payments/demo-qris/status reports test mode availability', async () => {
    process.env.PAYMENT_GATEWAY_IS_PRODUCTION = 'false'
    process.env.PAYMENT_GATEWAY_SERVER_KEY = 'xnd_development_key'

    const res = await request(app).get('/api/v1/payments/demo-qris/status')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.demoEnabled).toBe(true)
  })

  it('POST /api/v1/payments/demo-qris/lookup rejects with 403 when gateway is in production mode', async () => {
    process.env.PAYMENT_GATEWAY_IS_PRODUCTION = 'true'

    const res = await request(app)
      .post('/api/v1/payments/demo-qris/lookup')
      .send({ qrString: '00020101021226660014ID.XENDIT.TEST' })

    expect(res.status).toBe(403)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('DEMO_PAYMENT_DISABLED')
  })

  it('POST /api/v1/payments/demo-qris/lookup validates request payload with 400', async () => {
    const res = await request(app).post('/api/v1/payments/demo-qris/lookup').send({})
    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('POST /api/v1/payments/demo-qris/lookup returns order summary without customer PII', async () => {
    process.env.PAYMENT_GATEWAY_IS_PRODUCTION = 'false'
    process.env.PAYMENT_GATEWAY_SERVER_KEY = 'xnd_development_key'

    vi.spyOn(paymentService, 'lookupDemoQris').mockResolvedValue({
      isDemoMode: true,
      modeLabel: 'MODE DEMO — XENDIT TEST MODE',
      merchantName: 'Buku Kita Digital (Xendit Test Mode)',
      paymentId: 'pay-001',
      orderId: 'ord-001',
      orderNumber: 'ORD-2026-001',
      externalRef: 'PAY-ORD-2026-001',
      qrId: 'qr_test_001',
      provider: 'xendit',
      paymentMethod: 'QRIS',
      amount: 75000,
      status: 'PENDING',
      orderStatus: 'PENDING',
      expiresAt: '2026-12-03T10:00:00.000Z',
      paidAt: null,
      transactionCode: null,
      items: [
        {
          ebookId: 'ebk-001',
          title: 'Arsitektur Backend Modern',
          author: 'Tim Pengembang',
          unitPrice: 75000,
        },
      ],
    })

    const res = await request(app)
      .post('/api/v1/payments/demo-qris/lookup')
      .send({ qrString: '00020101021226660014ID.XENDIT.TEST' })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.orderNumber).toBe('ORD-2026-001')
    expect(res.body.data.isDemoMode).toBe(true)
    expect(res.body.data.customerEmail).toBeUndefined()
  })

  it('POST /api/v1/payments/demo-qris/pay processes demo payment and returns receipt', async () => {
    process.env.PAYMENT_GATEWAY_IS_PRODUCTION = 'false'
    process.env.PAYMENT_GATEWAY_SERVER_KEY = 'xnd_development_key'

    const paySpy = vi.spyOn(paymentService, 'payDemoQris').mockResolvedValue({
      isDemoMode: true,
      modeLabel: 'MODE DEMO — XENDIT TEST MODE',
      processed: true,
      idempotentReplay: false,
      status: 'VERIFIED',
      orderId: 'ord-001',
      orderNumber: 'ORD-2026-001',
      externalRef: 'PAY-ORD-2026-001',
      transactionCode: 'TRX-ORD-2026-001',
      amount: 75000,
      walletSource: 'GOPAY_DEMO',
      xenditSimulated: true,
      xenditPaymentId: 'qrpy_sim_001',
      paidAt: '2026-12-02T16:30:00.000Z',
      message:
        'Pembayaran QRIS demo berhasil diverifikasi (Xendit Test Mode). Omzet tercatat di Admin dan hak baca e-book telah aktif.',
    })

    const res = await request(app).post('/api/v1/payments/demo-qris/pay').send({
      qrString: '00020101021226660014ID.XENDIT.TEST',
      walletSource: 'GOPAY_DEMO',
    })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.status).toBe('VERIFIED')
    expect(res.body.data.transactionCode).toBe('TRX-ORD-2026-001')
    expect(paySpy).toHaveBeenCalledWith({
      qrString: '00020101021226660014ID.XENDIT.TEST',
      walletSource: 'GOPAY_DEMO',
    })
  })

  it('POST /api/v1/admin/orders/:id/simulate-payment enforces ADMIN role and invokes adminService', async () => {
    const orderUuid = '00000000-0000-4000-8000-000000000321'

    const unauthRes = await request(app)
      .post(`/api/v1/admin/orders/${orderUuid}/simulate-payment`)
      .send({ eventType: 'settlement' })
    expect(unauthRes.status).toBe(401)

    vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'supa-customer-1',
              email: 'cust@example.com',
              app_metadata: { role: 'CUSTOMER' },
            },
          },
          error: null,
        }),
      },
    } as any)

    const forbiddenRes = await request(app)
      .post(`/api/v1/admin/orders/${orderUuid}/simulate-payment`)
      .set('Authorization', 'Bearer customer-token')
      .send({ eventType: 'settlement' })
    expect(forbiddenRes.status).toBe(403)

    vi.spyOn(supabaseConfig, 'getSupabaseAdmin').mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'supa-admin-1',
              email: 'admin@example.com',
              app_metadata: { role: 'ADMIN' },
            },
          },
          error: null,
        }),
      },
    } as any)

    const simSpy = vi.spyOn(adminService, 'simulateOrderPayment').mockResolvedValue({
      isDemoMode: true,
      order: {
        id: orderUuid,
        orderNumber: 'ORD-2026-321',
        status: 'PAID',
      },
      webhookResult: {
        processed: true,
        status: 'VERIFIED',
        message: 'Pembayaran berhasil diverifikasi',
      },
      xenditSimulated: true,
      xenditPaymentId: 'qrpy_admin_001',
    } as any)

    const adminRes = await request(app)
      .post(`/api/v1/admin/orders/${orderUuid}/simulate-payment`)
      .set('Authorization', 'Bearer admin-token')
      .send({ eventType: 'settlement' })

    expect(adminRes.status).toBe(200)
    expect(adminRes.body.success).toBe(true)
    expect(adminRes.body.data.order.status).toBe('PAID')
    expect(simSpy).toHaveBeenCalledWith(orderUuid, 'settlement', 'supa-admin-1')
  })
})
