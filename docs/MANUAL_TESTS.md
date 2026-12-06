# Manual Test Scenarios

API scenarios checked manually (Postman) against a running server with seed data.

**Setup**
1. `docker compose up -d` (MongoDB)
2. In `server/`: `npm run seed`, then `npm run dev`
3. Base URL: `http://localhost:4000`

Postman keeps cookies per domain, so the `access_token` cookie from login is sent automatically on later requests.

---

## Authentication

Last run: 2026-12-06

| # | Scenario | Request | Expected | Result |
|---|---|---|---|---|
| A1 | Login as admin | `POST /api/auth/login` `{ "email": "admin@example.com", "password": "Admin123!" }` | `200`, body `{ user: { id, email, role: "admin" } }`; `access_token` cookie set with `HttpOnly`; token not in the body | ✅ Pass |
| A2 | Current user | `GET /api/auth/me` (after A1) | `200`, same user | ✅ Pass |
| A3 | Logout | `POST /api/auth/logout` | `204`, no body; cookie cleared | ✅ Pass |
| A4 | Current user after logout | `GET /api/auth/me` (after A3) | `401` `UNAUTHORIZED` | ✅ Pass |
| A5 | Wrong password | `POST /api/auth/login` with `"password": "wrong"` | `401` "Invalid email or password" | ✅ Pass |
| A6 | Unknown email | `POST /api/auth/login` with `nobody@example.com` | `401` with the **same** message as A5 | ✅ Pass |
| A7 | Invalid email format | `POST /api/auth/login` with `"email": "abc"` | `400` `VALIDATION_ERROR`, `details` points to `email` | ✅ Pass |
| A8 | Malformed JSON | `POST /api/auth/login` with body `{ "email": ` | `400` `INVALID_JSON` | ✅ Pass |
| A9 | Rate limit | 11 failed logins in a row from the same IP | 11th returns `429` `TOO_MANY_REQUESTS` (counter is in memory; restarting the server resets it) | ✅ Pass |
| A10 | Login as viewer | `POST /api/auth/login` `{ "email": "viewer@example.com", "password": "Viewer123!" }` | `200`, `role: "viewer"` | ✅ Pass |
