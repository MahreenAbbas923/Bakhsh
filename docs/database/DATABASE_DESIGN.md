# Bakhsh database foundation

PostgreSQL database: `Bakhsh_dev` in local examples; Prisma schema: `backend/prisma/schema.prisma`.

| Table | Purpose |
|---|---|
| `roles` | Canonical DONOR / NGO / VOLUNTEER / ADMIN catalog |
| `users` | Unique normalized email, bcrypt password hash, phone, optional address/city, role, account status |
| `organizations` | NGO or donor organizations, ownerId, contact information, optional registration number, optional receiving capacity |
| `volunteer_profiles` | Unique userId, volunteer availability, optional vehicle type |
| `verifications` | Individual or organization verification subject, status, reviewer, request notes, supporting text |
| `verification_submission_events` | Append-only application history of submissions/resubmissions |
| `verification_audit` | Decision audit: reviewer, previous/new status, timestamp, reason |
| `verification_documents` | Private local-file metadata and verification foreign key |
| `auth_sessions` | Session UUID, user, expiry, revocation timestamp |
| `password_reset_tokens` | Unique SHA-256 hash, user, expiry and single-use consumed timestamp |

The schema enforces email uniqueness, UUID primary keys, owner/user foreign keys, a unique volunteer-to-user relation, unique reset-token hashes, indexes on verification status and subject, indexes on audit history, and indexes on session/reset expiry.

The initial SQL migration defines checks ensuring that each verification has exactly one subject (user or organization) and appropriate reviewer information for reviewed statuses. Repeated NEEDS_INFO submissions preserve prior submission and reviewer audit entries. Verification decision and audit inserts share a serializable transaction. Reset token consumption, password update and existing-session revocation share a transaction.

**Deletion policies:** VolunteerProfile and auth sessions cascade with their User. Organizations restrict deletion of their owner. Verification subjects cascade if their owner/organization is deleted, while reviewer audit records restrict deletion of reviewer accounts. If retaining verification history after account deletion is a legal requirement, introduce an explicit retention/anonymization strategy before production; do not delete users blindly.

**Migration sequence:** `20261216000000_init`, `20261216090000_registration_details`, `20261216130000_auth_sessions_password_reset`, `20261216150000_rbac_verification_audit`, `20261216180000_profiles_verification_documents`. Apply with `npx prisma migrate deploy --schema backend/prisma/schema.prisma` in CI/production, or `npm run db:migrate` for local development. Never reset a populated database to solve a migration error. Existing records may require a staged backfill for NOT NULL columns from the registration migration.

The seed command inserts the role catalog but never creates default administrator credentials. The separate `npm run admin:bootstrap -w backend` command creates only the **first** administrator with explicit operator confirmation and securely supplied credentials; see development setup.

## Proposed Phase 5 business entities (not present in schema)

The current Prisma schema has **no** `Donation`, `FoodSafetyPassport`, `Allocation`, `RescueMission`, or `Notification` model or table. Future design should keep the four core responsibilities separate: Donation is the original surplus-food listing; FoodSafetyPassport describes safe handling and traceability; Allocation reserves a specific quantity for an NGO; RescueMission records volunteer pickup/delivery operations. Notification, if required, would be a distinct in-app concept. These are **conceptual boundaries only**, not agreed foreign keys.

Decisions still requiring approval include donor ownership as User vs Organization, units/decimal precision, FoodSafetyPassport per listing vs batch, partial allocation concurrency/locking, mission-to-allocation cardinality, location privacy, and deletion/retention policy. No Prisma migration is introduced by the architecture-documentation task. See [central architecture and open decisions](../architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md).

## Phase 5 Step 1 — donor dashboard read model (implemented)

Migration `20261216191500_donor_dashboard_foundation` creates **`donations`** and **`donation_events`**, without changing existing account, organization or verification tables. This is a minimal persisted read model, not a complete food listing API. `Donation` has UUID `id`, FK `donorId → users.id` (restrict delete), `title`, `DonationStatus`, nullable `safeUseBy`, `createdAt` and `updatedAt`. `DonationEvent` has UUID `id`, FK `donationId → donations.id` (restrict), FK `actorId → users.id` (restrict), `DonationEventType`, and `occurredAt`. Indexes support donor/status/deadline counts, donor chronological reads, event-by-donation and event-by-actor access. No dummy rows are seeded.

Statuses are DRAFT, PENDING_REVIEW, AVAILABLE, ALLOCATED, COMPLETED, CANCELLED, REJECTED, EXPIRED. Only AVAILABLE rows with **future and non-null** safe-use deadlines count as available. Total includes every row irrespective of status; allocated/completed reflect the status column only, **not** an allocation table or confirmed delivery record. Event types CREATED, UPDATED, PUBLISHED, ALLOCATED, COMPLETED, CANCELLED are persisted facts only. No donation creation, publishing, allocation or event-writing REST APIs exist in this step. The dashboard can legitimately be empty for all registered donors until later steps implement donation writes.

**Open decisions remain:** quantity units/precision, organization on-behalf-of ownership, verification gating, food passport link, partial allocation model, lifecycle transition authority, mission cardinality, and audit retention. These must be explicitly decided before full donation management. See [central architecture](../architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md).

## Phase 5 Step 2 — Food Details draft fields

The additive migration `20261216200000_donation_food_details` extends existing `donations` with `food_category` (new `FoodCategory` enum), `description`, `quantity` (`DECIMAL(12,3)`, positive when non-null), `unit` (`FoodUnit` enum), `dietary_type` (`DietaryType` enum), `dietary_details`, `allergens` (string array), and local image fields `image_name`, `image_storage_name`, `image_mime_type`, `image_size_bytes`. The unique storage-name index prevents duplicate file references; a check constraint requires either complete or entirely missing image metadata. Food fields remain nullable at the **database** layer for existing dashboard records and upcoming partial wizard stages. New Food Details requests enforce validation at the application boundary.

