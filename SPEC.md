# Tripora — Integration Contract (SPEC) — INTEGRATOR OWNS THIS FILE

Brand: Tripora — "One trip. Every booking."
Palette (locked): ink navy `#0A1E2E`, signal-teal accent `#0E7490` (CTAs only),
warm paper `#FAF7F2`, sun amber `#F59E0B` (alerts/warnings only).
Do NOT copy Chime green, Brex orange (#FF3D00) or Jupiter orange.
Radii 8–12px cards, pill only for the search CTA, one sans family,
tight-tracked bold headlines. Real product UI in hero (search widget +
real result card), no decorative illustration, no fake stats/testimonials.

## Stack (locked)
Backend: Java 21, Spring Boot 3.3.x, Spring Security, Spring Data JPA,
PostgreSQL (prod) / H2 (dev+test), Flyway, JWT (jjwt 0.12), springdoc
OpenAPI, JUnit 5 + Mockito. Redis starter present but OFF by default
(`spring.cache.type=simple`); enabled only when `REDIS_URL` is set.
Frontend: Next.js 14 App Router, TypeScript, Tailwind 3, shadcn-style
hand-rolled UI primitives, React Hook Form + Zod, Axios, TanStack Query.
Monorepo: `backend/` + `frontend/` + `docker-compose.yml` + `render.yaml`.
Free tiers only. NO secrets in repo, ever.

## Demo vs real (locked, from Phase 0 research — do not re-litigate)
- TRAINS: no real IRCTC booking. `RailProvider` adapter: `MockRailProvider`
  (default, seeded timetable/availability) + disabled `IrctcPartnerProvider`
  stub. Every train result/booking screen shows "DEMO — not a real booking".
  PNRs are DEMO-format (`TRP` + digits), never presented as IRCTC PNRs.
  Deep-link to irctc.co.in / NTES for real journeys. NEVER scrape IRCTC/NTES.
- FLIGHTS: Amadeus self-service dead (decommissioned 17 Jul 2026).
  `MockFlightProvider` default (Duffel-style synthetic "ZZ" fares labelled
  "Demo fares, not real flights"); Duffel test mode behind a flag + live
  token only. Never present test orders as tickets.
- FOOD: no public IRCTC e-catering API. `MockFoodProvider` (seeded
  restaurants/menus per station, DEMO-labelled) + disabled stub.
  RailRestro is IRCTC-listed UNAUTHORISED — never present it as a partner.
- PAYMENTS: Razorpay TEST mode primary (webhook signature verification,
  idempotency keys); live only after business KYC (go-live gate, not this build).
  Stripe India invite-only — do not design UPI around it.
- EMAIL: Resend free tier (3,000/mo, 100/day, no card). SendGrid free plan
  retired May 2025 — do not use. SMS unverified — do not promise SMS.
- MAPS: Google Maps only where it adds value, with key-less fallback.

## API contract (all under /api, envelope ApiResponse{success,data,message,error})
Auth: POST /api/auth/register {name,email,password} -> {token,user}
  POST /api/auth/login, GET /api/auth/me, PUT /api/auth/profile,
  POST /api/auth/forgot, POST /api/auth/reset,
  GET/POST/DELETE /api/travellers
Trains: GET /api/trains/stations, GET /api/trains/search?from&to&date&cls
  GET /api/trains/{id}, GET /api/trains/{trainNo}/live?date=
  POST /api/bookings/trains (header Idempotency-Key), GET /api/bookings/trains,
  GET /api/bookings/trains/{id}, POST /api/bookings/trains/{id}/cancel
Flights: GET /api/flights/airports,
  GET /api/flights/search?from&to&date&tripType&returnDate&cabin&passengers
  POST /api/bookings/flights, GET /api/bookings/flights,
  GET /api/bookings/flights/{id}, POST /api/bookings/flights/{id}/cancel,
  GET /api/flights/{id}/status
Food: GET /api/food/stations?pnr=, GET /api/food/restaurants?station=,
  GET /api/food/restaurants/{id}/menu, POST /api/food/orders,
  GET /api/food/orders, GET /api/food/orders/{id}
Complaints: POST /api/complaints, GET /api/complaints,
  GET /api/complaints/{number}
Dashboard/unique: GET /api/dashboard, GET /api/dashboard/timeline,
  GET/POST /api/budget, GET/POST /api/groups, GET /api/analytics/expenses,
  GET /api/notifications
Payments: POST /api/payments/mock-pay {bookingType,bookingId,amount},
  GET /api/payments/{id}
Admin (ROLE_ADMIN only): GET /api/admin/overview, GET /api/admin/users,
  GET /api/admin/bookings, GET /api/admin/complaints,
  PUT /api/admin/complaints/{id}, GET /api/admin/refunds,
  GET /api/admin/audit-logs
Health: GET /api/health (public), GET /api/openapi via springdoc.

## Entities (JPA, package com.tripora.*)
User(id, name, email unique, passwordHash, role USER|ADMIN, emailVerified,
createdAt), Traveller, Station(code PK, name, city, state),
Train(number, name, fromCode, toCode, departTime, arriveTime, durationMin,
runsOn, classes JSON/map fare+availability), TrainBooking(id, pnr DEMO,
user, train, travelDate, cls, passengers JSON, fare, status, paymentStatus),
Airport(code PK, name, city), Flight(number, airline, fromCode, toCode,
depart/arrive, durationMin, cabin fares JSON, seatsLeft),
FlightBooking(id, pnr DEMO, ...), FoodRestaurant, FoodItem, FoodOrder,
Complaint(number unique, category, status, adminResponse), Payment,
Refund, Notification, AuditLog, BudgetPlan, GroupTrip.
Seed data (SeedService, runs when tables empty): stations NDLS/BPL/MAS/CSMT/
HWH/JP/ADI/SBC/PUNE/LKO; trains 12002, 12951, 12621, 12301, 12009, 12953;
airports DEL/BOM/BLR/MAA/HYD/CCU; flights 6E/AI/UK/SG; restaurants at
NDLS/BPL/JP; demo users demo@tripora.in / Demo@1234 (USER) and
admin@tripora.in / Admin@1234 (ADMIN).

## Ownership (12 workers — integrator resolves conflicts, workers do NOT
## touch files outside their area)
backend-auth: security/JWT/auth/user/travellers; backend-trains: train
entities/search/booking/live; backend-flights: flight search/booking/status;
backend-food-complaints: food + complaints; backend-payments-admin:
payments/refunds/admin/unique features; frontend-core: scaffold, theme,
layout, home, auth pages, api client; frontend-trains; frontend-flights;
frontend-food-support: food, tracking, complaints, dashboard;
frontend-admin: admin panel; infra: docker/compose/render/CI (extends
integrator baseline, does not replace); QA: tests + verification scripts.
Shared files (pom.xml, application.yml, SPEC.md, root configs) are
INTEGRATOR-OWNED — workers must not rewrite them; conflicts go to integrator.

## Integration gates (all must pass before push/deploy)
1. `mvn -f backend/pom.xml clean test` green (H2 profile, flyway off).
2. `npm run build` in frontend/ green; `NEXT_PUBLIC_API_URL` points at backend.
3. Local boot + curl smoke: /api/health, register, login, train search,
   train book (demo), flight search, food order, complaint, admin overview.
4. No dead buttons, no fake booking success, DEMO labels present.
5. Flyway V1__init.sql is generated by the INTEGRATOR from landed entities
   (prod profile: flyway on, ddl-auto validate; dev: flyway off, ddl-auto update).
