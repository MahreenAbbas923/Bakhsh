# Bakhsh — Architecture, Technology Stack and Project Structure

**Status:** Central architecture reference for the existing Bakhsh repository and future design reviews  
**Reviewed:** 2026-12-16 (Phase 6 preparation; inspected main at `42aaa421266c5d3bab67f13a642d091cc112461d`)  
**Repository:** `MahreenAbbas923/Bakhsh`  
**Implementation snapshot:** Phase 4 complete; Phase 5 Steps 1–6 donor dashboard, three-stage wizard, private images, controlled publication, management, cancellation, immutable-on-publication Food Safety Passport and integration audit are implemented and CI-tested. Phase 6 NGO requirements, allocation, matching, rescue missions and confirmed receipt workflows are **not yet implemented**.  
**Existing architecture foundation:** [ARCHITECTURE.md](ARCHITECTURE.md)

> **Reading rule:** Before making a feature, schema, API, dependency or deployment change, consult this document, the current Prisma schema, and the related API/database documentation. A design proposal in this document is not automatically an implemented capability or approval to alter the architecture.

## 1. Product identity and bounded scope

**Bakhsh — From Surplus to Sustenance** is a food redistribution platform intended to connect four canonical account roles:

- **DONOR:** Individuals, households, or businesses/organizations that list available surplus food.
- **NGO:** Recipient organizations that may receive allocated food.
- **VOLUNTEER:** Participants responsible for permitted collection and delivery tasks.
- **ADMIN:** Controlled administrative account for verification review and other explicitly authorized operations.

**Product status:** Phase 5 implements donor dashboards, donor-owned donation drafts, Food Details/Safety/Pickup, controlled publication, cancellation, and donor-declared passport snapshots. Recipient matching, reservation/allocation, collection/delivery, recipient confirmations, and in-app notifications remain future objectives.

**Currently working (Phase 4):** Public registration for DONOR/NGO/VOLUNTEER, organization or individual donor registration, JWT login/logout, current-user lookup, password recovery in development, role and ownership checks, editable profiles, administrator verification decisions, submission history and secure local verification-document access. Administrator creation uses a one-time CLI bootstrap, **not** a public registration role.

Do not rename the established database (local example `Bakhsh_dev`), tables, API paths, configuration keys, or migration history merely for naming uniformity. The repository, user-facing pages, API token issuer, and npm workspaces already use **Bakhsh**. Older task briefs sometimes say “RizqRescue”; this is not a project alias to propagate into new code or docs.

## 2. Architecture style and decision record

**Established style:** A **single backend modular monolith**, separated into four strict logical layers, serving a React single-page application over REST/JSON. No microservices, event bus, queues, distributed cache, or external authentication service are part of the current design.

| Layer | Actual location | Responsibility | Must not do |
|---|---|---|---|
| Presentation | `backend/src/presentation/` | Express routes, input validation, middleware, controllers, HTTP request/response envelopes | Query Prisma, implement matching/allocation/business policy in routes/controllers |
| Application | `backend/src/application/` | Use cases, DTOs, interfaces and orchestration | Import Express/presentation or a concrete Prisma client |
| Domain | `backend/src/domain/` | Role enum, domain errors, standalone rules, authorization/ownership policy, repository contracts | Import Express, Prisma, infrastructure or frontend |
| Infrastructure | `backend/src/infrastructure/` | Prisma implementation, PostgreSQL adapters, JWT issuer, local-file/reset-link adapters, infrastructure logging | Leak DB/storage details to domain or controllers |

**Dependency flow (conceptual):**

```text
HTTP client
  → presentation (route → validation/auth → controller)
  → application (use case / DTO / interfaces)
  → domain (policies + repository abstractions)
  ← infrastructure (implements repository and service interfaces)
  → PostgreSQL / protected local filesystem
```

**Composition root:** `backend/src/server.ts` creates Prisma-backed repositories, application use cases, token/storage adapters, and mounts the router through `backend/src/app.ts`. `app.ts` configures Express, CORS, Helmet, JSON parsing, access logs, 404 and centralized error handling. Dependency injection is performed by construction, not by a new IoC framework.

**Enforced rules for all new work:**

1. Keep domain independent of Express, Prisma, and infrastructure.
2. Keep application dependent on domain contracts and application interfaces, not concrete database/storage classes.
3. Controllers orchestrate only request extraction, DTO validation, invoking use cases, and returning HTTP results. No database queries in controllers.
4. Middleware enforces authentication/roles; use cases/domain enforce record ownership, state transitions, and invariants.
5. Infrastructure is the only place for PostgreSQL queries, transactions, locking, and filesystem operations.
6. Frontend never directly accesses PostgreSQL, imports backend internals, or accepts client-provided role/owner IDs as authority.
7. New business modules follow the same layers and use the existing composition root, session middleware, error handler, and API client.
8. Prevent circular imports; preserve the current modular monolith unless an architectural change is explicitly reviewed and approved.

**Current implementation check:** Backend controllers, routes, use cases, and domain files follow these boundaries in the inspected Phase 4 code. A direct static dependency-cycle audit is still a useful additional CI enhancement, not a claim of a proven cycle-free package graph.

## 3. Confirmed technology stack

Versions below reflect the inspected `package.json` declarations (ranges may resolve to newer compatible installed versions). Presence as a dependency does **not** establish an implemented feature.

