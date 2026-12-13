<a id="top"></a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.svg">
  <img alt="Departures: event tickets on a split-flap station board, with a train running past the four lines: concerts, conferences, sports and theatre." src="docs/readme/banner-light.svg" width="100%">
</picture>

<p align="center">
  <b>Departures</b> is a full-stack event ticket booking system, built test-first for the Incubyte TDD kata.<br>
  Find an event, book seats, print your ticket. Admins run the board.
</p>

<p align="center">
  <a href="#platform-4--run-it-locally">Run it</a> &nbsp;|&nbsp;
  <a href="#platform-3--screenshots">Screenshots</a> &nbsp;|&nbsp;
  <a href="#platform-5--tests-and-the-test-report">Test report</a> &nbsp;|&nbsp;
  <a href="#platform-7--api">API</a> &nbsp;|&nbsp;
  <a href="#platform-12--my-ai-usage">My AI Usage</a>
</p>

<img alt="Admit one boarding pass. From a failing test to a passing test. 286 tests passing, 96% API and 83% UI statement coverage. React, Express and Postgres in TypeScript. Platform TDD: red, green, refactor." src="docs/readme/boarding-pass.svg" width="100%">

## Timetable

Every section of this README is a stop on the line. The **Status** column shows what the assignment asked for and what I added on top, so the two are never mixed up.

