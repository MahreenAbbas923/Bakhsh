ALTER TABLE "users" ADD COLUMN "phone" VARCHAR(16) NOT NULL;
ALTER TABLE "organizations" ADD COLUMN "contact_person" VARCHAR(120) NOT NULL,
ADD COLUMN "city" VARCHAR(100) NOT NULL,
ADD COLUMN "registration_number" VARCHAR(100);
ALTER TABLE "organizations" ALTER COLUMN "contact_phone" SET NOT NULL;