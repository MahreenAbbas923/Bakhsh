# REST API guidelines
Base: `http://localhost:5000/api`. JSON only. HTTPS required before deployment.

| Method | Route | Access | Notes |
|---|---|---|---|
| GET | `/health` | Public | Process health, not DB readiness |
| POST | `/auth/register` | Public | Roles DONOR, NGO, VOLUNTEER only |
| POST | `/auth/login` | Public | Returns bearer access token |
| GET | `/auth/me` | Authenticated | Trusted current identity |
| POST | `/auth/logout` | Authenticated | Revokes session, 204 |
| POST | `/auth/forgot-password` | Public | Generic response |
| POST | `/auth/reset-password` | Public | One-time token |
| GET/PATCH | `/donors/:id` | DONOR + own ID | Read or update fullName/phone |
| GET/PATCH | `/ngos/:id` | NGO + own organization | Read or update permitted org fields |
| GET/PATCH | `/volunteers/:id` | VOLUNTEER + own ID | Read or update availability |
| GET | `/admin/verifications` | ADMIN | Review list |
| POST | `/admin/verifications/:id/decision` | ADMIN | Audited decision; no self-review |

`POST /admin/verifications/:id/decision` accepts strict `{"decision":"APPROVED","notes":"Verified documents"}`; choices are `APPROVED`, `REJECTED`, `NEEDS_INFO`.

Success envelope `{"data":...}`. Errors `{"error":{"code":"...","message":"..."}}`, with safe validation detail where appropriate. Status: 200 OK, 201 created, 204 logged out, 400 malformed, 401 unauthenticated, 403 forbidden, 404 missing, 409 conflict, 429 rate limit, 500 unexpected server error. Never return password hashes, SQL errors, JWT signing secret or reset-token hash.

JWT roles must match active database identity; unrevoked session required. IDs and roles from the request are not authoritative. Private organization and donor resources are owner-only. Consult `docs/setup/AUTHORIZATION.md` and `docs/setup/AUTHENTICATION.md` for details.

## Phase 4 additional endpoints (profiles and verification)
All paths begin with `/api`. Protected requests use a Bearer JWT and an unrevoked database session.

| Method | Path | Policy |
|---|---|---|
| GET/PATCH | `/profiles/me` | Current authenticated user; strict allowed fields |
| GET | `/verifications/me` | DONOR, NGO, VOLUNTEER; own submission |
| POST | `/verifications/me` | DONOR, NGO, VOLUNTEER; supportingText 10–2000 characters |
| POST | `/verifications/me/documents` | Authenticated owner; multipart `document`, PDF/PNG/JPEG, up to 5 MiB and 5 files |
| GET | `/verifications/:id/documents/:documentId` | Document owner or ADMIN; private attachment |
| GET | `/admin/verifications/:id` | ADMIN only, includes submission/decision history |

`PATCH /profiles/me` permits fullName, phone, address, city; existing organization owners may update name, contactPerson, contactPhone, address, city, registrationNumber; volunteers may update availability and vehicleType. All unknown fields, including role, passwordHash, isActive, ownerId and verification status are rejected.

Successful verification response is `{data:{status:"NOT_SUBMITTED"|"PENDING"|"NEEDS_INFO"|"APPROVED"|"REJECTED",verification:null|{...}}}`. `NOT_SUBMITTED` is a display state, not a stored enum. Decisions must include notes, and submitted documents are accessed by the authenticated endpoint only. No unauthenticated static document route is registered.

## Phase 5 endpoint status

There are **no implemented Phase 5 donation, matching, allocation, rescue-mission, food-safety-passport or notification endpoints**. Do not treat a proposed resource name as an available API. Before adding any such endpoint, review the [central architecture reference](../architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md), decide ownership and business state transitions, reuse the existing `requireAuth`/`requireRole` middleware and API response convention, and update this document with the actual method/path/request/response after implementation.

## Phase 5 Step 1 — donor dashboard

`GET /api/donors/dashboard` — requires valid Bearer JWT, live server session and `DONOR` role. The donor's ID is **always** taken from the server-authenticated user, not a query/body parameter. Response:

```json
{
  "data": {
    "stats": {"total": 0, "available": 0, "allocated": 0, "completed": 0},
    "actions": [],
    "recentActivity": []
  }
}
```

Actions are objects with `id`, `kind` (COMPLETE_DETAILS, AWAITING_REVIEW, SAFE_USE_DEADLINE, MISSING_DEADLINE or VERIFICATION_INFO), `title`, nullable `donationId`, and nullable ISO `dueAt`. Activity objects contain `id`, `donationId`, `donationTitle`, `type` and ISO `occurredAt`. Counts include all donor-owned listings for total; available requires status AVAILABLE and future/non-null safe-use time; allocated/completed count their corresponding persisted statuses. Up to 15 candidate actions (plus an optional verification action) and 10 recorded events are returned. There are **no** donation write endpoints or allocation/rescue APIs in Step 1.

## Phase 5 Step 2 — Food Details draft API

