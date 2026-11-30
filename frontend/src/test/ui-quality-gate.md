# Tripora UI-Quality Gate — 2026-12-01

User re-emphasis (2026-12-01 00:35 IST, top priority): **the frontend UI must be
ABSOLUTELY PREMIUM on every page.** This gate checks every frontend route for:

- **(a) Distinct layout** — no two pages share a composition (user rule, 2026-12-01
  00:09 IST: every page UNIQUE, no repeated page patterns).
- **(b) Premium look** — clear hierarchy, generous spacing, designed
  loading / empty / error states, no bare unstyled lists or plain
  default-looking screens.

Method: structural scan of all 42 `src/app/**/page.tsx` files (2026-12-01 ~00:40 IST)
plus targeted full reads of every page that shares a composition family with
another page. Page-by-page layout claims in code comments were verified against
the actual JSX — two comments were found to be FALSE (see FAIL-1, FAIL-2).

## Verdict summary

- **42 routes audited. 3 HARD FAILS (repeated compositions), 4 WATCH items
  (same family, partially differentiated), 35 PASS.**
- No page renders a bare unstyled list, a raw `<table>`, or a plain default
  screen. All data-loading pages have designed loading skeletons, empty states
  and error states with retry. All four auth forms disable the submit button
  with a pending label while submitting. No page uses gradients — consistent
  with the locked brand (ink `#0A1E2E`, signal-teal `#0E7490`, paper `#FAF7F2`).

## HARD FAILS — repeated composition (integrator must fix one side of each pair)

### FAIL-1 — Results lists share one pattern
- `src/app/trains/results/page.tsx` — "Rail": journey-strip header, **sticky left
  filter sidebar + results column**, sort controls, `TrainCard` list.
- `src/app/flights/results/page.tsx` — "classic OTA two-column": **sticky left
  filter rail + right result list**, summary bar on top, sort pills above cards.
- Both are the same composition: filter rail left, cards right, sort on top.
  The trains page's own comment claims *"No other Tripora page uses a sidebar
  rail"* — **false**; flights/results uses one too.
- Fix (suggested): give one of them a different composition, e.g. trains/results
  keeps the rail but flights/results moves filters to a top horizontal filter bar
  + summary strip, or vice versa. Do not just restyle colours.

### FAIL-2 — Search pages share one pattern
- `src/app/trains/search/page.tsx` — "Split hero": dark ink hero band
  (`pb-24`), search card overlapping the band edge (`-mt-16`), numbered
  process strip, popular-route chips.
- `src/app/flights/search/page.tsx` — "hero-first": dark ink hero band
  (`pb-24`), large white search console card overlapping the band (`-mt-16`),
  popular-route chips, 3-step "how it works" strip.
- Same section sequence in the same order: ink hero → overlapping card →
  chips → 3-step strip. The trains page adds a 3-stat strip inside the hero and
  the flights page a trust line — cosmetic differences only.
- Fix (suggested): rebuild one search page on a different composition, e.g.
  flights/search as a light page with the search console first and the hero as
  a side panel, or trains/search as a split screen (form left, live route
  preview right) with no overlapping card.

### FAIL-3 — Booking checkouts share one pattern
- `src/app/trains/[id]/book/page.tsx` — "Checkout stepper": 3-step progress
  header, left column that changes per step (passengers → mock payment →
  confirmation), **sticky right fare-summary panel**.
- `src/app/flights/[id]/book/page.tsx` — "stepper wizard": 4-step progress rail,
  left column holds the active step (passengers → seats & extras → payment →
  confirmation), **sticky right rail holds the live fare summary**.
- Same composition: step rail on top, changing step content left, sticky fare
  summary right. Only the step count/content differs.
- Fix (suggested): rebuild one checkout differently, e.g. flights booking as a
  single-column vertical flow with a collapsible fare bar at the bottom, or
  trains booking with the fare summary as a top strip instead of a side rail.

## WATCH — same family, partially differentiated (fix if time allows)

### WATCH-1 — Analytics screens
- `src/app/analytics/page.tsx` — "analytics dashboard": 4 stat cards, monthly
  bar chart, mode-split bar, recent-trips table. Chart-led.
- `src/app/admin/reports/page.tsx` — "Analytics screen": date-range controls,
  headline cards, CSS bar chart of daily bookings, bookings-by-type bars.
