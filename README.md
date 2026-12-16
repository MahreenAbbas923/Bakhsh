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

See [architecture](docs/architecture/ARCHITECTURE.md), [authentication details](docs/setup/AUTHENTICATION.md), [development setup](docs/setup/DEVELOPMENT_SETUP.md), [database design](docs/database/DATABASE_DESIGN.md) and [API conventions](docs/api/API_GUIDELINES.md).

Check: `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`. No Docker or third-party API credentials required for local development. Never commit actual `.env` files.
