# Phase 3 — Product Requirements Document

**Product:** Event Ticket Booking System · **Status:** Draft for review · **Date:** 2026-12-10
Tags: **[REQ]** assignment requirement · **[REC]** recommendation · **[OPEN]** decision pending (defaults in `01-document-analysis.md §12`).

## 1. Introduction

A full-stack web application for discovering events and booking tickets. Users register, log in,
browse and search upcoming events, book tickets, and cancel bookings. Admins create, update and
delete events and add seats. Built as the Incubyte TDD kata; the development process (TDD, clean
code, commit history, AI transparency) is part of the product being assessed.

## 2. Objectives

| # | Objective | Measure of success |
|---|---|---|
| O1 | Implement every endpoint and business rule in the assignment | All FR items in §5 pass their acceptance criteria |
| O2 | Never corrupt seat counts | No test (incl. concurrent) produces negative seats or overselling |
| O3 | Demonstrate TDD | Red → Green → Refactor commits visible for every backend rule |
| O4 | High-quality, meaningful tests | Coverage target met (§12); every business rule has negative-path tests |
| O5 | Usable, responsive UI | All UI requirements work on mobile and desktop widths |
| O6 | Transparent AI usage | README "My AI Usage", unedited `prompts/`, co-author policy agreed |

## 3. Scope

**In scope [REQ]:** auth (register/login/JWT); event CRUD (admin); upcoming list; search;
booking; add seats; my bookings; cancellation; React + Tailwind SPA with user and admin UI;
README, screenshots, test report, prompts folder.

**In scope [REC]:** admin seed script, demo data, Docker Compose DB, CI, uniform error format.

**Optional [REQ-optional]:** live deployment.

**Out of scope (exclusions)** — not in the assignment; deliberately not built:
payments, email/SMS notifications, seat maps / assigned seating, refunds, waitlists, event
images/uploads, password reset, social login, refresh tokens, multi-currency, multiple admin
tiers, user profile editing, analytics dashboards.

## 4. User personas

| Persona | Goals | Pain points addressed |
|---|---|---|
| **Riya — attendee (User)** | Find an event quickly, book a few tickets, cancel if plans change | Clear availability, disabled buttons when booking isn't possible, clear errors |
| **Arjun — organiser (Admin)** | Keep the catalogue accurate, release more seats when demand is high | Simple forms, duplicate-code protection, safe deletes |
| **Reviewer (Incubyte evaluator)** *(secondary)* | Run the app locally fast, read the history, check rules | One-page setup, seeded admin + data, test report |

## 5. Functional requirements

### Authentication
- **FR-1** [REQ] Register via `POST /api/auth/register`. Fields [OPEN A1]: name, email (unique, case-insensitive), password (≥ 8 chars). Role always USER.
- **FR-2** [REQ] Log in via `POST /api/auth/login`; returns JWT and user (id, name, email, role).
- **FR-3** [REQ] All event and booking endpoints require a valid JWT (401 otherwise).
- **FR-4** [REQ] Admin-only endpoints return 403 for non-admins.
- **FR-5** [REC/OPEN A2] Admin account created by a seed script from env vars.

### Events
- **FR-6** [REQ] Event has: unique id, event code, name, venue, category, date & time, ticket price, seats available.
- **FR-7** [REQ] Admin creates event (`POST /api/events`); duplicate code → clear error.
- **FR-8** [REQ] `GET /api/events` lists all upcoming events (startsAt > now), soonest first.
- **FR-9** [REQ] `GET /api/events/search` filters by name, venue, category, date range, price range (all optional, ANDed) [OPEN A5, A6].
- **FR-10** [REQ] Admin updates event (`PUT /api/events/:id`); code collision with another event → clear error. `seatsAvailable` not editable here [OPEN A10].
- **FR-11** [REQ] Admin deletes event (`DELETE /api/events/:id`) [OPEN A12: blocked if bookings exist].
- **FR-12** [REQ] Admin adds seats (`POST /api/events/:id/add-seats`, `{seats}`), whole number ≥ 1 [OPEN A9].

### Bookings
- **FR-13** [REQ] `POST /api/events/:id/book` with `{tickets}`; seats decrease by `tickets`.
- **FR-14** [REQ] `tickets` must be integer ≥ 1 and ≤ seats available; otherwise clear error and seats unchanged.
- **FR-15** [REQ] Events that have started cannot be booked.
- **FR-16** [REQ] Booking stores user, event, tickets, total price (price at booking × tickets), booked-at timestamp, status.
- **FR-17** [REQ] `GET /api/bookings/me` returns only the caller's bookings (with event name/venue/date for display [REC]).
- **FR-18** [REQ] `POST /api/bookings/:id/cancel`: owner only; before event start; sets status cancelled; returns tickets to seats; second cancel rejected.

