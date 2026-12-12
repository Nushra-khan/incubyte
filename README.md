# Departures: Event Ticket Booking System

A full-stack app for finding upcoming events, booking tickets and managing bookings, built test-first for the Incubyte TDD kata.

Users register, log in, search the events board and book tickets. Admins add, edit and delete events and add seats. The interface looks like a split-flap departure board, the kind you see at stations and stadium gates: each event is a row, and dates, codes and seat counts sit on flaps that flip when they change.

![Events board, night theme](docs/screenshots/02-board-night.png)

## Features

**For everyone (logged in)**
- Register and log in (JWT authentication).
- A board of all upcoming events, soonest first.
- Search and filter by name, venue, category, date range and price range.
- A Book button on every event to choose how many tickets. It's disabled, and says why, when the event is sold out or has started.
- My Bookings, with a Cancel button on bookings that can still be cancelled.
- Night (dark) and Day (light) themes, responsive down to phone width.

**For admins**
- Add, edit and delete events, and add seats.

**Business rules enforced by the API**
- Event codes are unique, on create and on update.
- Tickets must be a whole number of at least 1 and no more than the seats available. A rejected request leaves the seats unchanged.
- Events that have started can't be booked.
- Every booking stores the user, the event, the tickets, the total price (price at booking × tickets), the booking time and its status.
- Only the person who made a booking can cancel it, only before the event starts, and only once. Cancelling returns the tickets to the event.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Backend | Node.js 22, TypeScript, Express 5 | One language across the stack, typed end to end. Express keeps the layers explicit instead of hidden in a framework. |
| Database | PostgreSQL 16 with `pg` and plain SQL migrations | Transactions and row locks make the seat rules safe under concurrent requests. `CHECK` constraints back up the rules at the data level. |
| Validation | Zod | One schema gives runtime validation, field-level error messages and TypeScript types. |
| Auth | bcryptjs + JSON Web Tokens (HS256, 24 h expiry) | Standard password hashing and stateless tokens. bcryptjs is pure JavaScript, so it installs cleanly on Windows. |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router | Required by the assignment (React, Tailwind) plus a fast dev server. |
| Tests | Vitest, Supertest, Testing Library | The same runner for both apps. Backend integration tests hit a real PostgreSQL test database. |

## Project structure

```
backend/
  src/
    domain/        business rules (pure functions) and error types
    services/      use cases: auth, events, bookings
    repositories/  SQL queries
    routes/        HTTP endpoints (thin: parse, call a service, respond)
    middleware/    authentication, roles, validation, error handling
    db/            connection pool, transactions, migrations
  tests/           unit and integration tests
frontend/
  src/
    components/    board rows, flaps, modals, filters
    pages/         login, register, events, my bookings, admin
    api/           typed API client
    context/       auth and toast state
    hooks/         current time, theme
docs/              planning documents, design system, screenshots, test report
prompts/           AI chat history (see "My AI Usage")
render.yaml        Render Blueprint for the API and database
```

## Running it locally

You need **Node.js 22+** and **PostgreSQL 16**, either installed locally or through Docker.

### 1. Start the database

With Docker:

```bash
docker compose up -d
```

This starts PostgreSQL on port 5432 with a `tickets_dev` database and a `tickets_test` database for the tests (user and password `tickets`).

Without Docker, create a `tickets` user and both databases yourself:

```sql
CREATE USER tickets WITH PASSWORD 'tickets' CREATEDB;
CREATE DATABASE tickets_dev OWNER tickets;
CREATE DATABASE tickets_test OWNER tickets;
```

### 2. Start the backend

```bash
cd backend
cp .env.example .env      # then set JWT_SECRET and the ADMIN_* values
npm install
npm run migrate           # creates the tables
npm run seed              # creates the admin, an optional demo user and sample events
npm run dev               # API on http://localhost:4000
```

