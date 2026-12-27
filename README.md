# UniMarket

UniMarket is a student marketplace for the Faculty of Computer and Information Science, University of Ljubljana (UL FRI), developed for the TPO course. This starter connects a Slovenian welcome page to a REST health endpoint. The team will approve the data model before business development.

## Stack and prerequisites

- Install Git, Node.js 22.19.0 (the version in `.nvmrc`), npm 10 or later and Docker with Compose v2. Node 22.19+ on the 22 line or Node 24 is supported.
- The frontend uses React, TypeScript, Vite, Tailwind CSS 4 via its Vite plugin and React Router.
- The backend uses Express 5, TypeScript and JSON over HTTP. Prisma 7 targets PostgreSQL 16 in Docker.
- Keep ports 5173, 3000 and 5432 free. Start Docker Desktop or the Docker daemon.

## First run

Clone the project after the initial changes have been merged. Run commands from the repository root. If using nvm, run `nvm install` and `nvm use` first.

```sh
git clone https://github.com/ajlas11/UniMarket.git
cd UniMarket
cp -n frontend/.env.example frontend/.env
cp -n backend/.env.example backend/.env
npm install
docker compose up -d
docker compose ps
npm run db:validate
cd backend
npx prisma migrate deploy
npx prisma generate
cd ..
npm run dev
```

On Windows use Git Bash or manually copy each example to a sibling file named `.env`. Keep existing local settings. The backend needs the generated Prisma client to start. Repeat the two Prisma commands after pulling schema changes. If migrate deploy reports P3005, see [database instructions](docs/database.md) before changing anything. npm installs both workspaces with a shared lockfile. Use `npm ci` for a clean install from that lockfile.

Open [UniMarket](http://localhost:5173) and look for “Povezava s strežnikom je vzpostavljena.” Refresh if the API was still starting. [API health](http://localhost:3000/api/health) checks Express. Check the database separately using [database instructions](docs/database.md).

## Local configuration

| File          | Variable                                      | Purpose                                                      |
| ------------- | --------------------------------------------- | ------------------------------------------------------------ |
| frontend/.env | VITE_API_URL                                  | Public API base including /api without a trailing slash      |
| backend/.env  | PORT                                          | Express port, default 3000                                   |
| backend/.env  | FRONTEND_ORIGIN                               | Exact browser origin for CORS, default http://localhost:5173 |
| backend/.env  | POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB | Local container initialization on first start                |
| backend/.env  | DATABASE_URL                                  | Prisma connection string matching the local database         |
| backend/.env  | JWT_SECRET                                    | Secret for signing login tokens, use a long random value     |
| backend/.env  | JWT_EXPIRES_IN                                | Token lifetime, default 7d                                   |

Examples contain disposable local values. Never reuse them in production. Keep secrets out of Git and VITE_ variables. Compose passes backend/.env to the local db container, so keep unrelated credentials out of that file. Restart development processes after configuration changes. If you change ports, update the corresponding origin or API URL.

## Commands

| Command                 | Purpose                                             |
| ----------------------- | --------------------------------------------------- |
| npm run dev             | Start both watchers. Ctrl+C stops them              |
| npm run dev -w frontend | Run only Vite                                       |
| npm run dev -w backend  | Run only Express                                    |
| npm run lint            | Check both workspaces with ESLint                   |
| npm test                | Run API tests on an ephemeral port                  |
| npm run build           | Type-check and build frontend/dist and backend/dist |
| npm start -w backend    | Run the compiled server after building              |
| npm run format          | Apply Prettier across the repository                |
| docker compose down     | Stop PostgreSQL and retain the named volume         |

## Repository guide

- `frontend/public` holds static files. `frontend/src` contains the router, pages, components, layouts, assets, hooks, context, services, types and mocks.
- `backend/src` separates startup, application setup, configuration, middleware, routes, controllers, services, utilities and types. `backend/tests` holds API tests, `backend/prisma` holds the schema and `backend/uploads` is reserved for local images.
- `docs` covers [architecture and requirements](docs/architecture.md), [API contracts](docs/api.md), [data design](docs/database.md) and [contribution rules](docs/contributing.md).
- Root files configure npm workspaces, Docker Compose, linting, formatting and [agent instructions](AGENTS.md).

## Git workflow

Keep main stable. Create develop from the approved baseline, then branch feature/<short-name> from develop. Open pull requests into develop and promote tested releases from develop to main by pull request. Every merge requires at least one teammate review and approval. See the contribution rules for commands and responsibilities.
