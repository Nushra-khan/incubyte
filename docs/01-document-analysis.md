# Phase 1 — Document Analysis

**Source of truth:** *TDD Kata: Event Ticket Booking System* (Incubyte assessment PDF).
**Convention used in every doc in this folder:**

| Tag | Meaning |
|---|---|
| **[REQ]** | Explicitly stated in the assignment. Quoted or closely paraphrased. |
| **[REC]** | My recommendation. Not required; justified where it appears. |
| **[OPEN]** | Not specified by the assignment. Needs a decision (a default is proposed). |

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

| # | Requirement [REQ] | Technical meaning | Implementation approach |
|---|---|---|---|
| B1 | **Unique event code.** Adding or updating an event with an existing code is rejected with a clear error. | Uniqueness must hold at the DB level, not just in app code (two concurrent creates could both pass an app-level check). | `UNIQUE` constraint on `events.code`; service pre-checks for a friendly message; DB unique-violation also mapped to **409 Conflict** `EVENT_CODE_TAKEN`. On update, exclude the event's own id from the check. |
| B2 | **Ticket count** must be a whole number ≥ 1 and ≤ seats available. Invalid requests rejected with a clear error **and seats available must not change.** | Validate type (integer, not `2.5`, not `"2"` if strict, not `0`/negative). The "must not change" clause means the check and the decrement must be **atomic** — otherwise two concurrent bookings could oversell. | Schema validation (Zod) for type/≥1 → 400. Seat check + decrement as a single conditional update: `UPDATE events SET seats = seats - n WHERE id = ? AND seats >= n` inside a transaction with the booking insert. 0 rows updated → 409 `INSUFFICIENT_SEATS`, transaction rolls back, nothing changes. |
| B3 | **No past events.** An event whose date/time has passed cannot be booked. | Compare event `startsAt` with server "now" (UTC). Server clock is authoritative, never the client's. | Domain rule `isBookable(event, now)`; "now" injected via a `Clock` dependency so tests are deterministic. Reject with 409 `EVENT_ALREADY_STARTED`. Include the condition in the atomic update (`AND starts_at > now()`) to close the race. |
| B4 | **Booking record** stores: user, event, number of tickets, total price (**ticket price at time of booking × tickets**), booking date/time, status (`confirmed`/`cancelled`). | Total price is a **snapshot** — later price edits by admin must not change existing bookings. Money must not use floating point. | `bookings` table with `user_id`, `event_id`, `tickets`, `total_price` (integer minor units, e.g. paise/cents), `booked_at`, `status` enum. Computed server-side from the DB price — never trust a client-sent price. |
| B5 | **Cancellation:** only the booking's owner; only before the event starts; marks booking `cancelled`; returns tickets to seats available; cannot be cancelled twice. | Four separate checks + two writes that must be atomic. "Cannot be cancelled twice" must hold under concurrent double-clicks. | In one transaction: `UPDATE bookings SET status='CANCELLED' WHERE id=? AND user_id=? AND status='CONFIRMED'` → if 0 rows, determine why (404 / 403 / 409 `ALREADY_CANCELLED`); check event not started (409 `EVENT_ALREADY_STARTED`); `UPDATE events SET seats = seats + tickets`. |

---

## 3. Functional requirements

### 3.1 Backend API [REQ]

| Endpoint | Access [REQ] | Technical meaning / implementation |
|---|---|---|
| `POST /api/auth/register` | Public | Create a user. Hash password (bcrypt). **[OPEN]** fields not specified → propose `name`, `email`, `password`. Role is always `USER` (never accepted from the body). |
| `POST /api/auth/login` | Public | Verify credentials, return a signed **JWT** (`sub`, `role`, `exp`). Same error for wrong email and wrong password (no user enumeration). |
| `POST /api/events` | Admin | Validate all event fields, enforce B1. 201 + created event. |
| `GET /api/events` | Protected | "View a list of all **upcoming** events" → `WHERE starts_at > now()` ordered by date ascending. |
| `GET /api/events/search` | Protected | Filter by **name, venue, category, date range, price range** via query params. Combine filters with AND. Name/venue as case-insensitive partial match. |
| `PUT /api/events/:id` | Admin | Update event details; enforce B1 against other events. 404 if not found. |
| `DELETE /api/events/:id` | Admin | Delete event. **[OPEN]** behaviour when bookings exist (see §12). |
| `POST /api/events/:id/book` | Protected (any logged-in user) | Body `{ "tickets": 2 }`. Enforce B2, B3, B4 atomically. 201 + booking. |
| `POST /api/events/:id/add-seats` | Admin | Body `{ "seats": 50 }`. Atomic increment. **[OPEN]** validation not stated → propose whole number ≥ 1 (mirrors B2). |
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
| Book tickets | ❌ | ✅ | ✅ **[OPEN]** not forbidden by the doc; propose allowed |
| View own bookings | ❌ | ✅ | ✅ |
| Cancel own booking | ❌ | ✅ (own only) | ✅ (own only — doc says "only the user who made it") |
| Create / update / delete events | ❌ | ❌ | ✅ |
| Add seats | ❌ | ❌ | ✅ |

