ALTER TYPE "VerificationStatus" ADD VALUE IF NOT EXISTS 'NEEDS_INFO';
CREATE TABLE "verification_audit" (
 "id" UUID NOT NULL,
 "verification_id" UUID NOT NULL,
 "reviewer_id" UUID NOT NULL,
 "previous_status" "VerificationStatus" NOT NULL,
 "new_status" "VerificationStatus" NOT NULL,
 "notes" VARCHAR(1000) NOT NULL,
 "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "verification_audit_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "verification_audit_verification_id_idx" ON "verification_audit"("verification_id");
CREATE INDEX "verification_audit_reviewer_id_idx" ON "verification_audit"("reviewer_id");
ALTER TABLE "verification_audit" ADD CONSTRAINT "verification_audit_verification_id_fkey" FOREIGN KEY ("verification_id") REFERENCES "verifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "verification_audit" ADD CONSTRAINT "verification_audit_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
