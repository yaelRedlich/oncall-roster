# On-Call Roster Board — Technical Design

Companion to [`REQUIREMENTS.md`](./REQUIREMENTS.md). This document describes **how** the system is built:
libraries, authentication flow, database, backend layers, client–server communication, and client structure.

Items marked **🟡 OPEN** are decisions still to be confirmed.

---

## 1. Libraries

### Server

| Purpose | Library | Why | Alternatives considered |
|---|---|---|---|
| Web framework | **Express 5** | Required. v5 forwards errors from `async` handlers to the error middleware natively — no wrapper needed | Express 4 + `express-async-errors` |
| MongoDB access | **Mongoose** | Schemas, validation, typed models, built-in transaction/session support | Native `mongodb` driver (more boilerplate, no schemas) |
| Request validation | **zod** | One schema gives runtime validation **and** the TypeScript type | Joi, express-validator |
| Password hashing | **bcryptjs** | Pure JS — no native build, works the same on Windows and in Docker | `bcrypt` (native, faster, build issues), argon2 |
| JWT | **jsonwebtoken** | Standard, simple | `jose` |
| Cookies | **cookie-parser** | Read the auth cookie | — |
| Security headers | **helmet** | Sensible defaults in one line | — |
| CORS | **cors** | Restrict allowed origin | — |
| Rate limiting | **express-rate-limit** | Protect `/auth/login` from brute force | — |
| Logging | **pino** + **pino-http** | Fast structured (JSON) logs, request logging | morgan, winston |
| Env loading | **dotenv** + zod | Load `.env`, then validate it with a zod schema | envalid |
| Dev runner | **tsx** | Runs TS directly with watch mode | ts-node-dev, nodemon |
| Tests | **vitest** + **supertest** + **mongodb-memory-server** | Fast tests; in-memory **replica set** so transactions work in tests | jest |

### Client

| Purpose | Library | Why | Alternatives considered |
|---|---|---|---|
| Build tool | **Vite** | Fast, standard for React + TS | CRA (deprecated), Next.js (overkill) |
| Routing | **react-router** | Login page + protected board route | TanStack Router |
| Server state | **TanStack Query** | Caching, loading/error states, refetch after mutations, pagination | Redux Toolkit Query, plain `useEffect` |
| Forms | **react-hook-form** + zod resolver | Form state + same style of validation as the server | Formik |
| Dates | **date-fns** | Small, tree-shakable formatting/manipulation | dayjs, Luxon |
| HTTP | Thin wrapper over **fetch** | No dependency needed; one place to handle cookies and errors | axios |
| UI components | **Mantine** (`@mantine/core`, `@mantine/dates`, `@mantine/notifications`) | Ready-made table, modal, pagination, form inputs and a good date-time picker — UI time goes to the core instead | MUI (heavier), Chakra UI, shadcn/ui, plain CSS |

### Tooling (both)
- **TypeScript** in `strict` mode.
- **ESLint** (flat config) + **typescript-eslint**, **Prettier**.

---

## 2. Repository Structure

```
oncall-roster/
├── client/              React app (Vite)
├── server/              Express API
├── docs/
│   ├── REQUIREMENTS.md
│   └── DESIGN.md
├── .env.example
└── README.md
```

**No shared package for now:** client and server are independent; the few DTO types are duplicated on the client.
A `shared/` package (npm workspaces) may be revisited if duplication grows.

---

## 3. Authentication

### 3.1 Approach
- **Stateless JWT**, signed with HS256 using `JWT_SECRET`.
- Token payload: `{ sub: userId, role }`, expiry `JWT_EXPIRES_IN_HOURS` (default `8`).
- The algorithm is pinned to HS256 on both sign and verify; the payload is validated with zod after verification.
- Cookie name: `access_token`.
- Token is stored in an **httpOnly cookie** — never in `localStorage` — so page JavaScript (and any XSS) cannot read it.
- No refresh tokens (out of scope). When the token expires, the user logs in again.

### 3.2 Cookie settings
| Attribute | Value | Reason |
|---|---|---|
| `HttpOnly` | true | Not readable by JS |
| `Secure` | true in production | Sent only over HTTPS |
| `SameSite` | `Lax` | Not sent on cross-site POSTs → CSRF protection |
| `Path` | `/` | |
| `Max-Age` | same as JWT expiry | |

