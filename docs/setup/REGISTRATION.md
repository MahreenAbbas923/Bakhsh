# Phase 4 — Step 1: User Registration

The task called this app RizqRescue, but the connected repository is **Bakhsh**. The requested file `docs/architecture/ARCHITECTURE_TECH_STACK_AND_FILE_STRUCTURE.md` did not exist; the implementation follows the existing `docs/architecture/ARCHITECTURE.md` and `docs/api/API_GUIDELINES.md`. The architecture documents were not modified.

## Account types

- DONOR / INDIVIDUAL: no organization required.
- DONOR / ORGANIZATION: organization details required.
- NGO: organization details required.
- VOLUNTEER: creates a minimal VolunteerProfile with the User.
- ADMIN: **never accepted** in public registration.

## Shared validation

Full name minimum 2 characters; email trimmed and lowercase, unique in DB; phone in E.164-style international format (e.g. +923001234567); password 12–128 characters with lowercase, uppercase, number and symbol; confirmation matches. Organization name, contact person, phone, address and city are required for organization accounts; registration number optional. Validation runs on frontend and backend; only backend is authoritative.

## Endpoint

`POST /api/auth/register` with JSON:
```json
{
 "fullName":"Example Person",
 "email":"person@example.com",
 "phone":"+923001234567",
 "password":"SecurePassword1!",
 "confirmPassword":"SecurePassword1!",
 "role":"DONOR",
 "donorKind":"ORGANIZATION",
 "organization":{
  "name":"Example Kitchen",
  "contactPerson":"Example Person",
  "contactPhone":"+923001234567",
  "address":"123 Example Street",
  "city":"Islamabad",
  "registrationNumber":"REG123"
 }
}
```
Successful status 201 and `{ "data": { "id": "...", "email": "...", "phone": "...", "fullName": "...", "role": "DONOR" } }`. Status 400 for invalid data, 409 for duplicate email, 429 rate-limited, 500 for unexpected internal failure. Roles and organization type are assigned server-side; bcrypt hashes password (12 rounds); the infrastructure repository uses a Prisma interactive transaction to save related rows atomically. Confirmation and plaintext password are never stored.

Frontend page: `/register`. Its success screen informs the user that login is a future step; login and recovery are out of scope.

## Migration caveat

`20261216090000_registration_details` adds `users.phone` and required organization fields. This migration is written for an **empty development database**. If data is already present, create a safe backfill and staged nullable-to-required migration instead; do not invent contact data. After configuring PostgreSQL:
```bash
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run typecheck
npm run lint
npm run test
npm run build
```
API tests use a mock repository; database rollback behavior must be tested against a real PostgreSQL test DB before claiming full verification.
