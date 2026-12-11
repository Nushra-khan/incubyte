# Phase 4 — Validation Against the Assignment

## 1. ✅ Resolved: AI co-author policy

**Decision (2026-12-10): Follow the assignment (option 1).** The developer is always the commit author. Every AI-assisted commit ends with two blank lines followed by `Co-authored-by: Claude <AI@users.noreply.github.com>`, the format the PDF shows. Commits written entirely by hand get no trailer.

### Background

| Assignment says [REQ] | You said |
|---|---|
| "For **every** commit where you used an AI tool … you **must** add the AI as a co-author" (`Co-authored-by: AI Tool Name <AI@users.noreply.github.com>`, after two blank lines). Also: README "My AI Usage" and unedited `prompts/` history. | Rule 9: "NEVER add Claude as contributor or collaborator in GitHub commits." |

**Why it matters:** the assessment labels AI transparency "Important". The reviewers will see
from `prompts/` that Claude was used; commits without the trailer would then contradict the
history and could be read as hiding AI use.

**Options**
1. **Follow the assignment** *(my recommendation)*: on AI-assisted commits, add the trailer
   exactly as the PDF shows, naming the tool (e.g. `Co-authored-by: Claude <AI@users.noreply.github.com>`).
   You remain the commit **author**; the trailer only records assistance. Purely hand-written commits get no trailer.
2. **Keep rule 9**: write the code yourself, use Claude only for planning/review, and state that in
   "My AI Usage". Any commit containing AI-generated code would still require the trailer per the PDF.
3. **Keep rule 9 strictly while using Claude for code** — not recommended; it breaks an explicit requirement.

Until you decide, I will not make any commits. (Either way, I will never set Claude as the git
author, and I won't add the session's default `Co-Authored-By: Claude Opus…` line.)

**Also note:** this planning conversation is itself an AI session for the assessment, so its
export belongs in `prompts/` unedited.

## 2. Requirement traceability (assignment → plan)

| Assignment item | Covered by | Status |
|---|---|---|
| Backend tech from allowed list | Node.js/TS + Express | ✅ |
| Real DB, not in-memory | PostgreSQL | ✅ |
| Register / login | FR-1, FR-2 | ✅ |
| JWT-secured endpoints | FR-3, FR-4 | ✅ |
| 11 endpoints, exact paths | API table (plan §9) | ✅ |
| Event fields (id, code, name, venue, category, date/time, price, seats) | Schema + FR-6 | ✅ |
| Unique event code (create & update) | FR-7, FR-10, DB UNIQUE | ✅ |
| Ticket count rule + seats unchanged on reject | FR-14, atomic update | ✅ |
| No past-event booking | FR-15 | ✅ |
| Booking record fields + price snapshot | FR-16, schema | ✅ |
| Cancellation (owner, before start, cancelled status, seats returned, not twice) | FR-18 | ✅ |
| SPA in HTML5/CSS3/Tailwind/React | Frontend stack | ✅ |
| Register/login forms, dashboard, search/filter | FR-19–21 | ✅ |
| Book button w/ quantity, disabled when sold out/started | FR-22 | ✅ |
| My Bookings + Cancel where cancellable | FR-23 | ✅ |
| Admin add/update/delete events, add seats UI | FR-24 | ✅ |
| Appealing, responsive design | FR-25, UI section | ✅ |
| TDD, Red-Green-Refactor in history | Testing strategy, build order | ✅ (process discipline — see risks) |
| Clean code, SOLID, documented | Layered architecture | ✅ |
| Frequent descriptive commits | PRD §15 | ✅ |
| AI co-author trailers | §1 decision | ✅ Follow the assignment |
| README: explanation, setup, screenshots, My AI Usage | PRD §15 | ✅ planned |
| Test report | Testing §11 | ✅ planned |
| `prompts/` folder, unedited | PRD §15 | ✅ planned (export this chat too) |
| Fresh repo, first commit after receipt | PRD §15 | ✅ (`C:\incubyte` is currently empty) |
| Optional deployment | P2 | ✅ optional |

**Missing requirements found:** none in scope, apart from the co-author decision. Ambiguities
are resolved with defaults (`01 §12`) that you should confirm.

## 3. Unnecessary features check

| Item in plan | Verdict |
|---|---|
| Admin seed script | **Keep** — without it no admin can exist (assignment gives no way). |
| Atomic updates / CHECK constraints | **Keep** — directly protects the "seats must not change" rule. |
| Uniform error format | **Keep** — supports "clear error" requirements; low cost. |
| Docker Compose (DB only) | **Keep** — simplest reliable local setup. Drop if you choose SQLite. |
| CI workflow | Keep (cheap), but P1 — skip if time is short. |
| TanStack Query | **Optional** — drop if you'd rather explain plain fetch. |
| `cancelledAt` column | Optional; harmless audit field. Remove if you want the schema to mirror the PDF exactly. |
| OpenAPI, rate limiting, pagination, Playwright | P2 only; skip without penalty. |
| Not included: payments, emails, seat maps, refresh tokens, images | Correctly excluded. |

## 4. Technical risks

| Risk | Impact | Mitigation |
|---|---|---|
| Race conditions on seats (overselling, double cancel) | Violates core rules | Conditional `UPDATE … WHERE seats >= n` + transactions; concurrency test |
| Time-dependent rules make tests flaky | Unreliable suite | Inject `Clock`; use fixed timestamps in tests |
| Time zone mismatch between UI "started" and server | Button enabled but server rejects (or vice versa) | UTC everywhere; server is authority; UI shows server error |
| Float money errors | Wrong totals | Integer minor units |
| Route conflict `/events/search` vs `/events/:id` | Search returns 404 | Declare search route first; integration test |
| Prisma + Postgres setup on Windows | Setup friction for you and reviewers | Docker Desktop for DB; or fall back to SQLite (Prisma supports both with one config change) |
| TDD history looks fake (tests and code in one commit) | Hurts a key evaluation criterion | Commit at Red, then Green, then Refactor; never squash |
| Editing/summarising AI exports | "May lead to immediate rejection" | Export raw; only redact secrets/paths |

## 5. Architectural weaknesses (accepted trade-offs)

- **JWT in localStorage** is XSS-exposed; accepted for simplicity and to match "token-based". No token revocation on logout (client-side delete only).
- **No pagination**: lists grow unbounded; fine for kata scale.
- **Single process, no cache**: adequate; adding Redis would be overengineering.
- **Delete blocked when bookings exist** means admins can't remove an event that sold tickets. If you prefer, alternative is cascade (loses booking records) or soft-delete (adds scope). Needs your call (A12).

## 6. Implementation challenges to plan for

1. Writing integration tests against a real DB (setup/teardown, isolation) — do this in milestone 1 so every later feature can be test-first.
2. Expressing booking and cancellation as single transactions with clear error reasons when 0 rows update.
3. Keeping commits small enough to show Red → Green → Refactor.
4. Frontend role-aware routing and state refresh after book/cancel/add-seats.
5. Making the UI genuinely polished on mobile within the time budget.
6. Producing screenshots and the test report at the end — budget time for it.

## 7. Decisions needed from you before implementation

1. ~~AI co-author policy~~: decided, follow the assignment (§1).
2. **Backend stack:** Node.js/TS + Express (recommended) vs Python/FastAPI — pick what you can defend in the interview.
3. **Database:** PostgreSQL via Docker (recommended) vs SQLite (zero setup).
4. **Ambiguity defaults** in `01-document-analysis.md §12`, especially A5 (search past events), A10 (PUT can't edit seats), A12 (delete with bookings).
