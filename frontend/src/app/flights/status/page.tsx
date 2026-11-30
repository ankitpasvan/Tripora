// Tripora — Flight status page.
// LAYOUT: split screen. Left: a dark ink control panel — find your flight
// by route + date, then filter by flight number and pick it. Right: a light
// live board — big status pill, route header, vertical departure→arrival
// timeline with scheduled vs estimated times, and terminal / gate / delay /
// baggage tiles. Distinct from the hero search, sidebar results, wizard
// booking, dark-band manage table and narrow check-in pages.
//
// Backend contract: GET /api/flights/{id}/status takes the NUMERIC flight
// id (backend Long), not the flight number — so the flight is resolved via
// the search endpoint first. A ?flightId= deep link is also supported.

"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  formatDateShort,
  formatTime,
  getFlightStatus,
  searchFlights,
  todayISO,
  type Flight,
  type FlightStatus,
} from "../../../components/flights/api";
import { AIRPORTS, airportLabel } from "../../../components/flights/airports";
import {
  Button,
  Card,
  DemoBadge,
  EmptyState,
  ErrorState,
  Skeleton,
  Spinner,
  cn,
  inputClass,
} from "../../../components/flights/ui";

function statusMeta(status: string): { label: string; classes: string } {
  const s = status.toUpperCase();
  if (s.includes("DELAY"))
    return { label: "Delayed", classes: "bg-amber-100 text-amber-800 border-amber-300" };
  if (s.includes("CANCEL"))
    return { label: "Cancelled", classes: "bg-red-100 text-red-800 border-red-300" };
  if (s.includes("ARRIV"))
    return { label: "Arrived", classes: "bg-emerald-100 text-emerald-800 border-emerald-300" };
  if (s.includes("DEPART"))
    return { label: "Departed", classes: "bg-[#0E7490]/10 text-[#0E7490] border-[#0E7490]/30" };
  if (s.includes("BOARD"))
    return { label: "Boarding", classes: "bg-[#0E7490]/10 text-[#0E7490] border-[#0E7490]/30" };
  return { label: "On time", classes: "bg-emerald-100 text-emerald-800 border-emerald-300" };
}

function TimelineRow({
  label,
  code,
  scheduled,
  estimated,
  done,
  last,
}: {
  label: string;
  code?: string;
  scheduled?: string;
  estimated?: string;
  done: boolean;
  last?: boolean;
}) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
            done
              ? "border-[#0E7490] bg-[#0E7490] text-white"
              : "border-[#0A1E2E]/25 bg-white text-[#0A1E2E]/50",
          )}
        >
          {done ? "✓" : "•"}
        </span>
        {!last ? <span className="w-px flex-1 bg-[#0A1E2E]/15" /> : null}
      </div>
      <div className={cn(!last && "pb-6")}>
        <p className="text-xs font-bold uppercase tracking-wide text-[#0A1E2E]/45">
          {label}
        </p>
        <p className="mt-0.5 text-lg font-bold text-[#0A1E2E]">
          {code ?? "—"}{" "}
          <span className="text-sm font-semibold text-[#0A1E2E]/60">
            {scheduled ? formatTime(scheduled) : ""}
            {scheduled ? ` · ${formatDateShort(scheduled)}` : ""}
          </span>
        </p>
        {estimated ? (
          <p className="text-sm text-[#0A1E2E]/60">
            Estimated:{" "}
            <span className="font-semibold">{formatTime(estimated)}</span>
          </p>
        ) : (
          <p className="text-sm text-[#0A1E2E]/45">Estimate not reported yet</p>
        )}
      </div>
    </div>
  );
}

