# REST API guidelines

Base: `http://localhost:5000/api`. JSON responses. HTTPS required before deployment.

## Foundational endpoints

| Method | Path | Purpose | Expected status |
|---|---|---|---|
| GET | `/health` | HTTP process health (not a database-readiness check) | 200 |
| POST | `/auth/register` | Register donor, NGO or volunteer | 201, 400, 409, 429 |

Example registration:
```json
{"fullName":"Example Donor","email":"donor@example.test","password":"a-long-unique-passphrase","role":"DONOR"}
```

Success response: `201 {"data":{"id":"...","email":"...","fullName":"...","role":"DONOR"}}`. Never include the password hash.

Errors use `{"error":{"code":"...","message":"..."}}`; safe validation details may be included. Status: 200 read, 201 created, 400 bad input, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict, 429 rate limit, 500 unexpected server failure. Do not expose SQL errors or stack traces.

Backend permissions are mandatory; never rely on client role checks. Log no passwords or tokens. Future endpoints should use nouns (`/donations`, `/requirements`, `/missions`) with explicit state-transition actions only after business rules and authorization are defined.
