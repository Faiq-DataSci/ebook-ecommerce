import crypto from 'node:crypto'
import { env } from '../../config/env.js'
import { prisma } from '../../config/prisma.js'
import {
  getXenditQrisPayments,
  isXenditTestMode,
  simulateXenditQrisPayment,
} from '../../integrations/payment/xendit.client.js'
import { AppError } from '../../utils/app-error.js'
import { recordSecurityEvent } from '../../utils/audit-logger.js'
import { invalidateCatalogAndSawCache } from '../../utils/ttl-cache.js'
import type {
  DemoQrisLookupInput,
  DemoQrisPayInput,
  PaymentWebhookInput,
} from './payment.schema.js'

interface StoredQrPayload {
  qrId?: string
  referenceId?: string
  qrString?: string
  status?: string
  channelCode?: string
  expiresAt?: string | null
}

function parseStoredQrPayload(raw: unknown): StoredQrPayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null
  }
  return raw as StoredQrPayload
}

const demoPaymentInclude = {
  order: {
    include: {
      items: {
        include: {
          ebook: {
            select: {
              id: true,
              title: true,
              author: true,
            },
          },
        },
      },
      transaction: true,
    },
  },
} as const

export class PaymentService {
  verifyWebhookSignature(
    signatureHeader: string | undefined,
    rawBody: Buffer | string | undefined,
    secretOverride?: string,
  ): boolean {
    const secret =
      secretOverride ||
      process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET ||
      env.PAYMENT_GATEWAY_WEBHOOK_SECRET ||
      env.PAYMENT_GATEWAY_SERVER_KEY

    // If secret is not configured in development or test, allow if signatureHeader is provided
    if (!secret) {
      if (env.NODE_ENV !== 'production') {
        return Boolean(signatureHeader)
      }
      return false
    }

    if (!signatureHeader) {
      return false
    }

    const bodyContent = typeof rawBody === 'string' ? rawBody : rawBody?.toString('utf8') || ''
    const expected = crypto.createHmac('sha512', secret).update(bodyContent).digest('hex')

    if (signatureHeader.length !== expected.length) {
      return false
    }

    return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected))
  }

  verifyXenditCallbackToken(
    callbackToken: string | undefined,
    secretOverride?: string,
  ): boolean {
    const expectedToken =
      secretOverride ||
      process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET ||
      env.PAYMENT_GATEWAY_WEBHOOK_SECRET

    if (!expectedToken) {
      if (env.NODE_ENV !== 'production') {
        return Boolean(callbackToken)
      }
      return false
    }

    if (!callbackToken) {
      return false
    }

    if (callbackToken.length !== expectedToken.length) {
      return false
    }

    return crypto.timingSafeEqual(Buffer.from(callbackToken), Buffer.from(expectedToken))
  }

  async processWebhook(payload: PaymentWebhookInput) {
    const payment = await prisma.payment.findUnique({
      where: { externalRef: payload.externalRef },
      include: {
        order: {
          include: {
            items: true,
          },
        },
      },
    })

    if (!payment || !payment.order) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Data pembayaran tidak ditemukan')
    }

    // Idempotency: if payment is already in final state, respond gracefully without re-mutating
    if (['VERIFIED', 'FAILED', 'EXPIRED'].includes(payment.status)) {
      return {
        processed: false,
        idempotentReplay: true,
        status: payment.status,
        message: 'DUPLICATE_WEBHOOK: Notifikasi pembayaran sudah diproses sebelumnya',
      }
    }

    // Verify amount match
    const payloadAmount = Number(payload.amount).toFixed(2)
    const paymentAmount = Number(payment.amount).toFixed(2)
    if (payloadAmount !== paymentAmount) {
      throw new AppError(
        400,
        'PAYMENT_AMOUNT_MISMATCH',
        `Nominal webhook (${payloadAmount}) tidak sesuai dengan tagihan pesanan (${paymentAmount})`,
      )
    }

    const isPaid = ['VERIFIED', 'PAID', 'SETTLEMENT', 'CAPTURED'].includes(payload.status)
    const isFailed = ['FAILED', 'DENY', 'CANCEL'].includes(payload.status)
    const isExpired = payload.status === 'EXPIRED'

    if (isPaid) {
      return prisma.$transaction(async (tx) => {
        const now = new Date()

        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: 'VERIFIED',
            paidAt: now,
          },
        })

        await tx.order.update({
          where: { id: payment.order.id },
          data: {
            status: 'PAID',
          },
        })

        await tx.transaction.create({
          data: {
            orderId: payment.order.id,
            paymentId: payment.id,
            userId: payment.order.userId,
            transactionCode: `TRX-${payment.order.orderNumber}`,
            amount: payment.amount,
            recordedAt: now,
          },
        })

        for (const item of payment.order.items) {
          await tx.ebookAccess.upsert({
            where: {
              userId_ebookId: {
                userId: payment.order.userId,
                ebookId: item.ebookId,
              },
            },
            update: {
              isRevoked: false,
              orderId: payment.order.id,
              grantedAt: now,
            },
            create: {
              userId: payment.order.userId,
              ebookId: item.ebookId,
              orderId: payment.order.id,
              isRevoked: false,
              grantedAt: now,
            },
          })

          await tx.ebook.update({
            where: { id: item.ebookId },
            data: {
              salesCount: {
                increment: 1,
              },
            },
          })
        }

        return {
          processed: true,
          status: 'VERIFIED',
          message: 'Pembayaran berhasil diverifikasi dan hak akses e-book telah diberikan',
        }
      }).then((txResult) => {
        invalidateCatalogAndSawCache()
        return txResult
      })
    }

    if (isFailed) {
      await prisma.$transaction([
        prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'FAILED' },
        }),
        prisma.order.update({
          where: { id: payment.order.id },
          data: { status: 'FAILED' },
        }),
      ])

      return {
        processed: true,
        status: 'FAILED',
        message: 'Pembayaran ditandai gagal',
      }
    }

    if (isExpired) {
      await prisma.$transaction([
        prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'EXPIRED' },
        }),
        prisma.order.update({
          where: { id: payment.order.id },
          data: { status: 'EXPIRED' },
        }),
      ])

      return {
        processed: true,
        status: 'EXPIRED',
        message: 'Pembayaran ditandai kedaluwarsa',
      }
    }

    return {
      processed: false,
      status: payment.status,
      message: 'Status pembayaran dalam antrean',
    }
  }

  getDemoQrisStatus() {
    return {
      demoEnabled: isXenditTestMode(),
      provider: process.env.PAYMENT_GATEWAY_PROVIDER || env.PAYMENT_GATEWAY_PROVIDER,
      isProductionGateway: !isXenditTestMode(),
      label: isXenditTestMode()
        ? 'MODE DEMO — XENDIT TEST MODE'
        : 'MODE PRODUKSI (Simulasi Demo Dinonaktifkan)',
    }
  }

  assertTestModeAllowed(): void {
    if (!isXenditTestMode()) {
      throw new AppError(
        403,
        'DEMO_PAYMENT_DISABLED',
        'Simulasi pembayaran QRIS demo hanya diizinkan pada Xendit Test Mode (non-produksi)',
      )
    }
  }

  private async findPaymentByDemoQuery(input: DemoQrisLookupInput) {
    if (input.externalRef) {
      return prisma.payment.findUnique({
        where: { externalRef: input.externalRef },
        include: demoPaymentInclude,
      })
    }

    if (input.orderNumber) {
      return prisma.payment.findFirst({
        where: { order: { orderNumber: input.orderNumber } },
        orderBy: { createdAt: 'desc' },
        include: demoPaymentInclude,
      })
    }

    if (input.qrString) {
      const trimmed = input.qrString.trim()
      const byQrPayload = await prisma.payment.findFirst({
        where: {
          qrPayload: {
            path: ['qrString'],
            equals: trimmed,
          },
        },
        orderBy: { createdAt: 'desc' },
        include: demoPaymentInclude,
      })
      if (byQrPayload) {
        return byQrPayload
      }

      // Fallback apabila pemindai menerima externalRef (PAY-ORD-...) atau nomor pesanan (ORD-...)
      return prisma.payment.findFirst({
        where: {
          OR: [{ externalRef: trimmed }, { order: { orderNumber: trimmed } }],
        },
        orderBy: { createdAt: 'desc' },
        include: demoPaymentInclude,
      })
    }

    return null
  }

  async lookupDemoQris(input: DemoQrisLookupInput) {
    this.assertTestModeAllowed()

    const payment = await this.findPaymentByDemoQuery(input)
    if (!payment || !payment.order) {
      throw new AppError(
        404,
        'PAYMENT_NOT_FOUND',
        'Kode QRIS tidak ditemukan pada daftar tagihan aktif sistem',
      )
    }

    const qrObj = parseStoredQrPayload(payment.qrPayload)
    const effectiveExpiresAt = payment.expiresAt ?? payment.order.expiresAt

    return {
      isDemoMode: true,
      modeLabel: 'MODE DEMO — XENDIT TEST MODE',
      merchantName: 'Buku Kita Digital (Xendit Test Mode)',
      paymentId: payment.id,
      orderId: payment.order.id,
      orderNumber: payment.order.orderNumber,
      externalRef: payment.externalRef,
      qrId: qrObj?.qrId ?? null,
      provider: payment.provider,
      paymentMethod: payment.paymentMethod,
      amount: Number(payment.amount),
      status: payment.status,
      orderStatus: payment.order.status,
      expiresAt: effectiveExpiresAt.toISOString(),
      paidAt: payment.paidAt?.toISOString() ?? null,
      transactionCode: payment.order.transaction?.transactionCode ?? null,
      items: payment.order.items.map((item) => ({
        ebookId: item.ebookId,
        title: item.ebook.title,
        author: item.ebook.author,
        unitPrice: Number(item.unitPrice),
      })),
    }
  }

  async simulateXenditSettlementIfAvailable(
    payment: {
      provider: string
      amount: unknown
      qrPayload: unknown
    },
  ): Promise<{ xenditSimulated: boolean; xenditPaymentId: string | null }> {
    const qrObj = parseStoredQrPayload(payment.qrPayload)
    const qrId = qrObj?.qrId?.trim() || ''
    const serverKey = process.env.PAYMENT_GATEWAY_SERVER_KEY || env.PAYMENT_GATEWAY_SERVER_KEY
    const shouldCallXendit =
      payment.provider === 'xendit' &&
      Boolean(qrId) &&
      Boolean(serverKey) &&
      process.env.NODE_ENV !== 'test'

    if (!shouldCallXendit) {
      return { xenditSimulated: false, xenditPaymentId: null }
    }

    try {
      const simRes = await simulateXenditQrisPayment(qrId, Number(payment.amount))
      const simId = typeof simRes.id === 'string' ? simRes.id : null
      return { xenditSimulated: true, xenditPaymentId: simId }
    } catch (err) {
      // Jika QR sudah sempat dibayar di Xendit Dashboard Test Mode, cek daftar pembayaran QR terlebih dahulu
      const existingPayments = await getXenditQrisPayments(qrId).catch(() => [])
      const succeeded = existingPayments.find((item) =>
        ['SUCCEEDED', 'COMPLETED', 'PAID'].includes(item.status),
      )
      if (succeeded) {
        return { xenditSimulated: true, xenditPaymentId: succeeded.id || null }
      }
      throw err
    }
  }

  async payDemoQris(input: DemoQrisPayInput) {
    this.assertTestModeAllowed()

    const payment = await this.findPaymentByDemoQuery(input)
    if (!payment || !payment.order || !payment.externalRef) {
      throw new AppError(
        404,
        'PAYMENT_NOT_FOUND',
        'Tagihan QRIS tidak ditemukan pada sistem',
      )
    }

    if (payment.status === 'VERIFIED' || payment.order.status === 'PAID') {
      return {
        isDemoMode: true,
        modeLabel: 'MODE DEMO — XENDIT TEST MODE',
        processed: false,
        idempotentReplay: true,
        status: 'VERIFIED',
        orderId: payment.order.id,
        orderNumber: payment.order.orderNumber,
        externalRef: payment.externalRef,
        transactionCode:
          payment.order.transaction?.transactionCode ?? `TRX-${payment.order.orderNumber}`,
        amount: Number(payment.amount),
        walletSource: input.walletSource,
        xenditSimulated: false,
        paidAt: (payment.paidAt ?? new Date()).toISOString(),
        message: 'Tagihan QRIS ini sudah berstatus Lunas sebelumnya',
      }
    }

    if (payment.status !== 'PENDING' || payment.order.status !== 'PENDING') {
      throw new AppError(
        409,
        'PAYMENT_NOT_PENDING',
        `Tagihan QRIS ini berstatus ${payment.status} dan tidak dapat dibayar lagi`,
      )
    }

    const effectiveExpiresAt = payment.expiresAt ?? payment.order.expiresAt
    if (effectiveExpiresAt.getTime() < Date.now()) {
      await this.processWebhook({
        externalRef: payment.externalRef,
        status: 'EXPIRED',
        amount: Number(payment.amount),
        orderNumber: payment.order.orderNumber,
      })
      throw new AppError(
        409,
        'PAYMENT_EXPIRED',
        'Batas waktu pembayaran QRIS telah berakhir',
      )
    }

    const { xenditSimulated, xenditPaymentId } =
      await this.simulateXenditSettlementIfAvailable(payment)

    const webhookResult = await this.processWebhook({
      externalRef: payment.externalRef,
      status: 'PAID',
      amount: Number(payment.amount),
      orderNumber: payment.order.orderNumber,
    })

    const qrObj = parseStoredQrPayload(payment.qrPayload)
    recordSecurityEvent({
      action: 'DEMO_QRIS_SCAN_PAYMENT',
      entityType: 'ORDER',
      entityId: payment.order.id,
      metadata: {
        orderNumber: payment.order.orderNumber,
        externalRef: payment.externalRef,
        qrId: qrObj?.qrId ?? null,
        walletSource: input.walletSource,
        amount: Number(payment.amount),
        xenditSimulated,
        xenditPaymentId,
      },
    })

    return {
      isDemoMode: true,
      modeLabel: 'MODE DEMO — XENDIT TEST MODE',
      processed: webhookResult.processed,
      idempotentReplay: Boolean('idempotentReplay' in webhookResult && webhookResult.idempotentReplay),
      status: webhookResult.status,
      orderId: payment.order.id,
      orderNumber: payment.order.orderNumber,
      externalRef: payment.externalRef,
      transactionCode: `TRX-${payment.order.orderNumber}`,
      amount: Number(payment.amount),
      walletSource: input.walletSource,
      xenditSimulated,
      xenditPaymentId,
      paidAt: new Date().toISOString(),
      message:
        'Pembayaran QRIS demo berhasil diverifikasi (Xendit Test Mode). Omzet tercatat di Admin dan hak baca e-book telah aktif.',
    }
  }

  async syncPendingOrderWithXendit(orderId: string): Promise<boolean> {
    if (process.env.NODE_ENV === 'test') {
      return false
    }

    const serverKey = process.env.PAYMENT_GATEWAY_SERVER_KEY || env.PAYMENT_GATEWAY_SERVER_KEY
    if (!serverKey) {
      return false
    }

    const payment = await prisma.payment.findFirst({
      where: {
        orderId,
        status: 'PENDING',
        provider: 'xendit',
      },
      orderBy: { createdAt: 'desc' },
    })

    if (!payment || !payment.externalRef) {
      return false
    }

    const qrObj = parseStoredQrPayload(payment.qrPayload)
    const qrId = qrObj?.qrId?.trim()
    if (!qrId) {
      return false
    }

    try {
      const gatewayPayments = await getXenditQrisPayments(qrId)
      const succeeded = gatewayPayments.find((item) =>
        ['SUCCEEDED', 'COMPLETED', 'PAID'].includes(item.status),
      )

      if (!succeeded) {
        return false
      }

      const result = await this.processWebhook({
        externalRef: payment.externalRef,
        status: 'PAID',
        amount: Number(payment.amount),
      })

      return Boolean(result.processed)
    } catch {
      // Fail-safe: gangguan jaringan sementara ke Xendit tidak boleh memecah GET /orders/:id
      return false
    }
  }
}

export const paymentService = new PaymentService()
