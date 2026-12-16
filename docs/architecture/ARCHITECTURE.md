# Bakhsh architecture

**Central reference:** [BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md](BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md) documents the actual stack, folder tree, Phase 4 integration, and proposed (not implemented) Phase 5 model boundaries. Read that file before subsequent implementation tasks.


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

### Current scope (updated after Phase 4 acceptance)

The implemented modular-monolith foundation includes a health endpoint; public donor, NGO and volunteer registration; bcrypt password hashing; JWT login, active-session verification and logout; development-only password recovery; RBAC/ownership; role-specific profile editing; administrator verification review and audit history; private local verification document storage; and frontend registration, authentication, profiles and verification pages. A controlled CLI first-administrator bootstrap exists, but there is no public admin registration.

**Not implemented:** Donation listing/persistence, recipient matching, allocation persistence, rescue missions, food-safety passports, notifications, analytics and tracking. Basic domain helpers for donation validation and distance calculation exist, and UI dependencies for mapping/QR/charts are installed, but neither constitutes completed Phase 5 functionality. The exact proposed model boundaries and open design decisions are documented in the [central architecture reference](BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md).

Preserve the established layered design, existing role and auth systems, and migration history when adding any future module.
