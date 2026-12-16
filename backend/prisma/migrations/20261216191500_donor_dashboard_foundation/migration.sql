-- Donor dashboard baseline. Additive migration, existing data is preserved.
CREATE TYPE "DonationStatus" AS ENUM ('DRAFT','PENDING_REVIEW','AVAILABLE','ALLOCATED','COMPLETED','CANCELLED','REJECTED','EXPIRED');
CREATE TYPE "DonationEventType" AS ENUM ('CREATED','UPDATED','PUBLISHED','ALLOCATED','COMPLETED','CANCELLED');
CREATE TABLE "donations" (
 "id" UUID NOT NULL,
 "donor_id" UUID NOT NULL,
 "title" VARCHAR(160) NOT NULL,
 "status" "DonationStatus" NOT NULL DEFAULT 'DRAFT',
 "safe_use_by" TIMESTAMP(3),
 "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "donations_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "donation_events" (
 "id" UUID NOT NULL,
 "donation_id" UUID NOT NULL,
 "actor_id" UUID NOT NULL,
 "type" "DonationEventType" NOT NULL,
 "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "donation_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "donations_donor_id_status_safe_use_by_idx" ON "donations"("donor_id","status","safe_use_by");
CREATE INDEX "donations_donor_id_created_at_idx" ON "donations"("donor_id","created_at");
CREATE INDEX "donation_events_donation_id_occurred_at_idx" ON "donation_events"("donation_id","occurred_at");
CREATE INDEX "donation_events_actor_id_occurred_at_idx" ON "donation_events"("actor_id","occurred_at");
ALTER TABLE "donations" ADD CONSTRAINT "donations_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "donation_events" ADD CONSTRAINT "donation_events_donation_id_fkey" FOREIGN KEY ("donation_id") REFERENCES "donations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "donation_events" ADD CONSTRAINT "donation_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
