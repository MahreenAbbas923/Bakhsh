# Bakhsh — From Surplus to Sustenance

Bakhsh is a food-redistribution project connecting food donors, NGOs, volunteers and administrators.

The development stack is **React + Vite + TypeScript + Tailwind CSS, Node.js + Express + TypeScript, PostgreSQL + Prisma**, using a modular monolith and strict layered architecture.

The current phase sets up development tooling, secure project structure, core database identities, REST health endpoint, and a public landing page—not the full donation and rescue business modules.

## Local development

Prerequisites: Node.js LTS, npm, Git and local PostgreSQL.

```powershell
git clone https://github.com/MahreenAbbas923/Bakhsh.git
cd Bakhsh
npm install
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
# Edit backend/.env with local DATABASE_URL and a strong randomly-generated JWT_SECRET.
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Frontend: http://localhost:5173 · Backend: http://localhost:5000/api/health.

**No Docker, third-party API keys, paid services or default admin credentials required.** Never commit `.env` files. Run `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` to verify after installing dependencies.
