# API Test Scenarios

Every scenario below is **automated** as an API test: a real HTTP request to the Express app (supertest)
against a temporary in-memory MongoDB replica set. Run them with `npm test` in `server/`.

| File | Covers |
|---|---|
| `server/tests/api/auth.api.test.ts` | A1–A8, A10 |
| `server/tests/api/loginRateLimit.api.test.ts` | A9 (separate file: the limiter counts per process) |
| `server/tests/api/shifts.api.test.ts` | S1–S11 and extra edge cases |
| `server/tests/api/teamMembers.api.test.ts` | T1–T6 |

The same scenarios can be checked manually in Postman against `http://localhost:4000` after
`docker compose up -d`, `npm run seed` and `npm run dev`. Postman keeps the auth cookie per domain.

---

## Authentication

| # | Scenario | Request | Expected |
|---|---|---|---|
| A1 | Login as admin | `POST /api/auth/login` `{ "email": "admin@example.com", "password": "Admin123!" }` | `200`, `{ user }` with role `admin`; `access_token` cookie with `HttpOnly` and `SameSite=Lax`; no token in the body |
| A2 | Current user | `GET /api/auth/me` (after A1) | `200`, same user |
| A3 | Logout | `POST /api/auth/logout` | `204`, cookie cleared |
| A4 | Current user after logout | `GET /api/auth/me` | `401` `UNAUTHORIZED` |
| A5 | Wrong password | login with `"password": "wrong"` | `401` "Invalid email or password" |
| A6 | Unknown email | login with `nobody@example.com` | `401`, same message as A5 |
| A7 | Invalid email format | login with `"email": "abc"` | `400` `VALIDATION_ERROR`, `details` points to `email` |
| A8 | Malformed JSON | body `{ "email": ` | `400` `INVALID_JSON` |
| A9 | Rate limit | 11 failed logins from the same IP | 11th returns `429` `TOO_MANY_REQUESTS` |
| A10 | Login as viewer | `{ "email": "viewer@example.com", "password": "Viewer123!" }` | `200`, role `viewer` |

## Shifts

| # | Scenario | Request | Expected |
|---|---|---|---|
| S1 | Paginated list | `GET /api/shifts?page=2&limit=2` (3 shifts) | `200`, 1 item, `pagination: { page: 2, limit: 2, total: 3, totalPages: 2 }`, member details included |
| S2 | On call now | `GET /api/shifts/current` | `200`, only shifts in progress |
| S3 | Create | `POST /api/shifts` `{ memberId, start, end }` | `201`, the shift with its member |
| S4 | Overlap, same member | same request again | `409` `SHIFT_OVERLAP` |
| S5 | Start in the past | `POST` with a past `start` | `400` |
| S6 | Seconds in a time | `end` like `…T10:07:30Z` | `400` |
| S7 | Longer than 7 days | `end` more than 7 days after `start` | `400` |
| S8 | Shorten an upcoming shift | `PATCH /api/shifts/:id` `{ end }` | `200`, new end |
| S9 | Delete an upcoming shift | `DELETE /api/shifts/:id` | `204`, no longer listed |
| S10 | Delete an ended shift | `DELETE` on a past shift | `409` `SHIFT_ENDED` |
| S11 | Viewer writes | `POST /api/shifts` as viewer | `403` (reads are allowed) |

Additional automated cases: no login → `401`; `scope=all` includes ended shifts; filter by `memberId`;
`limit=500` → `400`; range query; overlapping shifts for different members are allowed; invalid member id → `400`;
unknown member → `404`; invalid shift id → `400`; unknown shift → `404`.

Concurrency (`server/tests/integration/shiftConcurrency.test.ts`): 5 simultaneous overlapping requests for the
same member → exactly one succeeds.

## Team members

| # | Scenario | Request | Expected |
|---|---|---|---|
| T1 | List | `GET /api/team-members?limit=2` (3 active, 1 inactive) | `200`, active only, sorted by name, `pagination.total = 3` |
| T2 | Next shift = in progress | member on call now + 1 future shift | `nextShift` is the current shift, `upcomingShiftCount = 2` |
| T3 | Next shift = earliest upcoming | 1 past + 2 future shifts | `nextShift` is the earliest future shift, `upcomingShiftCount = 2` |
| T4 | No next shift | member with only past shifts | `nextShift: null`, `upcomingShiftCount = 0` |
| T5 | Viewer | `GET /api/team-members` as viewer | `200` |
| T6 | No login | `GET /api/team-members` | `401` |
