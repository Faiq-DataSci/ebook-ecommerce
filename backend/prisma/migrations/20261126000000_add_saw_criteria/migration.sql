-- CreateEnum
CREATE TYPE "SawCriterionType" AS ENUM ('BENEFIT', 'COST');

-- CreateTable
CREATE TABLE "saw_criteria" (
    "id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "field" VARCHAR(50) NOT NULL,
    "type" "SawCriterionType" NOT NULL,
    "weight" DECIMAL(6,4) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "description" VARCHAR(300),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "saw_criteria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "saw_criteria_code_key" ON "saw_criteria"("code");

-- CreateIndex
CREATE INDEX "saw_criteria_is_active_sort_order_idx" ON "saw_criteria"("is_active", "sort_order");
