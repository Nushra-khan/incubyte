# Phase 2 — Project Plan

**Status:** Updated after the build (11 Dec 2026) to describe the system as it exists. Where the build departed from the first draft of this plan, §14 says what changed and why.

Tags: **[REQ]** explicit requirement · **[REC]** recommendation · **[OPEN]** decided in `01-document-analysis.md §12`.

## 1. Project overview

A full-stack single-page app where logged-in users browse, search and book tickets for upcoming events and manage their bookings, while admins maintain the events and their seats. It was built test-first, and the git history shows Red → Green → Refactor for every backend rule.

## 2. Solution summary

- **Monorepo** with `backend/` (REST API), `frontend/` (React SPA), `docs/`, `prompts/` and the root `README.md`. [REC]
- **Backend:** Node.js 22, TypeScript, Express 5, PostgreSQL 16 through `pg` with plain SQL migrations. [REQ: allowed stack; REC: exact choices]
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router. [REQ: React, Tailwind; REC: the rest]
- **Business rules** are pure functions in `backend/src/domain`, called from services. Every seat change happens inside a transaction that locks the row it changes.
- **Local setup:** `docker compose up -d` for PostgreSQL (or a local install), then `npm install`, `migrate`, `seed`, `dev` in each app.

## 3. Feature breakdown

| Module | Features | Source |
|---|---|---|
| Auth | Register, login, JWT issue and verify, `authenticate` and `requireRole` middleware, admin seed | [REQ] + seed [OPEN A2] |
| Events | Create, list upcoming, search and filter, update, delete | [REQ] |
| Seats | Add seats (admin), decrease on booking, increase on cancel | [REQ] |
| Bookings | Book, list mine, cancel | [REQ] |
| Frontend: public | Login and register pages | [REQ] |
| Frontend: user | Events board, filter bar, Book with ticket count and disabled states, My Bookings with Cancel | [REQ] |
| Frontend: admin | Manage events page: add, edit, delete, add seats | [REQ] |
| Cross-cutting | Validation with field errors, one error format, security headers, CORS, health check | [REC] |
| Deliverables | README (setup, screenshots, My AI Usage), test report, `prompts/` | [REQ] |
| Optional | Live deployment | [REQ, optional] — config ready (`render.yaml`, `frontend/vercel.json`); needs the developer's accounts |

## 4. User stories

**User**
- US-1 As a visitor, I can register with my name, email and password so that I can use the app.
- US-2 As a registered user, I can log in and stay logged in until my token expires.
- US-3 As a user, I can see every upcoming event with its date, venue, category, price and seats left.
- US-4 As a user, I can search by name, venue, category, date range and price range.
- US-5 As a user, I can book a number of tickets for an event that hasn't started and has enough seats.
- US-6 As a user, I see the Book button disabled, with the reason, for sold-out or started events.
- US-7 As a user, I can see all my bookings with their status and total price.
- US-8 As a user, I can cancel my confirmed booking before the event starts, and its seats go back on sale.

**Admin**
- US-9 As an admin, I can create an event with a unique code.
- US-10 As an admin, I can edit an event's details.
- US-11 As an admin, I can delete an event that has no bookings.
- US-12 As an admin, I can add seats to an event.

Acceptance criteria, and the tests that prove each one, are in `03-PRD.md §7`.

## 5. Priorities and status

**P0 — required by the assignment.** Status: ✅ all done, except exporting the AI chats into `prompts/`, which only the developer can do.
- All 11 endpoints with the exact paths and methods, JWT auth, admin and owner checks.
- All 5 business rules, a persistent database and the full event model.
- Frontend: register and login, events board, search and filters, Book with ticket count and disabled states, My Bookings with Cancel, admin forms, responsive design.
- TDD history, meaningful tests with high coverage, README with setup, screenshots and My AI Usage, test report, AI co-author trailers.
- `prompts/` with every chat exported as-is. ⏳ The developer exports these.

**P1 — quality signals.** Status: ✅ done.
- Concurrency-safe seat updates, proven by tests.
- One error format and correct status codes.
- Admin seed and sample events, Docker Compose, `.env.example` files.
- Frontend component and page tests. GitHub Actions CI.
- Loading, empty and error states, toasts, confirmation dialogs, light and dark themes.

**P2 — nice to have.** Status: not done, by choice.
- Live deployment (the only optional item the assignment names).
- OpenAPI docs, rate limiting on auth, pagination, browser end-to-end tests.

## 6. Technology stack

