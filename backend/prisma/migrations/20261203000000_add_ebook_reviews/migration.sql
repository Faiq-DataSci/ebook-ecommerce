-- CreateTable
CREATE TABLE "ebook_reviews" (
    "id" UUID NOT NULL,
    "ebook_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "comment" VARCHAR(2000) NOT NULL,
    "is_verified_purchase" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "ebook_reviews_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ebook_reviews_rating_check" CHECK ("rating" >= 1 AND "rating" <= 5)
);

-- CreateIndex
CREATE UNIQUE INDEX "ebook_reviews_user_id_ebook_id_key" ON "ebook_reviews"("user_id", "ebook_id");

-- CreateIndex
CREATE INDEX "ebook_reviews_ebook_id_created_at_idx" ON "ebook_reviews"("ebook_id", "created_at");

-- CreateIndex
CREATE INDEX "ebook_reviews_ebook_id_rating_idx" ON "ebook_reviews"("ebook_id", "rating");

-- AddForeignKey
ALTER TABLE "ebook_reviews" ADD CONSTRAINT "ebook_reviews_ebook_id_fkey" FOREIGN KEY ("ebook_id") REFERENCES "ebooks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ebook_reviews" ADD CONSTRAINT "ebook_reviews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
