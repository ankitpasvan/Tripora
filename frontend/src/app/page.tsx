import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  CalendarClock,
  ClipboardList,
  Clock,
  Mail,
  MapPin,
  Plane,
  ShieldCheck,
  TrainFront,
  Users,
  Wallet,
} from "lucide-react";
import { SearchWidget } from "@/components/search/SearchWidget";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const TRAIN_PHOTO_URL =
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Bengaluru_-_Ernakulam_Vande_Bharat_Express.jpg/1920px-Bengaluru_-_Ernakulam_Vande_Bharat_Express.jpg";

const FLIGHT_ROUTES = [
  { from: "DEL", fromCity: "New Delhi", to: "BOM", toCity: "Mumbai", airline: "IndiGo · 6E 2341", duration: "2h 10m · Non-stop", fare: "₹4,299" },
  { from: "DEL", fromCity: "New Delhi", to: "BLR", toCity: "Bengaluru", airline: "Air India · AI 863", duration: "2h 50m · Non-stop", fare: "₹5,499" },
  { from: "BOM", fromCity: "Mumbai", to: "GOI", toCity: "Goa", airline: "IndiGo · 6E 614", duration: "1h 15m · Non-stop", fare: "₹3,899" },
  { from: "DEL", fromCity: "New Delhi", to: "JAI", toCity: "Jaipur", airline: "SpiceJet · SG 812", duration: "1h 05m · Non-stop", fare: "₹3,299" },
  { from: "MAA", fromCity: "Chennai", to: "HYD", toCity: "Hyderabad", airline: "IndiGo · 6E 427", duration: "1h 20m · Non-stop", fare: "₹3,599" },
  { from: "CCU", fromCity: "Kolkata", to: "DEL", toCity: "New Delhi", airline: "Vistara · UK 706", duration: "2h 25m · Non-stop", fare: "₹5,199" },
];

