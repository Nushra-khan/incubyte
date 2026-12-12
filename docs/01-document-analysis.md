# Phase 1 — Document Analysis

**Source of truth:** *TDD Kata: Event Ticket Booking System* (Incubyte assessment PDF).
**Status:** Reviewed after the build (11 Dec 2026). Every open question below now has a recorded decision, and the "Implementation" notes describe what was actually built.
**Convention used in every doc in this folder:**

| Tag | Meaning |
|---|---|
| **[REQ]** | Explicitly stated in the assignment. Quoted or closely paraphrased. |
| **[REC]** | My recommendation. Not required; justified where it appears. |
| **[OPEN]** | Not specified by the assignment. Each one now has a decision, listed in §12. |

---

## 1. Objective and problem statement

**[REQ]** "Design, build, and test a full-stack Event Ticket Booking System." The kata tests:
API development, database management, frontend implementation, testing, and modern
development workflows *including the use of AI tools*.

**Problem in plain terms:** users browse upcoming events, search/filter them, book a number of
tickets, see their bookings and cancel them. Admins manage the event catalogue and seat supply.
The system must keep seat counts correct under all business rules.

**What is really being evaluated (reading between the lines of the "Process" section):**
TDD discipline visible in git history, clean code / SOLID, commit hygiene, and honest,
transparent AI usage. The app itself is necessary but not sufficient.

---

## 2. Business requirements

| # | Requirement [REQ] | Technical meaning | Implementation (as built) |
|---|---|---|---|
| B1 | **Unique event code.** Adding or updating an event with an existing code is rejected with a clear error. | Uniqueness must hold at the DB level, not just in app code (two concurrent creates could both pass an app-level check). | `UNIQUE` constraint on `events.code`. The service lets the database decide and translates the unique-violation (`23505`) into **409** `EVENT_CODE_TAKEN`, which also covers two admins saving at the same moment. An event keeping its own code on update is not a clash. Codes are stored upper-case, so `cnc-001` and `CNC-001` count as the same code. |
| B2 | **Ticket count** must be a whole number ≥ 1 and ≤ seats available. Invalid requests rejected with a clear error **and seats available must not change.** | Validate type (integer, not `2.5`, not `"2"` if strict, not `0`/negative). The "must not change" clause means the check and the decrement must be **atomic** — otherwise two concurrent bookings could oversell. | `assertValidTicketCount` rejects anything that isn't an integer ≥ 1 (including the string `"2"`) with **400** `INVALID_TICKET_COUNT` before the database is touched. The booking then runs in a transaction that locks the event row (`SELECT … FOR UPDATE`), checks seats, decrements them and inserts the booking. Too many tickets → **409** `INSUFFICIENT_SEATS` and a rollback, so seats never change on a rejected request. |
| B3 | **No past events.** An event whose date/time has passed cannot be booked. | Compare event `startsAt` with server "now" (UTC). Server clock is authoritative, never the client's. | Domain rule `assertCanBook(event, tickets, now)` with `hasStarted = startsAt <= now`. "Now" comes from an injected `Clock`, so tests set exact times. Checked inside the locked transaction → **409** `EVENT_ALREADY_STARTED`. |
| B4 | **Booking record** stores: user, event, number of tickets, total price (**ticket price at time of booking × tickets**), booking date/time, status (`confirmed`/`cancelled`). | Total price is a **snapshot** — later price edits by admin must not change existing bookings. Money must not use floating point. | `bookings` table with `user_id`, `event_id`, `tickets`, `total_price` (integer paise), `booked_at`, `status` enum (`CONFIRMED`/`CANCELLED`) and `cancelled_at`. Total is computed on the server from the locked event row; the client never sends a price. |
| B5 | **Cancellation:** only the booking's owner; only before the event starts; marks booking `cancelled`; returns tickets to seats available; cannot be cancelled twice. | Four separate checks + two writes that must be atomic. "Cannot be cancelled twice" must hold under concurrent double-clicks. | In one transaction: lock the booking row (`FOR UPDATE OF b`), then `assertCanCancel` checks owner (**403** `FORBIDDEN`), status (**409** `ALREADY_CANCELLED`) and start time (**409** `EVENT_ALREADY_STARTED`). Then mark it cancelled and add its tickets back to the event. A second simultaneous cancel waits for the lock, sees `CANCELLED` and gets 409, so seats come back once. Unknown id → **404**. |

