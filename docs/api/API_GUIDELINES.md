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