### Frontend
- **FR-19** [REQ] Registration and login forms.
- **FR-20** [REQ] Dashboard/home showing all upcoming events.
- **FR-21** [REQ] Search and filter UI.
- **FR-22** [REQ] "Book" button per event with ticket quantity selection; disabled if sold out or started.
- **FR-23** [REQ] "My Bookings" page; "Cancel" button only on bookings that can still be cancelled.
- **FR-24** [REQ] Admin UI to add, update, delete events and add seats.
- **FR-25** [REQ] Visually appealing, responsive design.

## 6. Non-functional requirements

| ID | Requirement | Tag |
|---|---|---|
| NFR-1 | Persistent DB (PostgreSQL); not in-memory | REQ |
| NFR-2 | Backend in Node.js/TypeScript + Express (one of the allowed stacks) | REQ (choice: REC) |
| NFR-3 | Frontend HTML5, CSS3, Tailwind, React SPA | REQ |
| NFR-4 | Clean code, SOLID, documented, clear naming | REQ |
| NFR-5 | Atomic seat updates; DB constraints prevent negative seats | REC (protects FR-14) |
| NFR-6 | Consistent JSON error format and correct HTTP codes | REC |
| NFR-7 | API p95 < 300 ms locally for list/search with ~1k events | REC (sanity bar, not a load target) |
| NFR-8 | Usable at 360 px width up to desktop; keyboard-accessible forms, labelled inputs, sufficient contrast | REQ (responsive) + REC (a11y) |
| NFR-9 | Fresh repo set up and running locally in ≤ 10 minutes from README | REC |
| NFR-10 | Secrets only via env vars | REC |

## 7. User stories and acceptance criteria

Format: Given / When / Then. "Seats unchanged" means `seatsAvailable` identical before and after.

**US-1 Register (FR-1)**
- Valid name/email/password → 201, user returned without password hash, token returned.
- Email already registered (any case) → 409 `EMAIL_TAKEN`.
- Missing field / invalid email / short password → 400 with field-level messages.
- Body containing `"role":"ADMIN"` → user is still created as USER.

**US-2 Login (FR-2, FR-3)**
- Correct credentials → 200 with JWT containing `sub` and `role`.
- Wrong password or unknown email → 401 with the same message.
- Any protected endpoint without / with expired / with tampered token → 401.

**US-3 View upcoming events (FR-8, FR-20)**
- Only events with `startsAt > now` are returned, sorted ascending.
- Dashboard shows name, code, venue, category, date/time (local), price, seats available.
- Empty state shown when there are no upcoming events.

**US-4 Search (FR-9, FR-21)**
- `name=rock` matches "Rock Night" (case-insensitive, partial). Same for venue.
- `category=SPORTS` returns only sports events; invalid category → 400.
- `dateFrom`/`dateTo` and `minPrice`/`maxPrice` are inclusive; `minPrice > maxPrice` or `dateFrom > dateTo` → 400.
- Multiple filters combine with AND; no filters behaves like the upcoming list.

**US-5 Book (FR-13–16, FR-22)**
- Event with 10 seats, book 2 → 201; seats = 8; booking has tickets 2, total = price × 2, status confirmed, bookedAt ≈ now.
- `tickets` = 0, -1, 2.5, "two", missing → 400; seats unchanged.
- `tickets` > seats available → 409 `INSUFFICIENT_SEATS`; seats unchanged.
- Event already started → 409 `EVENT_ALREADY_STARTED`; seats unchanged.
- Unknown event id → 404.
- Admin changes price after booking → existing booking total unchanged.
- Two concurrent requests for the last seat → exactly one succeeds.

**US-6 Book button state (FR-22)**
- Button disabled with label "Sold out" when seats = 0.
- Button disabled with label "Event started" when startsAt ≤ now.
- Quantity input limited to 1…seatsAvailable; server error message shown if booking fails anyway.

**US-7 My bookings (FR-17, FR-23)**
- Returns only the caller's bookings (another user's never appear), newest first.
- Each shows event name, date, tickets, total price, status.

**US-8 Cancel (FR-18, FR-23)**
- Owner cancels confirmed booking of a future event → 200, status cancelled, seats += tickets.
- Different user → 403; seats and booking unchanged.
- Already cancelled → 409 `ALREADY_CANCELLED`; seats not incremented again.
- Event already started → 409 `EVENT_ALREADY_STARTED`.
- Unknown booking id → 404.
- UI: Cancel button only on confirmed bookings of events not yet started; confirmation dialog before cancelling.

