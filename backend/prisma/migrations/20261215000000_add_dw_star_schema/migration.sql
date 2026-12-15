-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "dw";

-- CreateEnum
CREATE TYPE "dw"."RfmSegment" AS ENUM ('CHAMPION', 'LOYAL', 'POTENTIAL', 'NEW', 'AT_RISK', 'INACTIVE');

-- CreateEnum
CREATE TYPE "dw"."EtlRunType" AS ENUM ('FULL', 'INCREMENTAL');

-- CreateEnum
CREATE TYPE "dw"."EtlRunStatus" AS ENUM ('RUNNING', 'SUCCESS', 'FAILED');

-- CreateTable: DimDate
CREATE TABLE "dw"."dim_date" (
    "date_key" INTEGER NOT NULL,
    "full_date" DATE NOT NULL,
    "day_of_week" INTEGER NOT NULL,
    "day_name" VARCHAR(20) NOT NULL,
    "day_of_month" INTEGER NOT NULL,
    "week_of_year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "month_name" VARCHAR(20) NOT NULL,
    "quarter" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "is_weekend" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "dim_date_pkey" PRIMARY KEY ("date_key"),
    CONSTRAINT "dim_date_month_chk" CHECK ("month" >= 1 AND "month" <= 12),
    CONSTRAINT "dim_date_quarter_chk" CHECK ("quarter" >= 1 AND "quarter" <= 4),
    CONSTRAINT "dim_date_day_of_week_chk" CHECK ("day_of_week" >= 0 AND "day_of_week" <= 6)
);

-- CreateTable: DimCategory
CREATE TABLE "dw"."dim_category" (
    "category_key" SERIAL NOT NULL,
    "category_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "synced_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dim_category_pkey" PRIMARY KEY ("category_key")
);

-- CreateTable: DimEbook
CREATE TABLE "dw"."dim_ebook" (
    "ebook_key" SERIAL NOT NULL,
    "ebook_id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "author_name" VARCHAR(150) NOT NULL,
    "category_id" UUID NOT NULL,
    "category_name" VARCHAR(100) NOT NULL,
    "category_slug" VARCHAR(120) NOT NULL,
    "current_price" DECIMAL(12,2) NOT NULL,
    "published_year" INTEGER,
    "page_count" INTEGER,
    "rating_avg" DECIMAL(3,2) NOT NULL DEFAULT 0,
    "review_count" INTEGER NOT NULL DEFAULT 0,
    "sales_count" INTEGER NOT NULL DEFAULT 0,
    "latest_saw_score" DECIMAL(6,4) NOT NULL DEFAULT 0,
    "latest_saw_rank" INTEGER,
    "is_top_saw" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "synced_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dim_ebook_pkey" PRIMARY KEY ("ebook_key"),
    CONSTRAINT "dim_ebook_price_chk" CHECK ("current_price" >= 0),
    CONSTRAINT "dim_ebook_rating_chk" CHECK ("rating_avg" >= 0 AND "rating_avg" <= 5),
    CONSTRAINT "dim_ebook_saw_score_chk" CHECK ("latest_saw_score" >= 0 AND "latest_saw_score" <= 1)
);

-- CreateTable: DimCustomer
CREATE TABLE "dw"."dim_customer" (
    "customer_key" SERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "registered_date_key" INTEGER NOT NULL,
    "first_order_date_key" INTEGER,
    "last_order_date_key" INTEGER,
    "recency_days" INTEGER,
    "total_paid_orders" INTEGER NOT NULL DEFAULT 0,
    "total_lifetime_spend" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "rfm_segment" "dw"."RfmSegment" NOT NULL DEFAULT 'NEW',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "synced_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dim_customer_pkey" PRIMARY KEY ("customer_key"),
    CONSTRAINT "dim_customer_orders_chk" CHECK ("total_paid_orders" >= 0),
    CONSTRAINT "dim_customer_spend_chk" CHECK ("total_lifetime_spend" >= 0)
);

