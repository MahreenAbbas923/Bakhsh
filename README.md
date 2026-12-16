# Bakhsh — From Surplus to Sustenance

Bakhsh is a food-redistribution project connecting food donors, NGOs, volunteers and administrators.

Stack: **React + Vite + TypeScript + Tailwind CSS; Node.js + Express + TypeScript; PostgreSQL + Prisma**. Modular monolith with strict layered architecture.

## Local development

Prerequisites: Node.js LTS, npm, Git, local PostgreSQL.

```powershell
git clone https://github.com/MahreenAbbas923/Bakhsh.git
cd Bakhsh
npm install
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
# Edit backend/.env with DATABASE_URL and a random JWT_SECRET.
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Frontend: http://localhost:5173 · API: http://localhost:5000/api/health.

Features included: donor/NGO/volunteer registration, login, server-side-revocable JWT sessions, current-user retrieval, logout and local-development password recovery. Frontend pages: `/register`, `/login`, `/forgot-password`, `/reset-password`, and protected `/account`.

**No external email provider**: password reset links are only available to developers through the gitignored `backend/.local/password-reset-link.json` file. Production forgot-password delivery is intentionally disabled.

See the **[central architecture, tech stack and structure](docs/architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md)** (required before every new implementation task), the [architecture foundations](docs/architecture/ARCHITECTURE.md), [authentication details](docs/setup/AUTHENTICATION.md), [development setup](docs/setup/DEVELOPMENT_SETUP.md), [database design](docs/database/DATABASE_DESIGN.md) and [API conventions](docs/api/API_GUIDELINES.md).

Check: `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`. No Docker or third-party API credentials required for local development. Never commit actual `.env` files.

## Phase 4 acceptance and security verification

The Phase 4 audit covers DONOR, NGO, VOLUNTEER and controlled ADMIN workflows, plus login/logout, private profile updates, verification decisions and password recovery. The CI pipeline runs Prisma migrations on a disposable PostgreSQL service, TypeScript checks, lint, unit/integration tests, both builds and Chromium Playwright browser tests.

Administrator accounts are **not** publicly registrable. The first administrator is created by a one-time, explicitly confirmed CLI command using operator-supplied credentials. See [authentication](docs/setup/AUTHENTICATION.md).

See [Phase 4 acceptance report](docs/setup/PHASE4_ACCEPTANCE_REPORT.md) for actual results and remaining limitations. Architecture documentation is maintained at [the central reference](docs/architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md), and the previous overview is retained with its valid decisions and corrected scope.

## Feature status

**Implemented:** Phase 4 registration/authentication/role authorization/profiles/verification; Phase 5 donor dashboard, donation wizard, publication validation, donor donation management, cancellation and donor-declared FoodSafetyPassport. **Not yet implemented:** Allocation, RescueMission, Notification, recipient confirmations/issues or recipient-matching persistence/APIs. These future operations are intentionally not simulated. The Phase 5 conceptual distinctions and open decisions are in the central architecture document; creating it did not add business code, tables or routes.

## Phase 5 Step 1 — Donor dashboard

The donor-only read view at `/workspace/donor` calls `GET /api/donors/dashboard`. Database counts and actions come exclusively from donor-owned `Donation` records, while recent activity uses stored `DonationEvent` rows. Newly registered donors have zero metrics/empty activity until donation creation is implemented in a later step. This step adds two minimal Prisma models and their additive migration; it does not add donation management or allocation/rescue endpoints. See the [architecture reference](docs/architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md) and [database design](docs/database/DATABASE_DESIGN.md).

## Phase 5 Step 2 — Donation Food Details wizard

DONOR-only `/donations/new` begins the three-step wizard, with Food Details implemented and later stages marked as upcoming. After saving, the draft is available at `/donations/:id/edit` and from the dashboard's **Continue this draft** action. Food details and allergens persist in the existing Donation model; PNG/JPEG images (max 5 MiB) are stored in gitignored backend `.local/donation-images` and served only through authenticated donor-owner requests. Saved drafts remain DRAFT and are not available to recipients. See [API guidelines](docs/api/API_GUIDELINES.md) and [central architecture](docs/architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md).

## Phase 5 Step 3 — Food Safety, Pickup and Review

The same donor-owned donation wizard now supports Food Details, donor Food Safety declarations and text-based Pickup information. Each step saves to one DRAFT via owner-protected endpoints; the final review **does not publish**. Date/time requests require explicit UTC offsets, are stored as UTC timestamps with submitted offsets preserved, and enforce preparation/deadline/pickup ordering. The donor's declaration is **not safety certification**. No paid map, geocoding or external messaging services are required.

Run the additive migration with `npm run db:migrate` and open `/donations/new` or an existing `/donations/:id/edit` draft. Details: [API guidelines](docs/api/API_GUIDELINES.md), [database design](docs/database/DATABASE_DESIGN.md), and [central architecture](docs/architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md).

## Phase 5 Step 4 — Donation publishing

After saving all three wizard steps, the final Review page checks publication readiness against the database and displays missing details. Food Details includes an explicit allergen declaration (named allergens, none known, or unknown/not declared). Publishing requires an active, previously approved DONOR/owned donor organization through the **existing** admin verification workflow. The authenticated owner can then explicitly publish a complete DRAFT to AVAILABLE. Publication adds one PUBLISHED audit event; it is **never automatic** when completing the wizard. Donor declarations are not independent food safety certification.

The API exposes `GET /api/donations/:id/publication-check` and `POST /api/donations/:id/publish`. Matching eligibility is a guarded backend method only; no matching, allocation or rescue engine is built yet. Apply the additive `20261216220000_donation_allergen_disclosure` migration with `npm run db:migrate` before starting the backend. Details: [architecture](docs/architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md), [API](docs/api/API_GUIDELINES.md), and [database](docs/database/DATABASE_DESIGN.md).

## Phase 5 Step 5 — donation management and traceability

DONOR accounts can use `/donations` for their private donation list, status filters and search, and `/donations/:id/details` for full details, activity, allowed cancellation (DRAFT/AVAILABLE only) and Food Safety Passport. The existing wizard remains the editor for DRAFT records. Cancellation persists actor/time/reason without deleting history. Every newly published donation receives a separate immutable donor-declaration snapshot, created atomically with its publication event. It is **not independent food safety certification**. Recipients, allocations and rescue/confirmation workflows are not implemented; corresponding panels do not display invented data. See the [central architecture](docs/architecture/BAKHSH_ARCHITECTURE_TECH_STACK_AND_STRUCTURE.md) and [API guidelines](docs/api/API_GUIDELINES.md).

## Phase 5 integration and acceptance

The complete donor workflow includes private image uploads, Food Details, Food Safety, Pickup, publication after approved donor verification, donor-only management, cancellation history and a publication-time Food Safety Passport. The passport is donor-provided traceability, **not** food-safety certification. Allocations, recipient acknowledgments, issue reports, delivery and volunteer missions are not available yet. See [Phase 5 acceptance report](docs/setup/PHASE5_ACCEPTANCE_REPORT.md) for test coverage, API/ownership checks and remaining limitations. CI uses a disposable PostgreSQL database and runs `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e`; no external API services are needed.