- Both are headline-cards + bar-charts. Differentiators: analytics has the
  recent-trips table and mode split; reports has date-range controls and
  revenue. Consider giving reports a different lead element (e.g. lead with the
  date-range + a single large trend chart full-width, no stat-card row).

### WATCH-2 — Person-card grids
- `src/app/travellers/page.tsx` — "People directory": grid of person cards
  (initials avatar, details) on the left + **sticky add/edit form on the right**
  (`lg:grid-cols-[1fr_360px]`).
- `src/app/admin/users/page.tsx` — "Directory cards": grid of person cards with
  initials avatar, role/status chips, enable/disable action; search on top.
- Same card design language (initials avatar + name + meta rows). The sticky
  form rail is the main differentiator for travellers. If the integrator wants
  zero overlap, restyle one card family (e.g. admin users as horizontal rows
  with avatar left and actions right instead of cards).

### WATCH-3 — Ledger rows
- `src/app/food/orders/page.tsx` — "ledger": borderless rows with a bold date
  rail on the left, order detail middle, total + status + actions right; inline
  rating. No cards.
- `src/app/admin/payments/page.tsx` — "Ledger": summary strip computed from
  loaded payments, then compact ledger rows with a left status rail.
- Same ledger-row family; the summary strip + status filter + status rail keep
  payments visually distinct. Lowest-priority watch item.

### WATCH-4 — Narrow centred lookup columns
- `src/app/pnr-status/page.tsx` — "Utility console": narrow centred column
  (`max-w-xl`), oversized 10-digit PNR input as hero, status board below.
- `src/app/flights/check-in/page.tsx` — narrow centred column (`max-w-2xl`),
  vertical 3-step flow (PNR entry → flight & seat review → boarding-pass
  artefact) + baggage strip.
- Same narrow-column family, but check-in's step flow and boarding-pass
  artefact make it read differently. Passing, noted for completeness.

## Redirect-only routes (no UI by design — confirm intentional)
- `src/app/flights/page.tsx` (6 lines) — redirects to `/flights/search`.
- `src/app/trains/page.tsx` (6 lines) — redirects to `/trains/search`.
- Not UI failures, but `/flights` and `/trains` have no landing of their own.
  If the integrator intended a hub/landing for each mode, these need pages;
  if the redirect is intentional, no action.

## PASS — distinct + premium (35 routes)

