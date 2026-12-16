# Bakhsh database foundation

PostgreSQL database: `Bakhsh_dev` in local examples; Prisma schema: `backend/prisma/schema.prisma`.

| Table | Purpose |
|---|---|
| `roles` | Canonical DONOR / NGO / VOLUNTEER / ADMIN catalog |
| `users` | Unique normalized email, bcrypt password hash, phone, optional address/city, role, account status |
| `organizations` | NGO or donor organizations, ownerId, contact information, optional registration number, optional receiving capacity |
| `volunteer_profiles` | Unique userId, volunteer availability, optional vehicle type |
| `verifications` | Individual or organization verification subject, status, reviewer, request notes, supporting text |
| `verification_submission_events` | Append-only application history of submissions/resubmissions |
| `verification_audit` | Decision audit: reviewer, previous/new status, timestamp, reason |
| `verification_documents` | Private local-file metadata and verification foreign key |
| `auth_sessions` | Session UUID, user, expiry, revocation timestamp |
| `password_reset_tokens` | Unique SHA-256 hash, user, expiry and single-use consumed timestamp |

The schema enforces email uniqueness, UUID primary keys, owner/user foreign keys, a unique volunteer-to-user relation, unique reset-token hashes, indexes on verification status and subject, indexes on audit history, and indexes on session/reset expiry.

The initial SQL migration defines checks ensuring that each verification has exactly one subject (user or organization) and appropriate reviewer information for reviewed statuses. Repeated NEEDS_INFO submissions preserve prior submission and reviewer audit entries. Verification decision and audit inserts share a serializable transaction. Reset token consumption, password update and existing-session revocation share a transaction.

**Deletion policies:** VolunteerProfile and auth sessions cascade with their User. Organizations restrict deletion of their owner. Verification subjects cascade if their owner/organization is deleted, while reviewer audit records restrict deletion of reviewer accounts. If retaining verification history after account deletion is a legal requirement, introduce an explicit retention/anonymization strategy before production; do not delete users blindly.

**Migration sequence:** `20261216000000_init`, `20261216090000_registration_details`, `20261216130000_auth_sessions_password_reset`, `20261216150000_rbac_verification_audit`, `20261216180000_profiles_verification_documents`. Apply with `npx prisma migrate deploy --schema backend/prisma/schema.prisma` in CI/production, or `npm run db:migrate` for local development. Never reset a populated database to solve a migration error. Existing records may require a staged backfill for NOT NULL columns from the registration migration.

The seed command inserts the role catalog but never creates default administrator credentials. The separate `npm run admin:bootstrap -w backend` command creates only the **first** administrator with explicit operator confirmation and securely supplied credentials; see development setup.
