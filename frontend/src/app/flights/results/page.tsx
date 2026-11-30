// Tripora — Flight results page.
// LAYOUT: summary strip on top, then a full-width horizontal filter bar
// (price slider, stops chips, airline chips, departure/arrival dropdowns
// and sort pills in one wrapping row, collapsible on mobile), with the
// FlightCard list full-width below. No sidebar rail — the trains results
// page keeps the sticky left rail. Round trips show the return leg as a
// second section where a flight can be selected as the return for the
// outbound booking.

"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  formatDateShort,
  formatINR,
  searchFlights,
  searchMultiCity,
  type Cabin,
  type Flight,
  type FlightSearchParams,
  type SearchResult,
  type SpecialFare,
  type TripType,
} from "../../../components/flights/api";
import { airportLabel } from "../../../components/flights/airports";
import FlightCard from "../../../components/flights/FlightCard";
import {
  cheapestFare,
  EMPTY_FILTERS,
  applyFilters,
  type FlightFilters,
} from "../../../components/flights/FilterRail";
import {
  Button,
  DemoBadge,
  EmptyState,
  ErrorState,
  FlightCardSkeleton,
  cn,
} from "../../../components/flights/ui";

type SortKey = "price" | "duration" | "departure";

function parseSearchParams(
  sp: URLSearchParams,
): {
  params: FlightSearchParams;
  legs: Array<{ origin: string; destination: string; date: string }> | null;
} {
  const tripType = (sp.get("tripType") as TripType) || "ONE_WAY";
  const rawCabin = sp.get("cabin") ?? "ECONOMY";
  const cabin: Cabin =
    rawCabin === "PREMIUM_ECONOMY" || rawCabin === "BUSINESS"
      ? rawCabin
      : "ECONOMY";
  const common = {
    adults: Number(sp.get("adults") ?? 1),
    children: Number(sp.get("children") ?? 0),
    infants: Number(sp.get("infants") ?? 0),
    cabin,
    specialFare: (sp.get("specialFare") as SpecialFare) || "REGULAR",
  };
  if (tripType === "MULTI_CITY") {
    const legs = (sp.get("legs") ?? "")
      .split("|")
      .filter(Boolean)
      .map((part) => {
        const [route, date] = part.split(":");
        const [origin, destination] = (route ?? "").split("-");
        return { origin, destination, date };
      });
    return {
      params: {
        tripType,
        origin: legs[0]?.origin ?? "",
        destination: legs[0]?.destination ?? "",
        date: legs[0]?.date ?? "",
        ...common,
      },
      legs,
    };
  }
  return {
    params: {
      tripType,
      origin: sp.get("origin") ?? "",
      destination: sp.get("destination") ?? "",
      date: sp.get("date") ?? "",
      returnDate: sp.get("returnDate") ?? undefined,
      ...common,
    },
    legs: null,
  };
}

function sortFlights(flights: Flight[], sort: SortKey): Flight[] {
  const copy = [...flights];
  if (sort === "price")
    copy.sort((a, b) => cheapestFare(a) - cheapestFare(b));
  else if (sort === "duration")
    copy.sort((a, b) => a.durationMinutes - b.durationMinutes);
  else
    copy.sort(
      (a, b) =>
        new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime(),
    );
  return copy;
}