| Departs | Destination | Platform | Status |
|:---:|---|:---:|---|
| `09:00` | [What it is](#platform-1--what-it-is) | 1 | Assignment |
| `09:10` | [Features](#platform-2--features) | 2 | Assignment and extras |
| `09:20` | [Screenshots](#platform-3--screenshots) | 3 | Assignment |
| `09:30` | [Run it locally](#platform-4--run-it-locally) | 4 | Assignment |
| `09:40` | [Tests and the test report](#platform-5--tests-and-the-test-report) | 5 | Assignment |
| `09:50` | [How it works](#platform-6--how-it-works) | 6 | Explanation |
| `10:00` | [API](#platform-7--api) | 7 | Assignment and extras |
| `10:10` | [Design decisions](#platform-8--design-decisions) | 8 | Explanation |
| `10:20` | [Deploying it](#platform-9--deploying-it) | 9 | Extra |
| `10:30` | [Project structure](#platform-10--project-structure) | 10 | Reference |
| `10:40` | [Documentation](#platform-11--documentation) | 11 | Reference |
| `10:50` | [My AI Usage](#platform-12--my-ai-usage) | 12 | Assignment |

---

## Platform 1 · What it is

People register, log in, search upcoming events and book tickets. They can see their bookings, cancel the ones that haven't started, and print a ticket with a QR code. Admins add, edit and delete events, add seats and see who booked.

The interface is a train station. The site is called Departures: visitors arrive on a landing page with a flipping departures board and a train, and once logged in the home page has a metro map where each category is its own line, events sit on a railway track in date order, every event is an admit-one ticket in its category's colour, and dates flip on split-flap tiles like a departures board.

| Line | Colour |
|---|---|
| Concerts | 🟣 violet `#c9a2ff` |
| Conferences | 🔵 blue `#62c6f2` |
| Sports | 🟢 green `#86e05a` |
| Theatre | 🟠 orange `#ff9466` |

## Platform 2 · Features

### Required by the assignment

| | Feature |
|:---:|---|
| ✅ | Register and log in, with JWT authentication |
| ✅ | A list of all upcoming events, soonest first |
| ✅ | Search and filter by name, venue, category, date range and price range |
| ✅ | Book a chosen number of tickets. Book is disabled, with the reason, when an event is sold out or has started |
| ✅ | My bookings, with Cancel on bookings that can still be cancelled |
| ✅ | Admins add, edit and delete events, and add seats |
| ✅ | Unique event codes, on create and on update |
| ✅ | Tickets must be a whole number from 1 to the seats available. A rejected request leaves the seats unchanged |
| ✅ | Events that have started can't be booked |
| ✅ | Every booking stores the user, event, tickets, total price (price × tickets at booking time), booking time and status |
| ✅ | Only the person who booked can cancel, only before the event starts, and only once. Cancelling returns the seats |
| ✅ | React and Tailwind frontend, responsive down to phone width |

### Extras I added (not in the assignment)

| | Extra | Why |
|:---:|---|---|
| 🎫 | **Printable ticket with a QR code** of the booking id, from My bookings | A booking you can take to the door |
| 🗺️ | **Event details page** with an optional description and the organiser's link | Room for the full story of an event |
| 🔗 | **Organiser link** on each event (https only, checked by the API and the database) | Payment stays on the organiser's own site, so this app never handles money |
| 🧑 | **Profiles**: photo, prefix, first and last name, suffix, social handle and address | A display name built from the parts, used across the site |
| 👥 | **Attendee list** for admins, with each person's photo, tickets and status | Admins can see who booked |
| 🔒 | **Login rate limiting**: 5 wrong passwords per email in 15 minutes, then 429 with `Retry-After` | Stops endless password guessing |
| 🔑 | **Change password** on the profile page | Basic account safety |
| 🌗 | **Day and night boards** (light and dark themes) | Comfortable at any hour |
| 🚆 | **Split-flap splash screen** and a train loading animation, with reduced-motion support | The station feel, from the first second |
| 🚉 | **Landing page** for visitors who aren't logged in, with Sign up and Log in in the header | People see what the site is before they make an account |
| 🔔 | **In-app notifications** under a bell in the header: new events, changes to or cancellation of an event you booked, your own bookings, almost sold out, a reminder a day before, and booking alerts for admins. Recently added events carry a **New** badge | People hear about what matters to them without checking the board |
| 🛑 | **Cancel an event** (admins): it leaves the board, its bookings are cancelled and everyone who booked is told | Events with bookings can't be deleted, so this is how one is called off |
| 🔊 | **Split-flap click sounds** on buttons, made in the browser, with a Sounds switch in the header | Every press feels like a departures board |

### Security, speed and search (also extras)

| | What | Details |
|:---:|---|---|
| 🛡️ | **Limits on sign-up and log-in** | 50 requests per address in 15 minutes, on top of the per-email password lock |
| 🔐 | **No weak secrets in production** | The API and the seed script refuse to start with a short `JWT_SECRET`, an admin password under 12 characters, or the example values |
| 🧱 | **Security headers** | Helmet on the API; on the site a strict Content Security Policy (no inline scripts), no framing, HSTS and a locked-down Permissions-Policy, all in `frontend/vercel.json`. API answers are marked `no-store` |
| ⚡ | **Faster first load** | Pages most visitors don't open first (admin, profile, ticket, legal, event details) load on demand; the main bundle is about 99 kB gzipped. Built assets are cached for a year, since their names change with each build |
| 🚧 | **Error screens** | A 404 page, a crash screen with Reload instead of a blank page, a Try again panel when the API can't be reached, and an expired login sends you back to Log in |
| 🔎 | **Search and sharing** | A title for every page, a description, Open Graph tags and a share image, `robots.txt` that keeps account pages out of search, and a `sitemap.xml` when `VITE_SITE_URL` is set |

### Privacy, legal and accessibility (also extras)

| | What | Details |
|:---:|---|---|
| 📜 | **Privacy Policy, Terms and Cookie Policy** pages | Written to match exactly what the app stores, linked from the footer and the sign-up form |
| ☑️ | **Terms checkbox at sign-up**, unticked by default | Required by the API too, and the time of acceptance is recorded |
| 📦 | **Download my data** | One JSON file with your profile and bookings, never the password hash |
| 🗑️ | **Delete account** (password required) | Upcoming bookings are cancelled and seats returned; past bookings stay but are anonymised; old login tokens stop working at once |
| 🍪 | **No cookie banner needed** | No cookies, analytics or trackers. Browser storage holds only the login token, cached profile and your own display choices, all listed on the Cookie Policy |
| 🔤 | **Self-hosted fonts** | Fonts load from the site itself, so visitors' IP addresses aren't sent to a font provider |
| ♿ | **Accessibility** | An axe-core scan (WCAG 2.1 A and AA) of every page and dialog, in both themes, reports no violations. Skip link, focus kept inside dialogs, labelled form errors and no sideways scrolling at 360 px |

## Platform 3 · Screenshots

<img src="docs/screenshots/16-landing.png" alt="Landing page with the headline Your next event leaves from here, a departures board for the four lines and a long train in the line colours" width="100%">

<p align="center"><b>Landing page.</b> What visitors see before they log in</p>

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/08-board-day.png" alt="Events board in the day theme, with the metro map, the ticket-shaped search and the first event on the track"></td>
    <td width="50%"><img src="docs/screenshots/02-board-night.png" alt="The same board in the night theme"></td>
  </tr>
  <tr>
    <td align="center"><b>Day board.</b> The metro map, search and the track of events</td>
    <td align="center"><b>Night board.</b> The same board after dark</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/12-event-details.png" alt="Event details page for Hamlet with its description and Book button"></td>
    <td><img src="docs/screenshots/03-booking-modal.png" alt="Booking dialog with a split-flap ticket counter and the total"></td>
  </tr>
  <tr>
    <td align="center"><b>Event details.</b> Full description and Book</td>
    <td align="center"><b>Booking.</b> The ticket count flips on split-flap tiles</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/06-my-bookings.png" alt="My bookings with two upcoming tickets"></td>
    <td><img src="docs/screenshots/13-ticket-qr.png" alt="A printable Hamlet ticket with a QR code"></td>
  </tr>
  <tr>
    <td align="center"><b>My bookings.</b> Upcoming tickets with View ticket and Cancel</td>
    <td align="center"><b>Printable ticket.</b> QR code of the booking id, ready to print</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/07-cancel-confirm.png" alt="Confirmation dialog before cancelling a booking"></td>
    <td><img src="docs/screenshots/05-search.png" alt="Search filtered to the theatre line"></td>
  </tr>
  <tr>
    <td align="center"><b>Cancelling.</b> Says exactly what happens to the seats</td>
    <td align="center"><b>Search.</b> Filtered to the theatre line</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/09-admin.png" alt="Admin page listing events with Bookings, Edit, Add seats and Delete"></td>
    <td><img src="docs/screenshots/15-attendees.png" alt="Admin dialog listing who booked Hamlet"></td>
  </tr>
  <tr>
    <td align="center"><b>Manage events.</b> Admin only</td>
    <td align="center"><b>Attendees.</b> Who booked, with photos and status</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/10-admin-new-event.png" alt="New event form"></td>
    <td><img src="docs/screenshots/14-profile.png" alt="Profile page with the ticket card, contact details and change password"></td>
  </tr>
  <tr>
    <td align="center"><b>New event.</b> Every field validated</td>
    <td align="center"><b>Profile.</b> Contact details, password, and your data</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/01-register.png" alt="Create an account page with the unticked terms checkbox"></td>
    <td align="center"><img src="docs/screenshots/11-mobile-board.png" alt="The night board on a phone" width="45%"></td>
  </tr>
  <tr>
    <td align="center"><b>Sign up.</b> Name, email, password and the terms checkbox</td>
    <td align="center"><b>On a phone.</b> Filters fold away</td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/16-privacy.png" alt="Privacy Policy page with a table of what is collected and why"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><b>Privacy Policy.</b> What's stored, why, and how to download or delete it</td>
  </tr>
</table>

## Platform 4 · Run it locally

You need **Node.js 22+** and **PostgreSQL 16**, installed locally or through Docker.

**1. Start the database**

```bash
docker compose up -d
```

This starts PostgreSQL on port 5432 with a `tickets_dev` database and a `tickets_test` database for the tests (user and password `tickets`). Without Docker, create them yourself:

```sql
CREATE USER tickets WITH PASSWORD 'tickets' CREATEDB;
CREATE DATABASE tickets_dev OWNER tickets;
CREATE DATABASE tickets_test OWNER tickets;
```

**2. Start the backend**

```bash
cd backend
cp .env.example .env      # then set JWT_SECRET and the ADMIN_* values
npm install
npm run migrate           # creates the tables (the server also applies new migrations on start)
npm run seed              # creates the admin, an optional demo user and 18 sample events
npm run dev               # API on http://localhost:4000
```

The seed script creates the admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. Anyone who registers in the app is a regular user, so the seed script is the only way to make an admin. If `DEMO_USER_EMAIL` and `DEMO_USER_PASSWORD` are set, it also creates a regular user for trying bookings.

**3. Start the frontend**

```bash
cd frontend
npm install
npm run dev               # app on http://localhost:5173
```

Vite forwards `/api` to the backend, so nothing else needs configuring. Optionally, set `VITE_CONTACT_EMAIL` in `frontend/.env` to show a contact email on the Privacy Policy and Terms.

The checks for strong secrets (a `JWT_SECRET` of 32+ characters and an admin password of 12+, neither left at the example value) only run when `NODE_ENV=production`, so the example `.env` works as it is on your machine. Open http://localhost:5173 and register, or log in as the seeded admin or demo user.

## Platform 5 · Tests and the test report

```bash
cd backend && npm test            # needs the tickets_test database
cd frontend && npm test
npm run test:coverage             # in either folder, for a coverage report
```

| Suite | Test files | Tests | Statements | Branches | Lines |
|---|:---:|:---:|:---:|:---:|:---:|
| Backend: Vitest and Supertest against a real PostgreSQL | 11 | **158 passed** | 96.0% | 89.3% | 98.2% |
| Frontend: Vitest and Testing Library | 17 | **128 passed** | 83.1% | 80.8% | 85.2% |

The full output, with every test name and the coverage tables, is in [`docs/test-report`](docs/test-report/README.md). GitHub Actions runs both suites on every push.

The history follows Red, Green, Refactor: the core features were built as a failing-test commit followed by the commit that makes it pass, for example `test(bookings): add failing tests…` then `feat(bookings): implement booking…`.

## Platform 6 · How it works

```mermaid
flowchart LR
  subgraph Browser
    UI["React pages<br/>landing, events, bookings, ticket, profile, admin"]
  end
  subgraph API["Express API"]
    R["routes<br/>parse and respond"] --> S["services<br/>use cases"]
    S --> D["domain<br/>pure booking rules"]
    S --> Repo["repositories<br/>SQL"]
  end
  UI -- "JSON + JWT" --> R
  Repo --> DB[("PostgreSQL<br/>CHECK constraints, foreign keys")]
```

Each layer has one job. Routes only parse input and send responses, services hold the use cases, the domain folder holds the booking rules as pure functions, and repositories hold the SQL. That keeps each piece small enough to test on its own.

**Why seats can't be oversold.** Booking runs in one transaction that locks the event row, so two people buying the last seats are served one after the other:

```mermaid
sequenceDiagram
  autonumber
  participant A as Riya
  participant B as Arjun
  participant API
  participant DB as PostgreSQL
  A->>API: Book 2 tickets
  B->>API: Book 2 tickets
  API->>DB: BEGIN, SELECT event FOR UPDATE (Riya)
  Note over DB: Arjun's request waits for the lock
  API->>DB: 2 seats left, so insert booking and set seats to 0
  API->>DB: COMMIT
  API-->>A: 201 Booked
  API->>DB: SELECT event FOR UPDATE (Arjun)
  API-->>B: 409 Not enough seats
```

A test fires 10 bookings at the last 5 seats at the same moment and checks that exactly 5 succeed.

## Platform 7 · API

All endpoints except register, login and health need an `Authorization: Bearer <token>` header. Prices are in paise (₹1 = 100) and dates are ISO 8601 in UTC.

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | Public | `{ name, email, password, acceptTerms: true }` → `{ user, token }`. Sign-up and log-in share a limit of 50 requests per address in 15 minutes *(extra)* |
| POST | `/api/auth/login` | Public | `{ email, password }` → `{ user, token }`. 429 after 5 wrong passwords in 15 minutes *(extra)* |
| GET | `/api/events` | User | Upcoming events, soonest first |
| GET | `/api/events/search` | User | Query: `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| GET | `/api/events/:id` | User | One event with its description *(extra)* |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update details. Seats change only through add-seats |
| DELETE | `/api/events/:id` | Admin | Refused with 409 if the event has bookings |
| POST | `/api/events/:id/book` | User | `{ "tickets": 2 }` |
| POST | `/api/events/:id/add-seats` | Admin | `{ "seats": 50 }` |
| POST | `/api/events/:id/cancel` | Admin | Cancel an event and its bookings, and notify the people who booked *(extra)* |
| GET | `/api/events/:id/bookings` | Admin | Who booked, with photos *(extra)* |
| GET | `/api/bookings/me` | User | Your bookings with event details, newest first |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel your booking |
| GET | `/api/notifications` | User | Your latest notifications and the unread count *(extra)* |
| POST | `/api/notifications/:id/read` | Owner | Mark one notification read → 204 *(extra)* |
| POST | `/api/notifications/read-all` | User | Mark all read → 204 *(extra)* |
| GET | `/api/users/me` | User | Your profile *(extra)* |
| PATCH | `/api/users/me` | User | Change your photo and contact details. Email and role can't change *(extra)* |
| POST | `/api/users/me/password` | User | `{ currentPassword, newPassword }` → 204 *(extra)* |
| GET | `/api/users/me/export` | User | Download everything stored about you as JSON *(extra)* |
| DELETE | `/api/users/me` | User | `{ password }` → 204. Deletes your account; admins can't *(extra)* |
| GET | `/api/health` | Public | `{ "status": "ok" }` for hosting health checks *(extra)* |

Every error has the same shape, with a stable code the frontend relies on:

```json
{ "error": { "code": "INSUFFICIENT_SEATS", "message": "Only 3 seats are left. Choose 3 or fewer." } }
```

Status codes: 400 for invalid input, 401 when not logged in, 403 for the wrong role or someone else's booking, 404 when not found, 409 when the request conflicts with the current state (duplicate code, not enough seats, event started, already cancelled, event has bookings), and 429 for too many wrong passwords or too many sign-up and log-in requests from one address (with a `Retry-After` header).

## Platform 8 · Design decisions

| Decision | What it buys | The trade-off |
|---|---|---|
| **Row locks** (`SELECT … FOR UPDATE`) around booking and cancelling | No overselling and no double cancels, even under load | Bookings for the same event wait for each other briefly |
| **Price snapshot** at booking time | Changing an event's price never changes existing bookings | The price is stored twice (event and booking) |
| **Money as integers** in paise | No floating-point rounding | Formatting happens in the UI |
| **Injectable clock** | Tests for "has the event started?" are exact and never flaky | One more constructor argument per service |
| **Seats not editable through PUT** | An admin saving an edit can't overwrite seats just booked | Seats change only through add-seats, bookings and cancels |
| **Delete refused when bookings exist** | Every booking stays stored, as the assignment requires | An admin can't remove a mistaken event that has bookings |
| **Plain SQL with `pg`** instead of Prisma, as first planned | The locking queries stay explicit, and there's no generated client | More hand-written mapping code |
| **Vitest** instead of Jest, as first planned | One runner for both apps, with no TypeScript transform setup | Slightly less familiar to some reviewers |
| **No payments** *(extra)*: events link to the organiser's https page instead | The app never touches money or card data | Booking reserves seats; paying happens elsewhere |
| **Photos as small data URLs** *(extra)*, shrunk in the browser | No file storage to run. The API and database accept only PNG, JPEG or WebP under about 50 KB | Not suited to large images |
| **In-memory login throttle** *(extra)* | Simple, and enough for one server | Several servers would need a shared store such as Redis |
| **QR code made in the browser** *(extra)* | No booking data goes to a third-party QR service | Adds one small package to the frontend |
| **Deleted accounts are anonymised, not removed** *(extra)* | Personal details are wiped while past bookings stay stored, as the assignment requires | The row remains, as "Deleted user" |
| **Account check on every logged-in request** *(extra)* | A deleted account's token stops working at once, not after 24 hours | One small database lookup per request |
| **Sounds made with the Web Audio API** *(extra)* | No audio files to download, and a switch to turn them off | They start after your first click, as browsers require |
| **Per-address limit on sign-up and log-in, kept in memory** *(extra)* | Stops one address flooding the auth endpoints, with no extra service to run | Resets when the server restarts, and several servers would need a shared store |
| **No inline scripts** *(extra)*: the theme and splash scripts are files in `public/` | The Content Security Policy can forbid inline scripts, which blocks most XSS that could read the stored token | Two extra small requests on first load |
| **Pages loaded on demand** *(extra)* with `React.lazy` | A smaller first download for the landing page, board and log-in | A short loading train when opening a page for the first time |
| **Sitemap and share links need `VITE_SITE_URL`** *(extra)* | Search engines and link previews get full addresses | Without it, the build skips the sitemap and the share image tag |

Gaps the assignment leaves open (registration fields, how admins are created, search over past events, and so on) are listed with the choice made for each in [`docs/01-document-analysis.md`](docs/01-document-analysis.md#12-ambiguities-and-missing-information). Known limitations, each a deliberate trade-off (the token is kept in `localStorage`, the admin page lists upcoming events only, there's no pagination), are in [`docs/04-validation.md`](docs/04-validation.md#5-known-limitations-accepted-trade-offs).

## Platform 9 · Deploying it

### Option A: everything on Vercel (recommended)

The website and the API deploy together as one Vercel project. The site is served from Vercel's CDN, and the API runs as one serverless function ([`api/index.mjs`](api/index.mjs)) on the same address, so there's no CORS to set up and no `VITE_API_URL` to set.

1. **Import the repository.** In Vercel choose **Add New > Project** and import this repository. Leave **Root Directory** as the repository root; [`vercel.json`](vercel.json) holds the install and build commands.
2. **Add a database.** Open the project's **Storage** tab, add **Neon** (serverless PostgreSQL, free plan) and connect it to the project. Neon adds `DATABASE_URL` for you.
3. **Add the environment variables** under **Settings > Environment Variables**:

   | Name | Value |
   |---|---|
   | `JWT_SECRET` | A long random string, at least 32 characters (for example the output of `openssl rand -hex 32`) |
   | `ADMIN_EMAIL` | The email you'll log in with as admin |
   | `ADMIN_PASSWORD` | At least 12 characters, not the example value |
   | `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD` | Optional: a ready-made user account for reviewers |

4. **Deploy.** The build compiles the API, applies database migrations, creates the admin and the 18 sample events if they're missing, then builds the site. Check `https://<your-app>.vercel.app/api/health`.

The sitemap and link previews use the project's production address automatically. Set `VITE_SITE_URL` only if you use a custom domain.

Two things to know: the API refuses to start, and the build fails, if `JWT_SECRET` or `ADMIN_PASSWORD` is weak; and on serverless the sign-up and log-in limits are counted per running instance, so they're looser than on a single server.

### Option B: API on Render, website on Vercel

1. **API and database on Render.** Choose **New > Blueprint** and pick this repository. [`render.yaml`](render.yaml) creates a PostgreSQL 16 database and the API, and generates `JWT_SECRET`. Render asks for `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 12 characters; the API won't start with a weak one) and `CORS_ORIGIN` (the frontend URL from step 2; enter a placeholder first and update it later). On every start, `npm run start:deploy` applies migrations, creates the admin and sample events if missing, then starts the API. Check `https://<api>.onrender.com/api/health`.
2. **Website on Vercel.** Import the repository, set **Root Directory** to `frontend` and add `VITE_API_URL=https://<api>.onrender.com` and `VITE_SITE_URL=https://<your-app>.vercel.app`. [`frontend/vercel.json`](frontend/vercel.json) sends every path to `index.html` and sets the security headers.
3. Put the Vercel URL into `CORS_ORIGIN` on Render and redeploy the API.

On free plans the Render API sleeps after 15 idle minutes, so the first request can take up to a minute, and a free Render database expires after 30 days.

## Platform 10 · Project structure

```
backend/
  src/
    domain/        business rules (pure functions) and error types
    services/      use cases: auth, events, bookings, profiles
    repositories/  SQL queries
    routes/        HTTP endpoints (thin: parse, call a service, respond)
    middleware/    authentication, roles, validation, rate limits, error handling
    config/        environment settings and the production secret check
    lib/           clock, JWT, passwords, login throttle
    db/            connection pool, transactions, migrations
  tests/           unit and integration tests
frontend/
  public/          favicon, share image, theme and splash scripts
  src/
    components/    tickets, metro map, flaps, modals, filters, footer, error boundary
    pages/         landing, login, register, events, event details, bookings, ticket, profile, admin, legal, 404
    api/           typed API client
    context/       auth and toast state
    hooks/         current time, theme, page titles
api/index.mjs      the API as one Vercel serverless function (deploy option A)
vercel.json        Vercel build, routing and security headers for option A
docs/              planning documents, design system, screenshots, test report
prompts/           AI chat history (see "My AI Usage")
render.yaml        Render Blueprint for the API and database (deploy option B)
```

## Platform 11 · Documentation

The planning trail is in [`docs/`](docs/README.md): the requirement analysis, the project plan, a PRD with a requirement-to-test traceability matrix, a post-build validation audit, and the design system.

## Platform 12 · My AI Usage

### Tools I used

- **Claude** (Anthropic), in a Claude project with access to this folder.

### How I used it

- **Understanding the assignment.** I asked Claude to read the PDF and split it into explicit requirements, open questions and risks before any code was written. The result is in `docs/01-document-analysis.md` to `docs/04-validation.md`. I made the open decisions myself, such as the defaults for each ambiguity.
- **Design.** Claude proposed three visual directions and I chose the "Departures" station theme. After that I steered the look through many rounds of feedback on screenshots: I asked for railway elements, replaced the yellow accent with violet, had the metro lines redrawn, and had the train animation smoothed out.
- **Writing code test-first.** Claude wrote the failing tests and then the code to pass them, one feature at a time, in the Red, Green, Refactor commits in the history. I checked the business rules in the tests against the assignment.
- **Extras.** I asked for features I felt a real booking site needs: printable QR tickets, an event details page, profiles with contact details, an attendee list, login rate limiting and password change. Claude built each one test-first, and I tried them in the browser.
- **Privacy and accessibility.** I asked Claude to check the site against privacy and accessibility basics. It audited what the site stores, wrote the legal pages to match, added sign-up consent, data download and account deletion, moved the fonts off Google's servers, and ran an automated accessibility scan on every page until it came back clean. The legal pages are a sensible starting point, not legal advice.
- **Debugging.** When something broke on my machine, such as a page that said "Something went wrong" because a database column was missing, or a missing package after an update, I sent Claude the screenshot and it found the cause. The missing column led to the server applying migrations on start.
- **Final checks.** Before submitting I asked Claude to check every requirement against the code and run a production-style build. That found a real deploy bug (Render would have skipped TypeScript when building), which it fixed. I also had it review security, speed, error screens and SEO, which added the auth rate limit, the weak-secret check, security headers, on-demand pages, the 404 and crash screens, and page titles. Last, I asked it to rewrite the site's wording so it reads naturally.
- **Reviewing.** I asked Claude to audit the documents against the assignment and the finished code, and to keep this README and the test report in step with what was built.

I made every commit myself. The commits in this repository don't carry a `Co-authored-by` trailer for Claude, so this section and the full chat history in [`prompts/`](prompts/) are the complete record of where AI was used: in practice, almost every commit.

### Reflection

Having AI write the analysis first changed how I built the project. The ambiguities were settled before coding started, so the tests could state each rule precisely. The biggest risk with AI is accepting code without understanding it, so I kept the layers small (domain rules, services, repositories, routes). That made each piece something I could read, explain and check against the assignment. AI also made it cheap to try design ideas and throw away the ones I didn't like, which is how the station theme got its final shape. I'm ready to walk through any part of it in the interview.

---

<p align="center"><sub>End of the line. <a href="#top">Back to the top ↑</a></sub></p>