function StatusContent() {
  const sp = useSearchParams();
  const [origin, setOrigin] = useState(sp.get("origin") ?? "DEL");
  const [destination, setDestination] = useState(sp.get("destination") ?? "BOM");
  const [date, setDate] = useState(sp.get("date") ?? todayISO());
  const [numberFilter, setNumberFilter] = useState("");
  const [searched, setSearched] = useState(false);
  const [selected, setSelected] = useState<Flight | null>(null);

  const flightsQuery = useQuery({
    queryKey: ["flights", "status-search", origin, destination, date],
    queryFn: () =>
      searchFlights({
        tripType: "ONE_WAY",
        origin,
        destination,
        date,
        adults: 1,
        children: 0,
        infants: 0,
        cabin: "ECONOMY",
        specialFare: "REGULAR",
      }),
    enabled: searched,
  });

  // Deep link: ?flightId=<numeric id> loads the status directly.
  const deepLinkId = sp.get("flightId");
  const statusQuery = useQuery({
    queryKey: ["flight-status", selected?.id ?? deepLinkId],
    queryFn: () => getFlightStatus(selected?.id ?? (deepLinkId as string)),
    enabled: Boolean(selected?.id ?? deepLinkId),
  });

  const flights = useMemo(() => {
    const list = flightsQuery.data?.outbound ?? [];
    const f = numberFilter.trim().toUpperCase();
    if (!f) return list;
    return list.filter((fl) => fl.flightNumber.toUpperCase().includes(f));
  }, [flightsQuery.data, numberFilter]);

  const status: FlightStatus | null = statusQuery.data ?? null;
  const meta = status ? statusMeta(status.status) : null;
  const departed =
    status?.status === "DEPARTED" || status?.status === "ARRIVED";
  const arrived = status?.status === "ARRIVED";

  const doSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    setSelected(null);
    setSearched(true);
    flightsQuery.refetch();
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
        {/* Left — dark control panel */}
        <section className="rounded-2xl bg-[#0A1E2E] p-6 text-white lg:sticky lg:top-4 lg:self-start">
          <DemoBadge />
          <h1 className="mt-4 text-2xl font-bold tracking-tight">
            Flight status
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-white/65">
            Find your flight by route and date, then tap it for live
            departure, arrival, terminal, gate and delay. Statuses come from
            the backend demo provider — not a live airline feed.
          </p>
          <form className="mt-6 space-y-4" onSubmit={doSearch}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-white/50">
                  From
                </label>
                <select
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  className={cn(inputClass, "bg-white/10 text-white [color-scheme:dark]")}
                  aria-label="Origin airport"
                >
                  {AIRPORTS.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.city} ({a.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-white/50">
                  To
                </label>
                <select
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className={cn(inputClass, "bg-white/10 text-white [color-scheme:dark]")}
                  aria-label="Destination airport"
                >
                  {AIRPORTS.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.city} ({a.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-white/50">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={cn(inputClass, "bg-white/10 text-white [color-scheme:dark]")}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-white/50">
                Flight number (optional filter)
              </label>
              <input
                value={numberFilter}
                onChange={(e) => setNumberFilter(e.target.value.toUpperCase())}
                placeholder="e.g. 6E 2341"
                aria-label="Filter by flight number"
                className="w-full rounded-lg border border-white/20 bg-white/10 px-3 py-2.5 font-mono text-sm tracking-widest text-white placeholder:text-white/35 focus:border-[#5EC8D8] focus:outline-none"
              />
            </div>
            <Button
              type="submit"
              disabled={flightsQuery.isFetching}
              className="w-full bg-[#0E7490] py-3 hover:bg-[#0b5e75]"
            >
              {flightsQuery.isFetching ? (
                <Spinner label="Finding flights…" />
              ) : (
                "Find flights"
              )}
            </Button>
          </form>

          {/* Flight picker */}
          {searched ? (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-white/45">
                {flightsQuery.isPending
                  ? "Searching…"
                  : `${flights.length} flight${flights.length === 1 ? "" : "s"} on this route`}
              </p>
              <div className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
                {flightsQuery.isPending ? (
                  <Skeleton className="h-14 w-full bg-white/10" />
                ) : flights.length === 0 ? (
                  <p className="rounded-lg bg-white/5 px-3 py-3 text-sm text-white/60">
                    No flights match. Try another date or route — demo
                    inventory is limited.
                  </p>
                ) : (
                  flights.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelected(f)}
                      aria-pressed={selected?.id === f.id}
                      className={cn(
                        "w-full rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                        selected?.id === f.id
                          ? "border-[#5EC8D8] bg-[#0E7490]/40 text-white"
                          : "border-white/15 bg-white/5 text-white/85 hover:border-white/40",
                      )}
                    >
                      <span className="flex justify-between gap-2">
                        <span className="font-bold">
                          {f.airline} {f.flightNumber}
                        </span>
                        <span className="tabular-nums text-white/70">
                          {formatTime(f.departureTime)}
                        </span>
                      </span>
                      <span className="text-xs text-white/55">
                        {f.originCode} → {f.destinationCode} ·{" "}
                        {f.stops === 0 ? "Non-stop" : `${f.stops} stop`}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </section>

        {/* Right — live board */}
        <section>
          {!selected && !deepLinkId ? (
            <EmptyState
              title="Look up a flight"
              message="Search a route on the left, then tap a flight to see its live demo status, terminal and gate."
            />
          ) : statusQuery.isPending ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : statusQuery.isError || !status ? (
            <ErrorState
              title="Status not available"
              message={
                statusQuery.error instanceof Error
                  ? statusQuery.error.message
                  : "No status returned for this flight."
              }
              onRetry={() => statusQuery.refetch()}
            />
          ) : (
            <div className="space-y-5">
              <Card className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0A1E2E]/50">
                      {status.airlineCode} {status.flightNumber}
                    </p>
                    <h2 className="mt-1 text-2xl font-bold text-[#0A1E2E]">
                      {airportLabel(status.originCode ?? "")} →{" "}
                      {airportLabel(status.destinationCode ?? "")}
                    </h2>
                    <p className="mt-1 text-sm text-[#0A1E2E]/60">
                      {status.scheduledDeparture
                        ? formatDateShort(status.scheduledDeparture)
                        : ""}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-4 py-2 text-sm font-bold",
                      meta?.classes,
                    )}
                  >
                    {meta?.label}
                  </span>
                </div>
                {(status.delayMinutes ?? 0) > 0 ? (
                  <p className="mt-4 inline-block rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
                    Delayed by {status.delayMinutes} min — times below are the
                    demo provider&apos;s estimates.
                  </p>
                ) : null}
              </Card>

              <Card className="p-5 sm:p-6">
                <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-[#0A1E2E]/60">
                  Journey timeline
                </h3>
                <TimelineRow
                  label="Departure"
                  code={status.originCode}
                  scheduled={status.scheduledDeparture}
                  estimated={status.estimatedDeparture}
                  done={departed}
                />
                <TimelineRow
                  label="Arrival"
                  code={status.destinationCode}
                  scheduled={status.scheduledArrival}
                  estimated={status.estimatedArrival}
                  done={arrived}
                  last
                />
              </Card>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { label: "Terminal", value: status.terminal ?? "—" },
                  { label: "Gate", value: status.gate ?? "—" },
                  {
                    label: "Delay",
                    value:
                      (status.delayMinutes ?? 0) > 0
                        ? `${status.delayMinutes} min`
                        : "On time",
                  },
                  { label: "Baggage belt", value: status.baggageBelt ?? "—" },
                ].map((t) => (
                  <Card key={t.label} className="p-4 text-center">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#0A1E2E]/45">
                      {t.label}
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#0A1E2E]">
                      {t.value}
                    </p>
                  </Card>
                ))}
              </div>

              <p className="text-center text-xs text-[#0A1E2E]/45">
                Demo status from the test provider. For real travel, confirm
                terminal and gate with the airline before leaving for the airport.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function FlightStatusPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] px-4 py-8">
          <div className="mx-auto max-w-7xl">
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      }
    >
      <StatusContent />
    </Suspense>
  );
}
