# Bakhsh database foundation

PostgreSQL development database: `Bakhsh_dev`. Prisma schema: `backend/prisma/schema.prisma`.

| Table | Purpose |
|---|---|
| `roles` | DONOR / NGO / VOLUNTEER / ADMIN role catalog |
| `users` | Email, password hash, phone, role, active status, timestamps |
| `organizations` | NGO or donor organization and optional location |
| `volunteer_profiles` | One-to-one volunteer details |
| `verifications` | Review of a user or organization |
| `auth_sessions` | Random JWT session ID, user, expiry and revocation timestamp |
| `password_reset_tokens` | SHA-256 token hash, user, expiry, consumption timestamp |

UUID keys, unique constraints, foreign keys, indexes and timestamps are used. SQL CHECK constraints in the initial migration restrict verification subjects/review metadata.

Apply migrations in order with `npm run db:migrate` and seed roles using `npm run db:seed`. New authentication migration: `20261216130000_auth_sessions_password_reset`. Reset tokens are stored only as SHA-256 hashes; single-use consumption and session revocation execute in one Prisma database transaction. No default admin user or password is seeded.

If earlier registration migrations target pre-existing data, backfill required phone/organization fields safely instead of applying an incompatible NOT NULL migration directly.