| Area | In repository | Current use/status |
|---|---|---|
| Web UI | React ^19.1.1, React DOM ^19.1.1, TypeScript ^5.9.2 | Implemented |
| Frontend tooling | Vite ^6.3.6, TypeScript ^5.9.2, Tailwind CSS ^4.1.13 / `@tailwindcss/vite` | Active Vite SPA; feature CSS and Tailwind plugin |
| Client navigation | `react-router-dom` ^7.9.1 | Public, authenticated, role-restricted routes |
| Server | Node.js (CI 22), Express ^5.1.0, TypeScript ^5.9.2, `tsx` ^4.20.5 | REST API implemented |
| Database | PostgreSQL (CI service version 16); Prisma ORM and `@prisma/client` 6.16.2 | User, organization, verification, donation, event and passport records; local PostgreSQL for development |
| Auth/security | bcrypt ^6.0.0, jsonwebtoken ^9.0.2, Helmet ^8.1.0, CORS ^2.8.5, express-rate-limit ^8.1.0 | Password hashing, HS256 JWT, session-revoked access, auth middleware, rate limiting |
| Validation | Zod ^4.1.5 | Backend strict DTOs, environment validation and frontend validation |
| Files | Multer 2; Node filesystem | Private verification documents and local food images, authorized downloads |
| Logging | Morgan; console for server lifecycle | HTTP access logging (skipped in test), limited app logging |
| HTTP/UI testing | Vitest ^3.2.4, React Testing Library ^16.3.0, Supertest ^7.1.4 | Unit/component and database-backed HTTP integration suites |
| Browser testing | Playwright | Phase 4 and Phase 5 browser workflows including full donor acceptance |
| Code quality | ESLint ^9.35.0, Prettier ^3.6.2, Git/GitHub Actions | Typecheck, lint, Vitest, builds and Chromium Playwright in CI |
| Maps/QR/charts | Leaflet 1.9.4, React Leaflet 5, `qrcode` 1.5.4, `html5-qrcode` 2.3.8, Recharts 3 | **Installed dependencies only**; no implemented mapping/QR/matching/tracking workflows |
| Optional domain helpers | `domain/services/distance.ts`, `donationRules.ts` | Basic pure utility functions only; no Phase 5 persistence/routes |

**Do not switch to Next.js, Python/Django, another ORM, a separate authentication service, or microservices without approval.**

## 4. Actual repository structure (selected current paths)

Checked from the Git tree on `main`. The tree below shows **existing** relevant directories/files, not a proposed template; do not move existing modules to match a new directory naming scheme.

```text
Bakhsh/
├── .github/workflows/ci.yml
├── package.json                         # npm workspaces: frontend + backend
├── playwright.config.ts
├── e2e/                                 # Phase 4/5 browser workflows and acceptance
│   ├── phase4.spec.ts
│   ├── phase5-acceptance.spec.ts
│   ├── donation-wizard.spec.ts
│   ├── donation-schedule.spec.ts
│   └── donation-publishing.spec.ts
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── .env.example
│   └── src/
│       ├── app/                         # router, protected/role route guards, layout
│       ├── context/AuthContext.tsx
│       ├── features/
│       │   ├── authentication/          # registration, login, recovery and account
│       │   ├── donor/                   # dashboard, three-step wizard, list, detail
│       │   ├── profiles/                # donor, NGO, volunteer, admin
│       │   ├── verification/            # submission, status, administrator review
│       │   └── home/
│       ├── services/api/                # ONE centralized client and feature services
│       │   ├── client.ts
│       │   ├── auth.ts
│       │   ├── registration.ts
│       │   ├── profiles.ts
│       │   ├── verification.ts
│       │   ├── donorDashboard.ts
│       │   ├── donationDrafts.ts
│       │   └── donationManagement.ts
│       ├── styles/globals.css
│       └── main.tsx
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── prisma/schema.prisma
│   ├── prisma/migrations/               # ten ordered SQL migrations, through passport
│   ├── prisma/seed.ts
│   ├── scripts/bootstrap-admin.ts
│   ├── src/
│   │   ├── presentation/
│   │   │   ├── routes/api.ts
│   │   │   ├── controllers/             # auth, roles, verification, donor and donation
│   │   │   ├── validators/
│   │   │   └── middleware/              # auth and centralized error handling
│   │   ├── application/
│   │   │   ├── use-cases/               # Phase 4 and Phase 5 orchestration
│   │   │   ├── dto/
│   │   │   └── interfaces/
│   │   ├── domain/
│   │   │   ├── enums/role.ts
│   │   │   ├── errors/
│   │   │   ├── repositories/            # interfaces, no Prisma imports
│   │   │   └── services/                # auth policies, lifecycle, publication, times
│   │   ├── infrastructure/
│   │   │   ├── auth/
│   │   │   ├── database/prisma/
│   │   │   ├── database/repositories/  # concrete Prisma repositories
│   │   │   └── files/                  # LocalVerificationStorage and donation images
│   │   ├── config/env.ts
│   │   ├── app.ts
│   │   └── server.ts                    # composition root
│   └── tests/{unit,integration}/
├── docs/
│   ├── architecture/
│   ├── database/DATABASE_DESIGN.md
│   ├── api/API_GUIDELINES.md
│   └── setup/                           # local setup and Phase 4/5 acceptance
├── scripts/check-environment.ps1
└── README.md
```

There is **no** currently implemented `frontend/src/features/ngo/` requirements management module, nor backend `NGORequirement`, `Allocation`, `RescueMission`, `ConfirmedReceipt` or `Notification` implementation. An NGO-specific workspace currently renders the existing generic `RoleWorkspace`. Only create new feature directories when Phase 6 code actually needs them.

## 5. Phase 4 integration: identity, security, API and UI

### Canonical roles and identity

- Use `DONOR`, `NGO`, `VOLUNTEER`, `ADMIN` exactly; the backend TypeScript union is `backend/src/domain/enums/role.ts` and the persisted Prisma enum is `RoleName`.
- `User` owns the login email/password hash and references `Role`; it optionally owns `Organization` records or a `VolunteerProfile`.
- Registration accepts DONOR/NGO/VOLUNTEER only. Individual donors require no organization. NGO registration requires an organization. Organization-type donor registration creates an associated donor organization.
- ADMIN is created only by the controlled first-administrator CLI bootstrap, not through an HTTP endpoint.

### Authentication and sessions

