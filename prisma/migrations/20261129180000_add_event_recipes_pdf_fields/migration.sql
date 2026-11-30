-- AlterTable
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "recipes_pdf_filename" VARCHAR(255);
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "recipes_pdf_s3_url" VARCHAR(500);
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "recipes_pdf_s3_key" VARCHAR(500);