export default function HomePage() {
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div>
      {/* Trust strip — named providers and checkable claims only */}
      <div className="border-b border-border bg-white">
        <div className="container flex flex-wrap items-center gap-x-6 gap-y-2 py-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5 font-medium text-ink-900">
            <ShieldCheck className="h-4 w-4 text-teal-700" />
            Demo mode — no real ticket or payment is issued
          </span>
          <span>Flight data: Duffel test mode</span>
          <span>Payments: Razorpay test mode</span>
          <span>Email: Resend</span>
          <span>Train booking: IRCTC partner approval pending</span>
        </div>
      </div>

      {/* HERO — IRCTC-inspired: real train photo, booking panel over it */}
      <section className="relative overflow-hidden bg-ink-900 text-white">
        <img
          src={TRAIN_PHOTO_URL}
          alt="Vande Bharat Express at a station platform"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-ink-900/60" aria-hidden="true" />
        <div className="container relative py-12 sm:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-500">
                Trains · Flights · Food · Live tracking
              </p>
              <h1 className="mt-3 text-4xl font-bold leading-[1.06] tracking-tight sm:text-[3.4rem]">
                One trip.
                <br />
                Every booking.
              </h1>
              <p className="mt-4 max-w-md text-base leading-relaxed text-white/75">
                Book trains and flights, track the journey live and order food
                on the train — from one dashboard, with fares and refunds
                shown in the open.
              </p>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-white/85">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-teal-500" /> Safe journeys
                </li>
                <li className="flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4 text-teal-500" /> Clear fares, no hidden charges
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-teal-500" /> On-time updates
                </li>
              </ul>
            </div>
            <SearchWidget />
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            <Link href="/pnr-status">
              <span className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-medium text-white/85 hover:border-white/50">
                Check PNR status
              </span>
            </Link>
            <Link href="/live-train">
              <span className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-medium text-white/85 hover:border-white/50">
                Live train running status
              </span>
            </Link>
            <Link href="/live-train">
              <span className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-medium text-white/85 hover:border-white/50">
                Charts / Vacancy
              </span>
            </Link>
            <Link href="/food">
              <span className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-medium text-white/85 hover:border-white/50">
                Order food on train
              </span>
            </Link>
          </div>
          <p className="mt-6 text-xs text-white/50">
            Photo: Vande Bharat Express, Bengaluru – Ernakulam · Wikimedia Commons
          </p>
        </div>
      </section>

      {/* FLIGHTS — popular routes grid, visible right below the hero */}
      <section className="border-b border-border bg-white">
        <div className="container py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
                Flights
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
                Popular flights, honest fares
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                Baggage, cancellation and date-change terms are shown with
                every fare — a cheaper ticket never hides a costlier rule.
              </p>
            </div>
            <Link href="/flights/search" className="text-sm font-semibold text-teal-700 hover:underline">
              Search all flights →
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FLIGHT_ROUTES.map((r) => (
              <Link
                key={`${r.from}-${r.to}`}
                href={`/flights/search?from=${r.from}&to=${r.to}&date=${today}&passengers=1&cabin=ECONOMY&tripType=ONE_WAY`}
              >
                <Card className="h-full transition-shadow hover:shadow-card">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-bold tracking-tight text-ink-900">
                          {r.from} <ArrowRight className="inline h-4 w-4 text-teal-700" /> {r.to}
                        </p>
                        <p className="mt-0.5 text-sm text-muted">
                          {r.fromCity} → {r.toCity}
                        </p>
                      </div>
                      <Badge variant="demo">Demo</Badge>
                    </div>
                    <p className="mt-4 text-sm text-muted">{r.airline}</p>
                    <p className="text-sm text-muted">{r.duration}</p>
                    <div className="mt-4 flex items-end justify-between border-t border-border pt-4">
                      <span className="text-sm text-muted">
                        From <span className="text-lg font-bold text-ink-900">{r.fare}</span>
                      </span>
                      <span className="text-sm font-semibold text-teal-700">Book →</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted">
            Demo fares for illustration only — not real airline fares, no real
            ticket is issued.
          </p>
        </div>
      </section>

      {/* TRAINS — wide featured-train card with a journey line */}
      <section className="container py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
              Trains
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
              Availability in the open, fare beside it
            </h2>
          </div>
          <Link href="/trains/search" className="text-sm font-semibold text-teal-700 hover:underline">
            Search all trains →
          </Link>
        </div>

        <Card className="mt-8">
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>12951 Mumbai Rajdhani Express</CardTitle>
                <CardDescription className="mt-1">
                  Runs daily · Pantry car · E-catering available
                </CardDescription>
              </div>
              <Badge variant="demo">Demo</Badge>
            </div>

            {/* Journey line */}
            <div className="mt-6 flex items-center gap-3 sm:gap-4">
              <div>
                <p className="text-xl font-bold text-ink-900">16:35</p>
                <p className="text-sm text-muted">Mumbai Central</p>
              </div>
              <div className="relative h-px flex-1 bg-border">
                <span className="absolute left-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-teal-700" />
                <span className="absolute right-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-teal-700" />
                <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                  16h 35m
                </span>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-ink-900">08:35</p>
                <p className="text-sm text-muted">New Delhi</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                { cls: "1A", status: "AVL 8", fare: "₹4,120" },
                { cls: "2A", status: "AVL 14", fare: "₹2,435" },
                { cls: "3A", status: "RAC 3", fare: "₹1,695" },
              ].map((c) => (
                <div key={c.cls} className="rounded-md bg-paper p-3 sm:p-4">
                  <p className="font-semibold text-ink-900">{c.cls}</p>
                  <p className="text-sm text-muted">{c.status}</p>
                  <p className="mt-1 font-semibold text-ink-900">{c.fare}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-muted">
              Example of a demo result card. Fares and availability shown here
              are demonstration data.
            </p>
          </CardContent>
        </Card>
      </section>

      {/* FOOD — horizontal 4-step flow with connecting line */}
      <section className="container py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
          Food on train
        </p>
        <h2 className="mt-2 max-w-xl text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
          Order food with your PNR, not a new form
        </h2>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
          Veg and Jain options are filtered before you see the menu — not
          after. Delivery is timed to a station where the train stops long
          enough.
        </p>
        <div className="relative mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="absolute left-0 right-0 top-3.5 hidden h-px bg-border lg:block" aria-hidden="true" />
          {[
            { step: "1", title: "Enter your PNR", text: "Your 10-digit PNR pulls up the train, route and stations." },
            { step: "2", title: "Pick a station", text: "Choose a delivery station with enough halt time." },
            { step: "3", title: "Choose your meal", text: "Browse restaurants and menus, then pay online or on delivery." },
            { step: "4", title: "Track to your seat", text: "Follow the order until it reaches your berth." },
          ].map((s) => (
            <div key={s.step} className="relative">
              <span className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full bg-teal-700 text-sm font-semibold text-white">
                {s.step}
              </span>
              <h3 className="mt-4 font-semibold text-ink-900">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.text}</p>
            </div>
          ))}
        </div>
        <Link href="/food">
          <Button variant="secondary" className="mt-10">
            Order food on train <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </section>

      {/* TRACKING — horizontal journey progress line */}
      <section className="border-y border-border bg-white">
        <div className="container py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
                Live tracking
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
                Where your train is, station by station
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                Current station, next station, expected arrival and delay — with
                platform information where the provider supplies it. PNR status
                and running status work without a booking.
              </p>
            </div>
            <Badge variant="demo">Demo</Badge>
          </div>

          <div className="mt-10">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink-900">12951 · Mumbai Rajdhani Express</p>
              <p className="text-sm font-medium text-teal-700">Running on time</p>
            </div>
            <div className="relative mt-6">
              <div className="absolute left-0 right-0 top-1/2 h-1 -translate-y-1/2 rounded bg-border" aria-hidden="true" />
              <div className="absolute left-0 top-1/2 h-1 w-1/2 -translate-y-1/2 rounded bg-teal-700" aria-hidden="true" />
              <div className="relative flex justify-between">
                {[
                  { station: "Mumbai Central", time: "16:35", state: "done" },
                  { station: "Ratlam Jn", time: "04:12", state: "done" },
                  { station: "Kota Jn", time: "07:05", state: "now" },
                  { station: "Mathura Jn", time: "07:55", state: "next" },
                  { station: "New Delhi", time: "08:35", state: "next" },
                ].map((s) => (
                  <div key={s.station} className="flex w-20 flex-col items-center text-center">
                    <span
                      className={
                        s.state === "now"
                          ? "flex h-5 w-5 items-center justify-center rounded-full bg-teal-700 ring-4 ring-teal-100"
                          : s.state === "done"
                            ? "h-5 w-5 rounded-full bg-teal-700"
                            : "h-5 w-5 rounded-full border-2 border-border bg-white"
                      }
                      aria-hidden="true"
                    >
                      {s.state === "now" && <span className="h-2 w-2 rounded-full bg-white" />}
                    </span>
                    <span className="mt-2.5 text-xs font-semibold text-ink-900">{s.station}</span>
                    <span className="text-xs text-muted">{s.time}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md bg-paper px-4 py-3 text-sm">
              <span className="flex items-center gap-1.5 text-ink-900">
                <MapPin className="h-4 w-4 text-teal-700" /> Next: Kota Junction
              </span>
              <span className="text-muted">ETA 07:05 · Platform 2</span>
              <span className="text-muted">Distance covered: 1,038 km of 1,386 km</span>
            </div>
            <p className="mt-4 text-xs text-muted">
              Example of a demo running-status view. Live positions need a
              licensed train-status provider.
            </p>
            <Link href="/live-train">
              <Button variant="secondary" className="mt-5">
                Track a train <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* AUDIENCE — three cards with a list inside each */}
      <section className="container py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
          Who Tripora is for
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
          Built for the way you actually travel
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Plane,
              title: "Solo travellers",
              points: ["Fast search with saved travellers", "One dashboard for every trip", "Fare alerts on routes you watch"],
            },
            {
              icon: Users,
              title: "Families & groups",
              points: ["Up to six passengers per booking", "Shared itineraries for the whole group", "Budget planner for the full journey"],
            },
            {
              icon: TrainFront,
              title: "Travel agencies",
              points: ["One dashboard for client bookings", "Refunds and complaints in one queue", "Reports and an audit trail"],
            },
          ].map((a) => (
            <Card key={a.title}>
              <CardContent className="pt-6">
                <a.icon className="h-6 w-6 text-teal-700" />
                <CardTitle className="mt-4">{a.title}</CardTitle>
                <ul className="mt-3 space-y-2 text-sm text-muted">
                  {a.points.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                      {p}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* BEYOND BOOKING — 2×2 feature grid on paper */}
      <section className="border-t border-border bg-paper-dark/40">
        <div className="container py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
            Beyond booking
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
            More than a ticket counter
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: CalendarClock,
                title: "Smart travel timeline",
                text: "Every train, flight, meal and check-in on one timeline, in journey order — so nothing is missed between bookings.",
              },
              {
                icon: Wallet,
                title: "Travel budget planner",
                text: "Set a trip budget and see fares, food and add-ons against it before you pay, not after the money is gone.",
              },
              {
                icon: Bell,
                title: "Disruption assistant",
                text: "Delays and cancellations surface with the next practical option, not just an alert that leaves you to figure it out.",
              },
              {
                icon: ClipboardList,
                title: "Expense analytics",
                text: "Past trips broken down by trains, flights and food, so the next trip is planned on facts instead of memory.",
              },
            ].map((f) => (
              <Card key={f.title}>
                <CardContent className="flex gap-4 pt-6">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-teal-50">
                    <f.icon className="h-5 w-5 text-teal-700" />
                  </span>
                  <span>
                    <CardTitle className="text-base">{f.title}</CardTitle>
                    <CardDescription className="mt-1.5">{f.text}</CardDescription>
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* HOW DEMO WORKS — dark ink band, three numbered steps */}
      <section className="bg-ink-900 text-white">
        <div className="container py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-500">
            How demo mode works
          </p>
          <h2 className="mt-2 max-w-xl text-2xl font-bold tracking-tight sm:text-3xl">
            Try the full journey — honestly labelled
          </h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              { n: "01", title: "Search & book", text: "Search trains and flights and complete a booking. Demo bookings are clearly marked DEMO and use a demo PNR format." },
              { n: "02", title: "Track & manage", text: "Track the journey, order food, raise a complaint and watch refunds — all from the My Trips dashboard." },
              { n: "03", title: "Go live, step by step", text: "IRCTC partner approval, Duffel live verification and Razorpay live KYC switch each adapter from demo to live — without changing the booking flow." },
            ].map((s) => (
              <div key={s.n} className="border-t border-white/15 pt-5">
                <p className="text-sm font-bold tracking-widest text-teal-500">{s.n}</p>
                <h3 className="mt-2 font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ — left sticky heading, right Q&A list */}
      <section className="container grid gap-10 py-14 lg:grid-cols-[1fr_2fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
            Questions
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
            Frequently asked questions
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Straight answers — including the ones about what Tripora cannot do
            yet.
          </p>
          <Link href="/register">
            <Button size="lg" className="mt-6">
              Create a free account <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        <div className="space-y-4">
          {[
            {
              q: "Is this a real booking?",
              a: "Not yet. Tripora is in demonstration mode. Train bookings are demo until an IRCTC-authorised partner integration is approved, and flight fares are test data from Duffel. No real ticket is issued and no real payment is taken. Every demo screen is labelled as demo.",
            },
            {
              q: "How do refunds work?",
              a: "In demo mode, cancellation shows the refund amount and timeline exactly as the live flow would — the refund itself is simulated. In live mode, refunds follow the railway or airline rules shown at booking, and are tracked in My Trips until they reach your account.",
            },
            {
              q: "Can I check my PNR or train status without booking?",
              a: "Yes. PNR status and live running status are available from the tracking page without signing in or booking.",
            },
            {
              q: "Is my payment safe?",
              a: "Payments run through Razorpay. In demo mode Razorpay runs in test mode, so no real money moves. Live payments start only after business KYC and live-key activation.",
            },
            {
              q: "What do I need to book a real train ticket today?",
              a: "Use the IRCTC link shown on train result pages. Real train booking on Tripora itself needs an IRCTC partner agreement, which is a commercial approval, not a software feature.",
            },
          ].map((item) => (
            <Card key={item.q}>
              <CardContent className="pt-6">
                <h3 className="font-semibold text-ink-900">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.a}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
