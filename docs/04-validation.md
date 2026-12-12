# Phase 4 — Validation

**Status:** Post-build audit, 11 Dec 2026. The first version of this document checked the *plan* against the assignment before any code existed. This version checks the *finished system* against the assignment, line by line, and records what is left.

## 1. Decisions taken

| Decision | Outcome | Where it's recorded |
|---|---|---|
| AI co-author trailer vs. the developer's own "never credit Claude" rule | **Follow the assignment.** The developer authors every commit; AI-assisted build commits end with `Co-authored-by: Claude <noreply@example.com>` (the PDF's sample address belongs to a real GitHub user); the first commit and the last two have none | `01 §11` |
| Backend stack | Node.js + TypeScript + Express 5 | `02 §6` |
| Database | PostgreSQL 16 (Docker Compose or local) | `02 §6` |
| Visual direction | "Departures" split-flap board, chosen from three proposals | `05-design-system.md` |
| 21 ambiguities in the assignment (registration fields, admin creation, search scope, seat edits, deleting booked events, …) | Each decided and tested | `01 §12` |

Nothing is waiting on a decision.

## 2. Requirement coverage

Every explicit requirement in the assignment maps to code and to at least one test; the full matrix is in `03-PRD.md §16`. Summary:

| Area | Requirements | Status |
|---|---|---|
| Backend tech, real database, auth | 4 | ✅ |
| Endpoints | 11 | ✅ exact paths and methods |
| Event fields | 8 | ✅ |
| Business rules | 5 | ✅ incl. concurrency tests |
| Frontend features | 7 | ✅ |
| Design (appealing, responsive) | 1 | ✅ screenshots at desktop and phone width, both themes |
| Process (TDD, clean code, git, AI policy) | 4 | ✅ |
| Deliverables | 6 | ✅ except `prompts/` export (developer) and optional deployment |

### Still to do before submitting

1. **Export every AI chat into `prompts/`** exactly as the tool saves it. Only the developer can do this, and the assignment says edited or summarised history may lead to rejection. Redact only credentials, personal information and local paths.
2. **Review the "My AI Usage" section** in the README. It was drafted from this project's history in the developer's voice; every statement must be true for them.
3. **Optional:** deploy for brownie points. `render.yaml` and `frontend/vercel.json` are in the repo, the production start path was run against an empty database, and the README lists the steps.
4. **Submit** the public repo link, or a bundle: `git bundle create <full-name>.bundle --all` then `git bundle verify <full-name>.bundle`.

## 3. Scope check (nothing unnecessary)

| Built beyond the letter of the assignment | Keep? | Reason |
|---|---|---|
| Admin seed script | Yes | Without it no admin can exist. |
| Row locks, `CHECK` constraints, concurrency tests | Yes | They protect the "seats must not change" and "cannot be cancelled twice" rules. |
| One error format with stable codes | Yes | Makes every "clear error" requirement consistent and testable. |
| `cancelled_at` column | Yes | Small audit field; no behaviour depends on it. |
| `GET /api/health` | Yes | Needed by hosting platforms; not part of the domain. |
| Day / Night themes | Yes | Part of "appealing, great UX"; zero backend cost. |
| GitHub Actions CI | Yes | Proves the test report is reproducible. |
| Not built: payments, emails, seat maps, refresh tokens, images, pagination, rate limiting | — | Not required; each would add risk without serving a requirement. |

## 4. Risks and how they were handled

| Risk | Status | How |
|---|---|---|
| Overselling or double cancellation under concurrent requests | ✅ Mitigated | `SELECT … FOR UPDATE` in transactions; tests fire 10 bookings at 5 seats and 2 cancels at once. |
| Flaky time-based tests | ✅ Mitigated | Injected `Clock`; tests set exact instants. |
| Floating-point money | ✅ Mitigated | Integer paise everywhere; UI converts at the edges. |
| `/events/search` captured by `/events/:id` | ✅ Mitigated | Route order + tests. |
| Time zones | ✅ Mitigated | `timestamptz`, offset required on input, UTC out, local display. |
| TDD history looking staged | ✅ Mitigated | Separate Red, Green and Refactor commits, never squashed. |
| Windows setup friction | ✅ Reduced | Pure-JS bcryptjs; Docker Compose optional with SQL for a local Postgres. |
| Reviewer can't run the tests | ✅ Reduced | CI runs both suites on every push; full output in `docs/test-report/`. |
| AI history edited or incomplete | ⏳ Open | Developer to export every session unedited. |

## 5. Known limitations (accepted trade-offs)

Be ready to explain these in the interview; each was a deliberate choice.

- **Token in `localStorage`.** Simple and matches "token-based auth", but readable by injected scripts. No server-side revocation: logging out deletes the token in the browser and it expires after 24 h. Improvement: HttpOnly cookie + CSRF token, or short-lived tokens with refresh.
- **No rate limiting** on login or registration. Improvement: `express-rate-limit` on `/api/auth/*`.
- **Admin page shows upcoming events only**, because it reuses `GET /api/events`. Past events (and their bookings) stay in the database and are reachable through the API, but not listed in the UI. Improvement: an admin listing endpoint with a "past events" filter.
- **Buttons use the browser clock.** If a device clock is wrong, a Book button may look enabled; the server still refuses with a clear message.
- **No pagination.** Fine for kata-sized data; the `starts_at` index keeps queries fast as data grows.
- **Fixed categories.** Adding one needs a migration (`ALTER TYPE … ADD VALUE`).
- **No email verification or password reset.** Not required.
- **Commit trailers.** Git collapses the two blank lines the PDF shows into one; the trailer itself is intact and recognised by GitHub. The first commit (planning docs) and the last two (docs audit, deploy setup) were AI-assisted but have no trailer, which departs from the assignment's AI policy; the README says so openly.
- **Default secrets in `.env.example`** (`JWT_SECRET`, `ADMIN_PASSWORD`) are placeholders and must be changed in any real deployment.

## 6. Architecture review

| Question | Answer |
|---|---|
| Where do the business rules live? | `backend/src/domain/bookingRules.ts`, pure functions with unit tests. Services call them; routes never contain rules. |
| What stops a rule from being bypassed? | The service is the only path to the data, the database constraints back it up, and the frontend checks are convenience only. |
| How is it testable? | `createApp({ clock })` injects time; services receive repositories and a transaction runner; integration tests use the real database. |
| What would change at scale? | Pagination, caching the public list, rate limiting, a job to archive past events, and moving the token to HttpOnly cookies. The layering means none of these touch the domain rules. |

## 7. Likely interview questions

- Why lock the row instead of a conditional `UPDATE … WHERE seats >= n`? (Both are atomic; the lock keeps the rule in one tested domain function and gives exact error reasons.)
- Why 409 for too many tickets but 400 for `tickets: 0`? (Valid request that conflicts with current state vs. invalid input.)
- Why can't PUT change seats? (A stale admin form could erase seats booked a moment earlier.)
- Why refuse deleting an event with bookings? ("Every successful booking must be stored.")
- How did you use AI, and how did you check its output? (See README "My AI Usage" and the `test:` → `feat:` commit pairs.)