-- CreateTable: DimPaymentMethod
CREATE TABLE "dw"."dim_payment_method" (
    "payment_method_key" SERIAL NOT NULL,
    "provider" VARCHAR(30) NOT NULL,
    "payment_method" VARCHAR(50) NOT NULL,
    "display_label" VARCHAR(100) NOT NULL,
    "mdr_rate" DECIMAL(6,4) NOT NULL DEFAULT 0,
    "synced_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dim_payment_method_pkey" PRIMARY KEY ("payment_method_key"),
    CONSTRAINT "dim_payment_method_mdr_chk" CHECK ("mdr_rate" >= 0 AND "mdr_rate" <= 1)
);

-- CreateTable: FactSales
CREATE TABLE "dw"."fact_sales" (
    "sales_key" SERIAL NOT NULL,
    "order_item_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "order_number" VARCHAR(40) NOT NULL,
    "transaction_code" VARCHAR(50) NOT NULL,
    "date_key" INTEGER NOT NULL,
    "ebook_key" INTEGER NOT NULL,
    "category_key" INTEGER NOT NULL,
    "customer_key" INTEGER NOT NULL,
    "payment_method_key" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "gross_amount" DECIMAL(12,2) NOT NULL,
    "mdr_fee_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "net_revenue_amount" DECIMAL(12,2) NOT NULL,
    "saw_score_at_sync" DECIMAL(6,4) NOT NULL DEFAULT 0,
    "is_top_saw_book" BOOLEAN NOT NULL DEFAULT false,
    "recorded_at" TIMESTAMPTZ NOT NULL,
    "loaded_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fact_sales_pkey" PRIMARY KEY ("sales_key"),
    CONSTRAINT "fact_sales_quantity_chk" CHECK ("quantity" > 0),
    CONSTRAINT "fact_sales_gross_chk" CHECK ("gross_amount" >= 0),
    CONSTRAINT "fact_sales_mdr_chk" CHECK ("mdr_fee_amount" >= 0),
    CONSTRAINT "fact_sales_net_chk" CHECK ("net_revenue_amount" >= 0)
);

-- CreateTable: FactOrderFunnel
CREATE TABLE "dw"."fact_order_funnel" (
    "date_key" INTEGER NOT NULL,
    "total_orders_created" INTEGER NOT NULL DEFAULT 0,
    "paid_orders_count" INTEGER NOT NULL DEFAULT 0,
    "pending_orders_count" INTEGER NOT NULL DEFAULT 0,
    "expired_orders_count" INTEGER NOT NULL DEFAULT 0,
    "cancelled_orders_count" INTEGER NOT NULL DEFAULT 0,
    "failed_orders_count" INTEGER NOT NULL DEFAULT 0,
    "accesses_granted_count" INTEGER NOT NULL DEFAULT 0,
    "new_customers_count" INTEGER NOT NULL DEFAULT 0,
    "gross_order_value" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "paid_order_value" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "conversion_rate_pct" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "loaded_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fact_order_funnel_pkey" PRIMARY KEY ("date_key"),
    CONSTRAINT "fact_order_funnel_conv_chk" CHECK ("conversion_rate_pct" >= 0 AND "conversion_rate_pct" <= 100)
);

-- CreateTable: EtlRunLog
CREATE TABLE "dw"."etl_run_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "run_type" "dw"."EtlRunType" NOT NULL DEFAULT 'FULL',
    "status" "dw"."EtlRunStatus" NOT NULL DEFAULT 'RUNNING',
    "triggered_by" VARCHAR(100),
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ,
    "duration_ms" INTEGER,
    "rows_extracted" INTEGER NOT NULL DEFAULT 0,
    "rows_loaded" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "summary" JSONB,

    CONSTRAINT "etl_run_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dim_date_full_date_key" ON "dw"."dim_date"("full_date");
CREATE INDEX "dim_date_year_month_idx" ON "dw"."dim_date"("year", "month");
CREATE INDEX "dim_date_year_quarter_idx" ON "dw"."dim_date"("year", "quarter");
CREATE INDEX "dim_date_full_date_idx" ON "dw"."dim_date"("full_date");

