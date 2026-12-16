-- Additive extension of the existing donor-owned Donation draft. No resets or data loss.
CREATE TYPE "StorageCondition" AS ENUM ('REFRIGERATED','FROZEN','ROOM_TEMPERATURE','OTHER');
CREATE TYPE "PackagingCondition" AS ENUM ('SEALED','PROPERLY_PACKED','OPEN_CONTAINER','OTHER');
ALTER TABLE "donations"
 ADD COLUMN "prepared_at" TIMESTAMP(3),
 ADD COLUMN "prepared_offset_minutes" INTEGER,
 ADD COLUMN "safe_use_offset_minutes" INTEGER,
 ADD COLUMN "storage_condition" "StorageCondition",
 ADD COLUMN "storage_details" VARCHAR(500),
 ADD COLUMN "packaging_condition" "PackagingCondition",
 ADD COLUMN "packaging_details" VARCHAR(500),
 ADD COLUMN "handling_declared_at" TIMESTAMP(3),
 ADD COLUMN "pickup_location" VARCHAR(160),
 ADD COLUMN "pickup_city" VARCHAR(100),
 ADD COLUMN "pickup_address" VARCHAR(500),
 ADD COLUMN "pickup_start_at" TIMESTAMP(3),
 ADD COLUMN "pickup_start_offset_minutes" INTEGER,
 ADD COLUMN "pickup_end_at" TIMESTAMP(3),
 ADD COLUMN "pickup_end_offset_minutes" INTEGER,
 ADD COLUMN "pickup_contact_person" VARCHAR(120),
 ADD COLUMN "pickup_contact_phone" VARCHAR(20),
 ADD COLUMN "pickup_instructions" VARCHAR(1000);
ALTER TABLE "donations" ADD CONSTRAINT "donations_safety_deadline_check" CHECK (
 "prepared_at" IS NULL OR "safe_use_by" IS NULL OR "safe_use_by" > "prepared_at"
);
ALTER TABLE "donations" ADD CONSTRAINT "donations_pickup_window_check" CHECK (
 "pickup_start_at" IS NULL OR "pickup_end_at" IS NULL OR "pickup_end_at" > "pickup_start_at"
);
ALTER TABLE "donations" ADD CONSTRAINT "donations_pickup_safe_use_check" CHECK (
 "pickup_end_at" IS NULL OR "safe_use_by" IS NULL OR "pickup_end_at" <= "safe_use_by"
);
ALTER TABLE "donations" ADD CONSTRAINT "donations_pickup_preparation_check" CHECK (
 "pickup_start_at" IS NULL OR "prepared_at" IS NULL OR "pickup_start_at" >= "prepared_at"
);