The seed script creates an admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. Anyone who registers through the app is a regular user, so the seed script is the only way to make an admin. If `DEMO_USER_EMAIL` and `DEMO_USER_PASSWORD` are set, it also creates a regular user account for trying bookings.

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev               # app on http://localhost:5173
```

Vite forwards `/api` requests to the backend, so no extra configuration is needed. Open http://localhost:5173, register an account, or log in as the seeded admin or demo user.

### Running the tests

```bash
cd backend && npm test            # needs the tickets_test database
cd frontend && npm test
npm run test:coverage             # in either folder, for a coverage report
```

## Deploying it

The repository is ready to deploy on free plans. Both steps need your own accounts.

1. **API and database on Render.** In Render choose **New > Blueprint** and pick this repository. [`render.yaml`](render.yaml) creates a PostgreSQL 16 database and the API, and generates `JWT_SECRET`. Render asks for `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `CORS_ORIGIN` (the frontend URL from step 2; enter a placeholder first and update it afterwards). On every start, `npm run start:deploy` applies migrations, creates the admin and sample events if they are missing, then starts the API. Check `https://<api>.onrender.com/api/health`.
2. **Frontend on Vercel.** Import the repository, set **Root Directory** to `frontend` and add `VITE_API_URL=https://<api>.onrender.com`. [`frontend/vercel.json`](frontend/vercel.json) sends every path to `index.html` so page refreshes work.
3. Put the Vercel URL into the API's `CORS_ORIGIN` on Render and redeploy the API.

Free-plan limits: the Render API sleeps after 15 minutes idle, so the first request can take up to a minute, and a free Render database expires after 30 days.

## API

