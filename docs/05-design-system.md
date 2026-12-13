# Departures — design system for the Event Ticket Booking app

Departures makes the event list look like the split-flap board at a station or stadium gate. Every upcoming event is a row on the board: date, time, event, venue, category code, price and seats left, with each key character printed on its own flap. People already know how to read these boards at a glance, which suits a page whose whole job is "what's on, when, and can I still get in".

The board is the one bold element. Everything around it (forms, My Bookings, admin screens) stays quiet and plain so the board stands out.

## Principles

1. **Colour means status, never decoration.** The board is monochrome. Colour shows up only to say something: yellow means "act here", green means confirmed, orange-red means running out, red means stop.
2. **Flaps hold what people scan.** Dates, times, event codes, seat counts and ticket quantities go on flaps. Sentences never do.
3. **Use station words where they're clearer, not as a gimmick.** "Started" (not "Departed"), "Sold out", "4 left". Use plain English everywhere else.
4. **One motion.** Flaps flip when a value changes. Nothing else animates.

## Voice

- Sentence case, plain verbs, active voice. The button says "Book 2 tickets", and the toast that follows says "Booked 2 tickets for Rock Night Live".
- Errors say what happened and how to fix it: "Only 3 seats are left. Choose 3 or fewer."
- Empty states invite an action: "No events match these filters. Clear filters to see the full board."
- No exclamation marks, no emoji. The only uppercase is the event codes and category codes printed on flaps.

## Themes

| Theme | Ground | Notes |
|---|---|---|
| **Night board** (dark, default) | `board` #22252A charcoal, `panel` #2F333A | The identity: a lit board in a dark hall. |
| **Day board** (light) | `board` #F2F2EE chalk, `panel` white | The flaps stay dark, because they're a physical object. Text and status colours darken to keep contrast. |

Follow `prefers-color-scheme` on the first visit, then remember the choice. The navbar toggle is labelled with the theme it switches to ("Day board" / "Night board"), and the theme is applied in `index.html` before first paint so there is no flash. Components only use tokens, so they never branch on theme.

## Colour

| Token | Night / Day | Job |
|---|---|---|
| `board` | #22252A / #F2F2EE | Page ground |
| `panel` | #2F333A / #FFFFFF | Selected event, forms, modals, toasts |
| `flap` + `flap-text` | #16181C / #2F333A + #F2F2EE | Flap tiles: near-black at night so they stand out on the panel, charcoal by day |
| `signal` | #F7C600 | The only action colour: Book, selected filter, focus ring |
| `go` | #3DD68C | Confirmed, success |
| `hot` | #FF6B4A / #A82F0C | Few seats left, starting soon (text only) |
| `stop` | #E0243B | Delete, cancel booking, errors |
| `platform` | #5AA9FF / #1F5FB8 | Admin area marker and info messages |

Text on `signal` and `go` fills is always `on-signal` charcoal. Text on `stop` is white. Coloured text uses the `*-text` tokens, which change value per theme. Every pair here was checked against WCAG AA (4.5:1 for text). Status is never shown by colour alone: there is always a word as well ("Confirmed", "4 left", "Sold out").

**Category codes**, on three flaps each: Concert `CNC`, Conference `CNF`, Sports `SPT`, Theatre `THR`. They stay monochrome, so the colour stays free for status.

## Typography

| Role | Face | Why |
|---|---|---|
| Board: flaps, dates, times, event names on the board, codes, seat counts, prices | **Martian Mono** 500–600 | Fixed width like real flap characters, so columns line up exactly. Its width axis (75–112.5) lets long event names condense instead of wrapping. |
| Everything else: body, forms, buttons, toasts | **Hanken Grotesk** 400/600 | A plain, open grotesk that stays out of the board's way. |

Both are self-hosted from npm (`@fontsource-variable/martian-mono` and `@fontsource/hanken-grotesk`), so no font request leaves the site.

Scale: `flap-xl` 40 (the booking quantity, the hero date) / `board-title` 28 / `flap` 20 / `board-row` 15 / `body` 16 / `small` 14. Text never goes below 13px.

## Components and pop-ups

- **Flap**: one character on a `flap` tile, `radius-flap`, with a 1px `flap-seam` line across the middle. Words are flaps separated by `space-flap`. Flaps are decorative for screen readers: each flap word carries an `aria-label` with the real value.
- **Board (dashboard)**: a `radius-md` frame on `board` with columns Date · Time · Event (name, venue, code) · Category · Price · Seats · action. Rows are divided by `hairline`. The hovered or keyboard-focused row gets a 3px `signal` marker at its start. Below the `md` breakpoint (768px) each row stacks into a mini-board card, and long event names wrap instead of truncating.
- **Book button**: `signal` fill, `on-signal` text, `radius-sm`, written as "Book". When the event can't be booked, it becomes a disabled outline that says why ("Sold out" or "Started").
- **Booking modal**: a `panel` with a `radius-md` frame and a `signal` top rule 4px thick. The ticket quantity shows on `flap-xl` flaps with − and + buttons either side, and the digits flip as the number changes. The live total sits underneath. The confirm button says "Book 3 tickets".
- **Destructive confirm** (Cancel booking, Delete event): the same modal with a `stop` top rule and a `stop` confirm button that names the action.
- **Toasts**: a `panel` card with a `radius-sm` frame and a 2px outline in the status colour. A single flap tile holds a status glyph (✓, ✕ or i) in `go`, `stop` or `platform`. They sit bottom-right on desktop and full-width at the bottom on mobile. Success and info close after 5 seconds; errors stay until closed.
- **My Bookings**: a smaller board of your bookings. Status is a word in `go-text` or `stop-text`, and cancelled rows drop to `text-muted`. "Cancel" only shows on rows that can still be cancelled.
- **Admin**: same components, marked by a `platform` strip under the navbar that says "Signed in as admin". Admin dialogs (new event, edit, add seats) use a `platform` top rule. The forms are plain Hanken Grotesk forms, and the event code input previews its flaps as you type.
- **Decorative flaps** (the logo, toast glyphs) are hidden from screen readers; meaningful ones (dates, quantities, categories) carry an `aria-label` with the real value.

## Motion

Only one thing moves: when a flap's value changes, it flips. That happens when the board first renders, when the quantity changes in the booking modal, and whenever a flap's value changes after a reload. Each flap takes 120ms. Under `prefers-reduced-motion`, values just change.

## Layout

The page is a top bar (logo, Events, My bookings, Manage events for admins, theme toggle, name, Log out), then the filter bar (name, venue, category, date range, price range), then the board. Content is capped at 1240px and left-aligned. On phones the filters fold behind a "Filters" button so the board shows first.

## Using this in the app (Tailwind)

Define each colour token as a CSS variable on `:root` and under `.dark`. Then map the Tailwind theme colours to the variables (`signal: 'var(--signal)'`, and so on), so classes like `bg-signal text-on-signal` work in both themes. Add the `board` and `sans` font families to the config, and use `font-variant-numeric: tabular-nums` for prices.
