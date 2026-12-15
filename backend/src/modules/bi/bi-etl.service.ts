import { prisma } from '../../config/prisma.js'
import { Prisma } from '../../generated/prisma/client.js'
import { calculateSawScores, type SawAlternative } from '../../services/saw.service.js'
import { AppError } from '../../utils/app-error.js'
import { recordSecurityEvent } from '../../utils/audit-logger.js'
import { adminRepository } from '../admin/admin.repository.js'
import {
  buildDimDateRow,
  calculateMdrBreakdown,
  classifyRfmSegment,
  resolvePaymentMethodMeta,
  roundCurrency,
  toDateKey,
  type DimDateInput,
} from './bi-analytics.helpers.js'
import type { RunEtlBody } from './bi.schema.js'

const TOP_SAW_CUTOFF_RANK = 5

export interface EtlExecutionResult {
  runId: string
  runType: 'FULL' | 'INCREMENTAL'
  status: 'SUCCESS'
  triggeredBy: string
  startedAt: string
  finishedAt: string
  durationMs: number
  rowsExtracted: number
  rowsLoaded: number
  summary: {
    dimDate: number
    dimCategory: number
    dimEbook: number
    dimCustomer: number
    dimPaymentMethod: number
    factSales: number
    factOrderFunnel: number
    topSawCutoffRank: number
  }
}

