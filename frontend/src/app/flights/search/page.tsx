// Tripora — Flight search page.
// LAYOUT: light console-first page on paper. A plain page header, then the
// search console FIRST in a white card beside a narrow route-inspiration
// side panel (popular routes as a list, not chips), and a single horizontal
// numbered 3-step strip with dividers below — no dark ink hero band, no
// overlapping card. Distinct from the trains search split-hero page.

"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import SearchForm, {
  type FlightSearchFormValues,
} from "../../../components/flights/SearchForm";
import { addDaysISO, todayISO } from "../../../components/flights/api";
import { DemoBadge, Skeleton } from "../../../components/flights/ui";
import { airportLabel } from "../../../components/flights/airports";

const POPULAR_ROUTES: Array<{ from: string; to: string; label: string }> = [
  { from: "DEL", to: "BOM", label: "Delhi → Mumbai" },
  { from: "DEL", to: "BLR", label: "Delhi → Bengaluru" },
  { from: "BOM", to: "GOI", label: "Mumbai → Goa" },
  { from: "DEL", to: "JAI", label: "Delhi → Jaipur" },
  { from: "MAA", to: "HYD", label: "Chennai → Hyderabad" },
  { from: "CCU", to: "DEL", label: "Kolkata → Delhi" },
];

function routeHref(r: (typeof POPULAR_ROUTES)[number]): string {
  const q = new URLSearchParams({
    tripType: "ONE_WAY",
    origin: r.from,
    destination: r.to,
    date: addDaysISO(todayISO(), 7),
    adults: "1",
    children: "0",
    infants: "0",
    cabin: "ECONOMY",
    specialFare: "REGULAR",
  });
  return `/flights/results?${q.toString()}`;
}

const HOW_IT_WORKS = [
  {
    n: "01",
    title: "Search & compare",
    text: "One search shows every fare family — baggage, cancellation and date-change terms side by side.",
  },
  {
    n: "02",
    title: "Pick seats & meals",
    text: "Choose your seat on a live seat map, add meals and extras, and see the full fare before paying.",
  },
  {
    n: "03",
    title: "Check in & fly",
    text: "Get an instant demo e-ticket, check in online, and find your boarding pass in Manage trips.",
  },
];

function SearchPageContent() {
  const params = useSearchParams();
  const initial: Partial<FlightSearchFormValues> | undefined =
    params.get("origin")
      ? {
          tripType: (params.get("tripType") as FlightSearchFormValues["tripType"]) ?? "ONE_WAY",
          origin: params.get("origin") ?? undefined,
          destination: params.get("destination") ?? undefined,
          date: params.get("date") ?? undefined,
          returnDate: params.get("returnDate") ?? undefined,
          adults: Number(params.get("adults") ?? 1),
          children: Number(params.get("children") ?? 0),
          infants: Number(params.get("infants") ?? 0),
          cabin: (params.get("cabin") as FlightSearchFormValues["cabin"]) ?? "ECONOMY",
          specialFare:
            (params.get("specialFare") as FlightSearchFormValues["specialFare"]) ??
            "REGULAR",
        }
      : undefined;

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-16">
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10">
        {/* Plain page header — no hero band */}
        <div className="flex flex-wrap items-center gap-3">
          <DemoBadge />
          <span className="text-xs font-semibold uppercase tracking-widest text-[#0A1E2E]/50">
            Flights · Tripora
          </span>
        </div>
        <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight text-[#0A1E2E] sm:text-4xl">
          Fly anywhere in India. One search, every fare.
        </h1>
        <p className="mt-2 max-w-xl text-base text-[#0A1E2E]/60">
          Compare fares across airlines, see baggage and cancellation terms
          before you pay, and manage everything from one trip page.
        </p>

        {/* Search console + route-inspiration side panel */}
        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_300px] lg:items-start">
          <section
            aria-label="Search flights"
            className="rounded-2xl border border-[#0A1E2E]/10 bg-white p-5 shadow-[0_2px_12px_rgba(10,30,46,0.06)] sm:p-7"
          >
            <SearchForm initial={initial} />
          </section>

          <aside className="rounded-2xl border border-[#0A1E2E]/10 bg-white p-5 shadow-[0_2px_12px_rgba(10,30,46,0.06)]">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[#0A1E2E]/60">
              Where to next?
            </h2>
            <p className="mt-1 text-sm text-[#0A1E2E]/60">
              Popular routes this week — one tap searches them.
            </p>
            <ul className="mt-4 divide-y divide-[#0A1E2E]/8">
              {POPULAR_ROUTES.map((r) => (
                <li key={`${r.from}-${r.to}`}>
                  <Link
                    href={routeHref(r)}
                    className="group flex items-center justify-between gap-2 py-3 text-sm font-semibold text-[#0A1E2E] transition-colors hover:text-[#0E7490]"
                  >
                    <span>
                      {r.label}
                      <span className="block text-xs font-normal text-[#0A1E2E]/50">
                        {airportLabel(r.from)} to {airportLabel(r.to)}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className="text-[#0E7490] transition-transform group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-xl bg-[#FAF7F2] p-4">
              <p className="text-sm font-semibold text-[#0A1E2E]">
                Transparent fare families
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#0A1E2E]/60">
                Free date change on Flex fares, and an instant demo e-ticket
                on every booking. Route fares are demo fares from the test
                provider.
              </p>
            </div>
          </aside>
        </div>

        {/* How it works — single horizontal numbered strip with dividers */}
        <section
          aria-label="How flight booking works"
          className="mt-10 rounded-2xl border border-[#0A1E2E]/10 bg-white"
        >
          <div className="grid grid-cols-1 divide-y divide-[#0A1E2E]/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {HOW_IT_WORKS.map((s) => (
              <div key={s.n} className="flex gap-4 p-5 sm:p-6">
                <span className="text-2xl font-bold tabular-nums text-[#0E7490]">
                  {s.n}
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#0A1E2E]">
                    {s.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#0A1E2E]/60">
                    {s.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function FlightSearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] px-4 py-12">
          <div className="mx-auto max-w-6xl">
            <Skeleton className="h-10 w-72" />
            <Skeleton className="mt-6 h-72 w-full" />
          </div>
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
