# Test report

Generated with `npm run test:coverage -- --reporter=verbose` in each app. The full output, with every test name and the coverage table, is in [`backend.txt`](backend.txt) and [`frontend.txt`](frontend.txt). The same tests run on every push in GitHub Actions (`.github/workflows/ci.yml`).

| Suite | Test files | Tests | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|
| Backend (Vitest + Supertest, real PostgreSQL) | 11 | 158 passed | 96.0% | 89.3% | 98.1% | 98.2% |
| Frontend (Vitest + Testing Library) | 17 | 128 passed | 83.1% | 80.8% | 81.0% | 85.2% |

## What the backend tests cover

- **Domain rules (unit):** total price, "has started", whole-number ticket counts, who can cancel and when.
- **Auth (integration):** register, login, duplicate emails, role can't be self-assigned, JWT expiry and tampering, admin-only routes.
- **Events (integration):** create, list upcoming, get one event, search by every filter, update, delete (blocked when bookings exist), add seats, unique codes, organiser links and descriptions.
- **Bookings (integration):** seats decrease, invalid counts and overbooking leave seats unchanged, no booking after the start time, price snapshot, owner-only cancellation, no double cancel.
- **Concurrency:** 10 people booking the last 5 seats at once gives exactly 5 bookings and 0 seats; two simultaneous cancels return seats once.
- **Profiles (integration, extra):** read and update your own profile, contact details and the display name built from them, photo rules, email and role never change, the admin attendee list.
- **Security (integration, extra):** login rate limiting with `Retry-After`, the count resetting after a correct login, and changing your password.
- **Hardening (unit and integration, extra):** a per-address limit on sign-up and log-in (429 with `Retry-After`, reopening after 15 minutes, the rest of the API unaffected), `Cache-Control: no-store` on API answers, no `X-Powered-By` header, and the check that refuses weak or example secrets in production.
- **Privacy (integration, extra):** the terms must be accepted at sign-up and the time is recorded, downloading your data, and deleting your account (password required, upcoming bookings cancelled with seats returned, past bookings kept anonymised, old tokens refused at once, admins can't delete themselves).

## What the frontend tests cover

Book button states (sold out, started), filters folding on phones, decorative flaps hidden from screen readers, the booking modal's limits and total, Cancel only on cancellable bookings, route guards, filters, every page with a mocked API (including event details, the printable ticket with its QR code, and the profile's contact details and password forms), the footer links for visitors, travellers and admins, the terms checkbox, downloading your data and deleting your account, focus staying inside dialogs, the skip link, the sound switch and which controls make which sound, the privacy, terms and cookie pages, the landing page for visitors (and the events board for logged-in users at the same address), the 404 page, the crash screen that replaces a blank page, page titles in the browser tab, and the API client.
