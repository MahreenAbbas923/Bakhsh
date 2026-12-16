# Phase 4 Step 2 — Authentication and password recovery

## Project context
The requested `docs/architecture/ARCHITECTURE_TECH_STACK_AND_FILE_STRUCTURE.md` does not exist in this repository. The implementation follows the existing `docs/architecture/ARCHITECTURE.md`, API conventions, registration DTOs, Prisma repository infrastructure, and the existing React/Vite + TypeScript frontend. No architecture document was changed.

## Routes
| Method | Route | Access | Response |
|---|---|---|---|
| POST | `/api/auth/login` | Public, rate limited | 200 `{data:{accessToken,tokenType,expiresAt,user}}` |
| GET | `/api/auth/me` | Bearer JWT | 200 `{data:{id,email,phone,fullName,role}}` |
| POST | `/api/auth/logout` | Bearer JWT | 204 no content |
| POST | `/api/auth/forgot-password` | Public, rate limited | 200 generic message |
| POST | `/api/auth/reset-password` | Public, rate limited | 200 success message; 400 invalid or expired token |

Login request: `{"email":"example@bakhsh.test","password":"..."}`. All validation occurs on the backend, with frontend feedback for usability. Account existence and incorrect password both return the same generic message. Only active users may log in. Password hashes never appear in the API response.

## Tokens and revocation
JWTs use HS256, issuer `bakhsh-api`, audience `bakhsh-web`, and the server-only `JWT_SECRET`. The signed token carries `sub` (user id), `jti` (random session id), `role` (database role), and standard timestamps. `JWT_EXPIRES_IN` is allowlisted to `15m`, `30m`, `1h`, `2h`, or `1d`; default `1h`.

A database `auth_sessions` row is created at login. Protected endpoints verify JWT signature, expiry and matching unrevoked, unexpired session with active user. Logout revokes that session in PostgreSQL: copied JWTs cannot access protected endpoints after successful logout. A password reset revokes all currently active sessions for that user. Logout clears the local browser token in a `finally` handler even if network access fails; if the logout HTTP request fails, **server-side revocation is not guaranteed** and a copied token might remain valid until expiry.

The frontend uses a single `AuthProvider`, shared API authorization header and `/auth/me` to restore state on refresh. It uses tab-scoped `sessionStorage`, not localStorage. This limits persistence but is still accessible to injected JavaScript: deploy HTTPS and strong Content Security Policy, avoid inline scripts and third-party script injection. Do not log JWTs or include them in URLs. Invalid/expired sessions clear local state and protected routes redirect to login. No role-specific resource authorization policies are added in this phase.

## Password recovery (no external email)
Forgot-password responses are identical whether an account exists or not. For existing accounts, the app generates a 32-byte cryptographically random token, stores its SHA-256 hash in `password_reset_tokens`, and expires it after **15 minutes**. A successful reset consumes the token using an atomic conditional update in a transaction, hashes the new password with bcrypt (12 rounds), and revokes existing sessions. Reuse, unknown and expired tokens return a generic error. The raw reset token is not stored in PostgreSQL or returned by an API response.

**Local development only:** when backend `NODE_ENV=development`, the URL is placed in `backend/.local/password-reset-link.json` (the backend workspace is the normal npm working directory). This file is gitignored. Treat this as a sensitive temporary secret and delete it after testing. Never share screenshots of its contents. Do not expose that file publicly. Development email delivery is not configured.

**Production:** the disabled delivery implementation never publishes raw tokens. Production email delivery is **not configured**, so users cannot complete forgotten-password recovery in a deployed production system until an approved delivery mechanism is integrated. Do not enable development file output in production.

## Environment
Copy `backend/.env.example` to `backend/.env` and set a unique strong `JWT_SECRET`, database URL and `FRONTEND_URL`. Example:
```ini
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://...
JWT_SECRET=<a unique random secret of 32+ characters>
JWT_EXPIRES_IN=1h
FRONTEND_URL=http://localhost:5173
```
The frontend uses only `VITE_API_BASE_URL=http://localhost:5000/api` and never receives the signing key. Generate a random secret locally, not in source control.

## Setup and verification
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
Front end: `/login`, `/forgot-password`, `/reset-password?token=...`, and protected `/account`. Sign up at `/register`, then sign in.

Tests include login success/failure, missing and malformed tokens, forged session, JWT expiry, logout revocation, forgot unknown-account response, valid reset, single-use reset, expired reset, bcrypt hashing and frontend guest protection. These test files are not a substitute for a PostgreSQL-backed full integration run; use the CI job and local browser test to verify behavior.

## Controlled first-administrator bootstrap (Phase 4 audit)

Do not enable ADMIN in public registration. After migrations and role seeding, an operator can create the **first** administrator using `npm run admin:bootstrap -w backend`, with `ADMIN_BOOTSTRAP_CONFIRM=YES`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_NAME`, `ADMIN_BOOTSTRAP_PHONE`, and `ADMIN_BOOTSTRAP_PASSWORD` supplied privately in the backend process environment.

The script validates the email, international-format phone and password policy, hashes the password with bcrypt (12 rounds), uses a transaction and advisory lock, and refuses to create another administrator or elevate an existing user. There is no publicly accessible admin-creation API. It never prints credentials. Do not store the password in source code, frontend environment variables, Git history, screenshots, or CI output.

In CI, the password and JWT signing secret are generated **ephemerally** using a cryptographically secure generator; no production credentials are embedded in the workflow. The reset link remains local-development only; production email delivery is not configured.
