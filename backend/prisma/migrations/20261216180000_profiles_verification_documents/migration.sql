ALTER TABLE "users" ADD COLUMN "address" VARCHAR(500), ADD COLUMN "city" VARCHAR(100);
ALTER TABLE "verifications" ADD COLUMN "supporting_text" VARCHAR(2000);
CREATE TABLE "verification_submission_events" (
 "id" UUID NOT NULL,
 "verification_id" UUID NOT NULL,
 "actor_id" UUID NOT NULL,
 "notes" VARCHAR(2000) NOT NULL,
 "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "verification_submission_events_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "verification_documents" (
 "id" UUID NOT NULL,
 "verification_id" UUID NOT NULL,
 "filename" VARCHAR(150) NOT NULL,
 "storage_name" VARCHAR(100) NOT NULL,
 "mime_type" VARCHAR(50) NOT NULL,
 "size_bytes" INTEGER NOT NULL,
 "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "verification_documents_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "verification_documents_storage_name_key" ON "verification_documents"("storage_name");
CREATE INDEX "verification_submission_events_verification_id_created_at_idx" ON "verification_submission_events"("verification_id","created_at");
CREATE INDEX "verification_documents_verification_id_idx" ON "verification_documents"("verification_id");
ALTER TABLE "verification_submission_events" ADD CONSTRAINT "verification_submission_events_verification_id_fkey" FOREIGN KEY ("verification_id") REFERENCES "verifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "verification_submission_events" ADD CONSTRAINT "verification_submission_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "verification_documents" ADD CONSTRAINT "verification_documents_verification_id_fkey" FOREIGN KEY ("verification_id") REFERENCES "verifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