- Passwords use **bcrypt** (cost 12); never store plaintext passwords or confirmation.
- Login issues **HS256 JWT** with `sub` (user ID), `role` and `jti` (session ID), issuer `bakhsh-api`, audience `bakhsh-web`.
- `JWT_SECRET` is configured **once** in the backend; `JWT_EXPIRES_IN` defaults to **1h**. The issuer and verifier are in `infrastructure/auth/JwtTokenIssuer.ts`.
- Auth middleware validates JWT signature/expiry, session validity/revocation, active database user, and signed role consistency with the database. The trusted user context is attached to the Express request.
- Logout revokes the server session. React `AuthContext` clears tab-scoped `sessionStorage` (key `bakhsh-session`); it also handles 401 and expiry. Frontend route guards are UX only.
- Password recovery generates a cryptographically random token, stores only its SHA-256 hash, expires after **15 minutes**, consumes it once and revokes existing sessions on success. Development link handoff is the private gitignored `backend/.local/password-reset-link.json`. Production email delivery is intentionally **not configured**.

### Authorization and ownership

- Protected API routes use existing `requireAuth` and `requireRole` middleware from `presentation/middleware/auth.ts`.
- Domain/application policies protect donor identity, NGO organization ownership, volunteer self-profile, and admin-only verification decisions.
- ADMIN does not automatically bypass another user's profile ownership. No role, password hash, account status, reviewer ID, or ownership identifier is editable through ordinary profile APIs.
- Owner/ADMIN may download verification documents only after authenticated authorization; documents are never mounted as public static assets.
- Verification statuses stored in Prisma: `PENDING`, `NEEDS_INFO`, `APPROVED`, `REJECTED`. `NOT_SUBMITTED` is a UI/API absence state, not a Prisma enum.
- Verification decision and audit record are written transactionally. Submission and resubmission history are separate records.

### API conventions (existing, not redesigned)

- Local API prefix: `http://localhost:5000/api`; frontend default: `http://localhost:5173`.
- Standard success body: `{ "data": ... }` (except 204 responses); errors: `{ "error": { "code": "...", "message": "..." } }`, optionally validation details.
- Public: `GET /health`, `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/reset-password`.
- Authenticated: `GET /auth/me`, `POST /auth/logout`, `GET/PATCH /profiles/me`.
- Role/owner specific: `GET/PATCH /donors/:id`, `/ngos/:id`, `/volunteers/:id`; `GET/POST /verifications/me`; `POST /verifications/me/documents`; authorized `GET /verifications/:id/documents/:documentId`.
- Admin only: `GET /admin/verifications`, `GET /admin/verifications/:id`, `POST /admin/verifications/:id/decision`.
- Read full contracts, payloads and error statuses in [API guidelines](../api/API_GUIDELINES.md). **Phase 5 donation endpoints are implemented:** see sections 12–17 and [API guidelines](../api/API_GUIDELINES.md). Do not add Phase 6 endpoints until their actual use cases and authorization are designed.

### Existing frontend reuse

`AuthContext` is the single frontend auth state; `ProtectedRoute` and `RoleProtectedRoute` handle navigation; `services/api/client.ts` sets consistent Authorization headers, error handling, and JSON/multipart API requests. New feature code must call feature API services rather than invoking `fetch` in reusable presentation components.

## 6. Actual database models, relationships and statuses

**Source of truth:** `backend/prisma/schema.prisma` and ordered SQL migrations. All models below are currently declared in the schema:

| Prisma model | Table | Actual relationship or purpose |
|---|---|---|
| `Role` | `roles` | Role catalog; `RoleName` = DONOR, NGO, VOLUNTEER, ADMIN |
| `User` | `users` | Identity, unique email, bcrypt hash, phone, active flag, FK to Role |
| `Organization` | `organizations` | `type` = NGO or DONOR; `ownerId → User` (many orgs per user supported by schema) |
| `VolunteerProfile` | `volunteer_profiles` | Optional one-to-one `userId → User` |
| `Verification` | `verifications` | User **or** organization subject, optional reviewer |
| `VerificationAudit` | `verification_audit` | Reviewer decision history |
| `VerificationSubmissionEvent` | `verification_submission_events` | Submission/resubmission history |
| `VerificationDocument` | `verification_documents` | Private local document metadata linked to Verification |
| `AuthSession` | `auth_sessions` | User session UUID, expiry and revocation |
| `PasswordResetToken` | `password_reset_tokens` | SHA-256 reset-token hash, expiry, single-use |
| `Donation` | `donations` | `donorId → User`, food details, donor safety statement, pickup information, status, cancellation |
| `DonationEvent` | `donation_events` | `donationId → Donation`, `actorId → User`, actual historical activity |
| `FoodSafetyPassport` | `food_safety_passports` | UNIQUE `donationId → Donation`, immutable-by-application donor declaration snapshot, donor id/name and publication timestamp |

**Existing enum values** (do not create competing enums):

- `RoleName`: `DONOR`, `NGO`, `VOLUNTEER`, `ADMIN`.
- `OrganizationType`: `NGO`, `DONOR`.
- `VerificationStatus`: `PENDING`, `APPROVED`, `REJECTED`, `NEEDS_INFO`. `NOT_SUBMITTED` is a derived missing-submission state, not persisted.
- `DonationStatus`: `DRAFT`, `PENDING_REVIEW`, `AVAILABLE`, `ALLOCATED`, `COMPLETED`, `CANCELLED`, `REJECTED`, `EXPIRED`. Not all possible statuses have implemented transitions.
- `DonationEventType`: `CREATED`, `UPDATED`, `PUBLISHED`, `ALLOCATED`, `COMPLETED`, `CANCELLED`.
- `FoodCategory`: `COOKED_MEALS`, `BAKERY`, `FRUITS`, `VEGETABLES`, `DAIRY`, `PACKAGED_FOOD`, `OTHER`.
- `FoodUnit`: `KILOGRAMS`, `GRAMS`, `LITRES`, `MILLILITRES`, `PIECES`, `PACKS`, `PORTIONS`.
- `DietaryType`: `VEGETARIAN`, `NON_VEGETARIAN`; `AllergenDisclosure`: `DECLARED`, `NONE_KNOWN`, `UNKNOWN`.
- `StorageCondition`: `REFRIGERATED`, `FROZEN`, `ROOM_TEMPERATURE`, `OTHER`; `PackagingCondition`: `SEALED`, `PROPERLY_PACKED`, `OPEN_CONTAINER`, `OTHER`.