**[OPEN]** How does an admin come to exist? Not specified. Register must not allow self-promotion,
so propose a **seed script** that creates an admin from environment variables.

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

> ⚠️ **Conflict with your rule #9.** You asked that Claude never be added as a contributor/co-author
> in commits. The assignment *requires* an AI co-author trailer on every AI-assisted commit and
> treats transparency as "Important". Following rule #9 while using Claude would break an explicit
> assessment requirement. See `04-validation.md §1` — this needs your decision before implementation starts.

---

## 12. Ambiguities and missing information

Each has a proposed default. None of these defaults adds features; they only pin down behaviour.

| # | Ambiguity | Proposed default | Why |
|---|---|---|---|
| A1 | Registration fields | `name`, `email`, `password` (min 8 chars) | Minimum needed for login and display. |
| A2 | How admins are created | Seed script from env vars; `role` never accepted at register | Prevents privilege escalation. |
| A3 | Is `GET /api/events` public? | Protected — the doc groups it under "Events (Protected)" | Follow the document literally. |
| A4 | "Upcoming" definition | `startsAt > now` (server UTC) | Matches "no past events" wording. |
| A5 | Does search include past events? | Default lower bound = now unless `dateFrom` given; still returns only upcoming | Consistent with dashboard; avoids showing unbookable events. Alternative: allow past — flag for you. |
| A6 | Search matching | name/venue case-insensitive *contains*; category exact; ranges inclusive; filters ANDed; all optional | Most intuitive UX. |
| A7 | Category set | Fixed enum: `CONCERT, CONFERENCE, SPORTS, THEATRE` | Doc says "e.g."; an enum enables a filter dropdown and validation. Easily extended. |
| A8 | Price & currency | Non-negative, stored as integer minor units; single currency (display ₹ or $) | Avoids float errors. Free events (0) allowed unless you say otherwise. |
| A9 | Validation for `add-seats` | Whole number ≥ 1 | Mirrors ticket rule; doc gives none. |
| A10 | Can `PUT` change `seatsAvailable`? | **No** — seats change only via book/cancel/add-seats | A PUT that overwrites seats can silently erase concurrent bookings. Add-seats exists for this purpose. |
| A11 | Can admin set an event date in the past? | Reject on create; allow on update only if not moving into the past | Creating past events contradicts "upcoming". |
| A12 | Delete an event that has bookings | Reject with 409 `EVENT_HAS_BOOKINGS` if any bookings exist | "Every successful booking must be stored" — cascade would destroy records. |
| A13 | Can admins book tickets? | Yes | Nothing forbids it. |
| A14 | Cancel someone else's booking — 403 or 404? | 403 `FORBIDDEN` (404 if booking id doesn't exist) | Doc says "only the user who made it"; 403 states that clearly. |
| A15 | Event `id` vs `code` | `id` = UUID (system), `code` = human-readable admin-entered unique string (e.g. `CONC-2026-001`) | Doc lists both separately. |
| A16 | Token lifetime / refresh | Single access token, 24h expiry, no refresh tokens | Refresh tokens are overengineering here. |
| A17 | Pagination | Not implemented initially | Not required; small data sets. Listed as P2. |
| A18 | Time zones | Store UTC (`timestamptz`), display in the browser's local time | Avoids "has it started?" bugs. |
| A19 | Max tickets per booking | Only "≤ seats available" | Don't invent a per-user cap. |
