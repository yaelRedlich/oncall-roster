# On-Call Roster Board — Requirements & Design Decisions

This document captures the assignment requirements and the design decisions made before implementation.
It is the reference for building the project and for explaining the choices behind it.

---

## 1. Assignment Summary

Build a small full-stack web app that manages team on-call shifts:

- Show team members, their contact info/role, and their scheduled on-call shifts.
- Highlight who is on-call today.
- Add, edit, and remove on-call shifts.

The focus is on a clean, correct core and on sound technical design — not on the number of features or on UI polish.

### Required by the assignment

| Area | Requirement |
|---|---|
| Frontend | Login screen → roster board |
| Frontend | Highlighted "on-call today" view |
| Frontend | Paginated list of shifts and team members |
| Frontend | Add / Edit / Delete a shift |
| Backend | Authentication |
| Backend | Validation (invalid dates, duplicate/conflicting assignments) |
| Backend | Security, scalability, error handling |
| Backend | `/health` endpoint verifying server **and** database connectivity |
| DevOps | `docker-compose.yml` + Dockerfiles **or** GitHub Actions CI (lint + TS build). Both = bonus |
| DevOps | Environment variable management with `.env.example` |
| Docs | README that runs from a clean clone without guessing |
| Data | Seed data, including at least one shift active on the current day |

---

## 2. Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React + TypeScript |
| Backend | Node.js + Express + TypeScript |
| Database | MongoDB (run as a **replica set** to enable transactions) |
| ODM | Mongoose |
| Validation | zod |
| Repo layout | Monorepo: `client/` and `server/`, each with its own `package.json` |

**Why MongoDB:** familiarity with the tool, which matters because every part must be explainable.
The one area where a relational DB would have an edge — preventing overlapping time ranges under
concurrent requests — is handled explicitly with transactions (see §7).

---

## 3. User-Facing Features

### Login
- Email + password login.
- **No sign-up.** Users are created by the seed script; credentials are listed in the README.

### Roster board (after login)
1. **"On-call now" card** — highlighted; the person(s) whose shift covers the current moment.
2. **"Later today"** — shifts that start later today.
3. **Shifts table** (paginated)
   - Sorted by start time, nearest first.
   - Filters: *upcoming / all*, and by team member.
   - Columns: team member, job title, contact (phone/email), start, end, actions (edit/delete).
4. **Team members list** (paginated) — read-only in the core scope.
5. **Add / Edit shift form** — team member, start date+time, end date+time.

---

## 4. Domain Decisions

### Shift structure
- A shift has a full **start datetime** and **end datetime** (e.g. 10:00–17:00).
- Shifts may cross midnight (e.g. 22:00–06:00).

### Users vs. team members
They are **separate entities**:
- **User** — someone who logs in and manages the board.
- **Team member** — someone listed on the roster and assigned to shifts. Has no login.

### Roles
| Role | Permissions |
|---|---|
| `admin` | View, create, edit, delete shifts |
| `viewer` | View only |

### Team members — core scope and future extension
- Core: read-only API and UI.
- Built as a separate layer so add/edit can be added later without restructuring.
- Future deletion will be a **soft delete** (`isActive: false`) to preserve shift history.
  The field exists from day one.

---

## 5. Data Model (MongoDB)

### `users`
| Field | Type | Notes |
|---|---|---|
| `email` | string | unique, lowercase |
| `passwordHash` | string | bcrypt |
| `role` | `"admin" \| "viewer"` | |
| `createdAt`, `updatedAt` | Date | timestamps |