**US-9 Create event (FR-7, FR-24)**
- Admin with valid fields → 201.
- Duplicate code → 409 `EVENT_CODE_TAKEN`, nothing created.
- Missing/invalid field (negative price, negative seats, past date [OPEN A11], unknown category) → 400.
- Non-admin → 403.

**US-10 Update event (FR-10, FR-24)**
- Admin updates name/venue/etc. → 200 with new values.
- Setting code to another event's code → 409; keeping its own code → OK.
- Unknown id → 404; non-admin → 403.

**US-11 Delete event (FR-11, FR-24)**
- Admin deletes event with no bookings → 204; it disappears from lists.
- Event with bookings → 409 `EVENT_HAS_BOOKINGS` [OPEN A12].
- UI asks for confirmation.

**US-12 Add seats (FR-12, FR-24)**
- Admin adds 50 to event with 0 seats → 200, seats = 50; event becomes bookable again.
- `seats` = 0, negative, decimal → 400; unchanged.
- Non-admin → 403; unknown id → 404.

## 8. Technical architecture

See `02-project-plan.md §7`. Summary: React SPA → REST/JSON with Bearer JWT → Express
(routes → middleware → controllers → services → repositories) → Prisma → PostgreSQL.
Business rules isolated in services/domain with an injected clock for deterministic tests.

## 9. Database requirements

- Tables `users`, `events`, `bookings` as in `02-project-plan.md §8`.
- `events.code` UNIQUE; `users.email` UNIQUE.
- `CHECK`: `seats_available >= 0`, `ticket_price >= 0`, `bookings.tickets >= 1`.
- Money as integer minor units; timestamps as `timestamptz` in UTC.
- Booking → Event FK `ON DELETE RESTRICT` (preserves booking records).
- Migrations committed; seed script for admin + sample events.
- Index on `events.starts_at` (list/search ordering) and `bookings.user_id`.

## 10. API requirements

- Exact paths and methods from the assignment (table in `02-project-plan.md §9`).
- JSON request/response; ISO-8601 UTC timestamps; price returned as integer minor units (frontend formats).
- Error body `{ error: { code, message, details? } }`; status codes as listed.
- Validation errors list each offending field.
- No endpoint returns password hashes or other users' bookings.

## 11. UI/UX requirements

| Screen | Content | Notes |
|---|---|---|
| Login / Register | Forms with inline validation | Redirect to dashboard on success |
| Dashboard | Search/filter bar + responsive event card grid | Category badge, date, venue, price, "x seats left" (low-stock emphasis), Book button |
| Book dialog | Quantity stepper (1…seats), live total price, confirm | Disabled states per FR-22; success toast |
| My Bookings | List/table, status badge, Cancel button | Cancelled bookings visually muted |
| Admin › Events | Table of events with Edit, Delete, Add seats | Create/Edit form with validation; confirmation on delete |
| Global | Navbar with role-aware links, logout | Loading skeletons, empty states, error toasts, 404 page |

Design: Tailwind, mobile-first breakpoints, one accent colour, accessible contrast, focus rings,
labels on every input. Protected routes redirect to login; admin routes hidden and guarded for users.

## 12. Security requirements

Hash passwords (bcrypt); JWT with secret from env and expiry; role check on every admin route;
ownership check on cancel; ignore `role` on register; Zod validation and field allow-lists;
helmet + restricted CORS; generic login error; no stack traces in production responses;
`.env` never committed; redact secrets from `prompts/`. (Detail: `02-project-plan.md §10`.)

## 13. Testing requirements

- TDD with Red/Green/Refactor commits [REQ].
- Backend unit + integration tests for every FR and every acceptance criterion above.
- Concurrency test for overselling and double-cancel.
- Frontend component tests for FR-22 and FR-23 disabled/visibility rules, auth forms, admin guard.
- Coverage ≥ 90% backend services/domain, ≥ 70% frontend [REC].
- Test report committed or linked from README [REQ].

## 14. Deployment requirements

- Local: Docker Compose Postgres + npm scripts; README steps verified on a clean clone [REQ: instructions].
- `.env.example` for both apps.
- CI on push [REC].
- Optional live deployment (Vercel + Render + Neon) [REQ-optional].

## 15. Process & submission requirements [REQ]

- New repo; first commit after receiving the assessment; no reuse from earlier katas.
- Frequent, descriptive commits narrating the journey (Conventional Commits style [REC]).
- AI co-author trailer on every AI-assisted commit, in the format the PDF shows. Decided; see `04-validation.md §1`.
- README: explanation, setup (backend + frontend), screenshots, "My AI Usage".
- `prompts/`: every AI session, exported as-is (this planning conversation included).
- Submit public GitHub link or verified git bundle.
