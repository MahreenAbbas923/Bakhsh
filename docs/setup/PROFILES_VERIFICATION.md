# Phase 4 Step 4 — Profiles and Verification

## Architecture
The requested `docs/architecture/ARCHITECTURE_TECH_STACK_AND_FILE_STRUCTURE.md` file does not exist in Bakhsh. This implementation follows the existing `docs/architecture/ARCHITECTURE.md` and the Step 3 authorization convention. The architecture file is unchanged.

## Profiles
`GET /api/profiles/me` and `PATCH /api/profiles/me` require the existing Bearer JWT, an active server session and active database identity. No target user ID comes from the browser. Returned data contains user (fullName, email, phone, address, city, role), optional organization, optional volunteer profile and donor type (derived from ownership of a donor organization). Email, role, password hash, account status, reviewer, verification status, receiving capacity and account ownership are read-only. Administrator profile editing cannot change any other user or their password.

Updates use the strict `profileUpdateSchema`. Supported common fields: `fullName`, `phone`, `address`, `city`. Existing organization owners (DONOR or NGO) can edit only organization name, contact person, contact phone, address, city and optional registration number. Volunteer can edit availability and optional vehicle type. Existing organization type, role, receiving capacity and ownership remain protected. The profile use case validates role against current DB identity, and Prisma uses an atomic transaction with owner and account-status checks. NGO information remains associated with the same User; there is no duplicated user table.

## Verification state model
The existing statuses are retained: `PENDING`, `NEEDS_INFO`, `APPROVED`, `REJECTED`. `NOT_SUBMITTED` is an API display state when no submission exists (not a database enum). No new `UNDER_REVIEW` status is invented. Only DONOR, NGO or VOLUNTEER accounts submit; ADMIN cannot submit. Organization donors and NGOs submit for their owned Organization; individual donors and volunteers submit for their own User. A first submission enters PENDING. Only NEEDS_INFO submissions may be resubmitted, returning to PENDING. Approved/rejected records cannot be overwritten or resubmitted.

The existing administrator-only `POST /api/admin/verifications/:id/decision` continues to enforce no self-review and maintains transactionally audited reviewer decisions. Request `{"decision":"APPROVED"|"REJECTED"|"NEEDS_INFO","notes":"A reason of at least 3 characters"}`. On NEEDS_INFO the reviewer reason is visible to the submitter. Submission/resubmission entries go into `verification_submission_events`; reviewer decisions continue using `verification_audit`; both are returned in review/status details.

## API endpoints
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/profiles/me` | Own account (all roles) |
| PATCH | `/api/profiles/me` | Own account (strict allowed fields) |
| GET | `/api/verifications/me` | DONOR / NGO / VOLUNTEER |
| POST | `/api/verifications/me` | DONOR / NGO / VOLUNTEER, `{"supportingText":"..."}` |
| POST | `/api/verifications/me/documents` | DONOR / NGO / VOLUNTEER, multipart field `document` |
| GET | `/api/verifications/:id/documents/:documentId` | Submission owner or ADMIN |
| GET | `/api/admin/verifications` | ADMIN |
| GET | `/api/admin/verifications/:id` | ADMIN |
| POST | `/api/admin/verifications/:id/decision` | ADMIN, audited |

Success follows `{"data":...}`; validation errors use the pre-existing structured `error` convention. No secret storage path appears in API responses.

## Local document storage
Files are stored outside `src` and public web directories, in the backend working directory `.local/verification-documents/`. This folder is gitignored. Files have random UUID-based names, opened exclusively with restrictive permissions; original filenames are metadata only. Max five files per verification, max **5 MiB per file**; MIME type must agree with PDF/PNG/JPEG signature. Unsupported and oversized files are rejected. Downloads require a fresh JWT/session check plus owner or administrator permission; they are served only through a private endpoint with attachment disposition and no-store caching. Never configure an Express static directory for them.

Security limitations: magic-byte checks are not full malware scanning or deep PDF parsing; deployment should add anti-malware scanning, backups and explicit file retention policies. Local disk files are not automatically shared across several server instances. Failed metadata persistence attempts delete the newly saved local file. File and DB atomicity is best effort, not a true distributed transaction.

## Migration
`20261216180000_profiles_verification_documents` adds nullable address/city on users, supporting text on verifications, submission history and private document metadata. Existing schema is extended; no duplicated User/Organization/VolunteerProfile/Verification models are created.

## Local setup
```powershell
git pull origin main
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run typecheck
npm run lint
npm run test
npm run build
npm run dev
```
Visit `/profile/donor`, `/profile/ngo`, `/profile/volunteer`, `/profile/admin`, `/verification/submit`, `/verification/status`, `/admin/verifications`. Authentication and role restrictions use the existing AuthProvider and role guards. Frontend role guards are UX; the backend is authoritative.

## Verification
CI executes migrations against ephemeral PostgreSQL, TypeScript checks, lint, frontend/backend tests, and both builds. Private document access and authorization tests use mock repositories; a full live browser/upload/read transaction should be verified before deployment. Step 5 remains out of scope.
