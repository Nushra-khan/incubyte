# Phase 2 — Project Plan

Tags: **[REQ]** explicit requirement · **[REC]** recommendation · **[OPEN]** needs decision (see `01-document-analysis.md §12`).

## 1. Project overview

A full-stack SPA where authenticated users browse, search and book tickets for upcoming events
and manage their bookings, while admins maintain the event catalogue and seat supply. Built
test-first, with the git history showing Red → Green → Refactor.

## 2. Proposed solution (summary)

- **Monorepo** with `backend/` (REST API) and `frontend/` (React SPA), plus `docs/`, `prompts/`, `README.md`. [REC]
- Backend: **Node.js + TypeScript + Express + PostgreSQL (via Prisma)**. [REC — justified in §6]
- Frontend: **React + TypeScript + Vite + Tailwind CSS + React Router**. [REQ: React, Tailwind; REC: the rest]
- Business rules live in a **service layer** that is fully tested; seat changes are **atomic SQL updates inside transactions**.
- Local setup in a few commands using **Docker Compose for PostgreSQL** only. [REC]

## 3. Feature breakdown

| Module | Features | Source |
|---|---|---|
| Auth | Register, login, JWT issue/verify, role middleware, admin seed | [REQ] (+ seed [REC] for A2) |
| Events | Create, list upcoming, search/filter, update, delete | [REQ] |
| Seats | Add seats (admin), decrement on book, increment on cancel | [REQ] |
| Bookings | Book, list mine, cancel | [REQ] |
| Frontend: public | Login, Register pages | [REQ] |
| Frontend: user | Dashboard (upcoming events), search/filter bar, Book dialog with quantity, My Bookings with Cancel | [REQ] |
| Frontend: admin | Event create/edit form, delete with confirmation, add-seats form | [REQ] |
| Cross-cutting | Validation, uniform error format, logging, CORS, security headers | [REC] |
| Deliverables | README (incl. My AI Usage, screenshots), test report, prompts/ folder | [REQ] |
| Optional | Deployment | [REQ-optional] |

## 4. User stories

**User**
- US-1 As a visitor, I can register with name, email and password so that I can use the app.
- US-2 As a registered user, I can log in and stay logged in until my token expires.
- US-3 As a user, I can see all upcoming events with date, venue, category, price and seats left.
- US-4 As a user, I can search by name, venue, category, date range and price range.
- US-5 As a user, I can book N tickets for an event that hasn't started and has enough seats.
- US-6 As a user, I see the Book button disabled for sold-out or started events.
- US-7 As a user, I can view all my bookings with status and total price.
- US-8 As a user, I can cancel my confirmed booking before the event starts and get the seats released.

**Admin**
- US-9 As an admin, I can create an event with a unique code.
- US-10 As an admin, I can edit an event's details.
- US-11 As an admin, I can delete an event.
- US-12 As an admin, I can add seats to an event.

(Acceptance criteria for each are in `03-PRD.md §7`.)

## 5. Development priorities

**P0 — Must have (every explicit requirement; submission fails without these)**
- All 11 endpoints with exact paths/methods; JWT auth; admin/owner authorization.
- All 5 business rules (unique code, ticket count, no past events, booking record, cancellation).
- Persistent DB; event model with all required fields.
- Frontend: register/login, dashboard, search/filter, Book with quantity + disabled states, My Bookings with Cancel, admin forms.
- Responsive Tailwind UI.
- TDD commit history; meaningful tests with high coverage.
- README with explanation, setup (backend + frontend), screenshots, **My AI Usage**.
- Test report; `prompts/` folder with unedited chat exports; AI co-author trailers (pending your decision — see validation doc).