### `teamMembers`
| Field | Type | Notes |
|---|---|---|
| `name` | string | required |
| `jobTitle` | string | e.g. "Backend Engineer" (named `jobTitle` to avoid confusion with the user's permission `role`) |
| `email` | string | |
| `phone` | string | |
| `isActive` | boolean | default `true` |
| `createdAt`, `updatedAt` | Date | timestamps |

### `shifts`
| Field | Type | Notes |
|---|---|---|
| `memberId` | ObjectId → `teamMembers` | required |
| `start` | Date (UTC) | required |
| `end` | Date (UTC) | required, `> start` |
| `createdBy` | ObjectId → `users` | |
| `createdAt`, `updatedAt` | Date | timestamps |

### Indexes
- `shifts`: `{ memberId: 1, start: 1 }` — overlap checks per member.
- `shifts`: `{ start: 1, end: 1 }` — list sorting and "on-call now" queries.
- `users`: `{ email: 1 }` unique.

---

## 6. Time & Time Zones

- **Storage:** all timestamps stored in **UTC**.
- **Display & input:** in the **browser's local time zone**. The client converts to UTC ISO strings before sending.
- **Validation:** the server compares against its own current time (absolute instant). The client clock is never trusted.
- **"On-call now":** `start <= now < end`, with `now` computed on the server.
- **"Today":** the client sends its local day boundaries (`from`, `to`). This is display-only, so trusting the client here is acceptable.

---

## 7. Validation Rules

| Rule | Detail |
|---|---|
| Valid range | `end` must be after `start` |
| Max length | A shift is at most **7 days** (allows weekly on-call) |
| Whole minutes | Start/end are whole minutes (e.g. 13:08), no seconds |
| No past shifts | A new shift cannot start in the past |
| No overlap per member | Rejected if an existing shift of the same member satisfies `existing.start < new.end && existing.end > new.start` |
| Concurrent safety | Overlap check + write run inside a **MongoDB transaction** that also updates a lock field on the member document, so two concurrent requests for the same member cannot both succeed |
| Multiple on-call | Allowed — different members may overlap |
| Member exists | Team member must exist and be active |
| Active shift (started, not ended) | Only the end time may change (earlier or later, but still in the future), or the shift deleted. Member and start cannot change |
| Ended shift | Locked — cannot be edited or deleted |

All request bodies, params, and query strings are validated with zod (in the controllers).

---

## 8. API

| Method | Path | Description | Access |
|---|---|---|---|
| POST | `/api/auth/login` | Log in | public |
| POST | `/api/auth/logout` | Log out | authenticated |
| GET | `/api/auth/me` | Current user | authenticated |
| GET | `/api/shifts` | Paginated list (`page`, `limit`, `scope=upcoming\|all`, `memberId`); `upcoming` = not ended yet (includes shifts in progress) | authenticated |
| GET | `/api/shifts/current` | On-call now | authenticated |
| GET | `/api/shifts/range?from&to` | Shifts overlapping a time range ("today"); ISO date-times, at most 31 days | authenticated |
| POST | `/api/shifts` | Create shift | admin |
| PATCH | `/api/shifts/:id` | Update shift | admin |
| DELETE | `/api/shifts/:id` | Delete shift | admin |
| GET | `/api/team-members` | Active members, sorted by name, paginated; each with `nextShift` (in progress, else next upcoming, else `null`) and `upcomingShiftCount` (shifts not ended yet) | authenticated |

A separate `GET /api/team-members/:id` is not needed: a member's shifts are `GET /api/shifts?memberId=…`.
The client shows the next shift per member with a "See all (N)" link to the shifts table filtered by that member.
| GET | `/health` | Server + DB connectivity | public |

### Pagination response shape
```json
{
  "data": [ ... ],
  "pagination": { "page": 1, "limit": 20, "total": 87, "totalPages": 5 }
}
```

### Single resource / list without pagination
```json
{ "data": { ... } }      // POST / PATCH shift
{ "data": [ ... ] }      // current, range
```

### Error response shape
```json
{
  "error": { "code": "SHIFT_OVERLAP", "message": "Member already has a shift in this range", "details": {} }
}
```

| Status | Meaning |
|---|---|
| 400 | Validation error |
| 401 | Not authenticated |
| 403 | Not authorized (role) |
| 404 | Resource not found |
| 409 | Conflict: `SHIFT_OVERLAP`, `SHIFT_ENDED` (ended shifts are locked), `SHIFT_IN_PROGRESS` (only the end of an active shift may change) |
| 429 | Too many failed login attempts |
| 500 | Unexpected error (no internals leaked) |

---

## 9. Authentication & Security

- **Auth:** JWT stored in an **httpOnly, SameSite** cookie — not accessible to page JavaScript.
- **Passwords:** hashed with bcrypt.
- **Authorization:** middleware checks the user's role on every write operation.
- **Hardening:**
  - `helmet` security headers.
  - CORS restricted to the client origin.
  - Rate limiting on the login endpoint.
  - Input validation with zod on every endpoint.
  - Generic error messages on login failure (no user enumeration).
  - Request body size limit.

---

## 10. Scalability & Error Handling

### Scalability
- **Server-side pagination** — never load full collections.
- **Indexes** on the fields used for filtering and sorting.
- **Stateless backend** — no in-memory sessions, so multiple instances can run behind a load balancer.
- Connection pooling via the MongoDB driver.

### Error handling
- Central Express error-handling middleware producing the uniform error shape above.
- Typed application errors (e.g. `ValidationError`, `ConflictError`, `NotFoundError`) mapped to status codes.
- Async route errors forwarded to the central handler.
- Unexpected errors logged server-side; the client receives a generic message.

---

## 11. Health Check

`GET /health` returns:
- `200` with `{ "status": "ok", "db": "up" }` when the server is running and a MongoDB ping succeeds.
- `503` with `{ "status": "error", "db": "down" }` otherwise.

---

## 12. Seed Data

Run with `npm run seed`. It creates:
- One `admin` user and one `viewer` user (credentials in the README).
- About 8 team members with varied roles.
- Shifts computed **relative to the time the seed runs**:
  - a shift active **right now**,
  - a shift later today,
  - upcoming shifts over the following days,
  - a few past shifts (history).

---

## 13. Configuration & DevOps

### Decided now
- A single config module reads and **validates** environment variables at startup (fail fast on missing values).
- `.env.example` documents every variable.
- ESLint and strict `tsconfig` set up from day one.
- Seed runs as a standalone command.

### Expected environment variables (server)
| Variable | Example |
|---|---|
| `PORT` | `4000` |
| `MONGO_URI` | `mongodb://localhost:27017/oncall?replicaSet=rs0` |
| `JWT_SECRET` | long random string |
| `JWT_EXPIRES_IN_HOURS` | `8` |
| `CLIENT_ORIGIN` | `http://localhost:5173` |
| `COOKIE_SECURE` | optional; defaults to `true` in production (`false` in the local Docker stack, which runs over HTTP) |
| `NODE_ENV` | `development` |

### Docker & CI (both)
- `server/Dockerfile`: multi-stage build — stage 1 installs all dependencies and compiles TypeScript;
  stage 2 contains only production dependencies and `dist/`, runs as the non-root `node` user.
- `docker-compose.yml`: `mongo` (single-node replica set, required for transactions) → `seed` (one-off) → `server`.
  - The seed runs on **every** `up`, so demo shifts are always relative to the current time (someone is on call now).
    Manual changes are reset on restart — intended for a demo stack.
  - `JWT_SECRET` has a development-only default so the stack starts with no setup; override it via a root `.env`
    (see `.env.example`). Never use the default in production.
  - `COOKIE_SECURE=false` because the local stack is served over plain HTTP.
  - The server has a healthcheck on `/health`; it starts only after MongoDB is healthy and the seed succeeded.
- `.github/workflows/ci.yml`: on every push / pull request — `format:check`, `lint`, `typecheck`, `test`, `build`,
  then a Docker image build.
- The web client will be added to the compose file (nginx serving the build and proxying `/api`) once it exists.

---

## 14. Out of Scope (possible extensions)

- Team member add/edit/soft-delete.
- User self-registration.
- Personal "my shifts" view for team members.
- Recurring shifts / rotation generation.
