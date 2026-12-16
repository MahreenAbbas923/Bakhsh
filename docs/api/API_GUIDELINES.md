# REST API guidelines

Base: `http://localhost:5000/api`. JSON responses. HTTPS required before deployment.

## Authentication endpoints

| Method | Route | Access | Expected status |
|---|---|---|---|
| GET | `/health` | Public | 200 |
| POST | `/auth/register` | Public | 201, 400, 409, 429 |
| POST | `/auth/login` | Public | 200, 400, 401, 429 |
| GET | `/auth/me` | Bearer JWT and valid DB session | 200, 401 |
| POST | `/auth/logout` | Bearer JWT and valid DB session | 204, 401 |
| POST | `/auth/forgot-password` | Public | 200 generic, 400, 429 |
| POST | `/auth/reset-password` | Public | 200, 400, 429 |

Login request:
```json
{"email":"person@example.com","password":"LongUniquePassword1!"}
```
Login success: `{ "data": { "accessToken": "<JWT>", "tokenType": "Bearer", "expiresAt": "<ISO date>", "user": { "id": "...", "email": "...", "phone": "...", "fullName": "...", "role": "DONOR" } } }`. Use `Authorization: Bearer <JWT>` for protected routes. No password hash is ever returned.

Forgot password request: `{"email":"person@example.com"}`. The same response is sent for known and unknown accounts. Reset password request: `{"token":"<64 hex chars>","password":"NewSecurePassword1!","confirmPassword":"NewSecurePassword1!"}`. Password policy matches registration.

Errors use `{"error":{"code":"...","message":"..."}}`; safe validation details may be included. Status: 200 read, 201 created, 204 logout, 400 bad input, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict, 429 rate limit, 500 unexpected server failure. Do not expose SQL errors or stack traces.

Backend authentication is mandatory; never rely on client role checks. Log no passwords, JWTs, or reset tokens. See `docs/setup/AUTHENTICATION.md` for session revocation and development-only reset link delivery.