| Choice | Why | Trade-off considered |
|---|---|---|
| **Node.js + TypeScript** | One language across the stack; types catch mistakes early; large testing ecosystem. | Python/FastAPI was equally allowed. |
| **Express 5** | Small and explicit, so the layers are visible code rather than framework conventions. Express 5 passes errors from async handlers to the error middleware without wrappers. | NestJS gives structure and DI, but adds decorators and boilerplate for a project this size. |
| **PostgreSQL 16** | Transactions, row locks, `UNIQUE`, `CHECK` and foreign keys enforce the business rules in the data itself. | SQLite is simpler to set up; MongoDB fits relational data poorly. |
| **`pg` + plain SQL migrations** | The seat-locking queries (`SELECT … FOR UPDATE`) are visible and easy to explain. A 30-line migration runner applies `.sql` files once each. | An ORM (Prisma) gives generated types, but its current major version needs extra generated-client and config setup and hides the locking SQL. |
| **Zod 4** | One schema gives runtime validation, field-level messages and TypeScript types. | Joi or express-validator. |
| **bcryptjs** | Standard salted hashing, pure JavaScript, so it installs without native build tools on Windows. | `bcrypt` (native) is slightly faster; argon2 is stronger but has the same native-build friction. |
| **jsonwebtoken** (HS256) | Standard signing and verification with expiry. | — |
| **Vitest + Supertest** | One test runner for both apps, TypeScript with no transform config. Supertest drives the real Express app against a real test database. | Jest needs extra TypeScript/ESM setup. |
| **Vite + React 19** | Fast dev server; React is required. | Next.js is unnecessary for an SPA. |
| **Tailwind CSS 4** | Required. Design tokens live as CSS variables mapped to Tailwind colours, so both themes share one set of classes. | — |
| **React Router** | Client-side routes plus route guards for logged-in and admin pages. | — |
| **Testing Library** | Tests the UI the way a user sees it (roles, labels, disabled states). | — |

Deliberately left out: Redis, queues, microservices, GraphQL, refresh tokens, payments, emails. None are required, and each adds risk without serving a requirement.

## 7. System architecture

```
┌────────────────────────────┐   JSON over HTTP, Bearer JWT   ┌──────────────────────────────────────┐
│ React SPA (Vite)           │ ─────────────────────────────► │ Express API                          │
│ pages → components         │                                │ routes → middleware → services       │
│ api/client.ts (fetch)      │ ◄───────────────────────────── │        → domain rules + repositories │
│ AuthContext, ToastContext  │   { error: { code, message } } │                                      │
└────────────────────────────┘                                └──────────────────┬───────────────────┘
                                                                                 │ pg (pool + transactions)
                                                                         ┌───────▼────────┐
                                                                         │ PostgreSQL 16  │
                                                                         └────────────────┘
```

**Backend layers**

| Layer | Responsibility | Principle |
|---|---|---|
| `routes/` | Map method and path to middleware, parse input with Zod, call one service method, send the response. No business logic. | Single responsibility |
| `middleware/` | `authenticate`, `requireRole`, `parse` (validation), `errorHandler`, `notFoundHandler` | Single responsibility; composed per route (open/closed) |
| `services/` | Use cases: register, book, cancel, etc. Coordinate rules, repositories and transactions. | Depend on injected repositories, `Clock` and transaction runner (dependency inversion) |
| `domain/` | Pure rules: `assertValidTicketCount`, `assertCanBook`, `assertCanCancel`, `calculateTotalPrice`, `hasStarted`; `AppError` and the error catalogue | Easy to unit-test |
| `repositories/` | Parameterised SQL and row-to-object mapping | Data access in one place |
| `db/` | Pool, `withTransaction`, migration runner, Postgres error codes | — |
| `lib/` | `clock`, `jwt`, `password` | Wrappers that make tests simple |

`createApp({ clock })` wires repositories → services → routes, so tests build the real app with a controllable clock.

**Repository layout**

```
backend/   src/{routes,middleware,services,domain,repositories,db,lib,schemas,config,scripts}  tests/{unit,integration}
frontend/  src/{api,components,pages,context,hooks,utils,styles,test}
docs/      planning docs, design system, screenshots, test report
prompts/   AI chat exports
.github/workflows/ci.yml   docker-compose.yml   README.md
```

## 8. Database schema (`backend/src/db/migrations/001_initial_schema.sql`)