The migrations already include initialization, registration, authentication/recovery, RBAC/audit, profile/verification documents, donor dashboard, food details, safety/pickup, allergen disclosure, and cancellation/passport. Dates are stored as timestamp instants with explicit offset-minute columns for the donor's provided local time; quantities use Prisma decimal fields. Foreign keys and audit tables cannot be renamed or rebuilt casually.

**Not present:** There is no `NGORequirement`, `Allocation`, `RescueMission`, `ConfirmedReceipt` or `Notification` Prisma model. These are Phase 6 / later domain proposals, **not current schema entities**. Do not infer real allocation commitments from the `ALLOCATED` enum value or `capacityKg` field.

## 7. Implemented donation boundaries and proposed Phase 6 relationships

**Implemented and distinct today:**

- **Donation:** One donor-owned `Donation` with a canonical status, quantity and explicit unit, safety declarations and textual pickup information. Food Details, Food Safety and Pickup update one DRAFT. Authorized publication atomically transitions `DRAFT → AVAILABLE`; authorized cancellation permits `DRAFT/AVAILABLE → CANCELLED` with reason and event. Published and allocated donations cannot be freely edited. An expired AVAILABLE listing is already ineligible for matching, even before its persisted status is updated.
- **DonationEvent:** Persisted CREATED, UPDATED, PUBLISHED and CANCELLED events currently written by implemented operations; reserved ALLOCATED and COMPLETED event enum members do not imply implemented writers.
- **FoodSafetyPassport:** Unique donation-linked immutable-at-publication snapshot of donor statements: food, allergens, preparation, storage, packaging, safe-use deadline, donor identity and planned pickup. This is **not** food safety certification or a receipt of delivered goods. Actual pickup/recipient/delivery confirmations are absent.

**Phase 6 concepts requiring design/approval before implementation:**

| Concept | Required separation | Proposed integration (NOT yet a model or endpoint) |
|---|---|---|
| **NGORequirement** | Food requested by a recipient NGO; **not** a Donation | Associate with existing `Organization` of type NGO; enforce ownership through its current `ownerId`, verification and account status; decide category, quantity/unit, location, urgency, requested window and lifecycle |
| **Allocation** | Reserved quantity from a Donation to a particular NGO requirement/recipient | Associate with existing Donation and NGO Organization, optionally NGORequirement; enforce same-unit or explicit approved conversion, atomic availability checks, cancellation/reservation release and independent allocation statuses |
| **RescueMission** | Collection, assignment and delivery operation | Associate with actual allocation(s) and an authorized VOLUNTEER identity; cardinality/assignment/reassignment and event history not decided |
| **ConfirmedReceipt** | Quantity, observed condition and time **actually acknowledged** by recipient | Associate with actual Allocation and NGO/recipient identity; validate nonnegative quantity, units, status, authorization and preserve issues/events |
| **Notification** | Optional in-app alert; not a source of authority | No notification persistence exists; decide whether the workflow actually needs it |

**Ownership decisions already fixed:** `Donation.donorId` is the existing donor User owner, and `Organization.ownerId` is the current NGO account relationship. Do **not** introduce alternative donation owner IDs or duplicate organization/user tables. The `Donation` currently has no Organization FK; linking an NGO Requirement to an NGO Organization is a proposed new relationship, not an existing one.

**Critical allocation safety boundary:** Never allocate solely on `status=AVAILABLE`. Re-evaluate the existing publication/matching eligibility service, expiry and verification at allocation time, and lock/conditionally update the **same Donation row** used by publishing/cancellation. Atomically prevent over-allocation under concurrent requests. No implicit conversion between KG, portions, packs and pieces. Keep Allocation and RescueMission statuses separate from `DonationStatus`.

**Location policy:** Existing text-based pickup location, address and city are sufficient initially. Organization and VolunteerProfile have optional latitude/longitude fields, and a pure Haversine helper exists; there is no live map/geocoder or matching engine. Do not require paid maps, geocoding, location API keys or PostGIS.

## 8. Local-only infrastructure and secret policy

**Required for development:** Node.js/npm, Git, a locally running PostgreSQL instance, backend environment variables, and local filesystem storage. Docker is **not required** on a developer laptop. CI temporarily uses a disposable PostgreSQL service container; this is a CI implementation detail, not an added developer dependency.

**No Phase 6 external integration without approval:** Cloudflare, AWS, Firebase, Cloudinary, Google Maps API, paid/external AI, email, SMS, WhatsApp, Redis, external file storage, external auth, or services requiring an external account/API key.