All routes below require existing Bearer authentication, a live server-side session and DONOR role. Donor identity comes from the token/session, **not** request JSON, query parameters or URL owner IDs.

| Method | Endpoint | Response | Purpose |
|---|---|---|---|
| POST | `/api/donations/drafts` | 201 `{data: DonationDraft}` | Create owned DRAFT with valid food details and CREATED event |
| GET | `/api/donations/:id` | 200 `{data: DonationDraft}` | Reopen owned DRAFT; 404 for another donor or non-draft |
| PATCH | `/api/donations/:id/food-details` | 200 `{data: DonationDraft}` | Update owned DRAFT details, add UPDATED event |
| POST | `/api/donations/:id/image` | 200 `{data: DonationDraft}` | Multipart `image` field; validated PNG/JPEG up to 5 MiB; replace previous private image |
| GET | `/api/donations/:id/image` | Private image bytes | Owner-only, authenticated, no-store response |

**JSON food-details DTO:** `{"foodName":"Cooked rice","foodCategory":"COOKED_MEALS","description":"Prepared today","quantity":12.5,"unit":"PORTIONS","dietaryType":"VEGETARIAN","dietaryDetails":"No meat","allergens":["Wheat"]}`. Required: food name (2–160 chars), category (canonical `FoodCategory` enum), numeric quantity greater than zero with up to three decimal places, explicit unit (canonical `FoodUnit` enum), vegetarian/non-vegetarian type (canonical `DietaryType`). `description` and `dietaryDetails` may be `null`; allergens must be a declared list of up to 20 unique strings (empty array permitted). Client-provided `donorId`, `status`, `role`, `imageStorageName` and unknown fields are rejected. Image metadata in responses includes filename, MIME and size, never private storage name/path. Images cannot be accessed via public static URLs.

**Scope:** Draft creation and edit only; no publish, food-safety, pickup, recipient matching, allocation or rescue endpoint in Step 2.

## Phase 5 Step 3 — Food Safety and Pickup draft updates

Both operations reuse `/api/donations/:id`, the existing DONOR role guard, session authentication and record-ownership restriction. Successful response: `{ "data": DonationDraft }` with nested `foodSafety` and `pickup` data. A different donor receives 404, a non-donor 403, an unauthenticated request 401.

| Method | Path | Purpose |
|---|---|---|
| PATCH | `/api/donations/:id/food-safety` | Record donor food safety declaration in the same DRAFT |
| PATCH | `/api/donations/:id/pickup` | Save pickup location/contact/window on same DRAFT |

**Food safety payload example** (date-times must contain explicit UTC offsets):

```json
{
 "preparedAt":"2030-06-01T10:15:00+05:00",
 "safeUseBy":"2030-06-01T18:30:00+05:00",
 "storageCondition":"REFRIGERATED",
 "storageDetails":"Stored cold since preparation",
 "packagingCondition":"SEALED",
 "packagingDetails":"Food-grade sealed container",
 "handlingConfirmed":true
}
```

**Pickup payload example:**

```json
{
 "pickupLocation":"Main entrance",
 "city":"Islamabad",
 "address":"Building 3, Street 4, F-8",
 "pickupStartAt":"2030-06-01T14:00:00+05:00",
 "pickupEndAt":"2030-06-01T16:00:00+05:00",
 "contactPerson":"Pickup coordinator",
 "contactPhone":"+923001234567",
 "instructions":"Call the contact at the gate"
}
```

Backend Zod and domain validation require: valid offset-aware date-times, safe-use later than preparation, valid storage/packaging conditions (OTHER needs explanatory details), explicit `handlingConfirmed:true`, nonempty pickup address/location/city/contact person, valid E.164-style contact phone, pickup end later than start and in the future, pickup start at or after preparation, pickup end at or before safe-use, and a future safe-use deadline when saving pickup. Existing pickup cannot silently be invalidated by editing safety. Unknown fields including donorId and status are rejected.

Dates are stored as UTC instants with separate submitted offset minutes and returned with the donor's preserved wall time and explicit offset. No implicit timezone is guessed from an address. `handlingDeclaredAt` is a record of what the donor confirmed, **not independent food safety certification**.

**Scope:** No publish endpoint. The three editable wizard stages are followed by a read-only review, which does not change DRAFT status. No separate FoodSafetyPassport, Allocation or RescueMission is created.

## Phase 5 Step 4 — validation and publication

| Method | Endpoint | Access / behavior |
|---|---|---|
| GET | `/api/donations/:id/publication-check` | Authenticated DONOR **owner only**; returns completeness and eligibility |
| POST | `/api/donations/:id/publish` | Authenticated DONOR owner, empty JSON object only; atomically transitions DRAFT to AVAILABLE and adds PUBLISHED event |

Response envelope `{ "data": { "donationId": "uuid", "status": "DRAFT", "foodSafetyComplete": false, "donorEligible": false, "readyToPublish": false, "matchingEligible": false, "issues": ["..."] } }`. After a successful publication, status becomes `AVAILABLE`, readyToPublish is false, matchingEligible true. Note that foodSafetyComplete only describes **donor declaration completeness**; it does not certify food.