```sql
CREATE TYPE user_role      AS ENUM ('USER', 'ADMIN');
CREATE TYPE event_category AS ENUM ('CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE');
CREATE TYPE booking_status AS ENUM ('CONFIRMED', 'CANCELLED');

users    (id UUID PK, name, email UNIQUE, password_hash, role DEFAULT 'USER', created_at)
events   (id UUID PK, code UNIQUE, name, venue, category, starts_at TIMESTAMPTZ,
          ticket_price INT CHECK >= 0, seats_available INT CHECK >= 0, created_at, updated_at)
          INDEX (starts_at)
bookings (id UUID PK, user_id FK → users, event_id FK → events ON DELETE RESTRICT,
          tickets INT CHECK >= 1, total_price INT CHECK >= 0,
          status DEFAULT 'CONFIRMED', booked_at, cancelled_at NULL)
          INDEX (user_id)
```

Mapping to the assignment: events have every required field (unique ID, event code, name, venue, category, date and time, ticket price, seats available) [REQ]. Bookings store user, event, tickets, total price, booking time and status [REQ]; `cancelled_at` is an extra audit field [REC]. The `CHECK` constraints are a last line of defence if application code ever had a bug [REC].

Not added on purpose: total capacity, descriptions, images. The assignment lists the event fields exactly.

## 9. API

- Base path `/api`, JSON only, `Authorization: Bearer <jwt>` on every endpoint except register and login.
- Prices in paise; dates ISO 8601 (input needs an explicit offset; output is UTC).
- **Error body:** `{ "error": { "code": "INSUFFICIENT_SEATS", "message": "Only 3 seats are left. Choose 3 or fewer.", "details": [ { "field", "message" } ] } }` (`details` only for validation errors).

| Method and path | Access | Request | Success | Errors |
|---|---|---|---|---|
| POST `/api/auth/register` | Public | `{ name, email, password }` | 201 `{ user, token }` | 400 `VALIDATION_ERROR`, 409 `EMAIL_TAKEN` |
| POST `/api/auth/login` | Public | `{ email, password }` | 200 `{ user, token }` | 400, 401 `INVALID_CREDENTIALS` |
| GET `/api/events` | User | — | 200 `Event[]` upcoming, soonest first | 401 |
| GET `/api/events/search` | User | `?name&venue&category&dateFrom&dateTo&minPrice&maxPrice` | 200 `Event[]` | 400 (bad value or reversed range), 401 |
| POST `/api/events` | Admin | event fields | 201 `Event` | 400, 401, 403, 409 `EVENT_CODE_TAKEN` |
| PUT `/api/events/:id` | Admin | any event fields except seats | 200 `Event` | 400 (incl. seats or past date), 401, 403, 404, 409 |
| DELETE `/api/events/:id` | Admin | — | 204 | 401, 403, 404, 409 `EVENT_HAS_BOOKINGS` |
| POST `/api/events/:id/book` | User | `{ tickets }` | 201 `Booking` | 400 `INVALID_TICKET_COUNT`, 401, 404, 409 `INSUFFICIENT_SEATS` / `EVENT_ALREADY_STARTED` |
| POST `/api/events/:id/add-seats` | Admin | `{ seats }` | 200 `Event` | 400, 401, 403, 404 |
| GET `/api/bookings/me` | User | — | 200 `BookingWithEvent[]`, newest first | 401 |
| POST `/api/bookings/:id/cancel` | Owner | — | 200 `Booking` | 401, 403 `FORBIDDEN`, 404, 409 `ALREADY_CANCELLED` / `EVENT_ALREADY_STARTED` |
| GET `/api/health` | Public | — | 200 `{ status: "ok" }` | — [REC, for deployment checks] |

Other details: ids that aren't UUIDs return 404 (they can't exist); malformed JSON returns 400 `INVALID_JSON`; unknown paths return 404 `NOT_FOUND`; unexpected errors return 500 `INTERNAL_ERROR` without internals. `/search` is registered before `/:id` routes.

## 10. Security