**P1 — Should have (quality signals evaluators notice)**
- Atomic/concurrency-safe seat updates (strictly this protects a P0 rule; I'd treat it as P0-adjacent).
- Consistent error JSON + correct HTTP status codes.
- Admin seed script + demo event seed data.
- Docker Compose for the database; `.env.example`.
- Frontend component tests for the key UI rules (disabled Book, Cancel visibility).
- CI workflow (GitHub Actions) running lint + tests on push — cheap, and proves tests pass.
- Loading, empty and error states; toasts; confirmation dialogs.

**P2 — Nice to have (only after P0/P1 are solid)**
- Deployed live app (brownie points).
- OpenAPI/Swagger docs.
- Rate limiting on auth endpoints.
- Pagination; sorting options.
- E2E test (Playwright) for the core book → cancel flow.

## 6. Technology stack and justification

| Choice | Why | Trade-off / alternative |
|---|---|---|
| **Node.js + TypeScript** [allowed option] | Same language as the React frontend (one mental model, shared types possible); strong typing catches errors early; huge testing ecosystem. | Python/FastAPI is equally valid and has a lovely validation story (Pydantic). Choose whichever you can **explain confidently in the interview** — that matters more than the framework. |
| **Express** (vs NestJS) | Minimal and explicit; you write the layers yourself, which shows SOLID understanding rather than relying on framework magic. Less boilerplate for a project this size. | NestJS gives DI and structure out of the box but adds decorators/modules overhead and learning time. |
| **PostgreSQL** | Real relational DB: transactions, row-level locking, `UNIQUE`/`CHECK` constraints that enforce the business rules at the data level. Free hosted options exist for deployment (Neon, Supabase, Render). | **SQLite** needs zero setup for reviewers, and its writes are serialized so atomic updates still work — a valid simpler option. MongoDB is a weaker fit: data is relational (users ↔ bookings ↔ events) and multi-document transactions need a replica set. |
| **Prisma ORM** | Type-safe queries, schema-as-code, migrations, easy seeding; supports atomic `increment/decrement` and `updateMany` with conditions. | Raw SQL/Knex gives more control but more boilerplate. |
| **Zod** | One schema = runtime validation + TS types; clear error messages for "clear error" requirements. | Joi / express-validator also fine. |
| **bcrypt** | Industry-standard password hashing with salt and cost factor. | argon2 is stronger but has native-build friction on Windows. |
| **jsonwebtoken** | Standard JWT signing/verification. | – |
| **Jest + Supertest** | Unit tests for rules; HTTP-level integration tests against a real test database. Built-in coverage reports for the required test report. | Vitest works too; Jest is the most common with Supertest. |
| **Vite + React + TypeScript** | Fast dev server, simple config; React [REQ]. | Create React App is deprecated; Next.js is unnecessary for an SPA. |
| **Tailwind CSS** [REQ] | Required; enables fast responsive design. | – |
| **React Router** | Client-side routing for SPA pages and protected/admin routes. | – |
| **TanStack Query** (optional) | Caching, loading/error states, refetch after mutations with little code. | Plain `fetch` + `useEffect` is fine and simpler to explain; choose one and be consistent. |
| **Vitest + React Testing Library** | Native to Vite; tests behaviour (button disabled, etc.) the way a user sees it. | – |

> I deliberately did **not** recommend: Redis, message queues, microservices, GraphQL, refresh-token
> rotation, payment integrations. None are required, and all add risk without adding marks.

## 7. System architecture

```
┌──────────────────────────┐        HTTPS / JSON         ┌───────────────────────────────────────┐
│  React SPA (Vite)        │  Authorization: Bearer JWT  │  Express API                          │
│  pages → components      │ ──────────────────────────► │  routes → middleware → controllers    │
│  api client (fetch)      │                             │        → services → repositories      │
│  AuthContext (token,role)│ ◄────────────────────────── │  (business rules in services)         │
└──────────────────────────┘                             └───────────────────┬───────────────────┘
                                                                             │ Prisma
                                                                    ┌────────▼────────┐
                                                                    │   PostgreSQL    │
                                                                    └─────────────────┘
```

**Backend layers (SOLID mapping)**

| Layer | Responsibility | Principle shown |
|---|---|---|
| `routes/` | Map URL + method → middleware chain + controller | SRP |
| `middleware/` | `authenticate` (verify JWT), `requireRole('ADMIN')`, `validate(schema)`, `errorHandler` | SRP, OCP (compose per route) |
| `controllers/` | Translate HTTP ↔ service calls; no business logic | SRP |
| `services/` | Business rules (booking, cancellation, uniqueness) | SRP, DIP (depend on repository + clock interfaces) |
| `repositories/` | Data access via Prisma | DIP, ISP |
| `domain/` | Pure functions: `isBookable`, `isCancellable`, `calculateTotal`, error classes | Easy unit testing |
| `lib/` | `clock`, `jwt`, `password` wrappers | Testability |

**Proposed repository layout**
```
/backend   src/{routes,middleware,controllers,services,repositories,domain,lib,config}  prisma/  tests/{unit,integration}
/frontend  src/{api,components,pages,context,hooks,routes,utils}  tests/
/docs      planning docs, test report, screenshots
/prompts   unedited AI chat exports
README.md
docker-compose.yml   (PostgreSQL for dev + test)
```

## 8. Database schema

```prisma
enum Role          { USER ADMIN }
enum EventCategory { CONCERT CONFERENCE SPORTS THEATRE }      // [OPEN A7]
enum BookingStatus { CONFIRMED CANCELLED }

model User {
  id           String    @id @default(uuid())
  name         String
  email        String    @unique          // stored lower-cased
  passwordHash String
  role         Role      @default(USER)
  createdAt    DateTime  @default(now())
  bookings     Booking[]
}

model Event {
  id             String        @id @default(uuid())   // [REQ] unique ID
  code           String        @unique                 // [REQ] unique event code
  name           String                                // [REQ]
  venue          String                                // [REQ]
  category       EventCategory                         // [REQ]
  startsAt       DateTime      @db.Timestamptz         // [REQ] date and time
  ticketPrice    Int                                   // [REQ] minor units, >= 0
  seatsAvailable Int                                   // [REQ] >= 0
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt
  bookings       Booking[]
  @@index([startsAt])
}

model Booking {
  id          String        @id @default(uuid())
  userId      String                                   // [REQ] user
  eventId     String                                   // [REQ] event
  tickets     Int                                      // [REQ] number of tickets
  totalPrice  Int                                      // [REQ] price-at-booking × tickets
  bookedAt    DateTime      @default(now())            // [REQ] date and time of booking
  status      BookingStatus @default(CONFIRMED)        // [REQ] confirmed | cancelled
  cancelledAt DateTime?                                // [REC] audit trail
  user        User          @relation(fields: [userId], references: [id])
  event       Event         @relation(fields: [eventId], references: [id], onDelete: Restrict) // [OPEN A12]
  @@index([userId])
}
```
Plus raw-SQL `CHECK` constraints in a migration: `seats_available >= 0`, `ticket_price >= 0`,
`tickets >= 1` — a last line of defence if application code ever has a bug. [REC]

**Not added on purpose:** `totalSeats`/capacity, `description`, images — the assignment lists the
event fields exactly; adding more is scope creep. (A description could be a cosmetic P2 if you want.)

## 9. API architecture

- Base path `/api`, JSON only, `Authorization: Bearer <jwt>` on protected routes.
- **Uniform error body** [REC]: `{ "error": { "code": "INSUFFICIENT_SEATS", "message": "Only 3 seats are available.", "details": [...] } }`
- **Status codes:** 200 OK, 201 Created, 400 validation, 401 missing/invalid token, 403 wrong role or not owner, 404 not found, 409 business-state conflict (duplicate code, not enough seats, event started, already cancelled, event has bookings), 500 unexpected.

| Method & path | Auth | Request | Success | Errors |
|---|---|---|---|---|
| POST `/api/auth/register` | – | `{name,email,password}` | 201 `{user, token}` | 400, 409 `EMAIL_TAKEN` |
| POST `/api/auth/login` | – | `{email,password}` | 200 `{user, token}` | 400, 401 `INVALID_CREDENTIALS` |
| GET `/api/events` | user | – | 200 `Event[]` (upcoming, by date) | 401 |
| GET `/api/events/search` | user | `?name&venue&category&dateFrom&dateTo&minPrice&maxPrice` | 200 `Event[]` | 400 (bad range), 401 |
| POST `/api/events` | admin | event fields | 201 `Event` | 400, 401, 403, 409 `EVENT_CODE_TAKEN` |
| PUT `/api/events/:id` | admin | event fields (not seats, A10) | 200 `Event` | 400, 401, 403, 404, 409 |
| DELETE `/api/events/:id` | admin | – | 204 | 401, 403, 404, 409 `EVENT_HAS_BOOKINGS` |
| POST `/api/events/:id/book` | user | `{tickets}` | 201 `Booking` | 400, 401, 404, 409 `INSUFFICIENT_SEATS` / `EVENT_ALREADY_STARTED` |
| POST `/api/events/:id/add-seats` | admin | `{seats}` | 200 `Event` | 400, 401, 403, 404 |
| GET `/api/bookings/me` | user | – | 200 `Booking[]` (with event summary) | 401 |
| POST `/api/bookings/:id/cancel` | owner | – | 200 `Booking` | 401, 403, 404, 409 `ALREADY_CANCELLED` / `EVENT_ALREADY_STARTED` |

Route-order note: register `/api/events/search` **before** `/api/events/:id` patterns so `search` isn't parsed as an id.

## 10. Security considerations

| Concern | Mitigation |
|---|---|
| Password storage | bcrypt (cost ≥ 10); never return `passwordHash`. |
| Privilege escalation | `role` ignored at register; admin only via seed. Role checked server-side on every admin route. |
| Broken object-level auth | Cancel checks `booking.userId === token.sub`; `/bookings/me` uses token id, never a query param. |
| Token handling | Secret from env (fail fast if missing); `HS256`; 24h expiry; verify signature + expiry on every request. |
| Token storage (frontend) | `localStorage` + Bearer header — simple and matches "token-based". Trade-off: readable by XSS; mitigated by React's escaping and no `dangerouslySetInnerHTML`. HttpOnly cookies are safer but need CSRF handling — not worth it here. |
| Input validation / injection | Zod on every body/query; Prisma parameterises queries. |
| Mass assignment | Explicit allow-listed fields per schema (e.g. PUT cannot set `seatsAvailable` or `id`). |
| Overselling / double cancel | Conditional atomic updates in transactions + DB `CHECK` constraints. |
| User enumeration | Same 401 message for unknown email and wrong password. |
| Transport & headers | `helmet`, CORS restricted to the frontend origin, HTTPS in deployment. |
| Secrets in git | `.env` git-ignored, `.env.example` committed; redact secrets in `prompts/` exports. |
| Error leakage | Central error handler hides stack traces in production. |

## 11. Testing strategy

**TDD workflow [REQ]:** for each behaviour → commit a failing test (`test:` Red) → minimal code
to pass (`feat:` Green) → clean up (`refactor:`). Not every refactor needs its own commit, but the
pattern must be visible, especially for backend business rules.

| Level | Tool | What | Examples |
|---|---|---|---|
| Unit (backend) | Jest | Pure domain rules, services with fake repositories + fixed clock | ticket count 0/-1/2.5/"2"/> seats; total price snapshot; past event; cancel after start |
| Integration (backend) | Jest + Supertest + real **test** Postgres | Each endpoint end-to-end through middleware and DB | 401 without token, 403 for user on admin route, duplicate code 409, seats unchanged after rejected booking, cancel twice 409 |
| Concurrency (backend) | Jest | Fire N parallel bookings for the last seats | exactly the right number succeed; seats never < 0 |
| Component (frontend) | Vitest + RTL | UI rules from the doc | Book disabled when sold out / started; Cancel only on cancellable bookings; admin UI hidden for users |
| E2E (P2) | Playwright | register → book → cancel | – |

- **Coverage target [REC]:** ≥ 90% backend statements/branches on services & domain; ≥ 70% frontend.
- **Test report [REQ]:** `jest --coverage` (HTML + summary) and Vitest coverage, saved/linked from README (`docs/test-report/`), plus a screenshot of the terminal summary.
- Test DB isolation: separate `DATABASE_URL` for tests; truncate tables between tests.

## 12. Deployment strategy

- **Local (required instructions):** `docker compose up -d db` → `cd backend && npm i && npx prisma migrate dev && npm run seed && npm run dev` → `cd frontend && npm i && npm run dev`. Documented in README; tested on a clean clone.
- **Optional live deploy [REQ-optional]:** frontend on **Vercel/Netlify**, backend on **Render** (or Railway), DB on **Neon/Render Postgres** free tier. Env vars: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `VITE_API_URL`. Do this last, after P0/P1.
- **CI [REC]:** GitHub Actions: install → lint → backend tests (Postgres service container) → frontend tests.

## 13. Suggested build order (TDD milestones)

1. Repo init, tooling, Docker DB, Prisma schema, CI skeleton.
2. Auth: register → login → `authenticate` & `requireRole` middleware (TDD).
3. Events CRUD + unique code (TDD).
4. List upcoming + search (TDD).
5. Booking: ticket validation → past-event rule → atomic seat decrement → booking record (TDD).
6. Add seats; My Bookings; cancellation rules (TDD).
7. Concurrency tests; error-format refactor.
8. Frontend: auth pages → dashboard + search → Book flow → My Bookings → admin pages (component tests alongside).
9. Responsive polish, empty/error states.
10. README, screenshots, test report, `prompts/` export; optional deploy.
