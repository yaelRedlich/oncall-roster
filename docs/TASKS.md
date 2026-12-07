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

### Task 6 — Models & seed
- Mongoose models with types inferred from the schemas (`InferSchemaType`):
  - `User` — email (unique), passwordHash (`select: false`), role.
  - `TeamMember` — name, `jobTitle` (renamed from `role` to avoid confusion with the user's permission role),
    email, phone, isActive (soft delete), shiftLock (`select: false`, for transactions). Index on `name`.
  - `Shift` — memberId, start, end, createdBy. Indexes `{ memberId, start }` and `{ start, end }`.
- Constants: `UserRole` / `USER_ROLES` and `ModelName` (used in `model()` and `ref`) — no magic strings.
- `utils/password.ts` — `hashPassword` / `verifyPassword` (bcryptjs), shared by the seed and the upcoming login.
- Seed (`npm run seed`): drops the database, recreates indexes, creates 2 users (admin, viewer),
  8 team members and 33 shifts relative to the current hour — two members on call now, one later today,
  and a rotation of two 12-hour shifts per day from 5 days ago to 10 days ahead, with no overlaps per member.
- Verified: seed runs, `typecheck` and `lint` pass.

### Task 7 — Authentication
- Endpoints: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
- Layers: routes → controller (zod parse) → service (rules) → **repository** (data access) → model.
  - Added the repository layer: services never use Mongoose directly; repositories return plain DTOs.
- JWT (HS256 pinned, payload validated with zod) in an `access_token` httpOnly, SameSite=Lax cookie;
  `Secure` in production. Cookie options defined once (`utils/authCookie.ts`).
- Same error for unknown email and wrong password; a bcrypt comparison always runs (dummy hash) so timing
  does not reveal existing emails.
- `requireAuth` (401) and `requireRole(...)` (403); `req.user` typed via `types/express.d.ts`.
- Login rate limit: 10 failed attempts per IP per 15 minutes → `429`.
- Validation moved from a generic middleware to controllers (`schema.parse`) — fully typed, works with Express 5.
- Env: `JWT_EXPIRES_IN` → `JWT_EXPIRES_IN_HOURS` (number, used for both token and cookie).
- Tests moved to `server/tests/` mirroring `src/`; build compiles `src/` only.
- Unit tests (16): access token, password, `requireAuth` / `requireRole`, auth service with a mocked repository.
- Manual scenarios A1–A10 documented in [`API_TESTS.md`](./API_TESTS.md) (later automated as API tests).
- Verified: `typecheck`, `lint`, `npm test` pass; manual scenarios pass.

### Task 8 — Shifts API
- Endpoints: `GET /api/shifts` (paginated; `scope=upcoming|all`, `memberId`), `GET /api/shifts/current`,
  `GET /api/shifts/range` (max 31 days), `POST`, `PATCH /:id`, `DELETE /:id` (writes are admin-only).
- Business rules as pure functions in `services/shiftRules.ts` (receive `now`): end after start, max 7 days,
  whole minutes, no past start; in-progress shifts can only be shortened; ended shifts are locked.
- Overlap prevention in a MongoDB transaction (`db/transaction.ts`) with a per-member lock
  (`teamMember.repository.lockActiveMember`); the shift being edited is read inside the transaction.
- `shift.repository.ts`: named queries, all time queries bounded by the max shift length; results returned as DTOs
  with member details (`populate` of selected fields, `lean`).
- Shared helpers: `utils/pagination.ts`, `schemas/common.schemas.ts` (ObjectId, ISO date-time, page/limit).
- Decisions: shift length raised from 24 hours to 7 days (weekly on-call); 15-minute granularity replaced by
  whole minutes; `GET /api/team-members/:id` dropped in favour of `GET /api/shifts?memberId=`.
- Tests: rules and service unit tests (mocked repositories); integration test — 5 concurrent overlapping creates
  → exactly one succeeds; API tests (supertest + in-memory MongoDB) for every scenario in
  [`API_TESTS.md`](./API_TESTS.md), replacing the manual Postman checklist.
- Verified: `typecheck`, `lint`, `npm test` pass.

### Task 9 — Team members API
- `GET /api/team-members`: active members sorted by name, paginated; each with `nextShift` (in progress, else
  earliest upcoming, else `null`) and `upcomingShiftCount`, so the client can show "See all (N)" linking to
  `GET /api/shifts?memberId=…&scope=upcoming`.
- Built in the service from two bounded, indexed queries: a page of members, then one aggregation over shifts for
  exactly those members (`$sort` + `$group` with `$first` and `$sum`). Each repository queries only its own collection.
- `GET /api/team-members/:id` dropped — a member's shifts come from the shifts list filtered by `memberId`.
- Removed duplication: one `toTeamMemberSummary` mapping, reused by the shifts repository; team member types
  moved to `types/teamMember.ts`.
- API tests T1–T6 (active only, sorting, pagination, next shift in progress / upcoming / none, counts, access).
- Verified: `typecheck`, `lint`, `npm test` pass (11 files, 88 tests).

### Task 11 — DevOps (server)
- `server/Dockerfile`: multi-stage — build stage compiles TypeScript; runtime stage has production dependencies
  and `dist/` only, runs as the non-root `node` user. `.dockerignore` keeps `node_modules`, tests and `.env` out.
- `docker-compose.yml`: `mongo` (replica set, healthcheck) → `seed` (one-off, on every `up`, so data is always
  relative to now) → `server` (port 4000, healthcheck on `/health`). Shared server settings via a YAML anchor.
- Development-only `JWT_SECRET` default so `docker compose up` works with no setup; overrides via a root `.env`
  (`.env.example`). New `COOKIE_SECURE` setting (false for the local HTTP stack, true by default in production).
- `npm run seed:prod` runs the compiled seed; Prettier scripts use the root `.prettierignore`.
- `.github/workflows/ci.yml`: format check, lint, typecheck, tests, build, then a Docker image build — on every
  push and pull request.
- Verified: `docker compose up --build` — mongo healthy, seed exited 0, server healthy; API works against the
  containerized stack.

### Task 10a — Client foundation & authentication
- Vite + React 19 + TypeScript (strict), Mantine 8 theme (violet, Inter), TanStack Query, React Router.
- Feature folders (`features/<name>/` with `api.ts`, `types.ts`, `hooks/`, `components/`, `context/`).
- `api/httpClient.ts`: thin fetch wrapper; non-2xx and network failures become `ApiError`.
- `api/queryClient.ts`: any 401 clears the current user; no refetch on focus; no retry on 4xx.
- Auth: `AuthContext` + `AuthProvider` (current user from `/auth/me` in the query cache) + `useAuth`;
  `RequireAuth` guards routes; login page with inline and toast errors; header with role badge and log out.
- Constants instead of literals: `ApiEndpoint` (server paths), `RoutePath` (page routes), `UserRole`.
- Verified: `tsc --noEmit` passes.

### Task 10b — Client board (built in small steps)
1. **On call now:** a card per person on call (initials, job title, end time, time left, phone and email links).
2. **Later today:** today's shifts (browser time zone) from `/shifts/range` that have not started yet.
3. **Timeout and cancellation:** 15 s timeout (`TIMEOUT`) and `AbortSignal` in `httpClient`; query functions pass
   TanStack Query's signal. Client error codes in `ClientErrorCode`.
4. **Shifts table:** member, contact, date, time range, duration and status badge (`getShiftStatus` mirrors the
   server rule).
5. **Paging, filters and tabs:** page, scope (Upcoming / All), member and tab kept in the URL by
   `pages/useBoardSearchParams` (defaults left out; a filter change resets the page; a page past the end moves to the
   last page). The previous page stays visible while the next loads. The member select uses the team members data
   layer (`features/teamMembers`). Tabs receive values and setters as props, so features do not depend on routing.
- Loading, empty and error states (with "Try again") in every section.
- Verified: `tsc --noEmit` passes; Prettier applied.

### Task 10c — Client shift form (add, edit, delete)
- Admin only; viewers see no actions. Ended shifts show no Edit / Delete (the server locks them).
- **Delete:** confirmation modal → `DELETE /shifts/:id` (`useDeleteShift`).
- **Add / Edit:** one `ShiftFormModal` (team member, start, end); edit prefills the shift. `POST /shifts` /
  `PATCH /shifts/:id` (`useCreateShift`, `useUpdateShift`).
- Form rules in `shiftForm.ts` (pure): defaults (next whole hour, 8 h), required fields, end after start, conversion
  from picker strings to `Date`, live duration. `useShiftForm` wires them to `@mantine/form`.
- Every other rule (past start, max 7 days, overlap, active / ended) is enforced by the server and shown as a toast.
- After any change `invalidateShiftData` refreshes all shift queries and team members.
- Shared `useTeamMemberOptions` feeds both the member filter and the form.
- Verified: `tsc --noEmit` passes; Prettier applied.

### Task 10d — Client team members
- Team members tab: a card per member (banner, initials avatar, name, job title, phone and email links) in a
  responsive grid, 10 per page; page kept in the URL as `teamPage` (separate from the shifts page).
- Each card shows the shift in progress ("On call now · Until 17:00"), otherwise the next shift, otherwise
  "Nothing scheduled", and "See all shifts (N)", which opens the Shifts tab filtered to that member (Upcoming).
- Shared `lib/useClampPage` moves a page past the end to the last page in both tabs.
- Verified: `tsc --noEmit` passes; Prettier applied.

### Task 11b — DevOps (client)
- `client/Dockerfile`: multi-stage — Vite build (type-check included), then unprivileged nginx (non-root, port 8080).
- `client/nginx.conf`: serves the build, proxies `/api` to the server container (one origin, cookies work), long cache
  for hashed assets, SPA fallback to `index.html` for client routes.
- `docker-compose.yml`: `client` service on port 8080, starts after the server is healthy.
- CI: client job (format check, lint, build) and a client image build.
- Verified: `docker compose up --build` — all services healthy; login and board work on http://localhost:8080.

### Task 12 — README
- Root `README.md`: quick start with Docker from a clean clone, demo accounts, features and shift rules, development
  setup, configuration, tests and CI, API table, project structure and design notes.

### Task 13 — Extend a shift in progress
- A shift in progress may now move its end later as well as earlier (someone stays on call longer). Member and start
  stay locked; the end must stay in the future; max length and overlap checks still apply.
- `shiftRules.ts`: removed the "only earlier" check. Tests: extending is allowed; extending past 7 days is rejected.
- Updated `REQUIREMENTS.md`, `DESIGN.md` and `README.md`.

### Task 10e — Client tests
- vitest + React Testing Library + jsdom; `npm test` in `client/`. Tests in `client/tests/`, mirroring `src/`.
- `lib/dates`, `shiftStatus`, `shiftForm` (pure rules), `httpClient` (fetch mocked: success, 204, error shape,
  network failure, timeout, cancellation) and `ShiftsTable` (statuses, admin-only actions, no actions on ended shifts).
- `tests/setup.ts` adds the browser APIs jsdom lacks for Mantine (`matchMedia`, `ResizeObserver`).

---

## Next

All required tasks are done.

## If time allows

- [ ] **Shift form hints for a shift in progress:** disable member and start in the form and explain the rule under
      the end field, instead of learning it from the server's error.