### 3.3 Same-origin setup
The browser always talks to **one origin**; `/api/*` is proxied to the server:
- **Development:** Vite dev-server proxy (`/api` → `http://localhost:4000`).
- **Docker/production:** nginx serves the built client and proxies `/api` to the server.

This keeps cookies simple (first-party) and makes CORS a second line of defence rather than a requirement.

### 3.4 Login flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server
    participant DB as MongoDB
    B->>S: POST /api/auth/login {email, password}
    S->>S: rate limit + zod validation
    S->>DB: find user by email
    DB-->>S: user | null
    S->>S: bcrypt.compare (against a dummy hash if user not found)
    alt invalid
        S-->>B: 401 "Invalid email or password"
    else valid
        S->>S: sign JWT {sub, role}
        S-->>B: 200 {user} + Set-Cookie: token=...; HttpOnly
    end
```

Notes:
- Same error message for "unknown email" and "wrong password", and a dummy bcrypt comparison when the user doesn't exist, so response content and timing don't reveal which emails exist.
- The response body returns the user (`id`, `email`, `role`) — never the token or hash.

### 3.5 Authenticated requests

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server
    B->>S: PATCH /api/shifts/:id (cookie sent automatically)
    S->>S: requireAuth: verify JWT → req.user = {id, role}
    S->>S: requireRole('admin')
    S->>S: controller (zod parse) → service
    S-->>B: 200 / 4xx
```

| Middleware | Responsibility | Failure |
|---|---|---|
| `requireAuth` | Read cookie, verify signature + expiry, set `req.user` | 401 |
| `requireRole(...roles)` | Check `req.user.role` | 403 |

**Trade-off:** the role is read from the token, not from the DB on every request. A role change takes effect at the next login. This is acceptable here and keeps requests DB-free for auth.

### 3.6 Client side
- On app start: `GET /api/auth/me` → fills an `AuthContext` (`user | null`).
- `<ProtectedRoute>` redirects to `/login` if there is no user.
- Any `401` from the API clears the user and redirects to `/login`.
- UI hides admin actions for `viewer` — **as convenience only**; the server enforces permissions.
- Logout: `POST /api/auth/logout` → server clears the cookie → client clears state.

---

## 4. Database

### 4.1 Collections

```mermaid
erDiagram
    USERS ||--o{ SHIFTS : "createdBy"
    TEAM_MEMBERS ||--o{ SHIFTS : "memberId"
    USERS {
        ObjectId _id
        string email "unique"
        string passwordHash
        string role "admin | viewer"
    }
    TEAM_MEMBERS {
        ObjectId _id
        string name
        string jobTitle
        string email
        string phone
        boolean isActive
        number shiftLock
    }
    SHIFTS {
        ObjectId _id
        ObjectId memberId
        Date start "UTC"
        Date end "UTC"
        ObjectId createdBy
    }
```

All collections have `createdAt` / `updatedAt` (Mongoose `timestamps`).

**Why shifts are a separate collection (not embedded in team members):** shifts grow without limit over time,
are paginated and sorted across all members, and are queried by time range. Embedding would hit document-size
limits and make cross-member queries awkward.

### 4.2 Indexes
| Collection | Index | Used by |
|---|---|---|
| `users` | `{ email: 1 }` unique | login |
| `teamMembers` | `{ name: 1 }` | team members list (sorted by name) |
| `shifts` | `{ memberId: 1, start: 1 }` | overlap check, member's shifts |
| `shifts` | `{ start: 1, end: 1 }` | paginated list, "on-call now", range queries |

**Bounded scans using the maximum shift length (`MAX` = 7 days).** Every time-range query (`start < X && end > Y`)
would otherwise scan *all* past shifts, because every past shift satisfies `start < X`. Since a shift is at most `MAX`
long, any shift that started more than `MAX` before `Y` must have ended before `Y`. So every such query also adds
`start > Y - MAX`, which keeps the index scan bounded no matter how much history accumulates:

| Query | Filter |
|---|---|
| Overlap check | `memberId = M`, `start ∈ (newStart − MAX, newEnd)`, `end > newStart` |
| On-call now | `start ∈ (now − MAX, now]`, `end > now` |
| Range ("today") | `start ∈ (from − MAX, to)`, `end > from` |
| Upcoming | `end > now` → `start > now − MAX` |

Index usage can be verified with `.explain('executionStats')` (expect `IXSCAN`, not `COLLSCAN`).

### 4.3 Preventing overlaps under concurrency

Problem: two requests for the same member check "is there an overlap?" at the same time, both see "no", both insert.