CREATE UNIQUE INDEX "dim_category_category_id_key" ON "dw"."dim_category"("category_id");
CREATE INDEX "dim_category_slug_idx" ON "dw"."dim_category"("slug");
CREATE INDEX "dim_category_is_active_idx" ON "dw"."dim_category"("is_active");

CREATE UNIQUE INDEX "dim_ebook_ebook_id_key" ON "dw"."dim_ebook"("ebook_id");
CREATE INDEX "dim_ebook_category_id_idx" ON "dw"."dim_ebook"("category_id");
CREATE INDEX "dim_ebook_is_top_saw_idx" ON "dw"."dim_ebook"("is_top_saw");
CREATE INDEX "dim_ebook_latest_saw_rank_idx" ON "dw"."dim_ebook"("latest_saw_rank");

CREATE UNIQUE INDEX "dim_customer_user_id_key" ON "dw"."dim_customer"("user_id");
CREATE INDEX "dim_customer_rfm_segment_idx" ON "dw"."dim_customer"("rfm_segment");
CREATE INDEX "dim_customer_registered_date_key_idx" ON "dw"."dim_customer"("registered_date_key");
CREATE INDEX "dim_customer_total_lifetime_spend_idx" ON "dw"."dim_customer"("total_lifetime_spend");

CREATE UNIQUE INDEX "dim_payment_method_provider_payment_method_key" ON "dw"."dim_payment_method"("provider", "payment_method");

CREATE UNIQUE INDEX "fact_sales_order_item_id_key" ON "dw"."fact_sales"("order_item_id");
CREATE INDEX "fact_sales_date_key_idx" ON "dw"."fact_sales"("date_key");
CREATE INDEX "fact_sales_ebook_key_idx" ON "dw"."fact_sales"("ebook_key");
CREATE INDEX "fact_sales_category_key_idx" ON "dw"."fact_sales"("category_key");
CREATE INDEX "fact_sales_customer_key_idx" ON "dw"."fact_sales"("customer_key");
CREATE INDEX "fact_sales_payment_method_key_idx" ON "dw"."fact_sales"("payment_method_key");
CREATE INDEX "fact_sales_is_top_saw_book_idx" ON "dw"."fact_sales"("is_top_saw_book");
CREATE INDEX "fact_sales_recorded_at_idx" ON "dw"."fact_sales"("recorded_at");
CREATE INDEX "fact_sales_order_id_idx" ON "dw"."fact_sales"("order_id");

CREATE INDEX "etl_run_logs_started_at_idx" ON "dw"."etl_run_logs"("started_at");
CREATE INDEX "etl_run_logs_status_idx" ON "dw"."etl_run_logs"("status");

-- AddForeignKey
ALTER TABLE "dw"."fact_sales" ADD CONSTRAINT "fact_sales_date_key_fkey" FOREIGN KEY ("date_key") REFERENCES "dw"."dim_date"("date_key") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dw"."fact_sales" ADD CONSTRAINT "fact_sales_ebook_key_fkey" FOREIGN KEY ("ebook_key") REFERENCES "dw"."dim_ebook"("ebook_key") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dw"."fact_sales" ADD CONSTRAINT "fact_sales_category_key_fkey" FOREIGN KEY ("category_key") REFERENCES "dw"."dim_category"("category_key") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dw"."fact_sales" ADD CONSTRAINT "fact_sales_customer_key_fkey" FOREIGN KEY ("customer_key") REFERENCES "dw"."dim_customer"("customer_key") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dw"."fact_sales" ADD CONSTRAINT "fact_sales_payment_method_key_fkey" FOREIGN KEY ("payment_method_key") REFERENCES "dw"."dim_payment_method"("payment_method_key") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "dw"."fact_order_funnel" ADD CONSTRAINT "fact_order_funnel_date_key_fkey" FOREIGN KEY ("date_key") REFERENCES "dw"."dim_date"("date_key") ON DELETE RESTRICT ON UPDATE CASCADE;
