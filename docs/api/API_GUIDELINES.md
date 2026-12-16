# REST API guidelines
Base: `http://localhost:5000/api`. JSON only. HTTPS required before deployment.

| Method | Route | Access | Notes |
|---|---|---|---|
| GET | `/health` | Public | Process health, not DB readiness |
| POST | `/auth/register` | Public | Roles DONOR, NGO, VOLUNTEER only |
| POST | `/auth/login` | Public | Returns bearer access token |
| GET | `/auth/me` | Authenticated | Trusted current identity |
| POST | `/auth/logout` | Authenticated | Revokes session, 204 |
| POST | `/auth/forgot-password` | Public | Generic response |
| POST | `/auth/reset-password` | Public | One-time token |
| GET/PATCH | `/donors/:id` | DONOR + own ID | Read or update fullName/phone |
| GET/PATCH | `/ngos/:id` | NGO + own organization | Read or update permitted org fields |
| GET/PATCH | `/volunteers/:id` | VOLUNTEER + own ID | Read or update availability |
| GET | `/admin/verifications` | ADMIN | Review list |
| POST | `/admin/verifications/:id/decision` | ADMIN | Audited decision; no self-review |

`POST /admin/verifications/:id/decision` accepts strict `{"decision":"APPROVED","notes":"Verified documents"}`; choices are `APPROVED`, `REJECTED`, `NEEDS_INFO`.

Success envelope `{"data":...}`. Errors `{"error":{"code":"...","message":"..."}}`, with safe validation detail where appropriate. Status: 200 OK, 201 created, 204 logged out, 400 malformed, 401 unauthenticated, 403 forbidden, 404 missing, 409 conflict, 429 rate limit, 500 unexpected server error. Never return password hashes, SQL errors, JWT signing secret or reset-token hash.

JWT roles must match active database identity; unrevoked session required. IDs and roles from the request are not authoritative. Private organization and donor resources are owner-only. Consult `docs/setup/AUTHORIZATION.md` and `docs/setup/AUTHENTICATION.md` for details.

## Phase 4 additional endpoints (profiles and verification)
All paths begin with `/api`. Protected requests use a Bearer JWT and an unrevoked database session.

| Method | Path | Policy |
|---|---|---|
| GET/PATCH | `/profiles/me` | Current authenticated user; strict allowed fields |
| GET | `/verifications/me` | DONOR, NGO, VOLUNTEER; own submission |
| POST | `/verifications/me` | DONOR, NGO, VOLUNTEER; supportingText 10–2000 characters |
| POST | `/verifications/me/documents` | Authenticated owner; multipart `document`, PDF/PNG/JPEG, up to 5 MiB and 5 files |
| GET | `/verifications/:id/documents/:documentId` | Document owner or ADMIN; private attachment |
| GET | `/admin/verifications/:id` | ADMIN only, includes submission/decision history |

`PATCH /profiles/me` permits fullName, phone, address, city; existing organization owners may update name, contactPerson, contactPhone, address, city, registrationNumber; volunteers may update availability and vehicleType. All unknown fields, including role, passwordHash, isActive, ownerId and verification status are rejected.

Successful verification response is `{data:{status:"NOT_SUBMITTED"|"PENDING"|"NEEDS_INFO"|"APPROVED"|"REJECTED",verification:null|{...}}}`. `NOT_SUBMITTED` is a display state, not a stored enum. Decisions must include notes, and submitted documents are accessed by the authenticated endpoint only. No unauthenticated static document route is registered.
