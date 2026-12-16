-- Phase 5 Step 5: preserve cancellation information and immutable passport snapshots.
ALTER TABLE "donations" ADD COLUMN "cancelled_at" TIMESTAMP(3),
 ADD COLUMN "cancellation_reason" VARCHAR(500);
ALTER TABLE "donation_events" ADD COLUMN "reason" VARCHAR(500);
CREATE TABLE "food_safety_passports" (
 "id" UUID NOT NULL,
 "donation_id" UUID NOT NULL,
 "donor_id" UUID NOT NULL,
 "donor_name" VARCHAR(120) NOT NULL,
 "submitted_at" TIMESTAMP(3) NOT NULL,
 "snapshot" JSONB NOT NULL,
 "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "food_safety_passports_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "food_safety_passports_donation_id_key" ON "food_safety_passports"("donation_id");
CREATE INDEX "food_safety_passports_donor_id_created_at_idx" ON "food_safety_passports"("donor_id","created_at");
ALTER TABLE "food_safety_passports" ADD CONSTRAINT "food_safety_passports_donation_id_fkey" FOREIGN KEY ("donation_id") REFERENCES "donations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
