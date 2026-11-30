# Tripora — One trip. Every booking.

Tripora is a premium all-in-one travel booking platform for India: train search and
booking, live train tracking, railway food ordering, complaints, flight search and
booking, flight management, a unified travel dashboard, and an admin panel — in one
application.

> **Honest demo notice:** Tripora ships with **clearly labelled demo providers** for
> trains, flights, food and payments. It does **not** sell real railway tickets, real
> airline tickets, or take real money until the approvals in
> [Go-live gates](#go-live-gates--what-is-demo-and-what-it-takes-to-go-real) are met.
> Every demo screen carries a visible "DEMO" badge, demo PNRs use the `TRP` format
> and are never presented as IRCTC or airline PNRs, and no mock result is ever
> presented as a real booking. See [Demo honesty](#demo-honesty) below.

## Brand

- **Name:** Tripora — "One trip. Every booking."
- **Identity (locked):** original — ink navy `#0A1E2E`, single accent signal-teal
  `#0E7490` (primary CTAs only), warm paper `#FAF7F2`, sun amber `#F59E0B`
  (alerts/warnings only). No gradients, no decorative illustration in the hero —
  the hero is the real search widget and a real results card.
- **Design rule:** one idea per section, real product UI over illustration, trust
  through named providers and plain-language refund terms. Never fake statistics,
  user counts, or testimonials. Do not copy Chime green, Brex orange (`#FF3D00`)
  or Jupiter orange.
- **Page uniqueness rule:** every page has its own layout — no repeated page
  patterns across the site. Each page is designed for its own purpose, premium
  throughout.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Java 21, Spring Boot 3.3.x, Spring Security, Spring Data JPA / Hibernate |
| Database | PostgreSQL 16 in production (Flyway migrations); H2 in-memory for dev + tests |
| Cache | Redis starter present but **off by default** (`spring.cache.type=simple`); enabled only when `REDIS_URL` is set |
| Auth | JWT (jjwt 0.12), BCrypt password hashing, roles USER / ADMIN |
| API docs | springdoc OpenAPI (`/api/openapi`, Swagger UI at `/api/swagger`) |
| Tests | JUnit 5, Mockito |
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind 3, shadcn-style hand-rolled UI primitives, React Hook Form, Zod, Axios, TanStack Query |
| Infra | Docker, docker-compose, Render (backend + Postgres), Vercel (frontend), GitHub Actions CI |

## Architecture

```
                          ┌─────────────────────────────┐
                          │  Next.js frontend (Vercel)  │
                          │  TypeScript · Tailwind      │
                          │  public · auth · trains ·   │
                          │  flights · food · tracking  │
                          │  dashboard · support · admin│
                          └──────────────┬──────────────┘
                                         │ HTTPS / REST + JWT
                                         ▼
┌──────────────────────────────────────────────────────────────────┐
│  Spring Boot backend (Render) — Java 21                          │
│  ┌──────────┐ ┌───────┐ ┌───────┐ ┌────────┐ ┌─────────┐ ┌──────┐ │
│  │  auth /  │ │ train │ │ flight│ │  food  │ │ complaint│ │admin │ │
│  │  users   │ │booking│ │booking│ │ordering│ │  support │ │panel │ │
│  └──────────┘ └───────┘ └───────┘ └────────┘ └─────────┘ └──────┘ │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │ Provider adapters (one interface, swappable implementations) │ │
│  │  RailProvider:    MockRailProvider (default) / IrctcPartner  │ │
│  │  FlightProvider:  MockFlightProvider / DuffelProvider (test) │ │
│  │  FoodProvider:    MockFoodProvider / EcateringPartner        │ │
│  │  PaymentProvider: MockPayment / RazorpayProvider (test mode) │ │
│  └──────────────────────────────────────────────────────────────┘ │
│  ApiResponse envelope · validation · global exception handling   │
│  pagination · Idempotency-Key on bookings/payments · audit logs  │
└──────────────┬───────────────────────────────┬───────────────────┘
               │                               │
        ┌──────▼──────┐                 ┌──────▼──────┐
        │ PostgreSQL  │                 │    Redis    │
        │ 16 (Flyway) │                 │  7 (cache,  │
        │  prod only  │                 │  opt-in)    │
        └─────────────┘                 └─────────────┘
```

Provider adapters are the key design decision: the booking core never talks to a
real-world provider directly. Each adapter has a mock/demo implementation (the
default) and a real implementation that is switched on only when its go-live gate
is met. Nothing in the demo path can be mistaken for a live booking.

### Repository layout

```
tripora/
├── SPEC.md                  Integration contract (integrator-owned) — read first
├── backend/                 Spring Boot app (Java 21, Maven)
│   ├── src/main/java/com/tripora/…   auth, train, flight, food, complaint,
│   │                                 payment, user, unique, admin, provider,
│   │                                 security, config, common, seed
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   ├── db/migration/    Flyway migrations (prod: flyway on, ddl-auto validate;
│   │   │                    dev: flyway off, ddl-auto update)
│   │   └── seed/            Demo seed data (stations, trains, airports,
│   │                        flights, restaurants) — see "Seed data"
│   └── Dockerfile
├── frontend/                Next.js 14 app (TypeScript)
│   └── src/app/             public, auth, trains, flights, food, tracking,
│                            dashboard, support, admin
├── docker-compose.yml       db (postgres) + redis + backend + frontend
├── render.yaml              Render Blueprint (backend + Postgres, free tiers)
├── .github/workflows/ci.yml CI: backend tests + frontend build + yaml validation
└── .env.example             Placeholders only — never real secrets
```

## Run locally

### Prerequisites

- Docker + Docker Compose (recommended), **or**
- Java 21 + Maven, Node.js 20+ for running without Docker (backend then uses the
  in-memory H2 dev profile by default; no local Postgres needed).

### Option A — Docker Compose (recommended)

```bash
cp .env.example .env        # fill values; never commit .env
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8080
- Swagger UI: http://localhost:8080/api/swagger
- Health: http://localhost:8080/api/health
- PostgreSQL: localhost:5432 (database `tripora`, user `tripora`)
- Redis: localhost:6379

Stop with `docker compose down`. Data lives in the named volumes `tripora-db`
and `tripora-redisdata`; remove them with `docker compose down -v` to reset.

### Option B — Without Docker (H2 dev profile)

```bash
# 1. Backend (new terminal) — H2 in-memory, Flyway off, ddl-auto update
cd backend && ./mvnw spring-boot:run     # API on http://localhost:8080
# 2. Frontend (new terminal)
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8080 npm run dev   # app on http://localhost:3000
```

### Demo accounts (seeded)

| Role | Email | Password |
|---|---|---|
| User | `demo@tripora.in` | `Demo@1234` |
| Admin | `admin@tripora.in` | `Admin@1234` |

> Change these in any shared/deployed environment. They exist only for local demo
> convenience. Never use them with real data.

## Environment variables

Copy `.env.example` to `.env`. **`.env.example` contains placeholders only —
never put real keys or passwords in it, and never commit a real `.env`.** In
production, secrets live in the Render / Vercel dashboards, never in the repo.

| Variable | Used by | Description |
|---|---|---|
| `PORT` | backend | HTTP port (Render sets this automatically) |
| `DATABASE_URL` | backend | Datasource URL. Postgres (JDBC form, e.g. `jdbc:postgresql://localhost:5432/tripora`) in prod/compose; unset = H2 in-memory dev default |
| `SPRING_DATASOURCE_URL` | backend | Overrides `DATABASE_URL` when set (Render sets this from the database) |
| `DB_USERNAME` / `DB_PASSWORD` | backend | Database credentials (secrets) |
| `DB_DRIVER` | backend | JDBC driver, e.g. `org.postgresql.Driver` (default: H2 driver) |
| `FLYWAY_ENABLED` | backend | `true` in prod, `false` in dev (default) |
| `DDL_AUTO` | backend | `validate` in prod, `update` in dev (default) |
| `JWT_SECRET` | backend | Long random secret for signing JWTs (secret) |
| `REDIS_URL` | backend | Set to enable Redis (e.g. `redis://localhost:6379`); unset = simple in-memory cache |
| `REDIS_HOST` / `REDIS_PORT` | backend | Redis host/port (used with `REDIS_URL`) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | backend | Razorpay **test-mode** keys (secrets) |
| `RAZORPAY_MODE` | backend | `test` (default) — live only after KYC (go-live gate) |
| `DUFFEL_API_KEY` | backend | Duffel API key, `duffel_test_…` in test mode (secret) |
| `DUFFEL_MODE` | backend | `test` (default) — live only after verification |
| `RESEND_API_KEY` | backend | Resend API key for transactional email (secret) |
| `NEXT_PUBLIC_API_URL` | frontend | Public backend base URL, e.g. `http://localhost:8080` |

## API overview

Base URL: `/api`. All responses use the `ApiResponse` envelope
(`{ "success": true, "data": …, "message": … }`); errors use the same envelope
with `success: false` and a machine-readable error. The Swagger UI
(`/api/swagger`) is the source of truth — this table is a map, not a contract.
Full contract: `SPEC.md`.

| Group | Endpoints | Auth |
|---|---|---|
| Health | `GET /api/health` (public) | public |
| Auth | `POST /api/auth/register {name,email,password}` → `{token,user}`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`, `POST /api/auth/forgot`, `POST /api/auth/reset` | public / user |
| Travellers | `GET/POST/DELETE /api/travellers` | user |
| Trains | `GET /api/trains/stations`, `GET /api/trains/search?from&to&date&cls`, `GET /api/trains/{id}`, `GET /api/trains/{trainNo}/live?date=` | public |
| Train bookings | `POST /api/bookings/trains` (header `Idempotency-Key`), `GET /api/bookings/trains`, `GET /api/bookings/trains/{id}`, `POST /api/bookings/trains/{id}/cancel` | user |
| Flights | `GET /api/flights/airports`, `GET /api/flights/search?from&to&date&tripType&returnDate&cabin&passengers`, `GET /api/flights/{id}/status` | public |
| Flight bookings | `POST /api/bookings/flights`, `GET /api/bookings/flights`, `GET /api/bookings/flights/{id}`, `POST /api/bookings/flights/{id}/cancel` | user |
| Food | `GET /api/food/stations?pnr=`, `GET /api/food/restaurants?station=`, `GET /api/food/restaurants/{id}/menu`, `POST /api/food/orders`, `GET /api/food/orders`, `GET /api/food/orders/{id}` | user |
| Complaints | `POST /api/complaints`, `GET /api/complaints`, `GET /api/complaints/{number}` | user |
| Payments | `POST /api/payments/mock-pay {bookingType,bookingId,amount}`, `GET /api/payments/{id}` | user |
| Dashboard / unique | `GET /api/dashboard`, `GET /api/dashboard/timeline`, `GET/POST /api/budget`, `GET/POST /api/groups`, `GET /api/analytics/expenses`, `GET /api/notifications` | user |
| Admin | `GET /api/admin/overview`, `GET /api/admin/users`, `GET /api/admin/bookings`, `GET /api/admin/complaints`, `PUT /api/admin/complaints/{id}`, `GET /api/admin/refunds`, `GET /api/admin/audit-logs` | admin only |

Booking and payment operations accept an `Idempotency-Key` header: retrying a
request with the same key returns the original result instead of creating a
second booking or charge.

## Seed data

Demo seed files live in `backend/src/main/resources/seed/` and are loaded by the
backend seed loader on first start when the tables are empty:

| File | Contents |
|---|---|
| `stations.json` | Railway stations: `code`, `name`, `city`, `state`, `zone`, `latitude`, `longitude`, `platforms` (NDLS, AGC, BPL, MAS, CSMT, HWH, JP, ADI, SBC, PUNE, LKO, BCT, JHS, CNB, GWL) |
| `trains.json` | Trains: `number`, `name`, `fromCode`, `toCode`, `departTime`, `arriveTime`, `durationMin`, `runsOn`, `classes` (object keyed by class code: `{fare, seatsLeft, status}`), `stops[]` (`stationCode`, `arrivalTime`, `departureTime`, `haltMinutes`, `day`, `distanceKm`). Trains: 12002, 12951, 12621, 12301, 12009, 12953 |
| `airports.json` | Airports: `code`, `name`, `city`, `state`, `latitude`, `longitude`, `timezone` (DEL, BOM, BLR, MAA, HYD, CCU, PNQ, AMD, COK, GOI) |
| `flights.json` | Flights: `number`, `airline`, `airlineCode`, `fromCode`, `toCode`, `depart`, `arrive`, `durationMin`, `aircraft`, `stops`, `operatingDays`, `cabinFares` (object keyed by cabin: `{fare, baggageCheckedKg, baggageCabinKg, refundable, seatSelection, mealIncluded}`), `seatsLeft`, `status` |
| `restaurants.json` | Station restaurants: `id`, `name`, `stationCode`, `cuisine`, `veg` (`veg`/`non-veg`/`both`), `rating`, `deliveryTimeMinutes`, `minOrder`, `menu[]` (`id`, `name`, `price`, `veg`, `category`, `description`). Stations: NDLS, BPL, JP, MAS |

All seed data is **demo data** (real station/airport/train names and codes for
realism, but fares, availability, and running status are invented for the demo
and must never be quoted as live information). Times are local to the station /
airport. Availability `status` values: `AVAILABLE`, `RAC`, `WAITLIST`,
`NOT_AVAILABLE`. Demo users seeded: `demo@tripora.in` / `Demo@1234` (USER) and
`admin@tripora.in` / `Admin@1234` (ADMIN).

## Demo honesty

Tripora is built to be demonstrated and sold honestly. These rules are part of
the product, not an afterthought:

1. **Every mock result is labelled.** Train/flight/food results from a demo
   provider carry a visible "DEMO" badge and a short line explaining what is
   demo and what the real path is.
2. **No fake PNRs, tickets, or payments.** Demo bookings get a demo reference
   (`TRP` + digits) that cannot be confused with a real IRCTC PNR or airline
   PNR. Demo payments move no real money.
3. **No scraping.** Tripora never scrapes IRCTC, NTES, or any third-party site,
   never bypasses CAPTCHAs, logins, or rate limits, and never automates an
   IRCTC login.
4. **Real journeys have a real path.** Where a real booking is not possible yet,
   the UI deep-links to the official source (irctc.co.in / NTES) instead of
   pretending to book.
5. **No invented numbers.** No fake user counts, ratings, "accuracy" percentages,
   or testimonials anywhere in the product.

## Go-live gates — what is demo, and what it takes to go real

| Module | Today (demo) | Go-live gate | What is needed and why |
|---|---|---|---|
| Train booking | `MockRailProvider`: seeded timetable, availability, demo PNR; deep-link to IRCTC for real booking | IRCTC PSP approval | IRCTC's B2B Web Services scheme is open only to authorised Principal Service Providers under a commercial agreement (company registration, vintage/turnover, security deposit, integration fee, annual maintenance, rolling deposit). A new/student product does not qualify on day 1. Alternatively, a **verified** IRCTC-authorised reseller/aggregator agreement — ask for written proof of authorisation before signing anything. |
| PNR / live train status | Mock status + NTES/IRCTC deep-links | Same as train booking | NTES publishes no free public REST API for commercial use. No scraping is permitted. Live status comes only with the PSP/reseller integration. |
| Flight booking | `MockFlightProvider` (Duffel-style synthetic "ZZ" fares labelled "Demo fares, not real flights"); Duffel test mode behind a flag + live token only | Duffel live verification | Duffel self-serve sign-up, then live verification (company information, payment information, funded balance) before a live token is issued. Before promising Indian routes, verify live coverage of Indian carriers (IndiGo, Air India, etc.). Amadeus self-service is **dead** (decommissioned 17 July 2026, enterprise only) — do not plan around it. |
| Railway food ordering | `MockFoodProvider`: seeded restaurants/menus, demo orders, no real delivery | IRCTC-authorised e-catering partnership | Real food ordering requires becoming, or contracting with, an IRCTC-authorised aggregator/vendor (FSSAI-certified restaurants, authorised partner platform). There is no public e-catering API. Note: RailRestro is listed by IRCTC as **unauthorised** — never present it as a partner. |
| Payments | Razorpay **test mode** + mock provider; webhook signature verification, idempotency keys | Razorpay business KYC + live keys | RBI-mandated business KYC: PAN, GSTIN, business registration, verified business bank account, address proof. No real payment is taken until live activation is confirmed. Stripe India is invite-only and is not the UPI path. |
| Maps | Google Maps within free allowances, with a key-less fallback (static coordinates + list view) | Billing account + budget alerts | A Google Cloud billing account is required even inside the free allowance (10,000 free events/month for Essentials SKUs). Set quotas and budget alerts. |
| Email | Resend free tier (3,000 emails/month) | Custom domain + SPF/DKIM/DMARC | Domain verification for deliverability. (SendGrid's permanent free plan was retired in May 2025 — it is a 60-day trial only.) |
| SMS | Not implemented | SMS provider + DLT registration | Indian SMS needs DLT registration and sender-ID approval. Do not promise SMS alerts until a provider is chosen. |

## Deployment

- **Backend + database:** Render Blueprint — see `render.yaml`. One free web
  service (Docker, from `backend/Dockerfile`) + one free PostgreSQL database.
  Health check: `/api/health`. Redis is **not** provisioned on Render free —
  the backend runs with its default simple cache there, which is the intended
  behaviour.
- **Frontend:** Vercel. Set `NEXT_PUBLIC_API_URL` to the Render backend URL and
  redeploy after backend changes.
- **CI:** GitHub Actions (`.github/workflows/ci.yml`) runs backend tests
  (`mvn -f backend/pom.xml -B clean test`), the frontend build
  (`npm ci && npm run build`), a typecheck, and YAML validation on every push
  and pull request.
- **Secrets:** all secrets live in Render/Vercel environment settings or a local
  `.env` — never in the repository, never in frontend code, never in logs.

## Testing

```bash
cd backend && ./mvnw test                  # unit + integration tests (H2 profile)
cd frontend && npm run build               # production build
cd frontend && npm run typecheck           # TypeScript check
docker compose config -q                   # validate compose file
python3 -c "import yaml,sys; [yaml.safe_load(open(f)) for f in ['docker-compose.yml','render.yaml','.github/workflows/ci.yml']]; print('yaml ok')"
```

## Contributing / notes for developers

- Read `SPEC.md` first — it is the integration contract. Shared files
  (`pom.xml`, `application.yml`, `SPEC.md`, root configs) are integrator-owned;
  conflicts go to the integrator.
- Keep modules separated; never let a controller talk to a provider directly —
  go through the provider adapter interfaces in `backend/.../provider`.
- Never add a feature the backend does not support as a working button. A
  missing capability is a disabled, explained state — not a dead button.
- Keep the demo labelling intact. Removing a DEMO badge without its go-live
  gate being met is a product-integrity bug.