---

## 3. Functional requirements

### 3.1 Backend API [REQ]

| Endpoint | Access [REQ] | Technical meaning / implementation |
|---|---|---|
| `POST /api/auth/register` | Public | Create a user. Hash password (bcryptjs). **[OPEN → A1]** `name`, `email`, `password`. Role is always `USER`; a `role` field in the body is stripped. |
| `POST /api/auth/login` | Public | Verify credentials, return a signed **JWT** (`sub`, `role`, `exp`). Same error for wrong email and wrong password (no user enumeration). |
| `POST /api/events` | Admin | Validate all event fields, enforce B1. 201 + created event. |
| `GET /api/events` | Protected | "View a list of all **upcoming** events" → `WHERE starts_at > now()` ordered by date ascending. |
| `GET /api/events/search` | Protected | Filter by **name, venue, category, date range, price range** via query params. Combine filters with AND. Name/venue as case-insensitive partial match. |
| `PUT /api/events/:id` | Admin | Update event details; enforce B1 against other events. 404 if not found. |
| `DELETE /api/events/:id` | Admin | Delete event. **[OPEN → A12]** refused with 409 when bookings exist. |
| `POST /api/events/:id/book` | Protected (any logged-in user) | Body `{ "tickets": 2 }`. Enforce B2, B3, B4 atomically. 201 + booking. |
| `POST /api/events/:id/add-seats` | Admin | Body `{ "seats": 50 }`. Atomic `seats_available = seats_available + n`. **[OPEN → A9]** whole number ≥ 1. |
| `GET /api/bookings/me` | Protected | Bookings where `user_id = token.sub`, with event summary joined in (the UI needs name/date to show the Cancel button state). |
| `POST /api/bookings/:id/cancel` | Protected, owner only | Enforce B5. |

**Event data model [REQ]:** unique ID, event code, name, venue, category (*e.g.* concert,
conference, sports, theatre), date and time, ticket price, number of seats available.

**Authentication [REQ]:** users register and log in; token-based auth (e.g. JWT) secures
"certain" endpoints. The document marks the Events and Bookings groups as **(Protected)**,
so every endpoint other than register/login requires a valid token.

### 3.2 Frontend [REQ]

| Requirement | Technical meaning / implementation |
|---|---|
| Registration and login forms | Controlled forms with client-side validation that mirrors server rules; show server error messages. Store the JWT and attach it as `Authorization: Bearer`. |
| Dashboard/homepage of all upcoming events | Calls `GET /api/events`; responsive card grid. Since the endpoint is protected, the dashboard sits behind login. |
| Search and filter events | Filter bar (name, venue, category, date range, price range) calling `/api/events/search`. |
| "Book" button per event, user chooses ticket count; **disabled if sold out or already started** | Quantity input (min 1, max seats available). Disabled state derived from `seatsAvailable === 0` or `startsAt <= now`. Server still enforces both (UI disabling is UX, not security). |
| "My Bookings" page with "Cancel" on bookings that **can still be cancelled** | Cancel shown/enabled only if `status === confirmed` and event not started. |
| Admin: add, update, delete events, add seats | Admin-only routes/components hidden for non-admins; server enforces role regardless. |
| Visually appealing, responsive, great UX | Tailwind, mobile-first layout, loading/empty/error states, confirmation before destructive actions. |

---

## 4. Non-functional requirements

| NFR | Source | Technical meaning |
|---|---|---|
| Real, persistent database; **in-memory DB is not sufficient** | [REQ] | PostgreSQL / MongoDB / SQLite on disk. Tests may use a separate test DB, but the app must persist. |
| "Robust" backend | [REQ] | Consistent validation and error format, correct status codes, no unhandled crashes, atomic seat updates. |
| Clean code, SOLID, documented, clear naming | [REQ] | Layered architecture, small single-purpose modules, dependency injection where it aids testing, comments explaining *why*. |
| High test coverage with meaningful tests | [REQ] | Tests on business rules and edge cases, not just happy paths. |
| Responsive, visually appealing UI | [REQ] | Works on mobile/tablet/desktop. |
| Security (passwords, token, role checks) | Implied by "secure certain endpoints" + "Admin only" | Hashing, JWT verification, role-based authorization middleware, ownership checks. |
| Data integrity under concurrency | [REC], derived from B2 "seats must not change" | Atomic conditional updates and transactions. |

