# Bakhsh — Phase 5 Integration & Quality Acceptance Report

**Scope:** Phase 5 Steps 1–5; audit does not implement Allocation, RescueMission, recipient confirmations or a matching engine.
**Primary reference:** [Central architecture](../architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md)
**Verification:** CI on `main`, PostgreSQL 16 disposable service; see GitHub Actions for the actual workflow run and results.

## Functionality and ownership audited

| Area | Implementation | Verification |
| --- | --- | --- |
| Phase 4 authentication | Existing login, revocable bearer JWT/session, DONOR role guard | Existing auth/authorization test suites and Phase 5 browser login/logout |
| Donor dashboard | Actual owner-scoped counts, pending draft actions and recorded events | Empty, multiple status and cross-donor integration tests; browser counters and events |
| Wizard | Food name/category/positive quantity/unit, dietary/allergen declaration, private local PNG/JPEG image | DTO, MIME/signature/size, React and browser tests; one UUID throughout |
| Safety | Valid offset-aware preparation and future safe-use declaration, packaging/storage/handling statement | Domain/DTO/HTTP tests; cross-field ordering |
| Pickup | City/address/contact, future start/end window inside deadline | Domain/DTO/HTTP tests and browser reopening |
| Publication | Verified active donor and complete donor-provided information required, DRAFT → AVAILABLE only | Reject incomplete/expired, unknown allergen, duplicate publish and status manipulation; atomic passport/event |
| Management | Owner-filtered list/search, detail, actual events, draft-only editing | Donor A/B isolation, state-specific write guards |
| Cancellation | Only DRAFT/AVAILABLE; locked update with reason and durable CANCELLED event | Invalid/duplicate/completed/allocated cancellation rejection |
| Passport | Immutable-by-application publication snapshot of food, donor, declarations, original pickup | Publication/cancellation event history persists; no fabricated handover |
| Matching | Derived read-only eligibility, no matching engine | Incomplete/expired/cancelled/non-AVAILABLE items ineligible |

## Donation lifecycle actually implemented

- `DRAFT → AVAILABLE` only through authenticated, owner-verified, atomically validated publishing.
- `DRAFT → CANCELLED` and `AVAILABLE → CANCELLED` only through authenticated, owner-verified cancellation with reason and audit event.
- Draft editing never applies to AVAILABLE, ALLOCATED, COMPLETED, CANCELLED, REJECTED, EXPIRED or PENDING_REVIEW.
- Other enum statuses are reserved/legacy, **not** implemented allocation or rescue transitions. Effectively expired AVAILABLE records become ineligible at read time even before a future background expiry transition exists.
- `FoodSafetyPassport.snapshot` is inserted once inside the publishing transaction; cancellation does not alter the historical snapshot.

## Authorization and architecture audit

All donation and passport endpoints reuse the existing JWT/session and DONOR role middleware; ownership comes from the verified token, not request body/query. Cross-owner read/cancel/publish/image access is rejected. Role change, user-supplied donation status, unauthenticated access and fabricated recipient-confirmation endpoints are rejected. Routes/controllers do not query Prisma; repository implementations live only in infrastructure; use cases/domain do not import presentation or infrastructure. The frontend uses the one centralized API client. The single Prisma `Donation` model and `DonationStatus` enum remain authoritative.

## Database and infrastructure

Existing additive Prisma migrations through `20261216230000_donation_management_passport` are applied in order; the audit creates **no new schema or migration**. CI uses disposable local PostgreSQL 16 rather than resetting a production database. Images and verification files are private locally persisted files behind authenticated routes; no AWS, Cloudinary, Firebase, Cloudflare, paid maps/geocoding, external AI, SMTP, SMS, Redis or new API keys are required for Phase 5.

## Outstanding boundaries

1. No Allocation/RescueMission/recipient confirmation/issue reporting models or permissioned routes yet. Their tests are **not applicable**, and no events are fabricated.
2. No automated job sets stale AVAILABLE rows to EXPIRED; matching eligibility correctly rejects past-deadline records on demand.
3. No independent food-safety certification or laboratory inspection. The passport contains donor declarations and real publication/cancellation events only.
4. Existing published records without a historic publication-time passport are not retroactively given fabricated passports.
5. Client-side timezone input uses the donor browser's local offset; original time and explicit offsets are persisted. Production needs timezone UX and operational scheduling policies before multi-region rollout.
6. Local file storage needs a deployment backup/malware-scanning plan before public production use.

**Acceptance decision:** See final CI run. Phase 5 is accepted only if database, all tests, both builds and browser acceptance complete without failures.