`Donation.title` is reused for food name. Existing `DonationEvent` records transactionally capture CREATED when drafts are created and UPDATED when saved/food images are replaced. No `FoodSafetyPassport`, `Allocation` or `RescueMission` model has been added. Images are private local files (not byte arrays stored in PostgreSQL). Storage references never appear in public responses.

## Phase 5 Step 3 — donor safety declaration and pickup

Additive migration `20261216210000_donation_safety_pickup` adds to the **existing** `Donation` model: `preparedAt`, `safeUseBy` (existing), storage condition enum/optional description, packaging condition enum/optional description, `handlingDeclaredAt` (server-side timestamp for confirmed donor declaration), pickup location/city/text address, pickup start/end, contact person/phone and collection instructions.

The migration introduces `StorageCondition` and `PackagingCondition` enums. For lossless donor time display, `preparedOffsetMinutes`, `safeUseOffsetMinutes`, `pickupStartOffsetMinutes` and `pickupEndOffsetMinutes` retain submitted UTC offsets while timestamps are stored as UTC instants. Four SQL constraints enforce ordering of preparation/safe-use, pickup start/end, pickup end/safe-use, and pickup start/preparation whenever the relevant fields are present. All new fields remain nullable for older draft records.

These fields are donor declarations on Donation, **not** a `FoodSafetyPassport` certificate/table. No food-specific time durations are assumed. Saving the safety and pickup steps updates the same draft and appends `DonationEvent.UPDATED` within the repository transaction. Existing DRAFT status is preserved; neither saved pickup details nor review creates a published listing. See the [central architecture](../architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md).

## Phase 5 Step 4 — publishing eligibility and allergen declaration

Migration `20261216220000_donation_allergen_disclosure` adds `AllergenDisclosure` enum (`DECLARED`, `NONE_KNOWN`, `UNKNOWN`) and nullable `donations.allergen_disclosure`, plus a constraint requiring named allergens for DECLARED and no named allergens for NONE_KNOWN. Older records remain NULL **without guessing their donors' intentions**. NULL and UNKNOWN cannot pass publication.

No other schema or status table changes: existing `Donation.status` transitions only `DRAFT → AVAILABLE` via an explicitly authenticated backend use case; `DonationEvent.PUBLISHED` is inserted transactionally. The `Verification` and its ADMIN reviewer audit are reused to establish an APPROVED donor or owned DONOR-organization subject. Matching eligibility is a calculated property of the current Donation, donor, verification and deadlines, not a persisted flag.

**Not implemented:** food-safety certification, a donation-review queue, reservation/allocation, full pickup/delivery lifecycle, background expiry marking, a matching engine, or a FoodSafetyPassport record. Any future consumer must call the reusable eligibility rule, not simply query `status='AVAILABLE'`.

## Phase 5 Step 5 — cancellation and Food Safety Passport

Migration `20261216230000_donation_management_passport` adds nullable `donations.cancelled_at` and `donations.cancellation_reason`, nullable `donation_events.reason`, and `food_safety_passports` with UUID primary key, **unique** `donation_id` foreign key (RESTRICT delete), donor UUID, stored donor name, publication timestamp and immutable declaration `snapshot` JSONB. The application creates this snapshot atomically in the existing donation publishing transaction, not in a separate step or when someone opens the passport view. Snapshot fields are donor declarations, not independent certification. Existing published donations will not be retrospectively assigned invented historical passports.

Donor cancellation is allowed only from DRAFT or AVAILABLE. It writes the status, timestamp, reason and CANCELLED event in one locked transaction without deleting other records. ALLOCATED/COMPLETED/other states are rejected until a real allocation/rescue cancellation workflow exists. Future allocation writers must lock the same Donation row. No Allocation, RescueMission or recipient-confirmation table is implemented by this migration.

## Phase 5 Step 6 — schema and migration audit

The audit confirms one `Donation` table, one canonical Prisma `DonationStatus` enum, separate `DonationEvent` and `FoodSafetyPassport` tables, and the ordered additive migrations through `20261216230000_donation_management_passport`. `Donation` belongs to `User`; passport has a UNIQUE donation FK and publication-time JSONB snapshot; events have actor and donation FKs. Safe-use/pickup database check constraints and explicit UTC-offset metadata remain in force. The CI acceptance job applies all migrations onto a fresh **disposable** test PostgreSQL database; it does not reset/delete existing users' project data. No new migration was needed for this quality audit.

**Missing by design:** There is no persisted `Allocation`, `RescueMission`, recipient confirmation, issue-report or notification entity. The donor passport returns NULL handover fields and shows only real `PUBLISHED` and `CANCELLED` events. No fabricated legacy publication-time passports or collection timestamps are created. Future migration and recipient operations require separate ownership, quantity and lifecycle contracts.

## Phase 6 preparation — current schema boundary (inspection only)

At the architecture-review baseline (`42aaa421`), `Organization(type=NGO)` is the existing recipient identity record and links to an owning `User` via `ownerId`. Existing donations belong to a donor `User` via `Donation.donorId` and have no allocation/rescue FK. `FoodSafetyPassport` is already a unique per-donation, publication-time declaration snapshot. `DonationEvent` records actual existing lifecycle actions.

**No `NGORequirement`, `Allocation`, `RescueMission`, `ConfirmedReceipt` or `Notification` model/table is currently declared.** Proposed future relationships are described in the [central architecture](../architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md), not approved or migrated. No schema, migration, index, foreign key, enum or data was changed during this Phase 6 preparation step. Future migrations must be additive, preserve existing donation/passport relationships and use transaction-safe quantity reservation rules.
