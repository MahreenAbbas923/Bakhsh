# Phase 4 Step 3 — Backend authorization

## Architecture and scope
The exact requested `docs/architecture/ARCHITECTURE_TECH_STACK_AND_FILE_STRUCTURE.md` file is absent. Existing `docs/architecture/ARCHITECTURE.md` was read and preserved unchanged. Backend authorization uses existing authentication/session services, repository abstractions, domain policy helpers, application use case, and infrastructure Prisma repository. No second identity or role system is introduced.

Canonical roles: DONOR, NGO, VOLUNTEER, ADMIN. Neither request body, query, URL, nor frontend role controls grant permissions. Every protected request verifies JWT signature/expiry, server session expiry/revocation and active database user; the user role is read from PostgreSQL and a mismatch against the signed claim rejects the token. Disabled accounts are rejected via existing `isActive` policy. There is no distinct suspended status column, so a separate suspension workflow is out of scope. All sensitive routes default-deny.

## Protected API endpoints

| Method | Path | Required role | Ownership and policy |
|---|---|---|---|
| GET | `/api/auth/me` | Authenticated | Own identity |
| POST | `/api/auth/logout` | Authenticated | Own current session |
| GET | `/api/donors/:id` | DONOR | ID must equal trusted user ID |
| PATCH | `/api/donors/:id` | DONOR | Own user, only fullName/phone |
| GET | `/api/ngos/:id` | NGO | Organization ownerId matches trusted user ID, type NGO |
| PATCH | `/api/ngos/:id` | NGO | Same owner, only name/contactPhone/address/city |
| GET | `/api/volunteers/:id` | VOLUNTEER | ID must equal trusted user ID |
| PATCH | `/api/volunteers/:id` | VOLUNTEER | Own profile, only availability |
| GET | `/api/admin/verifications` | ADMIN | Explicit administration-only access, max 100 newest |
| POST | `/api/admin/verifications/:id/decision` | ADMIN | Cannot review own submission, no duplicate final decisions, audited |

All dynamic IDs are UUID validated. Updates reject extra keys (`role`, `ownerId`, `reviewerId`, `passwordHash`) using strict DTO schemas. Route middleware enforces role before application operation; business ownership and verification constraints are enforced within application/domain. Repository writes include owner/role and other conditions where appropriate, and reviewer revalidation happens in the verification decision transaction.

Verification decision request: `{"decision":"APPROVED"|"REJECTED"|"NEEDS_INFO","notes":"Reason at least 3 characters"}`. The reviewer always comes from the authenticated session. Audit records record reviewer, old/new status, note and timestamp in the same serializable DB transaction as the decision. A failed decision cannot write the audit entry, and a failed audit insert rolls the decision back. Database audit entries are append-only through application code; protect DB administrative privileges and backups separately.

## Future domain modules
No `Donation`, `RescueMission`, allocation, or rescue-assignment schema or endpoints currently exist. No donation-editing or assigned-rescue endpoints were invented. These paths remain 404 and cannot be used to bypass permissions. Future modules must add separate ownership/assignment checks before exposing functionality.

## Frontend
The existing shared `AuthProvider` continues to govern session state. `RoleProtectedRoute` guards `/workspace/donor`, `/workspace/ngo`, `/workspace/volunteer` and `/workspace/admin`. Navbar presents only the authenticated role workspace. These are informational route placeholders, not business-management dashboards; real access control remains on the backend.

## Migration
`20261216150000_rbac_verification_audit` adds verification status `NEEDS_INFO` and creates `verification_audit` with reviewer and verification foreign keys. Run `npm run db:generate`, `npm run db:migrate`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`. The CI pipeline uses ephemeral PostgreSQL for schema/migration verification; API security tests use a mock authorization repository. Before production, add real-DB concurrency, rollback and audit-integrity tests and protect audit table from privileged direct modification.

## Security caveats
The existing administrative account creation process is deliberately absent: do not enable public ADMIN registration. Individual donor profile operations operate on User; NGO profile operations use existing Organization; volunteer profile uses existing VolunteerProfile. Admins do not automatically get donor or NGO ownership privileges. Suspended accounts are represented by existing `isActive=false` only. URL identifier changes cannot grant ownership. No general admin powers are introduced beyond verification review. The audit trail records decisions, not every read or profile edit.

## Phase 4 audit addition

Authenticated identity and role are checked on every protected request by matching the signed JWT role to the active database User role, and by validating an unrevoked server session. `/profiles/me` derives ownership from that identity rather than a user ID in the request. The existing role-specific `/donors/:id`, `/ngos/:id`, `/volunteers/:id` routes and verification-review routes retain backend ownership checks.

There is **no role-editing API** and no public administrator bootstrap endpoint. Controlled first admin setup is a CLI-only operation. A browser may display role-specific navigation but this does not confer permissions.

Verification document download is authorized for the subject owner or ADMIN only, with no public static URLs. Profile update DTOs reject password hashes, roles, account status, verification state, and explicit owner IDs. For detailed lifecycle rules see `docs/setup/PROFILES_VERIFICATION.md`.
