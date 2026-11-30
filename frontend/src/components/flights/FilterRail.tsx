// Tripora — Left filter rail for flight results.
// Every filter value shows its own lowest fare, so filtering is also
// comparing. Price range, stops, airlines, departure/arrival time buckets.

"use client";

import { useMemo } from "react";
import { formatINR, formatTime, timeBucket, type Flight } from "./api";
import { cn } from "./ui";

export interface FlightFilters {
  maxPrice: number | null;
  stops: Set<number>; // 0, 1, 2 (2 = 1+ stops)
  airlines: Set<string>;
  depBuckets: Set<string>;
  arrBuckets: Set<string>;
}

export const EMPTY_FILTERS: FlightFilters = {
  maxPrice: null,
  stops: new Set(),
  airlines: new Set(),
  depBuckets: new Set(),
  arrBuckets: new Set(),
};

export function applyFilters(flights: Flight[], f: FlightFilters): Flight[] {
  return flights.filter((fl) => {
    const price = cheapestFare(fl);
    if (f.maxPrice !== null && price > f.maxPrice) return false;
    if (f.stops.size > 0) {
      const key = fl.stops >= 2 ? 2 : fl.stops;
      if (!f.stops.has(key)) return false;
    }
    if (f.airlines.size > 0 && !f.airlines.has(fl.airline)) return false;
    if (f.depBuckets.size > 0) {
      const h = new Date(fl.departureTime).getHours();
      if (!f.depBuckets.has(timeBucket(h))) return false;
    }
    if (f.arrBuckets.size > 0) {
      const h = new Date(fl.arrivalTime).getHours();
      if (!f.arrBuckets.has(timeBucket(h))) return false;
    }
    return true;
  });
}

export function cheapestFare(fl: Flight): number {
  if (fl.fareFamilies && fl.fareFamilies.length > 0) {
    return Math.min(...fl.fareFamilies.map((x) => x.price));
  }
  return fl.totalFare;
}

function toggle<T>(set: Set<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

function FilterGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-[#0A1E2E]/5 py-4 last:border-0">
      <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-[#0A1E2E]/60">
        {title}
      </h3>
      {children}
    </section>
  );
}

function CheckRow({
  label,
  sub,
  checked,
  onChange,
}: {
  label: string;
  sub?: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 py-1.5 text-sm text-[#0A1E2E]">
      <span className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="h-4 w-4 accent-[#0E7490]"
        />
        {label}
      </span>
      {sub ? (
        <span className="text-xs font-semibold tabular-nums text-[#0A1E2E]/50">
          {sub}
        </span>
      ) : null}
    </label>
  );
}

const BUCKETS = ["Before 6 AM", "6 AM – 12 PM", "12 PM – 6 PM", "After 6 PM"];

export default function FilterRail({
  flights,
  filters,
  onChange,
  onReset,
}: {
  flights: Flight[];
  filters: FlightFilters;
  onChange: (f: FlightFilters) => void;
  onReset: () => void;
}) {
  const stats = useMemo(() => {
    const min = Math.min(...flights.map(cheapestFare));
    const max = Math.max(...flights.map(cheapestFare));
    const byAirline = new Map<string, number>();
    const byStops = new Map<number, number>();
    const byDep = new Map<string, number>();
    const byArr = new Map<string, number>();
    for (const fl of flights) {
      const p = cheapestFare(fl);
      byAirline.set(fl.airline, Math.min(byAirline.get(fl.airline) ?? Infinity, p));
      const sk = fl.stops >= 2 ? 2 : fl.stops;
      byStops.set(sk, Math.min(byStops.get(sk) ?? Infinity, p));
      const db = timeBucket(new Date(fl.departureTime).getHours());
      byDep.set(db, Math.min(byDep.get(db) ?? Infinity, p));
      const ab = timeBucket(new Date(fl.arrivalTime).getHours());
      byArr.set(ab, Math.min(byArr.get(ab) ?? Infinity, p));
    }
    return { min, max, byAirline, byStops, byDep, byArr };
  }, [flights]);

  const activeCount =
    (filters.maxPrice !== null ? 1 : 0) +
    filters.stops.size +
    filters.airlines.size +
    filters.depBuckets.size +
    filters.arrBuckets.size;

  const stopLabels: Array<[number, string]> = [
    [0, "Non-stop"],
    [1, "1 stop"],
    [2, "1+ stops"],
  ];

  return (
    <aside className="rounded-xl border border-[#0A1E2E]/10 bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[#0A1E2E]">Filters</h2>
        {activeCount > 0 ? (
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-semibold text-[#0E7490] hover:underline"
          >
            Clear all ({activeCount})
          </button>
        ) : null}
      </div>

      <FilterGroup title="Price (per adult)">
        <input
          type="range"
          min={stats.min}
          max={stats.max}
          step={100}
          value={filters.maxPrice ?? stats.max}
          onChange={(e) =>
            onChange({
              ...filters,
              maxPrice: Number(e.target.value) >= stats.max ? null : Number(e.target.value),
            })
          }
          className="w-full accent-[#0E7490]"
          aria-label="Maximum price"
        />
        <div className="flex justify-between text-xs font-semibold text-[#0A1E2E]/60">
          <span>{formatINR(stats.min)}</span>
          <span className={cn(filters.maxPrice !== null && "text-[#0E7490]")}>
            up to {formatINR(filters.maxPrice ?? stats.max)}
          </span>
        </div>
      </FilterGroup>

      <FilterGroup title="Stops">
        {stopLabels.map(([key, label]) => {
          const lowest = stats.byStops.get(key);
          if (lowest === undefined) return null;
          return (
            <CheckRow
              key={key}
              label={label}
              sub={formatINR(lowest)}
              checked={filters.stops.has(key)}
              onChange={() =>
                onChange({ ...filters, stops: toggle(filters.stops, key) })
              }
            />
          );
        })}
      </FilterGroup>

      <FilterGroup title="Airlines">
        {[...stats.byAirline.entries()]
          .sort((a, b) => a[1] - b[1])
          .map(([airline, lowest]) => (
            <CheckRow
              key={airline}
              label={airline}
              sub={formatINR(lowest)}
              checked={filters.airlines.has(airline)}
              onChange={() =>
                onChange({
                  ...filters,
                  airlines: toggle(filters.airlines, airline),
                })
              }
            />
          ))}
      </FilterGroup>

      <FilterGroup title="Departure time">
        {BUCKETS.map((b) => {
          const lowest = stats.byDep.get(b);
          if (lowest === undefined) return null;
          return (
            <CheckRow
              key={b}
              label={b}
              sub={formatINR(lowest)}
              checked={filters.depBuckets.has(b)}
              onChange={() =>
                onChange({
                  ...filters,
                  depBuckets: toggle(filters.depBuckets, b),
                })
              }
            />
          );
        })}
      </FilterGroup>

      <FilterGroup title="Arrival time">
        {BUCKETS.map((b) => {
          const lowest = stats.byArr.get(b);
          if (lowest === undefined) return null;
          return (
            <CheckRow
              key={b}
              label={b}
              sub={formatINR(lowest)}
              checked={filters.arrBuckets.has(b)}
              onChange={() =>
                onChange({
                  ...filters,
                  arrBuckets: toggle(filters.arrBuckets, b),
                })
              }
            />
          );
        })}
      </FilterGroup>

      <p className="pt-3 text-[11px] leading-relaxed text-[#0A1E2E]/45">
        Times shown are local. Fares are demo fares from the test provider —{" "}
        {formatTime(new Date().toISOString())} IST.
      </p>
    </aside>
  );
}
