# Test report

Generated with `npm run test:coverage` in each app. The full verbose output, with every test name and the coverage table, is in [`backend.txt`](backend.txt) and [`frontend.txt`](frontend.txt). The same tests run on every push in GitHub Actions (`.github/workflows/ci.yml`).

| Suite | Test files | Tests | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|
| Backend (Vitest + Supertest, real PostgreSQL) | 6 | 96 passed | 96.9% | 90.6% | 98.1% | 98.3% |
| Frontend (Vitest + Testing Library) | 9 | 65 passed | 86.0% | 80.2% | 79.9% | 88.7% |

## What the backend tests cover

- **Domain rules (unit):** total price, "has started", whole-number ticket counts, who can cancel and when.
- **Auth (integration):** register, login, duplicate emails, role can't be self-assigned, JWT expiry and tampering, admin-only routes.
- **Events (integration):** create, list upcoming, search by every filter, update, delete (blocked when bookings exist), add seats, unique codes.
- **Bookings (integration):** seats decrease, invalid counts and overbooking leave seats unchanged, no booking after the start time, price snapshot, owner-only cancellation, no double cancel.
- **Concurrency:** 10 people booking the last 5 seats at once gives exactly 5 bookings and 0 seats; two simultaneous cancels return seats once.

## What the frontend tests cover

Book button states (sold out, started), filters folding on phones, decorative flaps hidden from screen readers, the booking modal's limits and total, Cancel only on cancellable bookings, route guards, filters, every page with a mocked API, and the API client.
