import { env } from '../../config/env.js'
import { AppError } from '../../utils/app-error.js'

export interface CreateXenditQrisInput {
  referenceId: string
  amount: number
  expiresAt?: Date
}

export interface XenditQrisResult {
  qrId: string
  referenceId: string
  qrString: string
  status: string
  amount: number
  currency: string
  channelCode: string
  expiresAt: string | null
}

export interface XenditQrisPaymentRecord {
  id: string
  qrId: string
  referenceId: string
  amount: number
  currency: string
  status: string
  channelCode: string | null
  created: string | null
}

const XENDIT_DEFAULT_BASE_URL = 'https://api.xendit.co'
const XENDIT_QR_API_VERSION = '2022-07-31'

export function isXenditTestMode(): boolean {
  const rawNodeEnv = (process.env.NODE_ENV || env.NODE_ENV).trim().toLowerCase()
  if (rawNodeEnv === 'production') {
    return false
  }

  const rawIsProd = process.env.PAYMENT_GATEWAY_IS_PRODUCTION
  const isProdFlag =
    rawIsProd !== undefined
      ? ['true', '1'].includes(rawIsProd.trim().toLowerCase())
      : env.PAYMENT_GATEWAY_IS_PRODUCTION
  if (isProdFlag) {
    return false
  }

  const serverKey = (process.env.PAYMENT_GATEWAY_SERVER_KEY || env.PAYMENT_GATEWAY_SERVER_KEY || '').trim()
  if (serverKey.startsWith('xnd_production_')) {
    return false
  }

  return true
}

function getXenditConfig() {
  const serverKey = process.env.PAYMENT_GATEWAY_SERVER_KEY || env.PAYMENT_GATEWAY_SERVER_KEY
  const rawBaseUrl =
    process.env.PAYMENT_GATEWAY_BASE_URL || env.PAYMENT_GATEWAY_BASE_URL || XENDIT_DEFAULT_BASE_URL

  if (!serverKey) {
    throw new AppError(
      500,
      'PAYMENT_GATEWAY_NOT_CONFIGURED',
      'PAYMENT_GATEWAY_SERVER_KEY belum dikonfigurasi untuk Xendit',
    )
  }

  return {
    serverKey,
    baseUrl: rawBaseUrl.replace(/\/+$/, ''),
    authHeader: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`,
  }
}

export async function createXenditDynamicQris(
  input: CreateXenditQrisInput,
): Promise<XenditQrisResult> {
  const { baseUrl, authHeader } = getXenditConfig()

  const payload: Record<string, unknown> = {
    reference_id: input.referenceId,
    type: 'DYNAMIC',
    currency: 'IDR',
    amount: Math.round(input.amount),
  }

  if (input.expiresAt) {
    payload.expires_at = input.expiresAt.toISOString()
  }

  const response = await fetch(`${baseUrl}/qr_codes`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: authHeader,
      'api-version': XENDIT_QR_API_VERSION,
    },
    body: JSON.stringify(payload),
  })

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>

  if (!response.ok) {
    const message =
      (typeof data.message === 'string' && data.message) ||
      (typeof data.error_code === 'string' && data.error_code) ||
      `HTTP ${response.status}`
    throw new AppError(
      502,
      'PAYMENT_GATEWAY_ERROR',
      `Gagal membuat QRIS Xendit [${response.status}]: ${message}`,
    )
  }

  const qrId = typeof data.id === 'string' ? data.id : ''
  const qrString = typeof data.qr_string === 'string' ? data.qr_string : ''

  if (!qrId || !qrString) {
    throw new AppError(
      502,
      'PAYMENT_GATEWAY_INVALID_RESPONSE',
      'Respons Xendit QRIS tidak menyertakan id atau qr_string',
    )
  }

  return {
    qrId,
    referenceId: typeof data.reference_id === 'string' ? data.reference_id : input.referenceId,
    qrString,
    status: typeof data.status === 'string' ? data.status : 'ACTIVE',
    amount: typeof data.amount === 'number' ? data.amount : Math.round(input.amount),
    currency: typeof data.currency === 'string' ? data.currency : 'IDR',
    channelCode: typeof data.channel_code === 'string' ? data.channel_code : 'ID_QRIS',
    expiresAt: typeof data.expires_at === 'string' ? data.expires_at : null,
  }
}

export async function simulateXenditQrisPayment(
  qrId: string,
  amount: number,
): Promise<Record<string, unknown>> {
  const { baseUrl, authHeader } = getXenditConfig()

  const response = await fetch(`${baseUrl}/qr_codes/${encodeURIComponent(qrId)}/payments/simulate`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: authHeader,
      'api-version': XENDIT_QR_API_VERSION,
    },
    body: JSON.stringify({ amount: Math.round(amount) }),
  })

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>

  if (!response.ok) {
    const message =
      (typeof data.message === 'string' && data.message) ||
      (typeof data.error_code === 'string' && data.error_code) ||
      `HTTP ${response.status}`
    throw new AppError(
      502,
      'PAYMENT_GATEWAY_ERROR',
      `Gagal simulasi pembayaran QRIS Xendit [${response.status}]: ${message}`,
    )
  }

  return data
}

export async function getXenditQrisPayments(qrId: string): Promise<XenditQrisPaymentRecord[]> {
  const { baseUrl, authHeader } = getXenditConfig()

  const response = await fetch(`${baseUrl}/qr_codes/${encodeURIComponent(qrId)}/payments`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: authHeader,
      'api-version': XENDIT_QR_API_VERSION,
    },
  })

  const raw = (await response.json().catch(() => null)) as unknown

  if (!response.ok) {
    const errObj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
    const message =
      (typeof errObj.message === 'string' && errObj.message) ||
      (typeof errObj.error_code === 'string' && errObj.error_code) ||
      `HTTP ${response.status}`
    throw new AppError(
      502,
      'PAYMENT_GATEWAY_ERROR',
      `Gagal memeriksa status pembayaran QRIS Xendit [${response.status}]: ${message}`,
    )
  }

  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)
      ? ((raw as { data: unknown[] }).data)
      : []

  return list
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : '',
      qrId: typeof item.qr_id === 'string' ? item.qr_id : qrId,
      referenceId: typeof item.reference_id === 'string' ? item.reference_id : '',
      amount: typeof item.amount === 'number' ? item.amount : Number(item.amount ?? 0),
      currency: typeof item.currency === 'string' ? item.currency : 'IDR',
      status: typeof item.status === 'string' ? item.status.toUpperCase() : 'UNKNOWN',
      channelCode: typeof item.channel_code === 'string' ? item.channel_code : null,
      created: typeof item.created === 'string' ? item.created : null,
    }))
}