**Existing backend environment keys** (`backend/.env.example`): `NODE_ENV`, `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`. **Existing frontend public key** (`frontend/.env.example`): `VITE_API_BASE_URL`. Controlled first-admin CLI additionally reads operator-only `ADMIN_BOOTSTRAP_CONFIRM`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_NAME`, `ADMIN_BOOTSTRAP_PHONE`, and `ADMIN_BOOTSTRAP_PASSWORD`.

- Never put `DATABASE_URL`, `JWT_SECRET` or admin bootstrap credentials in `VITE_*` variables, frontend files, documentation examples containing real values, or version control.
- Reuse one JWT signer, configured in `backend/src/server.ts`. Do not generate a second auth secret/system for Phase 6.
- Keep private files under gitignored backend `.local/`, outside public frontend/source directories; enforce authorization on every download.
- Current file validation uses file signatures and a 5 MiB limit; it is not malware scanning. Do not claim production hardening is complete.
- Local development password reset links are not sent via email; production delivery is absent by design.
- Avoid logging reset tokens, passwords, JWTs and SQL secrets. CI uses short-lived randomly generated test secrets, masked in job logs.

## 9. Testing, versions and quality gates

**Verified repository dependency declarations:** frontend React ^19.1.1, React Router ^7.9.1, Vite ^6.3.6, Tailwind ^4.1.13, TypeScript ^5.9.2, Zod ^4.1.5; backend Express ^5.1.0, Prisma and `@prisma/client` **6.16.2** (exact pin), bcrypt ^6.0.0, Zod ^4.1.5, jsonwebtoken ^9.0.2, multer ^2.0.2; tests Vitest ^3.2.4, Supertest ^7.1.4, React Testing Library ^16.3.0 and Playwright ^1.55.0. A caret allows compatible updates, so the lockfile/actual install may differ. No committed `package-lock.json` was visible in the inspected tree.

**CI:** `.github/workflows/ci.yml` uses Node 22 and temporary PostgreSQL **16** with a generated masked JWT secret and ephemeral bootstrap administrator. It executes generation, Prisma schema validation, migrate deploy, seed, admin bootstrap, TypeScript, ESLint, frontend/backend Vitest, both production builds and Chromium Playwright. **Last verified Phase 5 integration:** [run #34](https://github.com/MahreenAbbas923/Bakhsh/actions/runs/49867083913) succeeded with 36 frontend, 133 backend and 11 Playwright tests (180 total). This is the inspected latest known baseline, not proof of future Phase 6 code.

**Root commands:**

```bash
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
npm run dev
```

Use `npm run db:validate -w backend` for explicit Prisma schema validation, and `npx prisma migrate deploy --schema backend/prisma/schema.prisma` for CI migration application. Do **not** use `prisma migrate reset` or delete existing local data to pass Phase 6 tests. Use isolated fixtures and additive reviewed migrations.

**New Phase 6 test requirements:** two distinct NGO accounts, owned/foreign requirement access, suspended/unverified account behavior, valid/invalid quantity and unit, donation lifecycle/expiry exclusion, double reservation concurrency, overflow/over-allocation prevention, cancellation/rollback, receipts authorized only for allocated recipients, volunteer assignment rules if built, recorded audit/traceability and cross-role access. Add relevant browser acceptance only after real workflows exist.

## 10. Phase 6 architectural decisions to settle before migrations

1. **NGO Requirement owner:** use existing `Organization(type=NGO)` with `ownerId → User`. Determine eligibility (verification approval, active user, organizations possibly multiple per account), allowed NGO profile fields, and one-organization-per-requirement ownership.
2. **Requirement data contract:** category, quantity and canonical `FoodUnit`, dietary/allergen constraints, delivery location, needed-by time, priority and lifecycle. Decide what mandatory fields are genuinely necessary; do not turn requests into donor donations.
3. **Matching eligibility:** reuse `DonationPublicationRepository.isMatchingEligible` and established donor verification. Define NGO verification, date overlap, compatibility, matching status and how to expose available donations without leaking donor contact/private information.
4. **Allocation semantics:** separate `Allocation` model/statuses, recipient Organization and optional requirement link, decimal precision, unit compatibility, partial allocations, remaining quantity, unique constraints, concurrency, reservations/timeouts, rejected/expired cancellation and audit records. Use PostgreSQL transactions/locking on Donation and ensure published donation cannot be cancelled while real commitments exist without a controlled release.
5. **Mission and receipt boundaries:** clarify whether one mission serves one or multiple allocations, who assigns volunteers, identity and evidence at pickup/delivery, recipient confirmation and issues. No fabricated events or one-to-one assumptions.
6. **Security and privacy:** authenticated NGO-only CRUD, hard owner checks via Organization, ADMIN-only reviews, safe public donation disclosure, no donor role escalation, no recipient confirmation by donor and no accidental public image/private verification document exposure.
7. **Compatibility/migration strategy:** preserve existing Donation statuses, FK relationships, saved passport JSON schema and history; add only new tables/fields after contract approval with appropriate indexes/constraints, migrations and tests. No data reset or renaming.
8. **Local-only services:** existing PostgreSQL, filesystem, JWT and text address suffice. No maps, SMS, email, Cloudinary, AWS, Redis or new secrets without explicit approval.

**Step 6 preparation ends at inspection/documentation.** This section records pending decisions rather than silently approving a Phase 6 implementation.

## 11. Documentation maintenance contract

- **Central source:** `docs/architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md` (this file) — review before every subsequent implementation task.
- **Architecture foundations:** `docs/architecture/ARCHITECTURE.md` — existing layered modular-monolith design and transactional-allocation principle.
- **Persistent schema truth:** `backend/prisma/schema.prisma` and committed SQL migrations; discuss any schema change in `docs/database/DATABASE_DESIGN.md`.
- **API truth:** `backend/src/presentation/routes/api.ts`, DTOs and controllers; update `docs/api/API_GUIDELINES.md` for endpoint/payload/security changes.
- **Local environment:** `backend/.env.example`, `frontend/.env.example`, `docs/setup/DEVELOPMENT_SETUP.md`.
- **Tests and acceptance:** `backend/tests/`, `frontend/src/**/*.test.ts(x)`, `e2e/`, GitHub Actions; `docs/setup/PHASE4_ACCEPTANCE_REPORT.md` records the prior Phase 4 acceptance.

**Change process:** Inspect current source → identify existing contracts → propose and approve architectural/relationship/security changes → implement the smallest compatible change → add tests and migration where required → update architecture, database and API docs together → run CI. Never silently rewrite working Phase 4 behavior to satisfy a hypothetical Phase 5 folder tree.

## 12. Phase 5 Step 1 — donor dashboard implementation

**Read-only endpoint:** `GET /api/donors/dashboard`. Protected by the existing JWT/session middleware and `requireRole('DONOR')`. Donor identity is taken exclusively from the trusted authenticated request context. Implementation follows presentation `donorDashboardController` → application `GetDonorDashboard` → domain `DonorDashboardRepository` → infrastructure `PrismaDonorDashboardRepository` → PostgreSQL. The frontend route is `/workspace/donor`, under `frontend/src/features/donor/`, using the existing API client and role guard.

**New Prisma models:** `Donation` (`donations`, owned by User via `donorId`) and `DonationEvent` (`donation_events`, linked to Donation and actor User). Initial status enum: `DRAFT`, `PENDING_REVIEW`, `AVAILABLE`, `ALLOCATED`, `COMPLETED`, `CANCELLED`, `REJECTED`, `EXPIRED`. Event enum: `CREATED`, `UPDATED`, `PUBLISHED`, `ALLOCATED`, `COMPLETED`, `CANCELLED`. **These are provisional read-model states, not an approved allocation/rescue state machine.** The dashboard uses real event rows, never synthesizes transitions from timestamps.

**Counts:** total = all donor-owned listings (including cancelled/rejected/expired); available = `AVAILABLE` with `safeUseBy > now`; allocated = status `ALLOCATED`; completed = status `COMPLETED`. Donor-owned draft/pending-review records, available records with a missing deadline, and available records with a future deadline within 24 hours can appear as pending actions, along with an existing `NEEDS_INFO` verification request. A verified snapshot is read in a repeatable-read transaction. All action/event sections are limited to recent/candidate records; statistics cover all records.

**Not in this step:** any Donation write endpoint, user-facing donation management page, automated lifecycle transition, recipient matching, real Allocation/RescueMission entity, or external messaging. Do not add fake donation entries, empty-page “Create donation” links, or unearned activity. A future step must add authoritative event writers and enforce transition/quantity constraints atomically.

## 13. Phase 5 Step 2 — Donation Wizard, Food Details (implemented)

This step extends the **existing** `Donation` model. It does not create another Donation model or a second authentication system.

**State:** `DRAFT` only. Public publication and availability are not implemented. A donor can create and save valid food details, return using `/donations/:id/edit` or the dashboard's `Continue this draft` link, and update the same record. A saved draft generates a real `CREATED` event; editing its food details or replacing its image generates `UPDATED` events in the database. The existing dashboard shows those events, and drafts do **not** count as available.

**Fields:** Existing `Donation.title` stores food name (no duplicate title/name column). Added nullable `foodCategory` (`COOKED_MEALS`, `BAKERY`, `FRUITS`, `VEGETABLES`, `DAIRY`, `PACKAGED_FOOD`, `OTHER`), nullable `quantity` (DECIMAL(12,3) positive when present), nullable `unit` (`KILOGRAMS`, `GRAMS`, `LITRES`, `MILLILITRES`, `PIECES`, `PACKS`, `PORTIONS`), nullable `dietaryType` (`VEGETARIAN`, `NON_VEGETARIAN`), optional description and dietary details, explicitly declared allergen names (string array), and optional local image metadata. Fields are nullable in the database to preserve previously persisted dashboard-only rows; the **new draft creation/update DTO requires valid food name, category, quantity, unit and dietary type**. Units are never automatically converted or merged.

**Image storage:** Reuses the existing private filesystem storage implementation via `LocalDonationImageStorage`, limited to validated PNG/JPEG signatures matching MIME type and at most 5 MiB. Storage path is the gitignored `backend/.local/donation-images`; filenames are random UUIDs. Metadata is persisted on Donation, but the private path and UUID storage key are never exposed by API. Only a currently authenticated donor who owns the draft may download its image; the directory is not mounted as public static content. Upload metadata is updated transactionally and prior files are deleted on best effort after replacement. Full antivirus/deep content scanning and multi-server storage remain deployment gates.

**API and boundaries:** `POST /api/donations/drafts` creates, `PATCH /api/donations/:id/food-details` updates, `GET /api/donations/:id` reopens, `POST /api/donations/:id/image` uploads, `GET /api/donations/:id/image` downloads privately. Every route uses the existing bearer JWT/session authentication and `requireRole('DONOR')`. Use cases verify trusted `req.authUser.id` and repositories enforce donor-owned DRAFT conditions in queries. UI is `/donations/new` and `/donations/:id/edit`, using the existing centralized API client. The three-step indicator displays upcoming **Food safety** and **Pickup details** stages but those forms are not implemented.

**Architecture:** Presentation `donationDraftController` → application `ManageDonationDraft` and strict Zod `foodDetailsSchema` → domain repository interface `DonationDraftRepository` → infrastructure `PrismaDonationDraftRepository` and local file adapter. Existing `DonationStatus`, `DonationEvent`, authentication, authorization, dashboard read model, and error envelope are reused.

**Migration:** `20261216200000_donation_food_details` adds enum types, nullable draft fields, image metadata constraints and indexes without resetting or overwriting existing records. The three-step wizard **does not** create published donations. Step 3 of Phase 5 and remaining wizard forms are out of scope.

## 14. Phase 5 Step 3 — food safety, pickup and draft review (implemented)

**Existing donation lifecycle remains unchanged:** all three wizard forms operate on the same donor-owned `Donation` with status `DRAFT`. The Food Details form from Step 2 is retained. The new step-specific routes are `PATCH /api/donations/:id/food-safety` and `PATCH /api/donations/:id/pickup`, protected by the same Bearer JWT/session middleware, DONOR role guard and owner-only Prisma repository. Updates append actual `DonationEvent` UPDATED records; they never create a second Donation or publish the listing.

**Food Safety declaration** is a donor-supplied statement, not an inspection, safety guarantee, certification or automatically generated safe-use period. It stores preparation timestamp, applicable safe-use deadline (the existing `safeUseBy` field), categorical storage/packaging conditions, optional explanations, and a mandatory handling confirmation recorded as `handlingDeclaredAt` on the server. Storage enums: `REFRIGERATED`, `FROZEN`, `ROOM_TEMPERATURE`, `OTHER`. Packaging enums: `SEALED`, `PROPERLY_PACKED`, `OPEN_CONTAINER`, `OTHER`. OTHER requires a donor explanation.

**Pickup** records an explicitly named pickup location, city, text address/landmark, start/end timestamps, contact person/phone and collection instructions. No external geocoder, map, routing API, cloud services or new API keys are used.

**Time precision and donor selection:** API accepts RFC 3339-style date-time strings with an **explicit UTC offset** such as `2030-06-01T10:15:00+05:00` (naive strings without offset are rejected). Backend parses as an instant and stores UTC PostgreSQL `TIMESTAMP(3)`; offset minutes are persisted alongside preparation, deadline, pickup start and pickup end so a subsequent browser session can display the donor's submitted local wall time, even in a different timezone. Invalid dates/time fields and impossible offsets are rejected. The frontend uses date/time and datetime-local inputs converted to explicit offsets; no silent conversion to an arbitrary timezone occurs.

**Authoritative checks:** deadline strictly later than preparation, pickup end strictly later than pickup start, window end in the future, pickup start no earlier than preparation, and pickup end no later than declared safe-use deadline. The safe-use deadline must remain future when pickup is saved; a separate publishing workflow has not yet been implemented. Editing food safety cannot silently invalidate an existing pickup window. Database constraints on the Donation row provide additional ordering checks; repository methods lock the donor-owned draft and update events transactionally.

**Frontend UX:** `/donations/new` or `/donations/:id/edit` is the existing three-step wizard with Food Details, Food Safety, Pickup, and a read-only final **Review** panel. Users can save each stage, move backwards/forwards, leave, reopen, edit and review. Review never publishes. Existing Phase 4 authentication, dashboard, and centralized API client are reused. No `FoodSafetyPassport` Prisma model was added: these are initial donor-declared fields on Donation; a separate passport for actual traceability remains a later architectural decision.

**Migration:** `20261216210000_donation_safety_pickup` is an additive migration with nullable fields to preserve existing records, new enums, four offset columns, and date-order check constraints. There are no schema or migration changes to account ownership or sessions.

**Not in scope:** food safety certification, photo-based safety inference, publish button, public listing, volunteer assignment, recipient allocation, automated matching or delivery. Do not start Phase 5 Step 4 until the three-step draft workflow is verified.

## 15. Phase 5 Step 4 — donation validation and publishing

**Status model:** Reuses the **single existing** Prisma `DonationStatus` enum: `DRAFT`, `PENDING_REVIEW`, `AVAILABLE`, `ALLOCATED`, `COMPLETED`, `CANCELLED`, `REJECTED`, `EXPIRED`. No replacement or duplicate status system was introduced. `PENDING_REVIEW` remains a legacy/reserved donation state; the implemented verification process reviews the DONOR identity/organization, not the donation itself. This step implements only `DRAFT → AVAILABLE`; all other states are not publishable or editable through existing draft endpoints. Allocation and rescue statuses belong to their future separate models and are not inferred here.

**Publication API:** `GET /api/donations/:id/publication-check` and `POST /api/donations/:id/publish`, both protected by the same existing JWT/session authorization and DONOR role guard. The backend ignores no client-supplied identity: all ownership derives from the authenticated account. The publish POST accepts **no request properties** (including status). Successful transition writes a `PUBLISHED` DonationEvent in the same Prisma transaction and returns the eligibility result. Repeated publication or a non-DRAFT state receives 409. Unknown/cross-owner donations receive 404; invalid input receives 400.

**Three independent concepts:**
1. **Donation status** is the persistent workflow state; only backend-controlled publishing changes DRAFT to AVAILABLE.
2. **Food-safety completeness** is an assertion that required donor-provided preparation, storage, packaging and handling fields are present and logically consistent. This is **not food-safety certification**, inspection or a guarantee of safe food.
3. **Matching eligibility** is a calculated property, not a new donation status or table. It is true only for an AVAILABLE donation that currently passes every publication check, remains within its safe-use/pickup window, and belongs to an active **APPROVED** donor.

**Business completeness policy:** Food name/category, quantity > 0, unit, dietary type, explicit allergen disclosure, preparation, future safe-use deadline, storage and packaging (OTHER requires explanation), donor handling declaration, pickup location/city/address, valid start/end and contact information are mandatory for publication. Description and pickup instructions remain **optional** in accordance with existing wizard DTOs. The explicit `AllergenDisclosure` enum is `DECLARED` (requires named allergens), `NONE_KNOWN` (requires empty list), or `UNKNOWN` (ineligible). Existing donation rows are migrated with nullable allergenDisclosure to avoid inventing a donor statement. A donor must explicitly select a publishable declaration in Food Details.

**Existing verification integration:** An individual donor requires a user-subject `Verification` in `APPROVED`; a donor with an owned DONOR Organization requires approval of that organization's existing verification subject, following the already established verification-submission convention. Approval is performed through the existing ADMIN review/audit workflow. No duplicate donation-approval queue is added. Non-APPROVED/disabled donor accounts are ineligible. The wizard displays blockers with a link to verification status.

**Concurrency and enforcement:** `PrismaDonationPublicationRepository.publishOwned` locks the donor-owned Donation row, reads persisted values and verification, rechecks eligibility within the same transaction, conditionally updates DRAFT → AVAILABLE, and appends the PUBLISHED event atomically. Draft editing/image/schedule APIs already restrict writes to DRAFT. The existing dashboard automatically reflects actual AVAILABLE counts and PUBLISHED events. No caller can force a status change by setting JSON status.

**Future matching integration:** `DonationPublicationRepository.isMatchingEligible(donationId,now)` is a reusable read-only eligibility check that evaluates stored fields, donor verification and current deadlines; it defaults to **false** for any incomplete, inactive, expired, cancelled, allocated, non-AVAILABLE or invalid record. There is **no matching engine, recipient allocation, rescue mission, notification service or new matching database** in this step. Eligibility is evaluated at read time; an automatic background job to change stale AVAILABLE statuses to EXPIRED is not included.

**Migration:** `20261216220000_donation_allergen_disclosure` adds a nullable `allergen_disclosure` to the existing `donations` table and a consistency constraint, without deleting old data or renaming tables. No external services or new secrets are required. The review screen now provides explicit publication readiness and a deliberate Publish donation action; it never auto-publishes.

## 16. Phase 5 Step 5 — donor management and Food Safety Passport

**Scope and reuse:** One existing `Donation` model and `DonationEvent` history. The donor-only management page at `/donations` lists, searches, and filters owned donations; `/donations/:id/details` shows complete record details, events, cancellation history, and a Food Safety Passport when one exists. Owners may continue editing DRAFT through the existing `/donations/:id/edit` wizard only. Published AVAILABLE donations are read-only until a controlled pre-allocation edit policy is implemented. ALLOCATED, COMPLETED, CANCELLED, REJECTED, EXPIRED and PENDING_REVIEW records are never freely edited.

**New REST operations:** `GET /api/donations/mine` (owner-scoped server-side search/status, 1–50 result limit and offset pagination); `GET /api/donations/:id/details`; `POST /api/donations/:id/cancel` with strict nonempty reason; `GET /api/donations/:id/passport`. Existing JWT/session and `requireRole('DONOR')` are reused on every route. Caller-provided donor IDs are ignored; a different donor receives 404. Controllers contain no Prisma.

**Cancellation:** The domain policy permits `DRAFT` and `AVAILABLE` only; all other statuses, especially ALLOCATED and COMPLETED, receive a 409. The repository locks the donor-owned Donation record in a DB transaction, sets `CANCELLED`, stores `cancelledAt` and `cancellationReason`, and appends a `DonationEvent.CANCELLED` with actor, time and reason. Donation and passport records are never deleted on cancellation. The same row lock is the contract for future allocation writers: any future allocation/rescue implementation must check and lock this row before creating commitments, and replace this basic cancellation guard with allocation-aware release rules. No phantom allocation/rescue records exist now.

**Passport:** The new `FoodSafetyPassport` (`food_safety_passports`, unique Donation FK) is created **in the same database transaction as successful DRAFT→AVAILABLE publishing**, with an immutable JSON snapshot: donor identity, publication time, food and declared allergens, preparation/deadline, storage/packaging, handling declaration timestamp and declared pickup window. It explicitly labels itself `DONOR_DECLARATION` and `independentCertification:false`. Once published, edits through draft endpoints are forbidden. Historical snapshots survive cancellation. Existing `DonationEvent` PUBLISHED/CANCELLED timestamps form the currently available traceability history; no artificial pickup, delivery, recipient confirmation, issue report or quantity is ever generated. Published legacy rows predating this migration have **no historical passport**, rather than a fabricated snapshot.

**Recipient integration:** No Allocation, RescueMission, matching, confirmation or issue-reporting model/endpoint exists. Read-only sections clearly show `available:false` and empty records. The passport API returns explicit null for pickup, delivery and recipient confirmations; future role-authorized Allocation/RescueMission use cases must write real confirmations and a durable event record, verify allocated NGO ownership, quantities and status and extend passport retrieval without altering the immutable publication snapshot. No NGO confirmation endpoint is introduced prematurely.

**Migration:** `20261216230000_donation_management_passport` adds cancellation timestamp/reason to Donation, cancellation reason to DonationEvent, and the separate uniquely-linked immutable FoodSafetyPassport model. It is additive and does not reset or rename existing data. Documentation and endpoints must continue to distinguish the original food listing, allocation, rescue mission and donor-declaration passport.

**Limitation:** The first donor-only Passport view is private. Independent certification, recipient issue reporting, actual pickup/delivery events, and full allocation history remain future work, not a claimed feature.

## 17. Phase 5 integration audit and acceptance

The Phase 5 integration/quality acceptance run and test scope are documented in [PHASE5_ACCEPTANCE_REPORT.md](../setup/PHASE5_ACCEPTANCE_REPORT.md). Tests use a disposable PostgreSQL database in CI; there is no existing-database reset. The acceptance browser flow covers two independent donor accounts, private image access, draft creation, the same donation ID across all three wizard stages, publication only after ADMIN verification, dashboard/activity, management, passport history and cancellation. Backend integration tests cover invalid or incomplete publication, donor ownership, status manipulation, duplicate publishing and event/passport integrity. Frontend and backend tests, TypeScript, ESLint and production builds remain CI gates.

**Lifecycle boundaries confirmed:** The only publication transition currently implemented is `DRAFT → AVAILABLE`; cancellation permits `DRAFT → CANCELLED` and `AVAILABLE → CANCELLED` with a reason and durable event. Other statuses in the existing enum are reserved for future controlled workflows, not user-editable values. Draft-specific endpoints may write only DRAFT records; a published or allocated donation must not be changed through the wizard. `AVAILABLE` with a passed safe-use deadline is **not matchable** even if no background job has moved it to `EXPIRED`. Eligibility is always recalculated from the current donor verification, complete declarations, status and deadlines, never by status alone. `FoodSafetyPassport.snapshot` is a publication-time statement of donor-provided information and is not independent food safety certification.

**Architecture and external services:** No new database, authentication/role system, API client, matching service, paid API, cloud file storage or email provider was added during the audit. The current strict layered presentation/application/domain/infrastructure boundaries remain the reference. Allocation, RescueMission and Notification are not implemented; existing API responses intentionally report their absence rather than inventing recipients or delivery timestamps. Future recipient confirmation must be built on an actual allocation ownership relationship, with nonnegative and unit-consistent quantities and persisted event history, and must not allow donor impersonation.
