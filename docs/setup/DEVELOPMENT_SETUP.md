# Local development setup — Windows, VS Code

## 1. Inspect what is installed

```powershell
[System.Environment]::OSVersion.VersionString
node --version
npm --version
git --version
psql --version
Get-Service *postgres*
docker --version
Get-PSDrive -PSProvider FileSystem
```

Use Node.js LTS, npm and Git. Docker is optional, not required. If PostgreSQL is installed but psql is not on PATH, check the service and add the PostgreSQL bin directory to PATH.

## 2. Create local PostgreSQL database

If PostgreSQL is absent, install the free PostgreSQL Windows package and start its Windows service. Open pgAdmin Query Tool connected as your PostgreSQL superuser, then run these statements separately:

```sql
CREATE USER bakhsh_user WITH PASSWORD 'choose_a_unique_local_password';
CREATE DATABASE "Bakhsh_dev" OWNER bakhsh_user;
```

Use separate executions because CREATE DATABASE must not be inside a transaction. No Neon, Docker, Firebase or paid service is needed.

## 3. Clone and install

```powershell
git clone https://github.com/MahreenAbbas923/Bakhsh.git
cd Bakhsh
npm install
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Edit `backend/.env` and insert your actual DATABASE_URL with local password. URL-encode special characters in database passwords. Generate a strong JWT secret:

```powershell
$bytes = New-Object byte[] 48
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
[Convert]::ToBase64String($bytes)
```

Paste the result as JWT_SECRET in backend/.env. Do not commit .env or send it in screenshots. Frontend's only environment value is public VITE_API_BASE_URL.

## 4. Initialize and launch

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Frontend: http://localhost:5173, backend: http://localhost:5000/api/health. The health endpoint reports that the HTTP process is running; it does not check the database. To start separately use `npm run dev -w frontend` and `npm run dev -w backend`.

## 5. Verification

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
npm run format:check
npx playwright install chromium
npm run test:e2e
```

No claim is made that these checks passed in the authoring environment: npm registry access and local PostgreSQL were unavailable there.

### Troubleshooting

- psql not recognized: PostgreSQL may be absent or missing from PATH.
- Prisma P1001: PostgreSQL service, port or host unreachable.
- Prisma P1000: credentials in DATABASE_URL incorrect.
- JWT_SECRET invalid: generate a random secret, minimum 32 characters.
- CORS issues: match FRONTEND_URL and VITE_API_BASE_URL with active ports.
