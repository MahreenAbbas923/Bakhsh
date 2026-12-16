# Bakhsh Phase 4 — Integration and Security Acceptance Report

**Audit scope:** registration, authentication, JWT sessions, logout, local password recovery, role/ownership protection, role-specific profiles, verification history, private document storage, migrations and frontend integration.

**Architecture reference:** `docs/architecture/ARCHITECTURE.md`. Both paths mentioned in the user's brief (`ARCHITECTURE_TECH_STACK_AND_FILE_STRUCTURE.md` and `ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md`) are **absent**. Neither nonexistent path was silently replaced or created, and the existing architecture document was not edited.

## Review findings and narrowly scoped corrective work

1. **Missing controlled administrator bootstrap** — implemented `backend/scripts/bootstrap-admin.ts` and `bootstrapFirstAdmin` using validated operator environment, bcrypt, a single transaction, database advisory lock, and a hard stop once any administrator exists. No public API or default credentials.
2. **No full Phase 4 workflow tests** — added `backend/tests/integration/phase4Acceptance.db.test.ts` to exercise real Express → application → Prisma → PostgreSQL flows for DONOR, NGO, VOLUNTEER, ADMIN and password reset; includes role manipulation, unauthorized resource reads, document upload/download and revocation checks. Tests use uniquely generated test data and clean only their own fixtures. Added `e2e/phase4.spec.ts` with five real-browser workflows and extended CI to run Playwright with an ephemeral PostgreSQL database.
3. **Outdated documents** — updated API, database, authentication, authorization, local setup and README documentation without changing architecture or source-layer boundaries.

## Acceptance workflows

| Workflow | End-to-end acceptance |
|---|---|
| A — DONOR | Register, bcrypt hash check, login, own profile, safe update, verification submission and private upload, logout and revoked token |
| B — NGO | Organization registration and ownership, login, organization updates, verification submission/status, logout |
| C — VOLUNTEER | Registration, profile creation/edit, verification submission, admin-action denied, logout |
| D — ADMIN | Controlled first administrator bootstrap, login, review submissions, request more information, resubmit, approve/reject, verify reviewer identity, timestamps/reasons/audit history, logout |
| E — PASSWORD RESET | Uniform forgot-password response, local reset URL, update password, reject token reuse, invalidate old password and sessions, authenticate with new password |

The acceptance API suite is backed by PostgreSQL rather than mocked repositories. The browser suite uses Vite and the real backend, not mocked responses. **Test results are reported by GitHub Actions and must be checked before calling Phase 4 accepted.**

## Security and architecture checks

- Registration strictly validates DONOR, NGO, VOLUNTEER; ADMIN is excluded. Password confirmation never persists.
- Passwords are hashed with bcrypt. Reset token is securely random, SHA-256 hashed in PostgreSQL, time-limited and single use; successful reset revokes existing sessions.
- JWT uses an environment-supplied signing key, explicit expiry and only necessary identity/role/session claims. Each request validates signature, expiry, unrevoked database session, active account and matching database role.
- Backend routes enforce `requireAuth` and role policies. Self-review and unauthorized ownership changes are forbidden. Protected values cannot be patched via profile DTOs.
- Document storage is private, outside source/web roots, with UUID filenames, MIME/signature validation, 5 MiB and five-document limits, owner/admin authorization on download, and no public static mount.
- Routes/controllers call application use cases; only infrastructure calls Prisma. Frontend API requests use the centralized client; frontend guards are not relied on for security.
- Existing canonical role enum and Prisma models were reused. No duplicate user/auth service was introduced and no new database migration was required for this audit.
- Prisma migrations have been exercised against disposable PostgreSQL in CI. The audit does **not** reset user databases, drop existing data or modify architecture silently.

## Known limitations / production gates

- Production password-recovery email delivery is not implemented; only development local-file handoff is supported.
- Local file signature checks are not antivirus scanning or comprehensive PDF verification. Production requires malware scanning, retention policy, backup strategy and secure multi-instance storage before scale.
- JWT access tokens are stored in tab-scoped sessionStorage, which is accessible to injected JavaScript. HTTPS, CSP, and XSS defenses remain deployment requirements.
- Existing architecture document has outdated prose describing authentication as future development. User approval is required before changing the architecture document, so it remains unchanged.
- Administrator bootstrap deliberately allows creation of the first administrator **only**; additional admin provisioning is out of scope.
- Playwright tests and API integration tests are run in disposable CI environments; manual staging browser verification and deployment penetration testing remain recommended.

## Commands executed by CI

```bash
npm install --no-audit --no-fund
npm run db:generate
npm run db:validate -w backend
npx prisma migrate deploy --schema backend/prisma/schema.prisma
npm run db:seed
npm run admin:bootstrap -w backend
npm run typecheck
npm run lint
npm run test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

## Automated verification — accepted on 2026-12-16

**Verified GitHub Actions run #16:** https://github.com/MahreenAbbas923/Bakhsh/actions/runs/49761680097

| Gate | Actual result |
|---|---|
| PostgreSQL migrations and Prisma validation | PASS |
| Canonical role seed | PASS |
| Controlled first-admin bootstrap | PASS |
| TypeScript and ESLint | PASS |
| Frontend unit/component tests | 23/23 PASS (7 files) |
| Backend tests, including real PostgreSQL workflow acceptance | 79/79 PASS (10 files) |
| Frontend and backend production builds | PASS |
| Chromium browser acceptance | 6/6 PASS (5 role/recovery workflows + existing landing page) |

**Total 108 successful automated tests**. Tests A-E cover real browser navigation, authenticated API requests, and database persistence; the backend acceptance suite also verifies document ownership, JWT revocation, password hashing, role guards and verification audit history. Existing user data was not reset: CI uses a newly provisioned disposable PostgreSQL service, and integration tests clean only their own fixtures. No production database was accessed.

## Security findings and disposition

- **Resolved:** missing controlled administrator provisioning; CLI is first-admin-only and not reachable through public registration.
- **Resolved:** lack of integrated workflow and browser verification; all five requested workflows now pass.
- **Resolved:** ephemeral CI-only administrator password and JWT secret are now masked in GitHub Actions logs, with random values created per CI run. An earlier failed CI run (#14) printed **test-only** generated values; that runner's disposable database is no longer active and the values do not confer production access. Its historical logs should still be deleted or access-restricted by a repository administrator.
- **Not production-ready:** no external reset-email delivery, no malware scanning of uploaded documents, no shared/backup retention solution for local file storage, no deployed staging penetration test. These are release/deployment controls, not evidence that the audited development workflows failed.
- **Documentation approval needed:** the existing `docs/architecture/ARCHITECTURE.md` includes stale initial-scope statements about authentication as future work; the exact longer architecture files in the brief do not exist. This audit deliberately does **not** rewrite architectural decisions or create substitute architecture files without approval.

**Acceptance outcome:** Phase 4 is **functionally accepted in the isolated CI development/test environment** and ready for the next development phase. **Not approved for production deployment** until the controls above are addressed. The architecture/documentation discrepancy should be reconciled with project stakeholders before any architecture change.

### Source coverage

The static layer audit inspected presentation controllers, routes, authentication middleware, application use cases, domain repository contracts, and frontend API modules. It found no direct Prisma usage in controllers, no prohibited application-to-presentation/domain-to-infrastructure imports, and no frontend signing-key or database use. Route audit confirms authentication and role checks on all sensitive endpoints; exceptions are intentional public registration, login, forgot/reset request, and health endpoints. JWT/session verification, cross-owner access and role manipulation are backed by automated tests. Full package-level dependency cycle detection and production penetration testing are outside this CI audit.