export class BiEtlService {
  async runEtl(
    options: RunEtlBody = { runType: 'FULL' },
    triggeredBy = 'SYSTEM',
  ): Promise<EtlExecutionResult> {
    const startedAt = new Date()
    const runType = options.runType

    const runLog = await prisma.etlRunLog.create({
      data: {
        runType,
        status: 'RUNNING',
        triggeredBy,
        startedAt,
      },
    })

    try {
      let incrementalSince: Date | null = null
      if (runType === 'INCREMENTAL') {
        const lastSuccess = await prisma.etlRunLog.findFirst({
          where: { status: 'SUCCESS', finishedAt: { not: null } },
          orderBy: { finishedAt: 'desc' },
          select: { finishedAt: true },
        })
        incrementalSince = lastSuccess?.finishedAt ?? null
      }

      // 1. EXTRACT — baca data operasional dari schema `public`
      const [
        categories,
        ebooks,
        allUsers,
        orders,
        allTransactions,
        ebookAccesses,
        criteriaStore,
      ] = await Promise.all([
        prisma.category.findMany({
          select: { id: true, name: true, slug: true, isActive: true },
        }),
        prisma.ebook.findMany({
          include: {
            category: { select: { id: true, name: true, slug: true, isActive: true } },
            authorRef: { select: { name: true } },
            _count: { select: { reviews: true } },
          },
        }),
        prisma.user.findMany({
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
        }),
        prisma.order.findMany({
          select: {
            id: true,
            userId: true,
            totalAmount: true,
            status: true,
            createdAt: true,
          },
        }),
        prisma.transaction.findMany({
          include: {
            payment: {
              select: {
                provider: true,
                paymentMethod: true,
              },
            },
            order: {
              select: {
                id: true,
                orderNumber: true,
                items: {
                  select: {
                    id: true,
                    ebookId: true,
                    unitPrice: true,
                  },
                },
              },
            },
          },
        }),
        prisma.ebookAccess.findMany({
          select: {
            id: true,
            grantedAt: true,
            isRevoked: true,
          },
        }),
        adminRepository.getActiveSawCriteria(),
      ])

      const transactionsToLoad = incrementalSince
        ? allTransactions.filter((t) => t.recordedAt >= incrementalSince)
        : allTransactions

      const transactionUserIds = new Set(allTransactions.map((t) => t.userId))
      const customersForDw = allUsers.filter(
        (u) => u.role === 'CUSTOMER' || transactionUserIds.has(u.id),
      )

      const rowsExtracted =
        categories.length +
        ebooks.length +
        customersForDw.length +
        orders.length +
        transactionsToLoad.length +
        ebookAccesses.length

      // 2. TRANSFORM — hitung SAW, dimensi kalender, RFM pelanggan, MDR, & funnel harian
      const activeCriteria = criteriaStore.criteria.filter((c) => c.isActive !== false)
      const activeEbooksForSaw = ebooks.filter((e) => e.isActive && e.category.isActive)

      const sawScoreByEbookId = new Map<string, { score: number; rank: number; isTopSaw: boolean }>()
      if (activeEbooksForSaw.length > 0 && activeCriteria.length > 0) {
        const alternatives: SawAlternative[] = activeEbooksForSaw.map((book) => ({
          id: book.id,
          title: book.title,
          values: {
            price: Number(book.price),
            ratingAvg: Number(book.ratingAvg),
            salesCount: Number(book.salesCount),
            pageCount: Number(book.pageCount ?? 0),
            publishedYear: Number(book.publishedYear ?? 0),
          },
        }))

        const ranked = calculateSawScores(alternatives, activeCriteria)
        for (const item of ranked) {
          sawScoreByEbookId.set(item.ebookId, {
            score: item.sawScore,
            rank: item.rank,
            isTopSaw: item.rank <= TOP_SAW_CUTOFF_RANK,
          })
        }
      }

      // Kumpulkan seluruh tanggal unik untuk DimDate
      const dimDateMap = new Map<number, DimDateInput>()
      const registerDate = (d: Date) => {
        const row = buildDimDateRow(d)
        if (!dimDateMap.has(row.dateKey)) {
          dimDateMap.set(row.dateKey, row)
        }
      }
      registerDate(startedAt)
      for (const u of customersForDw) registerDate(u.createdAt)
      for (const o of orders) registerDate(o.createdAt)
      for (const t of allTransactions) registerDate(t.recordedAt)
      for (const a of ebookAccesses) registerDate(a.grantedAt)

      // Agregasi metrik RFM per pelanggan dari seluruh transaksi sah
      const customerStatsMap = new Map<
        string,
        {
          paidOrders: number
          lifetimeSpend: number
          firstOrderDate: Date | null
          lastOrderDate: Date | null
        }
      >()
      for (const trx of allTransactions) {
        const cur = customerStatsMap.get(trx.userId) ?? {
          paidOrders: 0,
          lifetimeSpend: 0,
          firstOrderDate: null,
          lastOrderDate: null,
        }
        cur.paidOrders += 1
        cur.lifetimeSpend = roundCurrency(cur.lifetimeSpend + Number(trx.amount))
        if (!cur.firstOrderDate || trx.recordedAt < cur.firstOrderDate) {
          cur.firstOrderDate = trx.recordedAt
        }
        if (!cur.lastOrderDate || trx.recordedAt > cur.lastOrderDate) {
          cur.lastOrderDate = trx.recordedAt
        }
        customerStatsMap.set(trx.userId, cur)
      }

      // Kumpulkan metode pembayaran unik
      const paymentMetaMap = new Map<string, ReturnType<typeof resolvePaymentMethodMeta>>()
      for (const trx of allTransactions) {
        const meta = resolvePaymentMethodMeta(
          trx.payment.provider,
          trx.payment.paymentMethod,
          Number(trx.amount),
        )
        const key = `${meta.provider}::${meta.paymentMethod}`
        if (!paymentMetaMap.has(key)) {
          paymentMetaMap.set(key, meta)
        }
      }

      // 3. LOAD — bulk upsert idempoten berparameter ke schema `dw`
      const now = new Date()
      const dimDateRows = Array.from(dimDateMap.values())
      const paymentMetas = Array.from(paymentMetaMap.values())
      const nowMs = startedAt.getTime()

      // Wave 1: Load seluruh 5 tabel Dimensi secara paralel
      const [catRows, payRows, ebookRows, custRows] = await Promise.all([
        (async () => {
          if (dimDateRows.length > 0) {
            await prisma.dimDate.createMany({
              data: dimDateRows,
              skipDuplicates: true,
            })
          }
          if (categories.length === 0) {
            return [] as Array<{ category_key: number; category_id: string }>
          }
          const values = categories.map(
            (cat) =>
              Prisma.sql`(${cat.id}::uuid, ${cat.name}, ${cat.slug}, ${cat.isActive}, ${now})`,
          )
          return prisma.$queryRaw<Array<{ category_key: number; category_id: string }>>(
            Prisma.sql`
              INSERT INTO "dw"."dim_category" ("category_id", "name", "slug", "is_active", "synced_at")
              VALUES ${Prisma.join(values)}
              ON CONFLICT ("category_id") DO UPDATE SET
                "name" = EXCLUDED."name",
                "slug" = EXCLUDED."slug",
                "is_active" = EXCLUDED."is_active",
                "synced_at" = EXCLUDED."synced_at"
              RETURNING "category_key", "category_id"::text
            `,
          )
        })(),
        (async () => {
          if (paymentMetas.length === 0) {
            return [] as Array<{
              payment_method_key: number
              provider: string
              payment_method: string
              mdr_rate: string
            }>
          }
          const values = paymentMetas.map(
            (meta) =>
              Prisma.sql`(${meta.provider}, ${meta.paymentMethod}, ${meta.displayLabel}, ${meta.mdrRate}::decimal(6,4), ${now})`,
          )
          return prisma.$queryRaw<
            Array<{
              payment_method_key: number
              provider: string
              payment_method: string
              mdr_rate: string
            }>
          >(
            Prisma.sql`
              INSERT INTO "dw"."dim_payment_method" ("provider", "payment_method", "display_label", "mdr_rate", "synced_at")
              VALUES ${Prisma.join(values)}
              ON CONFLICT ("provider", "payment_method") DO UPDATE SET
                "display_label" = EXCLUDED."display_label",
                "mdr_rate" = EXCLUDED."mdr_rate",
                "synced_at" = EXCLUDED."synced_at"
              RETURNING "payment_method_key", "provider", "payment_method", "mdr_rate"::text
            `,
          )
        })(),
        (async () => {
          if (ebooks.length === 0) {
            return [] as Array<{ ebook_key: number; ebook_id: string }>
          }
          const values = ebooks.map((book) => {
            const saw = sawScoreByEbookId.get(book.id)
            const latestSawScore = saw?.score ?? 0
            const latestSawRank = saw?.rank ?? null
            const isTopSaw = saw?.isTopSaw ?? false
            const authorName = book.authorRef?.name ?? book.author
            return Prisma.sql`(
              ${book.id}::uuid,
              ${book.title},
              ${authorName},
              ${book.categoryId}::uuid,
              ${book.category.name},
              ${book.category.slug},
              ${Number(book.price)}::decimal(12,2),
              ${book.publishedYear},
              ${book.pageCount},
              ${Number(book.ratingAvg)}::decimal(3,2),
              ${book._count.reviews},
              ${book.salesCount},
              ${latestSawScore}::decimal(6,4),
              ${latestSawRank},
              ${isTopSaw},
              ${book.isActive},
              ${now}
            )`
          })
          return prisma.$queryRaw<Array<{ ebook_key: number; ebook_id: string }>>(
            Prisma.sql`
              INSERT INTO "dw"."dim_ebook" (
                "ebook_id", "title", "author_name", "category_id", "category_name", "category_slug",
                "current_price", "published_year", "page_count", "rating_avg", "review_count",
                "sales_count", "latest_saw_score", "latest_saw_rank", "is_top_saw", "is_active", "synced_at"
              )
              VALUES ${Prisma.join(values)}
              ON CONFLICT ("ebook_id") DO UPDATE SET
                "title" = EXCLUDED."title",
                "author_name" = EXCLUDED."author_name",
                "category_id" = EXCLUDED."category_id",
                "category_name" = EXCLUDED."category_name",
                "category_slug" = EXCLUDED."category_slug",
                "current_price" = EXCLUDED."current_price",
                "published_year" = EXCLUDED."published_year",
                "page_count" = EXCLUDED."page_count",
                "rating_avg" = EXCLUDED."rating_avg",
                "review_count" = EXCLUDED."review_count",
                "sales_count" = EXCLUDED."sales_count",
                "latest_saw_score" = EXCLUDED."latest_saw_score",
                "latest_saw_rank" = EXCLUDED."latest_saw_rank",
                "is_top_saw" = EXCLUDED."is_top_saw",
                "is_active" = EXCLUDED."is_active",
                "synced_at" = EXCLUDED."synced_at"
              RETURNING "ebook_key", "ebook_id"::text
            `,
          )
        })(),
        (async () => {
          if (customersForDw.length === 0) {
            return [] as Array<{ customer_key: number; user_id: string }>
          }
          const values = customersForDw.map((usr) => {
            const stats = customerStatsMap.get(usr.id)
            const totalPaidOrders = stats?.paidOrders ?? 0
            const totalLifetimeSpend = stats?.lifetimeSpend ?? 0
            const firstOrderDateKey = stats?.firstOrderDate ? toDateKey(stats.firstOrderDate) : null
            const lastOrderDateKey = stats?.lastOrderDate ? toDateKey(stats.lastOrderDate) : null
            const recencyDays = stats?.lastOrderDate
              ? Math.max(0, Math.floor((nowMs - stats.lastOrderDate.getTime()) / 86_400_000))
              : null
            const accountAgeDays = Math.max(
              0,
              Math.floor((nowMs - usr.createdAt.getTime()) / 86_400_000),
            )
            const rfmSegment = classifyRfmSegment({
              totalPaidOrders,
              totalLifetimeSpend,
              recencyDays,
              accountAgeDays,
            })

            return Prisma.sql`(
              ${usr.id}::uuid,
              ${usr.fullName},
              ${usr.email},
              ${toDateKey(usr.createdAt)},
              ${firstOrderDateKey},
              ${lastOrderDateKey},
              ${recencyDays},
              ${totalPaidOrders},
              ${totalLifetimeSpend}::decimal(12,2),
              ${rfmSegment}::"dw"."RfmSegment",
              ${usr.isActive},
              ${now}
            )`
          })
          return prisma.$queryRaw<Array<{ customer_key: number; user_id: string }>>(
            Prisma.sql`
              INSERT INTO "dw"."dim_customer" (
                "user_id", "full_name", "email", "registered_date_key",
                "first_order_date_key", "last_order_date_key", "recency_days",
                "total_paid_orders", "total_lifetime_spend", "rfm_segment", "is_active", "synced_at"
              )
              VALUES ${Prisma.join(values)}
              ON CONFLICT ("user_id") DO UPDATE SET
                "full_name" = EXCLUDED."full_name",
                "email" = EXCLUDED."email",
                "registered_date_key" = EXCLUDED."registered_date_key",
                "first_order_date_key" = EXCLUDED."first_order_date_key",
                "last_order_date_key" = EXCLUDED."last_order_date_key",
                "recency_days" = EXCLUDED."recency_days",
                "total_paid_orders" = EXCLUDED."total_paid_orders",
                "total_lifetime_spend" = EXCLUDED."total_lifetime_spend",
                "rfm_segment" = EXCLUDED."rfm_segment",
                "is_active" = EXCLUDED."is_active",
                "synced_at" = EXCLUDED."synced_at"
              RETURNING "customer_key", "user_id"::text
            `,
          )
        })(),
      ])

      const categoryKeyById = new Map(catRows.map((r) => [r.category_id, r.category_key]))
      const paymentKeyByComposite = new Map(
        payRows.map((r) => [
          `${r.provider}::${r.payment_method}`,
          { key: r.payment_method_key, mdrRate: Number(r.mdr_rate) },
        ]),
      )
      const ebookMetaById = new Map(
        ebooks.map((b) => {
          const saw = sawScoreByEbookId.get(b.id)
          return [
            b.id,
            {
              categoryId: b.categoryId,
              sawScore: saw?.score ?? 0,
              isTopSaw: saw?.isTopSaw ?? false,
            },
          ]
        }),
      )
      const ebookKeyById = new Map(ebookRows.map((r) => [r.ebook_id, r.ebook_key]))
      const customerKeyById = new Map(custRows.map((r) => [r.user_id, r.customer_key]))

      // Siapkan FactSales
      const factSalesValues: Prisma.Sql[] = []
      for (const trx of transactionsToLoad) {
        const customerKey = customerKeyById.get(trx.userId)
        const payMeta = resolvePaymentMethodMeta(
          trx.payment.provider,
          trx.payment.paymentMethod,
          Number(trx.amount),
        )
        const paymentEntry = paymentKeyByComposite.get(
          `${payMeta.provider}::${payMeta.paymentMethod}`,
        )
        const dateKey = toDateKey(trx.recordedAt)

        if (!customerKey || !paymentEntry) continue

        for (const item of trx.order.items) {
          const ebookKey = ebookKeyById.get(item.ebookId)
          const ebookMeta = ebookMetaById.get(item.ebookId)
          if (!ebookKey || !ebookMeta) continue
          const categoryKey = categoryKeyById.get(ebookMeta.categoryId)
          if (!categoryKey) continue

          const mdr = calculateMdrBreakdown(Number(item.unitPrice), paymentEntry.mdrRate)
          factSalesValues.push(
            Prisma.sql`(
              ${item.id}::uuid,
              ${trx.orderId}::uuid,
              ${trx.id}::uuid,
              ${trx.order.orderNumber},
              ${trx.transactionCode},
              ${dateKey},
              ${ebookKey},
              ${categoryKey},
              ${customerKey},
              ${paymentEntry.key},
              1,
              ${mdr.grossAmount}::decimal(12,2),
              ${mdr.mdrFeeAmount}::decimal(12,2),
              ${mdr.netRevenueAmount}::decimal(12,2),
              ${ebookMeta.sawScore}::decimal(6,4),
              ${ebookMeta.isTopSaw},
              ${trx.recordedAt},
              ${now}
            )`,
          )
        }
      }

      // Siapkan FactOrderFunnel
      interface DailyFunnelAccumulator {
        dateKey: number
        totalOrdersCreated: number
        paidOrdersCount: number
        pendingOrdersCount: number
        expiredOrdersCount: number
        cancelledOrdersCount: number
        failedOrdersCount: number
        accessesGrantedCount: number
        newCustomersCount: number
        grossOrderValue: number
        paidOrderValue: number
      }

      const funnelByDateKey = new Map<number, DailyFunnelAccumulator>()
      const getFunnelBucket = (dateKey: number): DailyFunnelAccumulator => {
        let bucket = funnelByDateKey.get(dateKey)
        if (!bucket) {
          bucket = {
            dateKey,
            totalOrdersCreated: 0,
            paidOrdersCount: 0,
            pendingOrdersCount: 0,
            expiredOrdersCount: 0,
            cancelledOrdersCount: 0,
            failedOrdersCount: 0,
            accessesGrantedCount: 0,
            newCustomersCount: 0,
            grossOrderValue: 0,
            paidOrderValue: 0,
          }
          funnelByDateKey.set(dateKey, bucket)
        }
        return bucket
      }

      for (const ord of orders) {
        const bucket = getFunnelBucket(toDateKey(ord.createdAt))
        const amt = Number(ord.totalAmount)
        bucket.totalOrdersCreated += 1
        bucket.grossOrderValue = roundCurrency(bucket.grossOrderValue + amt)

        if (ord.status === 'PAID') {
          bucket.paidOrdersCount += 1
          bucket.paidOrderValue = roundCurrency(bucket.paidOrderValue + amt)
        } else if (ord.status === 'PENDING') {
          bucket.pendingOrdersCount += 1
        } else if (ord.status === 'EXPIRED') {
          bucket.expiredOrdersCount += 1
        } else if (ord.status === 'CANCELLED') {
          bucket.cancelledOrdersCount += 1
        } else if (ord.status === 'FAILED') {
          bucket.failedOrdersCount += 1
        }
      }

      for (const acc of ebookAccesses) {
        if (!acc.isRevoked) {
          const bucket = getFunnelBucket(toDateKey(acc.grantedAt))
          bucket.accessesGrantedCount += 1
        }
      }

      for (const usr of allUsers) {
        if (usr.role === 'CUSTOMER') {
          const bucket = getFunnelBucket(toDateKey(usr.createdAt))
          bucket.newCustomersCount += 1
        }
      }

      const funnelRows = Array.from(funnelByDateKey.values())
      const funnelValues = funnelRows.map((f) => {
        const conversionRatePct =
          f.totalOrdersCreated > 0
            ? Math.min(100, Math.round((f.paidOrdersCount / f.totalOrdersCreated) * 10000) / 100)
            : 0
        return Prisma.sql`(
          ${f.dateKey},
          ${f.totalOrdersCreated},
          ${f.paidOrdersCount},
          ${f.pendingOrdersCount},
          ${f.expiredOrdersCount},
          ${f.cancelledOrdersCount},
          ${f.failedOrdersCount},
          ${f.accessesGrantedCount},
          ${f.newCustomersCount},
          ${f.grossOrderValue}::decimal(14,2),
          ${f.paidOrderValue}::decimal(14,2),
          ${conversionRatePct}::decimal(5,2),
          ${now}
        )`
      })

      // Wave 2: Load kedua tabel Fakta secara paralel
      await Promise.all([
        factSalesValues.length > 0
          ? prisma.$executeRaw(
              Prisma.sql`
                INSERT INTO "dw"."fact_sales" (
                  "order_item_id", "order_id", "transaction_id", "order_number", "transaction_code",
                  "date_key", "ebook_key", "category_key", "customer_key", "payment_method_key",
                  "quantity", "gross_amount", "mdr_fee_amount", "net_revenue_amount",
                  "saw_score_at_sync", "is_top_saw_book", "recorded_at", "loaded_at"
                )
                VALUES ${Prisma.join(factSalesValues)}
                ON CONFLICT ("order_item_id") DO UPDATE SET
                  "order_id" = EXCLUDED."order_id",
                  "transaction_id" = EXCLUDED."transaction_id",
                  "order_number" = EXCLUDED."order_number",
                  "transaction_code" = EXCLUDED."transaction_code",
                  "date_key" = EXCLUDED."date_key",
                  "ebook_key" = EXCLUDED."ebook_key",
                  "category_key" = EXCLUDED."category_key",
                  "customer_key" = EXCLUDED."customer_key",
                  "payment_method_key" = EXCLUDED."payment_method_key",
                  "quantity" = EXCLUDED."quantity",
                  "gross_amount" = EXCLUDED."gross_amount",
                  "mdr_fee_amount" = EXCLUDED."mdr_fee_amount",
                  "net_revenue_amount" = EXCLUDED."net_revenue_amount",
                  "saw_score_at_sync" = EXCLUDED."saw_score_at_sync",
                  "is_top_saw_book" = EXCLUDED."is_top_saw_book",
                  "recorded_at" = EXCLUDED."recorded_at",
                  "loaded_at" = EXCLUDED."loaded_at"
              `,
            )
          : Promise.resolve(0),
        funnelValues.length > 0
          ? prisma.$executeRaw(
              Prisma.sql`
                INSERT INTO "dw"."fact_order_funnel" (
                  "date_key", "total_orders_created", "paid_orders_count", "pending_orders_count",
                  "expired_orders_count", "cancelled_orders_count", "failed_orders_count",
                  "accesses_granted_count", "new_customers_count", "gross_order_value",
                  "paid_order_value", "conversion_rate_pct", "loaded_at"
                )
                VALUES ${Prisma.join(funnelValues)}
                ON CONFLICT ("date_key") DO UPDATE SET
                  "total_orders_created" = EXCLUDED."total_orders_created",
                  "paid_orders_count" = EXCLUDED."paid_orders_count",
                  "pending_orders_count" = EXCLUDED."pending_orders_count",
                  "expired_orders_count" = EXCLUDED."expired_orders_count",
                  "cancelled_orders_count" = EXCLUDED."cancelled_orders_count",
                  "failed_orders_count" = EXCLUDED."failed_orders_count",
                  "accesses_granted_count" = EXCLUDED."accesses_granted_count",
                  "new_customers_count" = EXCLUDED."new_customers_count",
                  "gross_order_value" = EXCLUDED."gross_order_value",
                  "paid_order_value" = EXCLUDED."paid_order_value",
                  "conversion_rate_pct" = EXCLUDED."conversion_rate_pct",
                  "loaded_at" = EXCLUDED."loaded_at"
              `,
            )
          : Promise.resolve(0),
      ])

      const finishedAt = new Date()
      const durationMs = finishedAt.getTime() - startedAt.getTime()
      const summary = {
        dimDate: dimDateRows.length,
        dimCategory: categories.length,
        dimEbook: ebooks.length,
        dimCustomer: customersForDw.length,
        dimPaymentMethod: paymentMetas.length,
        factSales: factSalesValues.length,
        factOrderFunnel: funnelRows.length,
        topSawCutoffRank: TOP_SAW_CUTOFF_RANK,
      }
      const rowsLoaded =
        summary.dimDate +
        summary.dimCategory +
        summary.dimEbook +
        summary.dimCustomer +
        summary.dimPaymentMethod +
        summary.factSales +
        summary.factOrderFunnel

      await prisma.etlRunLog.update({
        where: { id: runLog.id },
        data: {
          status: 'SUCCESS',
          finishedAt,
          durationMs,
          rowsExtracted,
          rowsLoaded,
          summary,
        },
      })

      if (triggeredBy === 'SCHEDULER') {
        recordSecurityEvent({
          action: 'SCHEDULED_RUN_DW_ETL',
          entityType: 'DATA_WAREHOUSE',
          entityId: runLog.id,
          metadata: {
            runType,
            durationMs,
            rowsExtracted,
            rowsLoaded,
          },
        })
      } else if (triggeredBy !== 'CLI' && triggeredBy !== 'SYSTEM') {
        recordSecurityEvent({
          action: 'ADMIN_RUN_DW_ETL',
          entityType: 'DATA_WAREHOUSE',
          entityId: runLog.id,
          actorSupabaseId: triggeredBy,
          metadata: {
            runType,
            durationMs,
            rowsExtracted,
            rowsLoaded,
          },
        })
      }

      return {
        runId: runLog.id,
        runType,
        status: 'SUCCESS',
        triggeredBy,
        startedAt: startedAt.toISOString(),
        finishedAt: finishedAt.toISOString(),
        durationMs,
        rowsExtracted,
        rowsLoaded,
        summary,
      }
    } catch (err) {
      const finishedAt = new Date()
      const durationMs = finishedAt.getTime() - startedAt.getTime()
      const message = err instanceof Error ? err.message : 'Gagal menjalankan pipeline ETL DW'

      await prisma.etlRunLog
        .update({
          where: { id: runLog.id },
          data: {
            status: 'FAILED',
            finishedAt,
            durationMs,
            errorMessage: message.slice(0, 1000),
          },
        })
        .catch(() => {})

      throw new AppError(500, 'DW_ETL_FAILED', `Pipeline ETL Data Warehouse gagal: ${message}`)
    }
  }
}

export const biEtlService = new BiEtlService()