---

## 5. User roles and permissions

| Capability | Anonymous | User | Admin |
|---|---|---|---|
| Register / log in | ✅ | – | – |
| List / search upcoming events | ❌ (protected) | ✅ | ✅ |
| Book tickets | ❌ | ✅ | ✅ **[OPEN → A13]** allowed, since nothing forbids it |
| View own bookings | ❌ | ✅ | ✅ |
| Cancel own booking | ❌ | ✅ (own only) | ✅ (own only — doc says "only the user who made it") |
| Create / update / delete events | ❌ | ❌ | ✅ |
| Add seats | ❌ | ❌ | ✅ |

**[OPEN → A2]** How does an admin come to exist? Not specified. Register must not allow self-promotion,
so `npm run seed` creates the admin from the `ADMIN_*` environment variables.

---

## 6. Expected user workflows

1. **New user:** Register → (auto-login or redirect to login) → Dashboard.
2. **Browse & book:** Dashboard → search/filter → pick event → choose quantity → Book → success
   message, seat count updates → booking visible in My Bookings.
3. **Cancel:** My Bookings → Cancel (with confirmation) → status `cancelled`, seats returned.
4. **Admin catalogue management:** Login as admin → Admin area → create / edit / delete event,
   add seats → changes visible on dashboard.
5. **Rejected paths:** duplicate code, invalid ticket count, sold out, past event, cancelling
   twice, cancelling someone else's booking → clear error, no state change.

---

## 7. Required technologies

| Layer | Requirement [REQ] |
|---|---|
| Backend | **One of:** Node.js/TypeScript (Express or NestJS), Python (Django or FastAPI), Ruby (Rails) |
| Database | Must connect to a real DB (e.g. PostgreSQL, MongoDB, SQLite). In-memory not sufficient. |
| Auth | Token-based (e.g. JWT) |
| Frontend | **HTML5, CSS3, Tailwind, React**, as an SPA |
| VCS | Git |

## 8. APIs and third-party integrations

**[REQ]** None. No payment gateway, email, or external event API is mentioned.
**[REC]** Do not add any (payments, email confirmation, etc.) — it would be inventing scope.
Only deployment platforms are mentioned, and only as an optional extra.

---

## 9. Expected deliverables [REQ]

1. Public Git repo link **or** a Git bundle (`git bundle create <full-name>.bundle --all`, then `git bundle verify`).
2. `README.md` containing: project explanation; local setup/run instructions for **both** backend and frontend; **screenshots**; mandatory **"My AI Usage"** section (tools used, how, reflection).
3. A **test report** showing test suite results.
4. **`prompts/` folder** at repo root with **every** AI chat session used on the assessment, **exactly as exported** — not summarised, edited or converted (may redact credentials, personal info, local paths). Editing/summarising "may lead to immediate rejection".
5. *(Optional, brownie points)* Link to a deployed live app.
6. **Fresh repository**: first commit dated after receiving the assessment; nothing reused from other Incubyte katas; no plagiarism.

## 10. Evaluation criteria (as implied — the PDF has no scoring rubric)

- Working full-stack functionality covering every listed endpoint, rule and UI feature.
- **TDD:** visible Red → Green → Refactor in commit history, especially backend.
- Test coverage and test quality.
- Clean code, SOLID, documentation, naming.
- Frequent, descriptive commits that "narrate your development journey".
- Transparent AI usage: co-author trailers, README section, unedited prompts, interview discussion.
- Design/UX quality (explicitly "a chance to show your creativity").

## 11. Technical constraints

- Backend framework limited to the five listed options.
- Frontend must be React + Tailwind (HTML5/CSS3).
- Endpoint paths and methods are fixed by the document — implement them exactly.
- Booking body shape `{ "tickets": n }`; add-seats body `{ "seats": n }` — fixed.
- **AI co-author trailer is mandatory** on every commit where AI was used, formatted with **two empty lines** before `Co-authored-by: AI Tool Name <AI@users.noreply.github.com>`.