All endpoints except register and login need an `Authorization: Bearer <token>` header. Prices are in paise (₹1 = 100) and dates are ISO 8601 in UTC.

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | Public | `{ name, email, password }` → `{ user, token }` |
| POST | `/api/auth/login` | Public | `{ email, password }` → `{ user, token }` |
| GET | `/api/events` | User | Upcoming events, soonest first |
| GET | `/api/events/search` | User | Query: `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update details. Seats are changed only through add-seats. |
| DELETE | `/api/events/:id` | Admin | Refused with 409 if the event has bookings |
| POST | `/api/events/:id/book` | User | `{ "tickets": 2 }` |
| POST | `/api/events/:id/add-seats` | Admin | `{ "seats": 50 }` |
| GET | `/api/bookings/me` | User | Your bookings with event details, newest first |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel your booking |
| GET | `/api/health` | Public | `{ "status": "ok" }`, for hosting health checks (not part of the assignment) |

Every error uses the same shape, with a stable code the frontend can rely on:

```json
{ "error": { "code": "INSUFFICIENT_SEATS", "message": "Only 3 seats are left. Choose 3 or fewer." } }
```

Status codes: 400 for invalid input, 401 when not logged in, 403 for the wrong role or someone else's booking, 404 when not found, 409 when the request conflicts with the current state (duplicate code, not enough seats, event started, already cancelled, event has bookings).

## Design decisions

- **No overselling, even under load.** Booking and cancelling each run in a transaction that locks the event or booking row (`SELECT … FOR UPDATE`), so concurrent requests are checked one at a time. A test fires 10 bookings at the last 5 seats and checks that exactly 5 succeed.
- **Price snapshot.** The total price is calculated on the server when the booking is made. Changing the event price later doesn't change existing bookings.
- **Money as integers.** Prices are stored in paise to avoid floating-point rounding.
- **Time is injectable.** Services read the current time from a `Clock`, so tests for "has the event started?" are exact and never flaky.
- **Seats aren't editable through PUT.** They change only through bookings, cancellations and add-seats, so an admin saving an edit can't overwrite seats that were just booked.
- **Payments stay with the organiser (my addition, not in the assignment).** The app never takes payment: booking only reserves seats. An admin can give each event an optional link to the organiser's own page, shown on the ticket and opened in a new tab, for details or payment there. Only `https://` links are accepted, checked by both the API and the database, so a ticket can't point at an unsafe page.
- **Profiles and attendee list (my addition, not in the assignment).** Each user has a profile page with their photo, name and booking totals, and can change their photo and contact details: prefix, first name, last name, suffix, and an optional social handle and address. The display name used across the app is built from the name parts. Photos are shrunk in the browser to a small square JPEG and stored as an image data URL; the API and the database accept only PNG, JPEG or WebP data under about 50 KB, so nothing else can be stored or shown. Admins can open Bookings on any event to see who booked, with each person's photo, email, tickets and status. Email and role can't be changed from the profile.
- **Login rate limiting (my addition, not in the assignment).** After 5 wrong passwords for the same email within 15 minutes, login answers 429 with a Retry-After header and the message "Too many wrong passwords. Try again in N minutes." A correct login clears the count. The counter is kept in memory, which suits one server; several servers would need a shared store such as Redis.
- **Change password (my addition, not in the assignment).** The profile page has a Change password form. The API checks the current password, requires at least 8 characters, and refuses a new password equal to the old one.
- **Event details page (my addition, not in the assignment).** Clicking an event name opens `/events/:id` with the full description (up to 2,000 characters, optional), the organiser link and the Book button. Admins can write the description in the event form.
- **Printable ticket (my addition, not in the assignment).** Each confirmed booking in My bookings has View ticket, which shows the booking as a ticket with a QR code of the booking id and a Print ticket button. The QR code is made in the browser, so no booking data leaves the site.
- **Deleting an event with bookings is refused.** The assignment requires every booking to be stored, so the database foreign key blocks the delete and the API explains why.
- **Gaps the assignment leaves open** (registration fields, how admins are created, search over past events, and so on) are listed with the choice made for each in [`docs/01-document-analysis.md`](docs/01-document-analysis.md#12-ambiguities-and-missing-information).

Known limitations, each a deliberate trade-off (token in `localStorage`, no rate limiting, the admin page lists upcoming events only, no pagination), are listed with possible improvements in [`docs/04-validation.md`](docs/04-validation.md#5-known-limitations-accepted-trade-offs).

Two choices changed from the original plan during the build. Plain SQL with `pg` replaced Prisma, which keeps the locking queries explicit and avoids generated-client setup. Vitest replaced Jest, so both apps use the same test runner with no TypeScript transform setup.

## Screenshots

| | |
|---|---|
| ![Night board](docs/screenshots/02-board-night.png) | ![Day board, admin](docs/screenshots/08-board-day.png) |
| Events board, night theme | Events board, day theme (signed in as admin) |
| ![Booking modal](docs/screenshots/03-booking-modal.png) | ![Booking confirmed](docs/screenshots/04-booked-toast.png) |
| Choosing tickets: the count flips on the flaps | Booking confirmed |
| ![My bookings](docs/screenshots/06-my-bookings.png) | ![Cancel confirmation](docs/screenshots/07-cancel-confirm.png) |
| My Bookings | Cancel confirmation |
| ![Admin](docs/screenshots/09-admin.png) | ![New event](docs/screenshots/10-admin-new-event.png) |
| Managing events | Adding an event |
| ![Search](docs/screenshots/05-search.png) | ![Mobile](docs/screenshots/11-mobile-board.png) |
| Search by category | Phone layout |

## Documentation

The planning trail is in [`docs/`](docs/README.md): requirement analysis, project plan, PRD with a requirement-to-test traceability matrix, a post-build validation audit, and the design system.

## Test report

The backend has 96 tests at 97% statement coverage, and the frontend has 65 tests at 86%. All of them pass. The full report is in [`docs/test-report`](docs/test-report/README.md), and GitHub Actions runs both suites on every push.

## My AI Usage

### Tools I used

- **Claude** (Anthropic), through a Claude project with access to this folder.

### How I used it

- **Understanding the assignment.** I asked Claude to read the PDF and break it into explicit requirements, open questions and risks before any code was written. The result is in `docs/01-document-analysis.md` to `docs/04-validation.md`. I made the open decisions myself, for example following the assignment's AI co-author rule and choosing the defaults for the ambiguities.
- **Design.** Claude proposed three visual directions. I chose the split-flap "Departures" board, and Claude wrote the design system in `docs/05-design-system.md`.
- **Writing code test-first.** Claude wrote the failing tests and then the code to pass them, one feature at a time, in the Red → Green → Refactor commits you can see in the history. I reviewed the business rules in the tests against the assignment.
- **Debugging.** Screenshots of the running app showed that the flap tiles disappeared in the dark theme, and a failing test showed that some admin form labels weren't linked to their inputs. Both were fixed in follow-up commits.
- **Reviewing.** I asked Claude to audit all the documents against the assignment and the finished code. It updated them to match what was built, added a requirement-to-test traceability matrix, and fixed three small UI gaps the design system promised.

The build commits (setup through the UI fixes) end with a `Co-authored-by: Claude <noreply@example.com>` trailer, as the assignment asks. Claude also helped with the first commit (planning docs) and the last two (docs audit and deploy setup), but those three have no trailer. I used an address that belongs to no GitHub account, because the sample address in the assignment (`AI@users.noreply.github.com`) is linked to a real GitHub user, who would otherwise be listed as a contributor. My complete chat history is in [`prompts/`](prompts/).

### Reflection

Having AI write the analysis first changed how I built the project. The ambiguities were settled before coding started, so the tests could state each rule precisely. The biggest risk with AI is accepting code without understanding it. So I kept the layers small (domain rules, services, repositories, routes), which made each piece something I could read, explain and check against the assignment. I'm ready to walk through any part of it in the interview.
