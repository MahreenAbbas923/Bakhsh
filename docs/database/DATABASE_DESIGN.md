# Bakhsh database foundation

PostgreSQL database: `Bakhsh_dev`. Prisma schema: `backend/prisma/schema.prisma`.

| Table | Purpose | Relationship |
|---|---|---|
| `roles` | Enum role catalog DONOR / NGO / VOLUNTEER / ADMIN | users reference roles |
| `users` | Email, password hash, role, active status, timestamps | organization owner; volunteer; review |
| `organizations` | NGO or donor org, capacity and optional location | owner references user |
| `volunteer_profiles` | One-to-one optional volunteer details | unique user reference |
| `verifications` | Verification review of user or organization | exactly one subject; optional reviewer |

UUID keys, unique role/email/profile ID, foreign keys, indexes and timestamps are defined. SQL CHECK constraints prevent verifications referencing two subjects or neither, and ensure completed reviews have a reviewer and timestamp. Prisma does not natively express these CHECK constraints, so retain the SQL migration file.

Run `npm run db:generate`, `npm run db:migrate`, `npm run db:seed` with a local PostgreSQL server and valid `backend/.env`. The seed inserts only role names; it deliberately creates no default admin or password. Database migrations have **not** been executed or verified in this remote GitHub upload session.