Reused statuses are DRAFT, PENDING_REVIEW, AVAILABLE, ALLOCATED, COMPLETED, CANCELLED, REJECTED and EXPIRED; no additional publishing statuses. For now only DRAFT can publish, all non-DRAFT states reject write operations through existing draft endpoints. Repeat publish returns 409; cross-owner donation 404; no authentication 401; non-DONOR 403; malformed UUID/request body 400; incomplete draft or unapproved donor 409. POST does not accept a client-supplied status, owner, role or any extra fields.

Publication requires all existing Food Details/Safety/Pickup validators to be satisfied **again against persisted data**, a future safe-use deadline, coherent pickup window, an active verified donor, and an explicit `allergenDisclosure` of DECLARED (named allergens) or NONE_KNOWN (none listed). NULL/UNKNOWN is not eligible. DONOR organization verification uses existing organization-subject approval, otherwise individual user-subject approval. The backend protects against duplicate concurrent publish requests with a locked row and atomic event creation.

**Future matching service interface:** `DonationPublicationRepository.isMatchingEligible(donationId, now)`, used only inside backend infrastructure/application code (no public matching endpoint). It must be re-evaluated on matching requests; merely having AVAILABLE status is insufficient. See [architecture](../architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md).

## Phase 5 Step 5 — donor donation management

All paths require existing Bearer JWT, active session and DONOR role. Owner derives solely from the trusted authenticated user; a different donor receives 404.

| Method | Path | Response | Notes |
|---|---|---|---|
| GET | `/api/donations/mine?status=ALL&search=&limit=20&offset=0` | 200 `{data:{items,total}}` | Owner-only, server-side filtered & paginated; limit 1–50 |
| GET | `/api/donations/:id/details` | 200 `{data:DonationManagementDetail}` | Owned Donation, real events, cancellation and capability flags |
| POST | `/api/donations/:id/cancel` | 200 `{data:DonationManagementDetail}` | Strict payload `{"reason":"Food is no longer available"}`; only DRAFT/AVAILABLE; 409 otherwise |
| GET | `/api/donations/:id/passport` | 200 `{data:FoodSafetyPassport}` | Owner-only, stored publication snapshot, actual publication/cancellation activity |

A Food Safety Passport is created in the publishing transaction, with donor identity at publication, food/safety/pickup declarations, and an explicit non-certification indicator. The passport remains immutable after cancellation and never invents pickup/delivery/recipient confirmation. Previously published records without such a snapshot correctly return 404. Allocation/delivery sections return `available:false` and empty records because those modules do not yet exist; **there are no recipient confirmation or issue-report endpoints at this stage**. A future recipient interface must be authorized against a real Allocation/NGO relationship.

## Phase 5 Step 6 — API integration audit

The complete donor flow reuses existing Bearer JWT/session auth and donor role/owner scoping. `POST /auth/register` and `POST /auth/login` establish identity; `GET /donors/dashboard` gives actual counts and recent events. `POST /donations/drafts`, `PATCH /donations/:id/food-details`, `POST /donations/:id/image`, `PATCH /donations/:id/food-safety` and `PATCH /donations/:id/pickup` update a single donor-owned DRAFT. `GET /donations/:id/publication-check` returns eligibility blockers, and `POST /donations/:id/publish` exclusively performs DRAFT → AVAILABLE (no client status input). `GET /donations/mine`, `GET /donations/:id/details`, `GET /donations/:id/passport`, and `POST /donations/:id/cancel` provide donor management, traceability and controlled cancellation.

**Error boundaries:** unauthenticated 401; non-DONOR 403; cross-owner/unknown donation 404; invalid DTO/status manipulation 400; incomplete, already published or lifecycle-forbidden publication/cancellation 409. Legacy draft endpoints return 404 for non-DRAFT records. A passport exists only for newly published donations with a persisted historical snapshot. No `recipient-confirmation`, matching, allocation or rescue API exists; requests to invented endpoints return 404. See [Phase 5 acceptance report](../setup/PHASE5_ACCEPTANCE_REPORT.md) for verified authorization scenarios and outstanding scope.

## Phase 6 preparation — current API boundary (inspection only)

The backend exposes existing authentication, organization profile/verification, donor-owned donation, dashboard, publication and passport endpoints documented above. NGO accounts can currently use the existing authenticated profile and verification APIs; `/workspace/ngo` is a generic role workspace rather than an NGO requirement/matching dashboard.

**No NGO Requirement CRUD, recipient matching, Allocation, RescueMission, ConfirmedReceipt, or recipient issue-report API endpoint currently exists.** Do not reuse donor-owned donation endpoints as NGO request endpoints. A future NGO Requirement API must reuse `requireAuth`/`requireRole('NGO')`, validate ownership through existing `Organization.ownerId` and use the same `{data: ...}` / `{error: ...}` response envelopes. Proposed endpoints require actual reviewed DTOs, use cases, repositories, tests and an additive schema migration before they appear in this API catalog. This preparation changes no live API contracts.
