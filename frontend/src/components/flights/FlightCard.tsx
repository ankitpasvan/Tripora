// Tripora — Flight result card with expandable fare-family comparison table.
// Shows airline + flight no., times, terminal, duration, stops, fare and
// refundability inline; the fare table compares baggage / cancellation /
// date-change / seat / meal per fare family.

"use client";

import { useState } from "react";
import Link from "next/link";
import {
  formatDuration,
  formatINR,
  formatTime,
  type FareFamily,
  type Flight,
} from "./api";
import { DemoBadge, cn } from "./ui";

function FareFamilyTable({
  families,
  selectedId,
  onSelect,
}: {
  families: FareFamily[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  if (families.length === 0) return null;
  const rows: Array<{ label: string; value: (f: FareFamily) => string }> = [
    { label: "Cabin bag", value: (f) => f.cabinBag },
    { label: "Check-in bag", value: (f) => f.checkinBag },
    { label: "Cancellation", value: (f) => f.cancellation },
    {
      label: "Date change",
      value: (f) =>
        f.dateChangeFee === undefined
          ? "—"
          : f.dateChangeFee === 0
            ? "Free"
            : `${formatINR(f.dateChangeFee)} fee`,
    },
    { label: "Seat selection", value: (f) => f.seatSelection },
    { label: "Meal", value: (f) => f.meal },
  ];
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-[#0A1E2E]/10">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="bg-[#FAF7F2] text-xs uppercase tracking-wide text-[#0A1E2E]/60">
            <th className="px-3 py-2.5 font-semibold">Fare option</th>
            {families.map((f) => (
              <th key={f.id} className="px-3 py-2.5 font-semibold">
                <button
                  type="button"
                  onClick={() => onSelect(f.id)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs normal-case tracking-normal",
                    selectedId === f.id
                      ? "border-[#0E7490] bg-[#0E7490] text-white"
                      : "border-[#0A1E2E]/20 text-[#0A1E2E]",
                  )}
                >
                  {f.name}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.label}
              className="border-t border-[#0A1E2E]/5 text-[#0A1E2E]/80"
            >
              <td className="px-3 py-2 font-medium text-[#0A1E2E]/60">
                {row.label}
              </td>
              {families.map((f) => (
                <td key={f.id} className="px-3 py-2">
                  {row.value(f)}
                </td>
              ))}
            </tr>
          ))}
          <tr className="border-t border-[#0A1E2E]/10 bg-[#FAF7F2]/70 font-bold text-[#0A1E2E]">
            <td className="px-3 py-2.5">Fare</td>
            {families.map((f) => (
              <td key={f.id} className="px-3 py-2.5">
                {formatINR(f.price)}
                {f.refundable ? (
                  <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                    Refundable
                  </span>
                ) : (
                  <span className="ml-2 rounded-full bg-[#0A1E2E]/5 px-2 py-0.5 text-[11px] font-semibold text-[#0A1E2E]/60">
                    Non-refundable
                  </span>
                )}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default function FlightCard({
  flight,
  bookQuery,
  /** Round-trip return selection: when set, the card offers "Select as
   *  return" instead of only booking the leg directly. */
  selectableAsReturn,
  returnSelected,
  onSelectReturn,
}: {
  flight: Flight;
  /** Extra query params (search context) carried into the booking page. */
  bookQuery: string;
  selectableAsReturn?: boolean;
  returnSelected?: boolean;
  onSelectReturn?: () => void;
}) {
  const families = flight.fareFamilies ?? [];
  const cheapest =
    families.length > 0
      ? families.reduce((a, b) => (a.price <= b.price ? a : b))
      : null;
  const [expanded, setExpanded] = useState(false);
  const [selectedFamily, setSelectedFamily] = useState<string>(
    cheapest?.id ?? "",
  );
  const selected =
    families.find((f) => f.id === selectedFamily) ?? cheapest ?? null;
  const price = selected?.price ?? flight.totalFare;

  const bookHref = `/flights/${encodeURIComponent(flight.id)}/book?${bookQuery}${
    selected ? `&fareFamilyId=${encodeURIComponent(selected.id)}` : ""
  }`;

  return (
    <article className="rounded-xl border border-[#0A1E2E]/10 bg-white p-4 shadow-[0_1px_2px_rgba(10,30,46,0.06)] transition-shadow hover:shadow-[0_6px_20px_rgba(10,30,46,0.10)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0E7490]/10 text-sm font-bold text-[#0E7490]">
            {flight.airlineCode?.slice(0, 2) ?? "✈"}
          </span>
          <div>
            <p className="text-sm font-bold text-[#0A1E2E]">
              {flight.airline}
              <span className="ml-2 font-medium text-[#0A1E2E]/50">
                {flight.flightNumber}
              </span>
            </p>
            <p className="text-xs text-[#0A1E2E]/50">
              {flight.aircraft ?? "Narrow-body"} ·{" "}
              {flight.availableSeats !== undefined
                ? `${flight.availableSeats} seats left`
                : "Seats available"}
            </p>
          </div>
        </div>
        <DemoBadge />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div>
          <p className="text-xl font-bold tabular-nums text-[#0A1E2E]">
            {formatTime(flight.departureTime)}
          </p>
          <p className="text-xs font-semibold text-[#0A1E2E]/60">
            {flight.originCode}
            {flight.terminal ? ` · T${flight.terminal}` : ""}
          </p>
        </div>
        <div className="min-w-[120px] flex-1 text-center">
          <p className="text-xs font-medium text-[#0A1E2E]/50">
            {formatDuration(flight.durationMinutes)}
          </p>
          <div className="relative mx-2 my-1.5 h-px bg-[#0A1E2E]/20">
            <span className="absolute -top-[3px] left-0 h-[7px] w-[7px] rounded-full border-2 border-[#0E7490] bg-white" />
            <span className="absolute -top-[3px] right-0 h-[7px] w-[7px] rounded-full bg-[#0E7490]" />
          </div>
          <p className="text-xs text-[#0A1E2E]/50">
            {flight.stops === 0
              ? "Non-stop"
              : `${flight.stops} stop${flight.stops > 1 ? "s" : ""}${
                  flight.stopCities?.length
                    ? ` · via ${flight.stopCities.join(", ")}`
                    : ""
                }`}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold tabular-nums text-[#0A1E2E]">
            {formatTime(flight.arrivalTime)}
          </p>
          <p className="text-xs font-semibold text-[#0A1E2E]/60">
            {flight.destinationCode}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#0A1E2E]/5 pt-4">
        <div>
          <p className="text-2xl font-bold tabular-nums text-[#0A1E2E]">
            {formatINR(price)}
          </p>
          <p className="text-xs text-[#0A1E2E]/50">
            per adult · incl. taxes
            {selected ? ` · ${selected.name} fare` : ""}
          </p>
          <p className="mt-0.5 text-xs font-semibold">
            {flight.refundable || selected?.refundable ? (
              <span className="text-emerald-700">Partially refundable</span>
            ) : (
              <span className="text-[#0A1E2E]/60">Non-refundable</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {families.length > 0 ? (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0E7490] hover:bg-[#0E7490]/10"
              aria-expanded={expanded}
            >
              {expanded ? "Hide fare details ↑" : "View fare details ↓"}
            </button>
          ) : null}
          {selectableAsReturn ? (
            <button
              type="button"
              onClick={onSelectReturn}
              aria-pressed={returnSelected}
              className={cn(
                "rounded-lg border px-4 py-2.5 text-sm font-semibold",
                returnSelected
                  ? "border-[#0E7490] bg-[#0E7490] text-white"
                  : "border-[#0E7490] text-[#0E7490] hover:bg-[#0E7490]/10",
              )}
            >
              {returnSelected ? "✓ Return selected" : "Select as return"}
            </button>
          ) : null}
          <Link
            href={bookHref}
            className="inline-flex items-center justify-center rounded-lg bg-[#0E7490] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5e75] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7490] focus-visible:ring-offset-2"
          >
            Book now
          </Link>
        </div>
      </div>

      {expanded ? (
        <FareFamilyTable
          families={families}
          selectedId={selectedFamily}
          onSelect={setSelectedFamily}
        />
      ) : null}
    </article>
  );
}
