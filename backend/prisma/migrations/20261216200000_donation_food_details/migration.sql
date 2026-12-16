-- Phase 5 Step 2: additive food-details fields, preserving existing dashboard records.
CREATE TYPE "FoodCategory" AS ENUM ('COOKED_MEALS','BAKERY','FRUITS','VEGETABLES','DAIRY','PACKAGED_FOOD','OTHER');
CREATE TYPE "FoodUnit" AS ENUM ('KILOGRAMS','GRAMS','LITRES','MILLILITRES','PIECES','PACKS','PORTIONS');
CREATE TYPE "DietaryType" AS ENUM ('VEGETARIAN','NON_VEGETARIAN');
ALTER TABLE "donations"
 ADD COLUMN "food_category" "FoodCategory",
 ADD COLUMN "description" VARCHAR(2000),
 ADD COLUMN "quantity" DECIMAL(12,3),
 ADD COLUMN "unit" "FoodUnit",
 ADD COLUMN "dietary_type" "DietaryType",
 ADD COLUMN "dietary_details" VARCHAR(1000),
 ADD COLUMN "allergens" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
 ADD COLUMN "image_name" VARCHAR(150),
 ADD COLUMN "image_storage_name" VARCHAR(100),
 ADD COLUMN "image_mime_type" VARCHAR(50),
 ADD COLUMN "image_size_bytes" INTEGER;
CREATE UNIQUE INDEX "donations_image_storage_name_key" ON "donations"("image_storage_name");
ALTER TABLE "donations" ADD CONSTRAINT "donations_quantity_positive_check" CHECK ("quantity" IS NULL OR "quantity" > 0);
ALTER TABLE "donations" ADD CONSTRAINT "donations_image_metadata_complete_check" CHECK (
 ("image_storage_name" IS NULL AND "image_name" IS NULL AND "image_mime_type" IS NULL AND "image_size_bytes" IS NULL)
 OR ("image_storage_name" IS NOT NULL AND "image_name" IS NOT NULL AND "image_mime_type" IS NOT NULL AND "image_size_bytes" > 0)
);
