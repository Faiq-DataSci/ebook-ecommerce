-- CreateTable
CREATE TABLE "authors" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(150),
    "affiliation" VARCHAR(150) NOT NULL DEFAULT '',
    "bio" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "authors_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "ebooks" ADD COLUMN "author_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "authors_name_key" ON "authors"("name");

-- CreateIndex
CREATE UNIQUE INDEX "authors_email_key" ON "authors"("email");

-- CreateIndex
CREATE INDEX "authors_is_active_idx" ON "authors"("is_active");

-- CreateIndex
CREATE INDEX "ebooks_author_id_idx" ON "ebooks"("author_id");

-- AddForeignKey
ALTER TABLE "ebooks" ADD CONSTRAINT "ebooks_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "authors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill existing distinct e-book authors into authors table (non-destructive)
INSERT INTO "authors" ("id", "name", "email", "affiliation", "bio", "is_active", "created_at", "updated_at")
SELECT DISTINCT ON (LOWER(TRIM("author")))
    gen_random_uuid(),
    TRIM("author"),
    NULL,
    'Katalog E-Book Resmi',
    NULL,
    true,
    "created_at",
    CURRENT_TIMESTAMP
FROM "ebooks"
WHERE TRIM("author") <> ''
ORDER BY LOWER(TRIM("author")), "created_at" ASC
ON CONFLICT ("name") DO NOTHING;

-- Link existing e-books to their corresponding author rows
UPDATE "ebooks" AS e
SET "author_id" = a."id"
FROM "authors" AS a
WHERE e."author_id" IS NULL
  AND LOWER(TRIM(e."author")) = LOWER(a."name");