/** One result section: horizontal filter bar + sort pills + flight cards. */
function ResultsSection({
  label,
  flights,
  bookQuery,
  selectableAsReturn,
  selectedReturnId,
  onSelectReturn,
  note,
}: {
  label: string;
  flights: Flight[];
  bookQuery: string;
  selectableAsReturn?: boolean;
  selectedReturnId?: string | null;
  onSelectReturn?: (f: Flight) => void;
  note?: string;
}) {
  const [filters, setFilters] = useState<FlightFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortKey>("price");

  const visible = useMemo(
    () => sortFlights(applyFilters(flights, filters), sort),
    [flights, filters, sort],
  );

  const [filtersOpen, setFiltersOpen] = useState(false);

  // Filter-bar stats, computed from this section's flights (same values
  // FilterRail used to show in the old sidebar rail).
  const stats = useMemo(() => {
    if (flights.length === 0) return { min: 0, max: 0, airlines: [] as string[] };
    return {
      min: Math.min(...flights.map(cheapestFare)),
      max: Math.max(...flights.map(cheapestFare)),
      airlines: [...new Set(flights.map((f) => f.airline))].sort(),
    };
  }, [flights]);

  const activeCount =
    (filters.maxPrice !== null ? 1 : 0) +
    filters.stops.size +
    filters.airlines.size +
    filters.depBuckets.size +
    filters.arrBuckets.size;

  const toggleSet = <T,>(set: Set<T>, value: T): Set<T> => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-[#0A1E2E]">{label}</h2>
        <p className="text-sm text-[#0A1E2E]/60">
          {visible.length} of {flights.length} flights ·{" "}
          <DemoBadge className="ml-1" />
        </p>
      </div>
      {note ? (
        <p className="mt-2 rounded-lg border border-[#0E7490]/25 bg-[#0E7490]/5 px-4 py-2.5 text-sm text-[#0A1E2E]/70">
          {note}
        </p>
      ) : null}

      {/* Horizontal filter bar — full width, collapsible on mobile */}
      <div className="mt-4 rounded-xl border border-[#0A1E2E]/10 bg-white">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5">
          <h3 className="text-sm font-bold text-[#0A1E2E]">
            Filters
            {activeCount > 0 ? (
              <span className="ml-2 rounded-full bg-[#0E7490] px-2 py-0.5 text-xs font-bold text-white">
                {activeCount} active
              </span>
            ) : null}
          </h3>
          <div className="flex items-center gap-3">
            {activeCount > 0 ? (
              <button
                type="button"
                onClick={() => setFilters(EMPTY_FILTERS)}
                className="text-xs font-semibold text-[#0E7490] hover:underline"
              >
                Clear all
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              className="rounded-lg border border-[#0A1E2E]/15 px-3 py-1.5 text-xs font-semibold text-[#0A1E2E] lg:hidden"
            >
              {filtersOpen ? "Hide filters ↑" : "Filters ↓"}
            </button>
          </div>
        </div>

        <div
          className={cn(
            "px-4 pb-4 pt-3 sm:px-5",
            filtersOpen ? "block" : "hidden lg:block",
          )}
        >
          <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
            {flights.length > 0 ? (
              <div className="w-52 max-w-full">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0A1E2E]/60">
                  Max price
                </label>
                <input
                  type="range"
                  min={stats.min}
                  max={stats.max}
                  step={100}
                  value={filters.maxPrice ?? stats.max}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      maxPrice:
                        Number(e.target.value) >= stats.max
                          ? null
                          : Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#0E7490]"
                  aria-label="Maximum price"
                />
                <p className="text-xs font-semibold text-[#0A1E2E]/60">
                  up to {formatINR(filters.maxPrice ?? stats.max)}
                </p>
              </div>
            ) : null}

            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0A1E2E]/60">
                Stops
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    [0, "Non-stop"],
                    [1, "1 stop"],
                    [2, "1+ stops"],
                  ] as Array<[number, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setFilters({
                        ...filters,
                        stops: toggleSet(filters.stops, key),
                      })
                    }
                    aria-pressed={filters.stops.has(key)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold",
                      filters.stops.has(key)
                        ? "border-[#0E7490] bg-[#0E7490] text-white"
                        : "border-[#0A1E2E]/20 text-[#0A1E2E]/70 hover:border-[#0E7490]",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0A1E2E]/60">
                Airlines
              </span>
              <div className="flex flex-wrap gap-2">
                {stats.airlines.map((airline) => (
                  <button
                    key={airline}
                    type="button"
                    onClick={() =>
                      setFilters({
                        ...filters,
                        airlines: toggleSet(filters.airlines, airline),
                      })
                    }
                    aria-pressed={filters.airlines.has(airline)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold",
                      filters.airlines.has(airline)
                        ? "border-[#0E7490] bg-[#0E7490] text-white"
                        : "border-[#0A1E2E]/20 text-[#0A1E2E]/70 hover:border-[#0E7490]",
                    )}
                  >
                    {airline}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0A1E2E]/60">
                Departure
              </label>
              <select
                value={[...filters.depBuckets][0] ?? ""}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    depBuckets: e.target.value
                      ? new Set([e.target.value])
                      : new Set(),
                  })
                }
                className="rounded-lg border border-[#0A1E2E]/15 bg-white px-3 py-2 text-sm font-semibold text-[#0A1E2E]"
                aria-label="Departure time"
              >
                <option value="">Any time</option>
                {["Before 6 AM", "6 AM – 12 PM", "12 PM – 6 PM", "After 6 PM"].map(
                  (b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ),
                )}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0A1E2E]/60">
                Arrival
              </label>
              <select
                value={[...filters.arrBuckets][0] ?? ""}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    arrBuckets: e.target.value
                      ? new Set([e.target.value])
                      : new Set(),
                  })
                }
                className="rounded-lg border border-[#0A1E2E]/15 bg-white px-3 py-2 text-sm font-semibold text-[#0A1E2E]"
                aria-label="Arrival time"
              >
                <option value="">Any time</option>
                {["Before 6 AM", "6 AM – 12 PM", "12 PM – 6 PM", "After 6 PM"].map(
                  (b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>

          <div
            className="mt-4 flex flex-wrap gap-2 border-t border-[#0A1E2E]/10 pt-4"
            role="group"
            aria-label="Sort results"
          >
            <span className="mr-1 self-center text-xs font-bold uppercase tracking-wide text-[#0A1E2E]/60">
              Sort
            </span>
            {(
              [
                ["price", "Cheapest"],
                ["duration", "Fastest"],
                ["departure", "Earliest departure"],
              ] as Array<[SortKey, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSort(key)}
                aria-pressed={sort === key}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm font-semibold",
                  sort === key
                    ? "border-[#0A1E2E] bg-[#0A1E2E] text-white"
                    : "border-[#0A1E2E]/15 bg-white text-[#0A1E2E]/70 hover:border-[#0E7490]",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Full-width results list */}
      <div className="mt-4">
        {visible.length === 0 ? (
          <EmptyState
            title="No flights match your filters"
            message="Try widening the price range, clearing a filter, or picking a different date. Demo inventory is limited to the test provider's schedule."
            action={
              <Button
                variant="outline"
                onClick={() => setFilters(EMPTY_FILTERS)}
              >
                Clear all filters
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {visible.map((f) => (
              <FlightCard
                key={f.id}
                flight={f}
                bookQuery={bookQuery}
                selectableAsReturn={selectableAsReturn}
                returnSelected={selectedReturnId === f.id}
                onSelectReturn={
                  onSelectReturn ? () => onSelectReturn(f) : undefined
                }
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ResultsContent() {
  const sp = useSearchParams();
  const { params, legs } = useMemo(
    () => parseSearchParams(sp),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sp.toString()],
  );
  const bookQuery = sp.toString();
  const [selectedReturn, setSelectedReturn] = useState<Flight | null>(null);

  const singleQuery = useQuery({
    queryKey: ["flights", "search", params],
    queryFn: () => searchFlights(params),
    enabled: !legs,
  });

  const multiQuery = useQuery({
    queryKey: ["flights", "multi-city", legs, params.cabin],
    queryFn: () =>
      searchMultiCity(legs ?? [], {
        adults: params.adults,
        children: params.children,
        infants: params.infants,
        cabin: params.cabin,
        specialFare: params.specialFare,
      }),
    enabled: !!legs,
  });

  const summary = legs
    ? `${legs.length}-city trip · ${legs.map((l) => `${l.origin} → ${l.destination}`).join(" · ")}`
    : `${airportLabel(params.origin)} → ${airportLabel(params.destination)}`;
  const modifyHref = `/flights/search?${sp.toString()}`;

  const outboundQuery = selectedReturn
    ? `${bookQuery}&returnFlightId=${encodeURIComponent(selectedReturn.id)}`
    : bookQuery;

  const renderSingle = (result: SearchResult) => (
    <>
      <ResultsSection
        label={
          params.tripType === "ROUND_TRIP"
            ? `Outbound · ${airportLabel(params.origin)} → ${airportLabel(params.destination)}`
            : `${airportLabel(params.origin)} → ${airportLabel(params.destination)}`
        }
        flights={result.outbound}
        bookQuery={outboundQuery}
        note={
          params.tripType === "ROUND_TRIP" && selectedReturn
            ? `Return selected: ${selectedReturn.airline} ${selectedReturn.flightNumber} · ${formatDateShort(selectedReturn.departureTime)} — it will be linked to your outbound booking.`
            : params.tripType === "ROUND_TRIP"
              ? "Pick a return flight below to link it to your outbound booking."
              : undefined
        }
      />
      {params.tripType === "ROUND_TRIP" ? (
        <ResultsSection
          label={`Return · ${airportLabel(params.destination)} → ${airportLabel(params.origin)}`}
          flights={result.inbound}
          bookQuery={bookQuery}
          selectableAsReturn
          selectedReturnId={selectedReturn?.id ?? null}
          onSelectReturn={(f) =>
            setSelectedReturn((prev) => (prev?.id === f.id ? null : f))
          }
          note="Select a return flight to link it to the outbound booking, or book any return leg on its own."
        />
      ) : null}
    </>
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-16">
      {/* Summary bar */}
      <section className="border-b border-[#0A1E2E]/10 bg-white px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-[#0A1E2E] sm:text-xl">
              {summary}
            </h1>
            <p className="text-sm text-[#0A1E2E]/60">
              {params.date ? formatDateShort(params.date) : ""}
              {params.returnDate ? ` → ${formatDateShort(params.returnDate)}` : ""} ·{" "}
              {params.adults + params.children + params.infants} traveller
              {params.adults + params.children + params.infants > 1 ? "s" : ""} ·{" "}
              {params.cabin.replace("_", " ")}
            </p>
          </div>
          <Link
            href={modifyHref}
            className="rounded-lg border border-[#0A1E2E]/20 px-4 py-2.5 text-sm font-semibold text-[#0A1E2E] hover:border-[#0E7490] hover:text-[#0E7490]"
          >
            Modify search
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {!legs ? (
          singleQuery.isPending ? (
            <div className="mt-8 space-y-4">
              <FlightCardSkeleton />
              <FlightCardSkeleton />
              <FlightCardSkeleton />
            </div>
          ) : singleQuery.isError || !singleQuery.data ? (
            <div className="mt-8">
              <ErrorState
                title="Could not load flights"
                message={
                  singleQuery.error instanceof Error
                    ? singleQuery.error.message
                    : "The flight search service is unavailable right now. Please try again."
                }
                onRetry={() => singleQuery.refetch()}
              />
            </div>
          ) : singleQuery.data.outbound.length === 0 &&
            singleQuery.data.inbound.length === 0 ? (
            <div className="mt-8">
              <EmptyState
                title="No flights found for this route and date"
                message="Demo inventory is limited to the test provider's schedule. Try a different date or a nearby airport."
                action={
                  <Link href={modifyHref}>
                    <Button>Modify search</Button>
                  </Link>
                }
              />
            </div>
          ) : (
            renderSingle(singleQuery.data)
          )
        ) : multiQuery.isPending ? (
          <div className="mt-8 space-y-4">
            <FlightCardSkeleton />
            <FlightCardSkeleton />
          </div>
        ) : multiQuery.isError || !multiQuery.data ? (
          <div className="mt-8">
            <ErrorState
              title="Could not load flights"
              message={
                multiQuery.error instanceof Error
                  ? multiQuery.error.message
                  : "The flight search service is unavailable right now. Please try again."
              }
              onRetry={() => multiQuery.refetch()}
            />
          </div>
        ) : (
          <>
            <p className="mt-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Multi-city trips book each leg as its own demo booking — pick a
              flight for every leg below.
            </p>
            {(legs ?? []).map((leg, i) => (
              <ResultsSection
                key={`${leg.origin}-${leg.destination}-${leg.date}`}
                label={`Leg ${i + 1}: ${airportLabel(leg.origin)} → ${airportLabel(leg.destination)} · ${formatDateShort(leg.date)}`}
                flights={multiQuery.data?.[i] ?? []}
                bookQuery={bookQuery}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

export default function FlightResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] px-4 py-8">
          <div className="mx-auto max-w-7xl space-y-4">
            <FlightCardSkeleton />
            <FlightCardSkeleton />
          </div>
        </div>
      }
    >
      <ResultsContent />
    </Suspense>
  );
}
