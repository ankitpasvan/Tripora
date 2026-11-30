import Link from "next/link";
import SearchForm from "../../../components/trains/SearchForm";
import { DemoBadge } from "../../../components/trains/ui";

/**
 * LAYOUT — "Split hero": full-width ink hero band with the headline on the
 * left, search card overlapping the band edge, then a numbered process
 * strip and popular-route chips. (Flights/search used to share this
 * hero-first pattern; it is now a light console-first page.)
 */
const POPULAR_ROUTES = [
  { from: "NDLS", fromName: "New Delhi", to: "BPL", toName: "Bhopal" },
  { from: "CSTM", fromName: "Mumbai CSMT", to: "PUNE", toName: "Pune" },
  { from: "HWH", fromName: "Howrah", to: "PNBE", toName: "Patna" },
  { from: "MAS", fromName: "Chennai Central", to: "SBC", toName: "Bengaluru" },
  { from: "NDLS", fromName: "New Delhi", to: "JP", toName: "Jaipur" },
  { from: "LTT", fromName: "Mumbai LTT", to: "ADI", toName: "Ahmedabad" },
];

function routeDate(daysAhead = 7): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export default function TrainSearchPage() {
  return (
    <main className="min-h-screen bg-[#FAF7F2]">
      {/* Ink hero band */}
      <section className="bg-[#0A1E2E] px-4 pb-24 pt-10 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Link
            href="/"
            className="text-sm font-medium text-teal-300 hover:underline"
          >
            ← Back to home
          </Link>
          <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
                Trains · Tripora
              </p>
              <h1 className="mt-3 text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl">
                Where are you
                <br />
                headed next?
              </h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-300">
                Search trains across India, see live availability and fares for
                every class inline, and book in three calm steps — no clutter,
                no surprises.
              </p>
              <div className="mt-5">
                <DemoBadge />
              </div>
            </div>
            <div className="hidden lg:block">
              <dl className="grid grid-cols-3 divide-x divide-white/15 rounded-xl border border-white/15 bg-white/5 p-4 text-center">
                <div>
                  <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                    Booking window
                  </dt>
                  <dd className="mt-1 text-lg font-bold text-white">
                    120 days
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                    Classes
                  </dt>
                  <dd className="mt-1 text-lg font-bold text-white">
                    1A – 2S
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                    Passengers
                  </dt>
                  <dd className="mt-1 text-lg font-bold text-white">
                    Up to 6
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Overlapping search card */}
      <section className="px-4 sm:px-6">
        <div className="mx-auto -mt-16 max-w-6xl">
          <SearchForm />
        </div>
      </section>

      {/* Numbered process strip */}
      <section className="px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-lg font-bold text-[#0A1E2E]">
            Booking, in three steps
          </h2>
          <div className="relative mt-8 grid gap-8 md:grid-cols-3">
            <div className="absolute left-0 right-0 top-6 hidden border-t-2 border-dashed border-slate-300 md:block" />
            {[
              {
                n: "01",
                title: "Search",
                text: "Pick stations, a date and a class. Availability, fare and confirmation chance appear on every card.",
              },
              {
                n: "02",
                title: "Choose & pay",
                text: "Add passengers from your saved travellers, review the fare summary, and pay — demo only, no real money.",
              },
              {
                n: "03",
                title: "Travel",
                text: "Your ticket lands on the dashboard with a DEMO PNR. Track the train live and order food on the way.",
              },
            ].map((s) => (
              <div key={s.n} className="relative">
                <span className="relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#0E7490] text-sm font-bold text-white shadow-md">
                  {s.n}
                </span>
                <h3 className="mt-4 text-base font-bold text-[#0A1E2E]">
                  {s.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                  {s.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular routes */}
      <section className="border-t border-slate-200 bg-white px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-lg font-bold text-[#0A1E2E]">
              Popular routes
            </h2>
            <span className="text-xs text-slate-500">
              Next week · one tap to search
            </span>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {POPULAR_ROUTES.map((r) => (
              <Link
                key={`${r.from}-${r.to}`}
                href={`/trains/results?from=${r.from}&to=${r.to}&date=${routeDate()}&quota=GENERAL`}
                className="group rounded-full border border-slate-300 bg-[#FAF7F2] px-4 py-2 text-sm font-medium text-[#0A1E2E] transition hover:border-[#0E7490] hover:bg-[#0E7490] hover:text-white"
              >
                {r.fromName} → {r.toName}
                <span className="ml-2 text-[#0E7490] group-hover:text-white">
                  →
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-6 text-sm">
            <Link
              href="/pnr-status"
              className="font-semibold text-[#0E7490] hover:underline"
            >
              Check PNR status →
            </Link>
            <Link
              href="/live-train"
              className="font-semibold text-[#0E7490] hover:underline"
            >
              Track a live train →
            </Link>
            <Link
              href="/dashboard"
              className="font-semibold text-[#0E7490] hover:underline"
            >
              My trips →
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