| Route | Layout (as built) | States |
|---|---|---|
| `src/app/page.tsx` | Home: ink hero + search, alternating white/paper sections, FAQ grid, ink CTA band (9 sections) | n/a (static) |
| `src/app/dashboard/page.tsx` | "Bento": greeting header, 4-stat row, bento grid (next-trip hero + rails) | Skeleton / ErrorState / EmptyState |
| `src/app/live-train/page.tsx` | "Tracking board": progress-rail header, vertical station timeline left, "Right now" panel right | loading / error / empty |
| `src/app/flights/status/page.tsx` | "Split screen": dark ink control panel left, live board right | loading / error / empty |
| `src/app/flights/manage/page.tsx` | Dark ink hero + PNR lookup console, tabbed bookings with expandable e-ticket | loading / error / empty |
| `src/app/bookings/[pnr]/page.tsx` | "Ticket artifact": centred paper ticket, perforated divider, manifest + fare block | Skeleton / error / empty |
| `src/app/food/page.tsx` | 5-step wizard (PNR → station → restaurant → menu → done), cart, veg filter, categories | loading / error / empty |
| `src/app/food/track/page.tsx` | "Tracking console": ink hero band, 5-node progress rail, two-column order summary | loading / error / empty |
| `src/app/complaints/page.tsx` | "Hub": contrasting ink/white option cards + what-happens-next strip | n/a (static) |
| `src/app/complaints/new/page.tsx` | "Split dossier": dark ink panel left, form right | submit pending state |
| `src/app/complaints/track/page.tsx` | "Case dossier": 4-tile fact strip, timeline left, responses + escalation right | loading / error / empty |
| `src/app/support/page.tsx` | "Help centre": ink search hero, 6-tile topic grid filtering FAQs, accordion, contact card | n/a (static) |
| `src/app/planner/page.tsx` | "Budget meter": wide meter card, trip ledger left, mode breakdown + add-trip right | loading / error / empty |
| `src/app/timeline/page.tsx` | "Chronological spine": disruption alerts pinned, events under date headers on a central spine | loading / error / empty |
| `src/app/groups/page.tsx` | Inline create-group form on top, 2-column group-card grid with avatar stacks | loading / error / empty |
| `src/app/(auth)/login/page.tsx` | Split panel: ink brand panel left (benefits list), form right | submit disabled + "Signing in…" |
| `src/app/(auth)/register/page.tsx` | Heading row outside card, 2-column field grid inside card | submit disabled + "Creating account…" |
| `src/app/(auth)/forgot-password/page.tsx` | Centred icon-led composition (mail icon, centred heading) | submit disabled + pending |
| `src/app/(auth)/reset-password/page.tsx` | Centred card with step indicator (link sent → new password) | submit disabled + pending |
| `src/app/admin/page.tsx` | "Command strip": dark ink hero panel with headline numbers, bookings feed left, needs-attention rail right, no table | loading / error / empty |
| `src/app/admin/bookings/page.tsx` | "Journey cards": itinerary cards with route visual (origin ●━━━ destination), fare right | loading / error / empty |
| `src/app/admin/complaints/page.tsx` | "Support inbox": master-detail split (list left, selected complaint + reply thread right) | loading / error / empty |
| `src/app/admin/food/page.tsx` | "Kitchen ops board": orders grouped into status columns (Received → Preparing → Out for delivery → Delivered) | loading / error / empty |
| `src/app/admin/refunds/page.tsx` | "Decision queue": decision cards with big amount, reason front and centre, approve/reject inline | loading / error / empty |
| `src/app/admin/settings/page.tsx` | "Config panels": grouped read-only panels (providers, feature flags, security) | loading / error / empty |
| `src/app/admin/audit-logs/page.tsx` | "Timeline feed": vertical chronological feed with rail and dots | loading / error / empty |
| `src/app/admin/users/page.tsx` | "Directory cards": person-card grid with initials avatar + role/status chips (see WATCH-2) | loading / error / empty |
| `src/app/admin/payments/page.tsx` | "Ledger": summary strip + compact ledger rows with left status rail (see WATCH-3) | loading / error / empty |
| `src/app/admin/reports/page.tsx` | "Analytics screen": date-range controls, headline cards, CSS bar charts (see WATCH-1) | loading / error / empty |
| `src/app/analytics/page.tsx` | "Analytics dashboard": 4 stat cards, monthly bar chart, mode-split bar, recent-trips table (see WATCH-1) | loading / error / empty |
| `src/app/travellers/page.tsx` | "People directory": person-card grid left + sticky form right (see WATCH-2) | loading / error / empty |
| `src/app/trains/search/page.tsx` | "Split hero" (see FAIL-2) | form page |
| `src/app/trains/results/page.tsx` | "Rail" (see FAIL-1) | skeleton / error / empty |
| `src/app/flights/search/page.tsx` | "Hero-first" (see FAIL-2) | form page |
| `src/app/flights/results/page.tsx` | "Classic OTA two-column" (see FAIL-1) | skeleton / error / empty |
| `src/app/trains/[id]/book/page.tsx` | "Checkout stepper" (see FAIL-3) | loading / error / empty |
| `src/app/flights/[id]/book/page.tsx` | "Stepper wizard" (see FAIL-3) | loading / error / empty |

Note: the last six rows appear in both tables — they PASS criterion (b)
(premium, with designed states) but FAIL criterion (a) (repeated composition).

## Minor notes for the integrator
- `src/app/food/page.tsx` (5-step wizard, 460 lines) has no `LAYOUT:` comment
  while every other non-auth page documents its layout. Add one for
  consistency (suggested: "Stepper wizard — PNR → station → restaurant →
  menu → done").
- Two layout comments make claims the code contradicts: trains/results
  ("No other Tripora page uses a sidebar rail") and trains/search ("No other
  Tripora page uses a dark hero [band]" — flights/search uses the same dark
  hero band). Fix the pages, then fix the comments.
- No visual (rendered-screenshot) check was possible in this environment — the
  gate is code-structural only. A rendered check in a real browser is still
  needed before calling the UI "verified premium": run `npm run build` +
  `npm start`, screenshot every route at desktop + mobile widths, and confirm
  spacing/hierarchy by eye.
