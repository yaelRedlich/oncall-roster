# Task Log

A short record of each task: what was done and the key decisions behind it.
Newest tasks go at the bottom of **Done**. Planned tasks are listed under **Next**.

---

## Done

### Task 1 — Requirements analysis
- Broke the assignment down into required features and open questions.
- Decided the product scope: login, "on-call now" + "later today", paginated shifts table, team members list, add/edit/delete shift.
- Key decisions: shifts are **date + time ranges** (can cross midnight); multiple people may be on call at once;
  no shifts in the past; users and team members are **separate entities**; two roles (`admin`, `viewer`);
  no sign-up (users come from the seed); MongoDB.
- Output: [`REQUIREMENTS.md`](./REQUIREMENTS.md).

### Task 2 — Technical design
- Chose libraries (Express 5, Mongoose, zod, bcryptjs, jsonwebtoken, helmet, pino; Vite, React Router,
  TanStack Query, react-hook-form, date-fns, Mantine).
- Designed auth: stateless JWT in an httpOnly + SameSite=Lax cookie; single origin through a proxy.
- Designed the data model and indexes; overlap prevention under concurrency with a MongoDB transaction
  + per-member lock; time-range queries bounded by the 24-hour max shift length.
- Backend structured **by layer**: routes → middleware → controllers → services → models.
- Client: page & filters in the URL; server state in TanStack Query.
- Decisions: Mantine ✔, no shared package ✔, unit tests ✔, URL query params ✔.
- Output: [`DESIGN.md`](./DESIGN.md).

### Task 3 — Repository tooling
- `.gitignore` (keeps `.env`, `node_modules`, `dist` out of git), `.gitattributes` (LF line endings),
  Prettier config and ignore file.

### Task 4 — Local MongoDB with Docker
- `docker-compose.yml` running MongoDB 8 as a **single-node replica set** (required for transactions).
- The healthcheck initializes the replica set automatically on first run; data persists in a named volume.
- Verified: container reaches `healthy`.

### Task 5 — Server skeleton
- `server/` project: `package.json` scripts (`dev`, `build`, `start`, `typecheck`, `lint`, `format`),
  strict `tsconfig`, ESLint (type-aware) + Prettier, `.env.example`.
- `config/env.ts` — env vars validated with zod at startup (fail fast).
- `utils/logger.ts` — pino logger; pretty in development, JSON in production; cookies redacted.
- `db/connect.ts` — connect / disconnect / ping.
- `errors/AppError.ts` — typed application errors (400/401/403/404/409).
- `middleware/errorHandler.ts` — maps every error to a status code and a uniform error body;
  unknown errors → 500 with a generic message, details logged.
- `middleware/notFound.ts`, `GET /health` (200 when MongoDB answers a ping, 503 otherwise).
- `app.ts` (builds the app: helmet → cors → json → cookies → logging → routes → errors) and
  `server.ts` (connect, listen, graceful shutdown).
- Verified: `npm install`, `npm run dev` — server starts and connects to MongoDB.

---

## Next

- [ ] **Task 6 — Models & seed:** `User`, `TeamMember`, `Shift` schemas with indexes; seed script with users,
      team members and shifts relative to the current time (one active now).
- [ ] **Task 7 — Authentication:** login / logout / me, `requireAuth`, `requireRole`, rate limiting.
- [ ] **Task 8 — Shifts API:** list (paginated, filters), current, range, create / update / delete with all
      validation rules and the transaction; unit tests.
- [ ] **Task 9 — Team members API:** paginated list, member with shifts.
- [ ] **Task 10 — Client:** Vite + React + Mantine; login page, board, shifts table, shift form, team members.
- [ ] **Task 11 — DevOps:** Dockerfiles, full docker-compose, GitHub Actions CI.
- [ ] **Task 12 — README:** setup from a clean clone, seed credentials, design notes.
