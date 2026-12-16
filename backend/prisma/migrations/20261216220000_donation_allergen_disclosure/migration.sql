-- Additive disclosure state, existing records remain NULL until explicitly updated by their donor.
CREATE TYPE "AllergenDisclosure" AS ENUM ('DECLARED','NONE_KNOWN','UNKNOWN');
ALTER TABLE "donations" ADD COLUMN "allergen_disclosure" "AllergenDisclosure";
ALTER TABLE "donations" ADD CONSTRAINT "donations_allergen_disclosure_consistency_check" CHECK (
  "allergen_disclosure" IS NULL
  OR "allergen_disclosure" = 'UNKNOWN'
  OR ("allergen_disclosure" = 'DECLARED' AND cardinality("allergens") > 0)
  OR ("allergen_disclosure" = 'NONE_KNOWN' AND cardinality("allergens") = 0)
);