> **Resolved: AI co-author trailer.** This first conflicted with the developer's own rule of never
> naming Claude in commits. On 10 Dec 2026 the developer chose to follow the assignment: the developer
> is the author of every commit, and the AI-assisted build commits end with
> `Co-authored-by: Claude <noreply@example.com>`. The first commit (planning docs) and the last two
> (docs audit, deploy setup) were AI-assisted but carry no trailer, by the developer's choice. The PDF's sample address (`AI@users.noreply.github.com`)
> is linked to a real GitHub account, which GitHub then lists as a contributor, so an address that
> belongs to no account is used instead. Note that `git commit` collapses repeated
> blank lines by default, so the two empty lines shown in the PDF appear as one; the trailer is still
> parsed by GitHub.

---

## 12. Ambiguities and missing information

The assignment leaves these points open. Each decision pins down behaviour without adding features, and every one is covered by a test.

| # | Ambiguity | Decision (as built) | Why |
|---|---|---|---|
| A1 | Registration fields | `name` (1–100 chars), `email` (valid, stored lower-case, unique ignoring case), `password` (8–128 chars) | The minimum needed to log in and greet the user. |
| A2 | How admins are created | `npm run seed` creates one from `ADMIN_EMAIL` / `ADMIN_PASSWORD`; register never accepts a role | Prevents privilege escalation. |
| A3 | Is `GET /api/events` public? | Protected, like every events and bookings endpoint | The PDF groups them under "Events (Protected)". The UI therefore shows the board after login. |
| A4 | "Upcoming" definition | `startsAt > now` on the server clock, soonest first | Matches "no past events". |
| A5 | Does search include past events? | No. Search always adds `startsAt > now`; date filters narrow within upcoming events | Keeps search consistent with the board and never offers unbookable events. |
| A6 | Search matching | Name and venue: case-insensitive "contains" (LIKE wildcards escaped). Category: exact. Date and price ranges: inclusive. All filters optional and combined with AND. Reversed ranges → 400 | Most intuitive behaviour. |
| A7 | Category set | `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE` (database enum) | The PDF's examples; an enum gives validation and a filter dropdown. Adding one is a one-line migration. |
| A8 | Price and currency | Whole paise (₹1 = 100), 0 or more; the UI shows ₹ and "Free" for 0. The API takes and returns paise | Integer money avoids rounding errors. |
| A9 | Validation for add-seats | Whole number ≥ 1, else 400 | Mirrors the ticket rule. |
| A10 | Can `PUT` change `seatsAvailable`? | No: 400 "Use add seats instead". Seats change only through booking, cancelling and add-seats | A PUT that overwrites seats could erase a booking made a moment earlier. |
| A11 | Event dates in the past | Rejected on create, and on update when the new date is in the past | Creating a past event contradicts "upcoming". |
| A12 | Deleting an event that has bookings | Refused with 409 `EVENT_HAS_BOOKINGS` (foreign key `ON DELETE RESTRICT`) | "Every successful booking must be stored"; a cascade would delete them. |
| A13 | Can admins book tickets? | Yes | Nothing forbids it. |
| A14 | Cancelling someone else's booking | 403 `FORBIDDEN`; an unknown or malformed id is 404 | The PDF says "only the user who made it"; 403 says that plainly. |
| A15 | Event `id` vs `code` | `id` is a UUID chosen by the database. `code` is entered by the admin: 2–20 letters, numbers or hyphens, stored upper-case (e.g. `CNC-ROCK`) | The PDF lists both. Upper-case codes read well on the board and stop `cnc-1` / `CNC-1` duplicates. |
| A16 | Token lifetime | One access token, 24 h expiry (configurable), no refresh tokens. Logging out deletes it in the browser | Refresh tokens would be overengineering here. |
| A17 | Pagination | Not implemented | Not required; fine at kata scale. |
| A18 | Time zones | Stored as `timestamptz`. The API requires an explicit offset (e.g. `…Z` or `+05:30`) and returns UTC; the UI shows local time | Avoids "has it started?" bugs. |
| A19 | Max tickets per booking | Only "no more than seats available" | No per-user cap is mentioned. |
| A20 | Status code for too many tickets | 409 `INSUFFICIENT_SEATS` (the request is valid, but conflicts with current stock). A malformed count is 400 `INVALID_TICKET_COUNT` | Separates "fix your input" from "the state changed". |
| A21 | Whose clock decides "started" | The server's. The UI disables buttons using the browser clock (refreshed every 30 s) only as a convenience | A wrong device clock can't let anyone book a started event. |
