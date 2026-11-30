# Tripora — Testing & Verification Checklist

Owner: **Worker 12 — QA & Verification**. Tests live in `backend/src/test/**` and
`frontend/src/test/**`. This file is the verification checklist + the API contract
the tests are written against. The contract below was **verified against the
landed code on 2026-12-01** (controllers, services, DTOs read directly).
Where SPEC.md and the landed code disagree, the **landed code wins for the
tests** and the disagreement is listed in §8 for the integrator to reconcile.
If implementation and contract disagree, the contract in this file wins and the
implementation must change (or the contract must be updated here first, with the
coordinator's sign-off).

## 1. How to run

```bash
# Backend (Maven 3.8.7 + Java 21; installed in this VM on 2026-12-01)
cd backend
mvn -B test

# Frontend contract check (zero dependencies, plain Node)
node frontend/src/test/contract-check.mjs
# (run from frontend/) node src/test/contract-check.mjs

# Frontend build (run npm install first if node_modules is absent)
cd frontend
npm install
npm run build
```

## 2. API contract the tests assume (verified against landed code)

| Item | Contract (landed code) |
|---|---|
| Envelope (all responses) | `{"success": true/false, "message": "...", "data": {...} \| null, "timestamp": "..."}` (`com.tripora.common.ApiResponse`) |
| Auth | JWT in `Authorization: Bearer <token>`; register/login return `data {token, tokenType:"Bearer", user:{id, name, email, role, emailVerified, phone, createdAt}}` |
| Roles | `USER`, `ADMIN`; admin routes under `/api/admin/**` require `ADMIN` |
| Registration | `POST /api/auth/register` `{name, email, password (8–72 chars)}` → **201**; duplicate email → **409 REQUIRED** (code currently returns 400 — see §7.1); invalid payload → **400** with envelope; response never echoes the password |
| Login | `POST /api/auth/login` `{email, password}` → **200** + token; wrong password / unknown email → **401** |
| Profile | `GET /api/users/me` → **200** with token, **401** without (see §7.2 — code returns 403 today) |
| Train search | `GET /api/trains/search?from=NDLS&to=BPL&date=YYYY-MM-DD&class=3A` → **200**, `data[]` of TrainSummaryDto `{trainId, trainNumber, trainName, sourceCode, destinationCode, departureTime, arrivalTime, durationMinutes, classes[]:{travelClass, status AVL/RAC/WL, fare, ...}, demo:true}`. Missing params → **400** (Spring default body, no envelope). Past date → **400** envelope. Unknown station → **404**. from == to → **400** |
| Stations | `GET /api/trains/stations?query=` → **200**, non-empty once seeded |
| Train detail | `GET /api/trains/number/{number}` → **200** / **404**; `GET /api/trains/{id}/availability?date=&class=` → **200** |
| Live status | `GET /api/trains/{number}/live?date=` → **200**, LiveStatusDto `{trainNumber, trainName, journeyDate, status, currentStationCode, nextStationCode, delayMinutes, platform, progressPercent, demo:true, ...}` (simulated demo position, NOT GPS); unknown train → **404** |
| Train booking | `POST /api/train-bookings` `{trainId, journeyDate, travelClass, passengers:[{name, age, gender:"M"\|"F"\|"OTHER", berthPreference, foodPreference}]}` + **required** `Idempotency-Key` header → **201** (new, PENDING, 15-min hold), `data {bookingId, pnr ("DEMO"+10 digits), status, holdExpiresAt, totalFare, demo:true}`. Same key replayed → same `bookingId`/`pnr` (200/201), no second booking. Different keys → different bookings. Missing key → **400**. Max 6 passengers; ≤120 days ahead; train must run that weekday |
| Train booking read/cancel | `GET /api/train-bookings`, `GET /api/train-bookings/{pnr}` → **200** / **404**; `POST /api/train-bookings/{pnr}/confirm` → CONFIRMED; `POST /api/train-bookings/{pnr}/cancel` → **200**, `status CANCELLED`, `refundStatus INITIATED` (see §8 — brief said REQUESTED); `GET /api/train-bookings/{pnr}/refund-status` → `{pnr, bookingStatus, refundAmount, refundStatus, timeline, demo}` |
| Flight search | `GET /api/flights/search?origin=DEL&destination=BOM&date=...&tripType=ONE_WAY\|ROUND_TRIP&returnDate=&cabin=ECONOMY&passengers=1` → **200**, `data {outbound:[FlightDto], inbound:[...]\|null, provider, demo, message}`. FlightDto `{id, flightNumber, airlineCode, airlineName, originCode, destinationCode, departure, arrival, durationMinutes, basePrice, fares[], demo}`. Missing origin/destination → **400** (Spring default body). Unknown route → **200** + empty outbound |
| Airports | `GET /api/flights/airports?q=` → **200**, non-empty (mock: DEL/BOM/BLR/MAA/HYD/CCU) |
| Flight booking | `POST /api/flight-bookings` + Idempotency-Key; `GET /api/flight-bookings`; `GET /api/flight-bookings/{pnr}`; `POST /api/flight-bookings/{pnr}/cancel`; `GET /api/flights/{id}/status`; `GET /api/flights/{pnr}/checkin` |
| Payment webhook | `POST /api/payments/webhook`, Razorpay-style JSON body, header `X-Razorpay-Signature` = HMAC-SHA256(raw body, secret from `razorpay.webhook.secret`). Bad/missing signature → **400**. Valid signature on `payment.captured` → **200** with `data {verified:true, event, orderId, paymentUpdated}` even for unknown order; replay → **200** (see §7.3 — webhook is not permitAll yet) |
| Food | `GET /api/food/stations?pnr=`, `GET /api/food/restaurants?station=`, `GET /api/food/restaurants/{id}/menu`, `POST /api/food/orders`, `GET /api/food/orders`, `GET /api/food/orders/{id}` |
| Complaints | `POST /api/complaints` (multipart), `GET /api/complaints`, `GET /api/complaints/{number}`; admin: `GET /api/admin/complaints`, `PATCH /api/admin/complaints/{number}`, `POST .../close|escalate|resolve` |
| Security | `GET /api/admin/users`, `GET /api/admin/dashboard` as USER → **403**, without token → **401** (see §7.2). Tampered/garbage JWT → **401** (see §7.2). Cancelling another user's booking → **403** (or 404) |
| Admin (landed) | `GET /api/admin/users`, `PUT /api/admin/users/{id}/disable|enable`, `GET /api/admin/bookings`, `GET /api/admin/refunds`, `PUT /api/admin/refunds/{id}/process|complete|reject`, `GET /api/admin/payments`, `GET /api/admin/reports/summary`, `GET /api/admin/audit-logs` |

### Assumptions / alignment items (backend worker must confirm)
1. Main class in package `com.tripora` (`TriporaApplication`) — tests live in the same package so `@SpringBootTest` finds it. ✓ verified.
2. Test profile (`application-test.properties`): H2 in-memory, `ddl-auto=create-drop`, Flyway off. JWT props used by the app are `app.jwt.secret` / `app.jwt.expiration-ms` (supplied here; `jwt.*` aliases also supplied harmlessly).
3. Webhook secret property: `razorpay.webhook.secret` (alias `app.payment.webhook-secret`) — matches `RazorpayTestProvider` (`${razorpay.webhook.secret:${app.payment.webhook-secret:}}`). ✓ verified.
4. `DataSeeder` must run under the `test` profile too (stations/trains/flights/airports seeded, incl. NDLS→BPL trains 12002/12951/... and DEL→BOM flights). **NO seeder exists yet — see §7.4.**
5. Admin positive tests (ADMIN login → 200 on `/api/admin/**`) are **not** in the automated suite — they need seeded admin credentials (SPEC: admin@tripora.in / Admin@1234). Record them here once the seeder lands.
6. Train search/booking tests pick the train + class from a live search result for the test date, so they stay valid whatever the seed data is (as long as NDLS→BPL has ≥1 train running that weekday).

## 3. Automated test inventory

| File | Tests |
|---|---|
| `backend/src/test/java/com/tripora/BaseIntegrationTest.java` | Shared helpers: register/login, envelope assertions, auth header |
| `backend/src/test/java/com/tripora/AuthTests.java` | register 201 + token/user shape, duplicate 409 (§7.1), login 200 + JWT, wrong password 401, unknown email 401, invalid payload/email 400, profile 401 (§7.2) / 200 |
| `backend/src/test/java/com/tripora/TrainSearchTests.java` | search returns seeded trains + availability (§7.4), class filter, missing params 400, past date 400, unknown station 404, from==to 400, stations list + autocomplete (§7.4), train by number 200 (§7.4) / 404, availability, live status 200 (§7.4) / 404 |
| `backend/src/test/java/com/tripora/TrainBookingTests.java` | create 201 PENDING + DEMO PNR (§7.4), same idempotency key → same booking (no double booking), different keys → different bookings, missing key 400, confirm → CONFIRMED, get by PNR 200 / 404, cancel → CANCELLED + refund INITIATED, refund-status endpoint, no-auth 401 (§7.2) |
| `backend/src/test/java/com/tripora/FlightSearchTests.java` | one-way + round-trip search (mock provider, no seed needed), missing params 400, origin==destination 400, unknown route 200 empty, airports list + autocomplete, flight detail by id |
| `backend/src/test/java/com/tripora/PaymentWebhookTests.java` | bad signature 400, missing signature 400, good signature 200 verified, replay idempotent 200 (all §7.3) |
| `backend/src/test/java/com/tripora/SecurityTests.java` | admin as USER 403, admin unauthenticated 401 (§7.2), admin overview as USER 403, train-bookings list unauthenticated 401 (§7.2), tampered/garbage JWT 401 (§7.2), cross-user cancel 403/404 (§7.4) |
| `backend/src/test/resources/application-test.properties` | H2 + JWT/webhook test secrets (test-only values) |
| `frontend/src/test/contract-check.mjs` | Zero-dep Node script: every `/api/...` path used by frontend must exist as a backend mapping (method-aware, path params normalised); exit 1 on any missing endpoint. Current result: **84 backend mappings, 53 frontend usages, 37 matched, 16 missing** — see §5 |

## 4. End-to-end journey checklist (run live after deploy)

| # | Journey | Expected result |
|---|---|---|
| 1 | Register a new user (valid details) | 201, welcome state, no password echoed |
| 2 | Register with the same email again | 409 with a clear message (§7.1) |
| 3 | Login with correct credentials | 200, JWT issued, redirected to dashboard |
| 4 | Login with wrong password | 401, clear error, no token |
| 5 | Train search NDLS → BPL, +7 days | Results list with per-class fare + AVL/RAC/WL; DEMO badge visible on demo data |
| 6 | Train booking (1 passenger, class from search) with mock payment | 201 PENDING, DEMO PNR shown, booking appears in dashboard; PNR is visibly DEMO-format, not a real IRCTC PNR |
| 7 | Re-submit the same booking (same idempotency key) | Same booking returned; no duplicate in history |
| 8 | Dashboard | Upcoming trip listed; past trips, refunds, notifications visible |
| 9 | PNR status lookup (booked PNR) | Correct train, date, class, status |
| 10 | PNR status lookup (random PNR) | Clear "not found" state, no crash |
| 11 | Live train tracking (booked train) | Current station, next station, ETA/delay, progress; DEMO-labelled (simulated, not GPS) |
| 12 | Food order via PNR → pick station → restaurant → cart → checkout | Order placed, tracking states progress, order in history |
| 13 | Food order with veg-only filter | Only veg items shown |
| 14 | Raise a complaint (category + text + image) | Unique complaint number issued; status trackable |
| 15 | Flight search DEL → BOM one-way | Results with fare families (baggage/cancel/change per fare); DEMO badge where test data |
| 16 | Flight booking (round-trip) | E-ticket shown, booking in dashboard, cancel → refund initiated |
| 17 | Flight status / check-in help | Terminal/gate info shown or honest "not available" state |
| 18 | Budget planner + travel timeline | Timeline merges train + flight bookings; budget totals match bookings |
| 19 | Group travel (add co-traveller, shared trip) | Shared trip visible to members; permissions respected |
| 20 | Admin login | Admin panel accessible; USER accounts get 403 on admin routes |
| 21 | Admin: users, bookings, food orders, complaints, refunds | Lists load, filters/pagination work, complaint response updates status |
| 22 | Admin: reports/analytics | Counts match the data created in steps 6/12/14/16 |
| 23 | Forgot password → reset link → new password login | Reset works; old password stops working |
| 24 | Logout → protected page | Redirected to login; old token rejected |
| 25 | Mobile viewport (390px) | Search widget, result cards, dashboard usable; no horizontal overflow |

## 5. Frontend ↔ backend contract check (run 2026-12-01 ~00:40 IST)

`node frontend/src/test/contract-check.mjs` → **exit 1: 84 backend mappings, 53 frontend usages, 37 matched, 16 missing.** All 16 are real gaps (hand-verified against the controllers):

| # | Frontend call | Problem |
|---|---|---|
| 1 | `GET /api/food-orders` (dashboard) | Backend has `GET /api/food/orders` — dashboard uses the wrong path |
| 2 | `POST /api/flights/{id}/checkin` (check-in page) | Backend has `GET /api/flights/{pnr}/checkin` — wrong method + wrong id type |
| 3 | `GET /api/auth/me` (lib/auth.tsx, admin/api.ts) | Backend has `GET /api/users/me`; SPEC says `/api/auth/me` — pick one, fix the other side |
| 4 | `GET /api/admin/overview` | No backend endpoint (SPEC requires it) |
| 5 | `PUT /api/admin/users/{id}/status` | Backend has `PUT .../disable` and `.../enable` |
| 6 | `GET /api/admin/food-orders` | No backend endpoint |
| 7 | `PUT /api/admin/food-orders/{id}/status` | No backend endpoint |
| 8 | `PUT /api/admin/complaints/{id}` | Backend has `PATCH /api/admin/complaints/{number}` (+ close/escalate/resolve) |
| 9 | `PUT /api/admin/refunds/{id}` | Backend has `PUT .../process`, `.../complete`, `.../reject` |
| 10 | `GET /api/admin/settings` | No backend endpoint |
| 11 | `GET /api/admin/config` | No backend endpoint |
| 12–15 | `GET/POST /api/bookings/trains/{id}`, `/api/bookings/flights/{id}`, `.../cancel` (admin/api.ts) | Admin UI uses SPEC paths; backend uses `/api/train-bookings`, `/api/flight-bookings` |
| 16 | `GET /api/auth/me` (lib/auth.tsx) | Same as #3 (second call site) |

**Re-run 2026-12-01 ~01:30 IST:** exit 1: 84 backend mappings, 52 frontend usages,
37 matched, **15 missing** — #2 (`POST /api/flights/{id}/checkin`) is RESOLVED
(backend or frontend changed since 00:40); the other 15 remain exactly as listed
above. Full output: `/tmp/tripora-contract2.txt`.

## 6. Honesty / demo-labelling checklist (must pass before delivery)

- [ ] Every train/flight/food result sourced from mock or Duffel test data carries a visible **"DEMO"** badge.
- [ ] No PNR, ticket, payment or confirmation is presented as real IRCTC/airline inventory (PNRs are `DEMO` + 10 digits).
- [ ] No fake statistics, user counts, or testimonials anywhere in the UI.
- [ ] "Book on IRCTC" / NTES deep-links present for real train journeys.
- [ ] No secrets in the repo (`.env` files, keys, tokens) — `git grep` clean.
- [ ] Razorpay is in test mode; no real payment is attempted.
- [ ] Live tracking is labelled simulated (not GPS).

## 7. Known failures / blockers (verified 2026-12-01)

### 7.1 ~~Duplicate registration returns 400, not 409~~ — FIXED (verified 2026-12-01 19:27 IST)
Another worker landed the fix since the first check: `AuthService.register`
now throws `ConflictException` (`src/main/java/com/tripora/auth/AuthService.java:65`)
and `GlobalExceptionHandler.handleConflict` maps it to 409
(`src/main/java/com/tripora/common/GlobalExceptionHandler.java:39-40`).
`AuthTests.duplicateRegisterReturns409` PASSES in the 2026-12-01 19:27 clean run
(AuthTests 9/9).

### 7.2 ~~Unauthenticated requests return 403, not 401~~ — FIXED (verified 2026-12-01 19:27 IST)
`SecurityConfig` now configures a custom `authenticationEntryPoint` returning
401 (`src/main/java/com/tripora/security/SecurityConfig.java:93-98`, comment:
"Unauthenticated -> 401 (not Spring's default 403)"). `AuthTests`
profile-401 and the `SecurityTests` unauthenticated-401 assertions PASS in the
2026-12-01 19:27 clean run (SecurityTests 7/8; the 1 failure is §7.4 setup, not auth).

### 7.3 ~~Payment webhook is not publicly reachable~~ — FIXED (verified 2026-12-01 19:27 IST)
`SecurityConfig` now has `.requestMatchers(HttpMethod.POST,
"/api/payments/webhook").permitAll()`
(`src/main/java/com/tripora/security/SecurityConfig.java:108`).
`PaymentWebhookTests` 4/4 PASS in the 2026-12-01 19:27 clean run
(bad signature → 400, missing signature → 400, good signature → 200 verified,
replay → 200).

### 7.4 No seed data — SeedService does not exist (STILL OPEN — 18 of 19 failures in the freshest 2026-12-01 19:28 run)
`TrainService` reads stations/trains from the DB, but there is **no seeder** in the repo (no `SeedService`, `CommandLineRunner`, `data.sql`, or `import.sql`; no `12002`/`NDLS` seed anywhere; Flyway has V1/V2/V7–V10 only — no train/flight tables or seed migrations; `src/main/java/com/tripora/seed/` exists but is an EMPTY directory, scaffold placeholder only). In a fresh H2 test DB, `GET /api/trains/search` returns 404 (`"Station not found: NDLS"`) and `GET /api/trains/stations` returns `[]`. All train search/booking tests that need seeded data fail until the seeder lands (SPEC: stations NDLS/BPL/MAS/CSMT/HWH/JP/ADI/SBC/PUNE/LKO; trains 12002, 12951, 12621, 12301, 12009, 12953; demo users demo@tripora.in / Demo@1234 and admin@tripora.in / Admin@1234). Flight tests are NOT affected (mock provider is in-memory). Also missing: `GET /api/admin/overview`, `GET /api/dashboard`, `GET/POST /api/budget`, `GET/POST /api/groups`, `GET /api/analytics/expenses`, `GET /api/health` — no controllers exist for these yet.
Failures caused by §7.4 in the freshest run (18): all 8 `TrainBookingTests` failures, 9 of 9 `TrainSearchTests` failures (search, class filter, past date, same from/to, stations list, autocomplete, live status, train-by-number, availability), and `SecurityTests.userCannotCancelAnotherUsersBooking` (setup search fails). Note the service validates station existence BEFORE date validation, so `searchWithPastDateReturns400` and `searchSameFromAndToReturns400` return 404 (not 400) until seed data exists — re-check their 400 assertions after the seeder lands.

### 7.5 Minor code notes (not test failures)
- `TrainBookingController.createBooking` computes `isNew` from `booking.holdExpiresAt() != null` instead of using `CreateResult.created()` from the service — a replayed PENDING booking returns 201 instead of 200. Tests accept 200/201.
- Train cancel sets `refundStatus="INITIATED"` and creates **no** `Refund` entity (refund module `RefundStatus.REQUESTED` is unused by train cancel) — see §8.
- Idempotency keys are looked up globally by key, not scoped per user.

### 7.6 ~~Missing/invalid search params return 500, not 400~~ — FIXED (verified 2026-12-01 19:28 IST)
Was found in the 19:27 clean run: `GET /api/trains/search` without `to`/`date`,
`GET /api/flights/search` without origin/destination, and `GET /api/flights/search`
with origin == destination all returned **500** `{"success":false,"message":"An
unexpected error occurred..."}` instead of 400. By the freshest run (19:28, another
worker's offline run) all three assertions PASS — `TrainSearchTests.searchWithMissingParamsReturns400`,
`FlightSearchTests.searchWithMissingParamsReturns400`,
`FlightSearchTests.searchSameOriginAndDestinationReturns400` all return 400 now.
(The search controllers declare required `@RequestParam`s, so the 500 was an
unhandled `MissingServletRequestParameterException` reaching the generic handler;
another worker fixed the mapping between the two runs. Exact file changed not
re-verified by QA — the passing tests are the evidence.)

### 7.7 NEW (found 2026-12-01 19:27 clean run): round-trip flight search returns empty inbound (1 failure)
`GET /api/flights/search?origin=DEL&destination=BOM&tripType=ROUND_TRIP` returns
2 outbound flights (6E 2341, AI 863) but `"inbound":[]`. `MockFlightProvider` has
hardcoded routes DEL→BOM, DEL→BLR, BOM→MAA, DEL→HYD, BLR→CCU, DEL→MAA, HYD→BOM —
**no BOM→DEL reverse route**. Failing test:
`FlightSearchTests.roundTripSearchReturnsOutboundAndInbound`.
Fix: add the reverse leg for every mock route (BOM→DEL, BLR→DEL, MAA→BOM,
HYD→DEL, CCU→BLR, MAA→DEL, BOM→HYD), or generate the return leg by reversing
the outbound flights.

## 8. SPEC.md vs landed code — divergences for the integrator

| SPEC.md says | Landed code does | Action needed |
|---|---|---|
| `GET /api/auth/me` | `GET /api/users/me` (frontend calls `/api/auth/me` → 404) | Pick one path; fix the other side |
| `POST /api/auth/forgot`, `/api/auth/reset` | `POST /api/auth/forgot-password`, `/api/auth/reset-password` (frontend matches code ✓) | Fix SPEC |
| `GET/POST/DELETE /api/travellers` | `/api/passengers` CRUD (frontend uses `/api/passengers` ✓) | Fix SPEC |
| Train search param `cls` | `class` (frontend uses `class` ✓) | Fix SPEC |
| `POST /api/bookings/trains`, `GET /api/bookings/trains/{id}`, `POST .../cancel` | `POST /api/train-bookings`, `GET /api/train-bookings/{pnr}`, `POST .../{pnr}/cancel` (frontend matches code ✓) | Fix SPEC (admin UI still uses old paths — see §5 #12–15) |
| `POST /api/bookings/flights` etc. | `POST /api/flight-bookings` etc. (frontend matches code ✓) | Fix SPEC |
| Flight search params `from&to&date&passengers` | `origin&destination&date&passengers` (+ adults/children/infants from frontend, ignored by backend) | Fix SPEC |
| `POST /api/payments/mock-pay` | `POST /api/payments` (create) + `/{id}/verify|fail`, `GET /mine`, `POST /webhook` | Fix SPEC |
| `GET /api/admin/overview`, `GET /api/dashboard`, budget/groups/analytics, `GET /api/health` | Not implemented | Implement (admin overview + health at minimum) |
| Refund on cancel: (implied) REQUESTED | Train cancel sets `INITIATED`, no `Refund` entity | Decide: rename to REQUESTED, or create a `Refund` entity with REQUESTED on cancel |
| SeedService runs when tables empty | No seeder exists | Implement SeedService (§7.4) |

## 9. Run evidence (filled in by QA on each run)

| Date (IST) | Command | Result |
|---|---|---|
| 2026-12-01 ~00:35 | `node frontend/src/test/contract-check.mjs` (first run, buggy script) | 46 backend mappings, 53 usages, 6 matched, 47 missing — script bugs (double-counted literals, missed valueless mappings, stale `lastIndex`) — fixed, re-ran |
| 2026-12-01 ~00:40 | `node frontend/src/test/contract-check.mjs` (fixed) | **exit 1: 84 backend mappings, 53 frontend usages, 37 matched, 16 missing** — see §5 (full output: `/tmp/tripora-contract.txt`) |
| 2026-12-01 ~00:40 | `mvn -B test` (backend) | PENDING — run started after this report's test rewrite; see coordinator handoff |
| 2026-12-01 ~00:40 | `npm run build` (frontend) | **BLOCKED at first attempt**: `next: not found` — `node_modules` not installed; needs `npm install` first |
| 2026-12-01 00:06 | `mvn -B test` (backend, first attempt) | **BLOCKED**: `mvn: command not found` — Maven installed 00:xx (3.8.7, Java 21) |
| 2026-12-01 00:51–01:27 | `mvn test` (backend, Maven 3.9.11 + curl-seeded local repo) | **BLOCKED then UNBLOCKED**: system Maven 3.8.7 + Debian settings proxy (stale password) failed every transfer (`ClientProtocolException: The server failed to respond with a valid HTTP response` / `Connection reset`); curl through the same proxy works. Fix used: Maven 3.9.11 tarball downloaded via curl from Maven Central, no-auth proxy settings `/tmp/m2-noproxyauth.xml`, plus a curl-seed loop that downloads each failed artifact + its parent-POM chain into `/root/.m2/repository` (scripts `/tmp/mvn-seed2.sh`, `/tmp/seed_pom.py`). Two test-compile errors in QA's own files fixed en route: `PaymentWebhookTests.java:42` stray `""` (extra quote) and `BaseIntegrationTest.java:126` helper `get()` shadowing `MockMvcRequestBuilders.get` (fully qualified now). Full diagnosis in the coordinator handoff. |
| 2026-12-01 01:27 | `mvn -B clean test -Dtest='com.tripora.*Tests'` (backend, Maven 3.9.11) | **Tests run: 51, Failures: 22, Errors: 0, Skipped: 0 — BUILD FAILURE.** AuthTests 9/9 PASS; PaymentWebhookTests 4/4 PASS (§7.3 fixed); FlightSearchTests 5/8 (3 fail: §7.6 ×2, §7.7 ×1); SecurityTests 7/8 (1 fail: §7.4 setup); TrainBookingTests 1/9 (8 fail: §7.4); TrainSearchTests 3/13 (10 fail: §7.4 ×9, §7.6 ×1). Detail in §7.4/§7.6/§7.7 and surefire reports (deleted by a concurrent worker run at 19:27 — see note below). |
| 2026-12-01 01:28 | `mvn -o test` (backend, Maven 3.9.9, Google-mirror settings, **another worker's run**) | **Tests run: 51, Failures: 19, Errors: 0, Skipped: 0 — BUILD FAILURE. Freshest result.** AuthTests 9/9; PaymentWebhookTests 4/4; FlightSearchTests 7/8 (only `roundTripSearchReturnsOutboundAndInbound` fails — §7.7); SecurityTests 7/8 (only `userCannotCancelAnotherUsersBooking` fails — §7.4); TrainBookingTests 1/9 (only `getUnknownPnrReturns404` passes — §7.4); TrainSearchTests 4/13 (pass: missing-params 400, unknown-station 404, unknown-number 404, unknown-live-train 404 — §7.4 ×9). §7.6 FIXED between the two runs (all 3 tests now pass). Per-test list from `target/surefire-reports/TEST-*.xml`. |
| 2026-12-01 ~01:30 | `node frontend/src/test/contract-check.mjs` (re-run) | **exit 1: 84 backend mappings, 52 frontend usages, 37 matched, 15 missing** (was 16 at 00:40 — `POST /api/flights/{id}/checkin` gap resolved). Remaining 15 are the same as §5 minus check-in. Full output: `/tmp/tripora-contract2.txt`. |
| 2026-12-01 ~01:00 | `npm install` (frontend) | **EXIT 0** (`added 1 package`, 35 packages looking for funding). `next` binary present. |
| 2026-12-01 ~01:05 | `npm run build` (frontend) | **EXIT 0 — Compiled successfully.** All 42 routes in the route table (incl. `/trains/search`, `/flights/results`, `/admin/*`, `/bookings/[pnr]`). No build errors. |
| 2026-12-01 ~00:45 | UI-quality gate (frontend, 42 routes) | **3 HARD FAILS, 4 WATCH, 35 PASS** — see §10 and `frontend/src/test/ui-quality-gate.md`. |

> **Note on the 19:27 surefire reports:** a concurrent worker/coordinator process
> (`/tmp/tripora-tools/apache-maven-3.9.9/bin/mvn -s /home/hatch/.m2/settings-google.xml -o test`,
> started 19:27) ran `rm -rf target/surefire-reports` and its own offline test run in
> the same backend directory while QA was reading the 19:27 clean-run reports.
> The 51-test / 22-failure counts and every failure message above were captured
> from those reports before they were deleted. Do not run two Maven processes in
> the same backend directory at once — the shared `target/` races (this also
> explains the earlier transient "BaseIntegrationTest.class does not exist"
> 51-error run: a concurrent process deleted/rebuilt `target/` mid-run; a
> single clean run afterwards passes AuthTests 9/9).

## 10. UI-quality gate — premium UI on every page (added 2026-12-01 ~00:45 IST)

User re-emphasis 2026-12-01 00:35 IST (top priority): frontend UI must be
**ABSOLUTELY PREMIUM on every page**. Gate criteria: (a) every page has its own
distinct layout (no two pages share a composition — user rule 2026-12-01 00:09
IST); (b) premium look — clear hierarchy, generous spacing, designed
loading/empty/error states, no bare unstyled lists or plain default screens.
Method: structural scan of all 42 `src/app/**/page.tsx` + targeted full reads of
every page sharing a composition family. Full report:
`frontend/src/test/ui-quality-gate.md`.

- **HARD FAILS (3 — integrator must fix one side of each pair):**
  - **FAIL-1 results lists:** `trains/results` and `flights/results` both use a
    sticky left filter rail + results column + sort pills. Trains/results'
    comment claims "No other Tripora page uses a sidebar rail" — false.
  - **FAIL-2 search pages:** `trains/search` and `flights/search` both use a
    dark ink hero band → overlapping search card (`-mt-16`) → popular-route
    chips → 3-step how-it-works strip, in the same order.
  - **FAIL-3 booking checkouts:** `trains/[id]/book` and `flights/[id]/book`
    both use a step progress rail + changing step content left + sticky
    fare-summary panel right.
- **WATCH (4 — same family, partially differentiated):** `admin/reports` vs
  `analytics` (both headline-cards + bar charts); `travellers` vs `admin/users`
  (both person-card grids with initials avatar); `food/orders` vs
  `admin/payments` (both ledger rows); `pnr-status` vs `flights/check-in`
  (both narrow centred lookup columns).
- **PASS (35):** home, dashboard (bento), live-train, flights/status,
  flights/manage, bookings/[pnr] ticket artifact, food wizard, food/track,
  complaints hub/new/track, support, planner, timeline, groups, all 4 auth
  pages (each a distinct twist: split panel / heading+card / icon-led centred /
  step-indicator card), and all 9 admin pages (each a distinct named layout).
  All data pages have designed loading skeletons, empty states and error states
  with retry; all auth forms disable submit with a pending label; no page uses
  gradients; no bare unstyled lists or raw tables anywhere.
- **Redirect-only (no UI by design — confirm intentional):**
  `flights/page.tsx` and `trains/page.tsx` (6 lines each) redirect to
  `/flights/search` and `/trains/search`.
- **Caveat:** code-structural gate only — no rendered screenshots were possible
  in this environment. Before calling the UI "verified premium", run
  `npm run build` + `npm start`, screenshot every route at desktop + mobile
  widths, and confirm spacing/hierarchy by eye.
