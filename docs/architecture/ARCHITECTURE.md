# Bakhsh architecture

The backend is a **modular monolith** with strict layers; it is not a microservice system.

1. **Presentation**: Express routes, validators, middleware and controllers. No Prisma calls or business rules.
2. **Application**: use cases, DTOs, transaction coordination and repository contracts. No Express request/response or Prisma imports.
3. **Domain**: framework-independent invariants, errors, role enums and repository interfaces.
4. **Infrastructure**: PostgreSQL, Prisma repository implementations, local file storage and logging.

The allowed dependency flow is Presentation → Application → Domain. Infrastructure implements inner-layer interfaces. Composition happens in `src/server.ts`. Avoid circular dependencies.

### Future donation workflow

Route → authentication and role/ownership middleware → validation → controller → application use case → domain rules → repository interface → Prisma repository → PostgreSQL. Prevent double allocation using database transactions and atomic updates/locking; in-memory availability checks are insufficient.

### Rules for new modules

Implement route, validator and controller in presentation; orchestration in application; business rules and repository interface in domain; persistence in infrastructure. No SQL/Prisma in controllers, no HTTP in domain. Register dependencies in composition root. Add tests for domain constraints, authorization, and concurrency before releasing business functionality.

Frontend pages compose UI components, feature logic lives under `frontend/src/features`, and network requests go through `frontend/src/services/api`. Client-side route restrictions are only UX, never backend authorization.

### Current scope

Initial foundation includes health endpoint, registration use case, bcrypt, JWT middleware primitives, RBAC/ownership helpers, security headers, error handling, rate limiting, donor/NGO/volunteer role schema, frontend landing and 404 views. Login, full authentication workflows, donations, matching, rescue, food passport, notifications and analytics **remain future development**. Do not treat currently empty feature directories as implemented features.