Why reading alone is not enough: each transaction reads from its own **snapshot**, and the two transactions insert
two *different* new documents. With no document written by both, MongoDB sees no conflict and both commit
(a *write skew*).

Solution: a transaction that **first writes to the member document** (`shiftLock += 1`), creating a document both
transactions must modify:

- If a transaction tries to write a document that another transaction has modified (uncommitted, or committed after
  this transaction's snapshot), MongoDB **does not wait** — it aborts immediately with a `WriteConflict`
  labelled `TransientTransactionError`.
- `session.withTransaction()` **automatically retries** the whole callback on transient errors, with a fresh snapshot.
- On retry the first transaction's shift is visible, the overlap check finds it, and our `ConflictError` is thrown.
  Application errors are not transient, so `withTransaction` aborts and rethrows → `errorHandler` → `409`.

The lock is **per member**: requests for different members never conflict and run in parallel.

```
time  Transaction A (Dana, 10–17)          Transaction B (Roni, 12–20)
 t1   start (snapshot)
 t2   write member: shiftLock 7→8 ✓
 t3                                        start (snapshot)
 t4                                        write member → WriteConflict → abort, retry
 t5   overlap check: none
 t6   insert shift, commit ✓
 t7                                        retry: new snapshot, write member 8→9 ✓
 t8                                        overlap check: found → ConflictError → 409
```

```ts
await session.withTransaction(async () => {
  // 1. "Lock" the member — concurrent transactions on the same member conflict here
  const member = await TeamMember.findOneAndUpdate(
    { _id: memberId, isActive: true },
    { $inc: { shiftLock: 1 } },
    { session, new: true },
  );
  if (!member) throw new NotFoundError('Team member not found');

  // 2. Check overlap
  const overlap = await Shift.exists({
    memberId,
    _id: { $ne: excludeShiftId },   // when editing
    start: { $gt: subHours(start, MAX_SHIFT_DURATION_HOURS), $lt: end },   // bounded by the max length
    end: { $gt: start },
  }).session(session);
  if (overlap) throw new ConflictError('SHIFT_OVERLAP');

  // 3. Write
  await Shift.create([{ memberId, start, end, createdBy }], { session });
});
```

Requirement: MongoDB runs as a **replica set** (a single node is enough) — transactions are not available on a standalone server.

---

## 5. Backend Architecture

### 5.1 Layers

```
HTTP request
   │
   ▼
routes        – URL + method → middleware chain + controller
   │
middleware    – auth, role check, rate limiting
   │
controllers   – parse input with zod (typed), call the service, send the response; no business logic
   │
services      – business rules, transactions; no knowledge of req/res or Mongoose queries
   │
repositories  – data access: named queries, return plain objects (DTOs), accept a session
   │
models        – Mongoose schemas & indexes
   │
MongoDB
```

**Rules**
- Controllers never touch Mongoose directly.
- Services never touch `req` / `res` — they receive plain typed input and throw typed errors.
- Services access data only through repositories; repositories contain no business rules.
- Repositories return plain objects (via `.lean()`), so services do not depend on Mongoose documents.
- Transactions are started in services (they decide what is atomic); repositories receive the `session`.
- This makes services unit-testable with mocked repositories, without a database.

### 5.2 Folder structure

```
server/src/
├── config/
│   ├── env.ts                    zod-validated environment (fails fast at startup)
│   └── auth.ts                   cookie name, token TTL, login rate limit
├── constants/
│   ├── roles.ts                  UserRole, USER_ROLES
│   ├── modelNames.ts             Mongoose model names
│   └── shift.ts                  granularity, max duration, max range, ShiftScope
├── db/
│   ├── connect.ts                Mongoose connection + disconnect
│   └── transaction.ts            runInTransaction(work)
├── routes/
│   ├── index.ts                  mounts all routers
│   ├── auth.routes.ts
│   ├── shift.routes.ts
│   ├── teamMember.routes.ts
│   └── health.routes.ts
├── controllers/
│   ├── auth.controller.ts
│   ├── shift.controller.ts
│   ├── teamMember.controller.ts
│   └── health.controller.ts
├── services/
│   ├── auth.service.ts
│   ├── shift.service.ts
│   ├── shiftRules.ts             pure business rules (status, create/update/delete checks)
│   └── teamMember.service.ts
├── repositories/
│   ├── user.repository.ts
│   ├── teamMember.repository.ts
│   └── shift.repository.ts
├── models/
│   ├── user.model.ts
│   ├── teamMember.model.ts
│   └── shift.model.ts
├── schemas/                      zod request schemas
│   ├── auth.schemas.ts
│   ├── shift.schemas.ts
│   └── common.schemas.ts         pagination, ObjectId param
├── middleware/
│   ├── requireAuth.ts
│   ├── requireRole.ts
│   ├── rateLimiters.ts           login rate limiter
│   ├── errorHandler.ts           maps errors → uniform JSON + status
│   └── notFound.ts
├── errors/
│   └── AppError.ts               AppError + ValidationError, NotFoundError, ConflictError, ...
├── types/
│   ├── auth.ts                   AuthenticatedUser, UserDto
│   ├── shift.ts                  ShiftDto, ShiftRecord, ShiftTimes
│   ├── teamMember.ts             TeamMemberSummary, TeamMemberDto, NextShift
│   └── express.d.ts              adds req.user
├── utils/
│   ├── logger.ts
│   ├── password.ts               hash / verify (bcryptjs)
│   ├── accessToken.ts            sign / verify JWT
│   ├── authCookie.ts             set / clear / read the auth cookie
│   └── pagination.ts
├── app.ts                        builds the Express app (no listen) — used by tests
├── server.ts                     connects DB, listens, graceful shutdown
└── seed/
    ├── index.ts                  seed runner (npm run seed)
    └── seedData.ts               users, team members and the shift plan
```

**Business rules** for shifts live in `services/shiftRules.ts` as pure functions that receive `now`.
They have no I/O, so every rule is unit-tested directly; the service only orchestrates
(rules → transaction → repositories).

**Composing data from two collections:** the team members list is built in the service from two bounded,
indexed queries — one page of members, then the next shift for exactly those members (one aggregation,
`$group` by member). Each repository queries only its own collection.

**Validation:** controllers call `schema.parse(req.body | req.query | req.params)`. The parsed value is fully
typed, and a `ZodError` is mapped to `400` by the error handler. This avoids a generic `validate()` middleware,
which cannot type `req` and cannot reassign `req.query` in Express 5.

Code is grouped **by layer** (routes / controllers / services / models), which makes the architecture visible at a
glance and fits a project of this size. For a much larger codebase, grouping by feature (`modules/shifts/...`) would
be worth considering.

### 5.3 Request pipeline (`app.ts`)
1. `helmet()`
2. `cors({ origin: CLIENT_ORIGIN, credentials: true })`
3. `express.json({ limit: '100kb' })`
4. `cookieParser()`
5. `pino-http` request logging
6. Routes: `/health`, `/api/auth`, `/api/shifts`, `/api/team-members`
7. `notFound` → 404
8. `errorHandler` (last)

### 5.4 Error handling
- `AppError(status, code, message, details?)` base class; subclasses per case.
- `errorHandler` converts: `AppError` → its status; `ZodError` → 400 with field details;
  Mongoose `CastError` (bad ObjectId) → 400; anything else → 500 with a generic message, full error logged.
- Response shape: `{ "error": { "code", "message", "details" } }`.

### 5.5 Startup & shutdown
- `server.ts`: validate env → connect to MongoDB → `listen`.
- On `SIGTERM` / `SIGINT`: stop accepting requests, close the DB connection, exit (clean container stops).

---

## 6. Client ↔ Server Communication

- **REST + JSON**, all endpoints under `/api` (except `/health`).
- **Dates** travel as ISO-8601 UTC strings (`2026-12-06T08:00:00.000Z`); the client converts to/from local time for display and input.
- **Cookies:** every request uses `credentials: 'include'`.
- **One API client module** (`client/src/api/http.ts`):
  - builds the URL, sets JSON headers, sends cookies;
  - parses the uniform error shape into an `ApiError` (`status`, `code`, `message`, `details`);
  - on `401` notifies the auth layer.
- **TanStack Query** manages server data:

| Query key | Endpoint |
|---|---|
| `['me']` | `GET /api/auth/me` |
| `['shifts', 'current']` | `GET /api/shifts/current` |
| `['shifts', 'range', from, to]` | `GET /api/shifts/range` |
| `['shifts', 'list', { page, scope, memberId }]` | `GET /api/shifts` |
| `['teamMembers', { page }]` | `GET /api/team-members` |

- After create / update / delete a shift → invalidate `['shifts']`, so every shift view refreshes.
- Errors such as `409 SHIFT_OVERLAP` are shown inside the shift form; validation `details` are mapped to form fields.

---

## 7. Client Architecture

### 7.1 Pages & routes
| Route | Page | Access |
|---|---|---|
| `/login` | `LoginPage` | public (redirects to `/` if already logged in) |
| `/` | `BoardPage` | authenticated |

### 7.2 Board layout (wireframe)

```
┌──────────────────────────────────────────────────────────────┐
│ On-Call Roster                         admin@example.com  ⎋  │
├──────────────────────────────────────────────────────────────┤
│ ★ ON-CALL NOW                                                 │
│ ┌────────────────────────┐ ┌────────────────────────┐         │
│ │ Dana Levi              │ │ Yossi Cohen            │         │
│ │ Backend · 050-1234567  │ │ DevOps · 052-7654321   │         │
│ │ 10:00 – 17:00          │ │ 08:00 – 20:00          │         │
│ └────────────────────────┘ └────────────────────────┘         │
│ Later today: Noa (17:00–23:00)                                 │
├──────────────────────────────────────────────────────────────┤
│ [ Shifts ] [ Team members ]                                    │
│ Filter: (•) Upcoming ( ) All   Member: [ All ▾ ]  [+ Add shift]│
│ ┌─────────┬─────────┬──────────────┬──────────────┬─────────┐ │
│ │ Member  │ Role    │ Contact      │ When         │         │ │
│ ├─────────┼─────────┼──────────────┼──────────────┼─────────┤ │
│ │ Dana    │ Backend │ 050-…        │ 06/12 10–17  │ ✎  🗑   │ │
│ │ …       │         │              │              │         │ │
│ └─────────┴─────────┴──────────────┴──────────────┴─────────┘ │
│                    ‹ Prev   Page 1 of 5   Next ›               │
└──────────────────────────────────────────────────────────────┘
```

Add / Edit open a modal with: member select, start (date + time), end (date + time), whole minutes.

### 7.3 Folder structure

```
client/src/
├── api/
│   └── http.ts               fetch wrapper + ApiError
├── features/
│   ├── auth/                 AuthContext, useAuth, LoginPage, ProtectedRoute, auth.api.ts
│   ├── shifts/               OnCallNow, LaterToday, ShiftsTable, ShiftFormModal, shifts.api.ts, hooks
│   └── teamMembers/          TeamMembersTable, teamMembers.api.ts, hooks
├── components/               generic UI: Pagination, Modal, ConfirmDialog, ErrorMessage, Spinner
├── pages/
│   └── BoardPage.tsx
├── utils/
│   └── dates.ts              local ↔ UTC helpers, formatting
├── App.tsx                   routes + providers (QueryClient, Auth)
└── main.tsx
```

### 7.4 State
- **Server state** (shifts, members, current user) → TanStack Query only.
- **Page & filters** → URL query string (`useSearchParams`), so refresh, back button and shared links keep the view.
- **Other UI state** (open modal, form drafts) → local component state.
- No global store (Redux etc.) — not needed at this size.

---

## 8. Decisions Log

| # | Decision | Outcome |
|---|---|---|
| 1 | UI library | ✅ **Mantine** |
| 2 | Shared `shared/` package | ✅ **No** — client and server stay independent for now |
| 3 | Tests | ✅ **Unit tests** for the core rules (see §9) |
| 4 | Page/filters in URL | ✅ **URL query string** (`?page=3&member=<id>&scope=all`) via `useSearchParams` — refresh, back button and shared links keep the view |

---

## 9. Testing

Tooling: **vitest** (server and client), **mongodb-memory-server** (in-memory replica set) for service tests.

| Level | What | Examples |
|---|---|---|
| Pure unit tests | Functions with no I/O | time rules (whole minutes, max 7 days, end > start), pagination math, zod schemas, overlap predicate |
| Service tests | Services with mocked repositories (no database) | login: valid / wrong password / unknown email; create shift → overlap rejected; past start rejected; ended shift locked; active shift: only end may be shortened |
| Integration tests | Shift repository + transaction against an in-memory MongoDB replica set | concurrent creates for the same member → exactly one succeeds |
| Auth unit tests | Middleware with mocked `req`/`res` | missing/invalid/expired token → 401; wrong role → 403 |

Tests live in `server/tests/`, mirroring the structure of `src/` (e.g. `tests/utils/accessToken.test.ts`).
The build (`tsconfig.build.json`) compiles `src/` only.

Run with `npm test` in `server/`.
