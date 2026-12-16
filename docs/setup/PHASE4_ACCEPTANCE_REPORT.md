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

## Final acceptance status

**Pending final run inspection** until GitHub Actions confirms the new real-DB and real-browser acceptance tests. Never interpret a successful push or older green CI run as acceptance of the new changes.
