# On-Call Roster Board

A small full-stack app for managing a team's on-call shifts: see who is on call right now, browse shifts and team
members, and (as an admin) add, edit and delete shifts.

**Stack:** React + TypeScript (Vite, Mantine, TanStack Query) · Node.js + Express + TypeScript · MongoDB (Mongoose) ·
Docker Compose · GitHub Actions.

---

## Quick start (Docker)

**Prerequisites:** [Git](https://git-scm.com/) and [Docker Desktop](https://www.docker.com/products/docker-desktop/)
(Docker Compose v2). Nothing else is needed: no Node.js, no `.env` file.

```bash
git clone <repository-url> oncall-roster
cd oncall-roster
docker compose up --build -d
```

The first build takes a few minutes. Check that everything is up:

```bash
docker compose ps
```

`mongo`, `server` and `client` should be `healthy`, and `seed` should have `exited (0)`.

Then open **http://localhost:8080** and log in with one of the demo accounts below.

| What starts | Where |
|---|---|
| Web app (nginx serving the React build, proxying `/api`) | http://localhost:8080 |
| API server | http://localhost:4000 (health check: http://localhost:4000/health) |
| MongoDB (single-node replica set) | `localhost:27017` |

The `seed` service runs on **every** `docker compose up`: it resets the database with demo data relative to the
current time, so there is always someone on call "now" and a shift later today.

Stop with `docker compose down` (add `-v` to delete the database volume as well).

---

## Demo accounts

| Role | Email | Password | Can |
|---|---|---|---|
| Admin | `admin@example.com` | `Admin123!` | view, add, edit and delete shifts |
| Viewer | `viewer@example.com` | `Viewer123!` | view only |

There is no sign-up; users are created by the seed script.

---

## Features

- **Login** with email and password; the session is kept in an httpOnly cookie and survives a page refresh.
- **On call now:** a card per person whose shift covers the current moment (end time, time left, phone, email).
- **Later today:** shifts that start later today (in the browser's time zone).
- **Shifts tab:** paginated table (10 per page), filters for *Upcoming / All* and team member, status badges
  (Upcoming, On call now, Ended).
- **Team members tab:** paginated cards with contact details, the shift in progress or the next one, and
  *See all shifts (N)*, which opens the Shifts tab filtered to that member.
- **Add / Edit / Delete shift** (admin only), with client-side checks and clear server error messages.
- Tab, filters and pages are kept in the URL, so a refresh, the back button or a shared link keep the view.

### Shift rules (enforced by the server)

- End must be after start; times are whole minutes; a shift lasts at most 7 days.
- A new shift cannot start in the past.
- A team member cannot have overlapping shifts. The check runs in a MongoDB transaction, so two concurrent requests
  cannot both create overlapping shifts.
- **Upcoming** shifts can be changed freely; for a shift **in progress** only the end can change (earlier or later,
  but still in the future); **ended** shifts are locked (cannot be edited or deleted).
- Times are stored in UTC; "now" always comes from the server clock.

---

## Running for development

**Prerequisites:** Node.js 22 and Docker (for MongoDB).

```bash
# 1. MongoDB only (the replica set is initialized automatically)
docker compose up -d mongo

# 2. API server (http://localhost:4000)
cd server
cp .env.example .env
npm install
npm run seed
npm run dev

# 3. Web client (http://localhost:5173), in a second terminal
cd client
npm install
npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:4000`, so the browser talks to one origin (as in Docker).
Do not run the full Docker stack at the same time: its `server` container also uses port 4000.

On Windows PowerShell, use `npm.cmd` instead of `npm` if script execution is blocked, or run
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.

---

## Configuration

| File | Used by | Required? |
|---|---|---|
| `.env.example` → `.env` (repository root) | `docker compose` | No. Every value has a working local default. |
| `server/.env.example` → `server/.env` | `npm run dev` in `server/` | Yes, for running the server without Docker |

Main settings: `MONGO_URI`, `JWT_SECRET` (at least 32 characters), `JWT_EXPIRES_IN_HOURS`, `CLIENT_ORIGIN`,
`COOKIE_SECURE`, `LOG_LEVEL`. The server validates its environment on startup and exits with a clear message if a
value is missing or invalid.

The Docker setup ships a **development-only** `JWT_SECRET` default so it runs out of the box. Set a real secret in
`.env` for any shared or production deployment.

---

## Tests and quality checks

```bash
cd server
npm test            # unit, service, middleware, integration and API tests (vitest)
npm run lint
npm run typecheck

cd ../client
npm test            # vitest + React Testing Library (helpers, HTTP client, shifts table)
npm run lint
npm run build       # type-check + production build
```

Server tests use **mongodb-memory-server** (an in-memory replica set), so they need no running database. The first
run downloads a MongoDB binary.

**CI** (`.github/workflows/ci.yml`) runs on every push and pull request: format check, lint, type check, tests and
build for the server; format check, tests, lint and build for the client; and a Docker image build for both.

---

## API

All endpoints are under `/api` except the health check. Requests are authenticated by the `access_token` cookie set
at login.

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | public | Server and database status (503 if the database is unreachable) |
| POST | `/api/auth/login` | public (rate limited) | Log in; sets the auth cookie |
| POST | `/api/auth/logout` | public | Clears the auth cookie |
| GET | `/api/auth/me` | logged in | The current user |
| GET | `/api/shifts?page&limit&scope&memberId` | logged in | Paginated shifts; `scope=upcoming` (default) or `all` |
| GET | `/api/shifts/current` | logged in | Shifts in progress now |
| GET | `/api/shifts/range?from&to` | logged in | Shifts overlapping a time range (at most 31 days) |
| POST | `/api/shifts` | admin | Create a shift |
| PATCH | `/api/shifts/:id` | admin | Update a shift |
| DELETE | `/api/shifts/:id` | admin | Delete a shift |
| GET | `/api/team-members?page&limit` | logged in | Paginated team members with their next shift |

Errors share one shape: `{ "error": { "code", "message", "details"? } }`.

---

## Project structure

```
oncall-roster/
├── client/                 React app (feature folders: auth, shifts, teamMembers)
│   ├── Dockerfile          build with Vite, serve with unprivileged nginx
│   └── nginx.conf          static files + /api proxy + SPA fallback
├── server/                 Express API
│   ├── src/                routes → middleware → controllers → services → repositories → models
│   ├── tests/              mirrors src/
│   └── Dockerfile          multi-stage, runs as a non-root user
├── docs/                   requirements, design, manual API scenarios, task log
├── docker-compose.yml      mongo → seed → server → client
└── .github/workflows/      CI
```

## Design notes

- **Layered server:** controllers parse input with zod, services hold the business rules, repositories are the only
  code that talks to MongoDB. Errors go through one error handler with a uniform response shape.
- **Auth:** a JWT in an httpOnly, SameSite=Lax cookie (not readable by JavaScript). The client never stores the
  token; any 401 clears the current user and returns to the login page.
- **Security:** helmet, login rate limiting, bcrypt password hashes, role checks on every write, input validation on
  every request, non-root containers.
- **Overlaps under concurrency:** creates and updates run in a transaction that locks the team member, so concurrent
  requests cannot create overlapping shifts.
- **Client data:** TanStack Query caches server data; every change invalidates the affected queries. Requests time
  out after 15 seconds and are cancelled when no longer needed.

More detail in [`docs/DESIGN.md`](docs/DESIGN.md) and [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md).
Manual API scenarios are in [`docs/API_TESTS.md`](docs/API_TESTS.md); the work log is in
[`docs/TASKS.md`](docs/TASKS.md).