| Concern | Mitigation (as built) |
|---|---|
| Password storage | bcryptjs, cost 10; the hash is never returned. |
| Privilege escalation | Zod strips `role` from registration; admins exist only through the seed script; `requireRole('ADMIN')` on every admin route. |
| Someone else's data | Cancel checks `booking.userId === token.sub`; `/bookings/me` uses the token's id, never a parameter. |
| Tokens | Secret from the environment (startup fails if missing); HS256 only; 24 h expiry; signature, algorithm, expiry and role checked on every request. |
| Token in the browser | `localStorage` + `Authorization` header. Readable by injected scripts (XSS), mitigated by React escaping and no raw HTML. A 401 on a stored token logs the user out. HttpOnly cookies would be safer but need CSRF protection. |
| Injection | Every query is parameterised; LIKE wildcards in search input are escaped. |
| Mass assignment | Zod schemas allow-list fields; PUT rejects `seatsAvailable`. |
| Overselling, double cancel | Row locks inside transactions, plus `CHECK (seats_available >= 0)`. |
| Account discovery | Identical 401 for unknown email and wrong password. |
| Transport and headers | `helmet`; CORS limited to `CORS_ORIGIN`; JSON body limit 100 kB; HTTPS when deployed. |
| Secrets | `.env` git-ignored; `.env.example` committed; redact secrets in `prompts/`. |
| Error leakage | Unexpected errors are logged server-side and returned as a generic 500. |
| Not done | Rate limiting on login (P2). |

## 11. Testing strategy

**TDD workflow [REQ]:** for each behaviour, commit a failing test (`test:` Red), then the code that passes it (`feat:` Green), then clean-ups (`refactor:` / `fix:`). The history shows this for auth, events and bookings on the backend, and for the helpers and key components on the frontend.

| Level | Tools | What it covers |
|---|---|---|
| Backend unit | Vitest | Domain rules (ticket counts incl. `"2"`, started, totals, cancel rules), auth middleware (missing, tampered, expired tokens; roles), error handler |
| Backend integration | Vitest + Supertest + real PostgreSQL test database | Every endpoint and every acceptance criterion, with a `TestClock` to move time |
| Concurrency | Vitest | 10 parallel bookings for the last 5 seats → exactly 5 succeed and seats end at 0; two parallel cancels → seats returned once |
| Frontend unit and component | Vitest + Testing Library | Helpers; Book button states; booking modal limits and total; Cancel visibility; route guards; filters; flap accessibility |
| Frontend pages | Vitest + Testing Library with a mocked API | Login, register, events board (book, search, retry), My Bookings (cancel), admin (add, edit, add seats, delete) |

Results: backend 96 tests, 96.9% statements; frontend 65 tests, ~86% statements. Full output in `docs/test-report/`. Tests use a separate `tickets_test` database that is truncated before each test, and files run one at a time.

## 12. Deployment

- **Local (documented in the README):** PostgreSQL via Docker Compose or a local install → `backend: npm install, migrate, seed, dev` → `frontend: npm install, dev`.
- **CI:** GitHub Actions runs backend typecheck and tests against a PostgreSQL service container, and frontend tests and a production build, on every push.
- **Live deployment (optional, config ready):** the API and a PostgreSQL 16 database on Render from `render.yaml` (free plans, `JWT_SECRET` generated), the frontend on Vercel from `frontend/vercel.json` with `VITE_API_URL` pointing at the API. `npm run build` copies the SQL migrations into `dist/`, and `npm run start:deploy` runs the compiled seed (migrations, admin, sample events, all idempotent) before starting the server, so no shell access is needed on the free plan. Steps are in the README under "Deploying it".

## 13. Build order that was followed

1. Repo, planning docs, tooling, schema and migrations.
2. Domain rules (Red → Green).
3. Auth: register, login, middleware (Red → Green).
4. Events: CRUD, search, add seats (Red → Green).
5. Bookings: book, my bookings, cancel, concurrency (Red → Green → Refactor).
6. Error handling tests, seed script, coverage check.
7. Frontend helpers and components (Red → Green), then pages.
8. Screenshots of the running app → fixed flap visibility in dark mode.
9. Page tests, CI, test report, README.
10. Docs review: aligned the UI with the design system and refreshed these documents.

## 14. Changes from the first draft of this plan

| First draft | As built | Reason |
|---|---|---|
| Prisma ORM | `pg` + SQL migrations | Keeps the locking SQL explicit; avoids generated-client setup. |
| Jest | Vitest | Same runner for both apps; no TypeScript transform setup. |
| Separate `controllers/` folder | Thin handlers inside `routes/` | Each handler is 2–3 lines (parse, call service, respond); a separate layer added files without adding clarity. |
| Conditional `UPDATE … WHERE seats >= n` | `SELECT … FOR UPDATE` then update | The lock lets the domain functions decide (so the rule lives in one tested place) and gives exact error reasons. |
| TanStack Query (optional) | Plain `fetch` client + `useState` | Fewer dependencies, simpler to explain. |
| Seat count edits through PUT | Refused (use add-seats) | Decided as A10. |
