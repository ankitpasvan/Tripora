// Tripora — Mock seat map for flight booking.
// Deterministic "occupied" seats derived from the flight id so the map is
// stable across renders. Rows 1–2 are extra-legroom (paid), the rest standard.
// Seats are mock selections only — the backend confirms the final allocation.

"use client";

import { useMemo } from "react";
import { formatINR, type Flight } from "./api";
import { cn } from "./ui";

const ROWS = 14;
const SEAT_LETTERS = ["A", "B", "C", "D", "E", "F"] as const;
const EXTRA_LEGROOM_FEE = 499;

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function seatFee(row: number): number {
  return row <= 2 ? EXTRA_LEGROOM_FEE : 0;
}

export default function SeatMap({
  flight,
  selected,
  maxSeats,
  onToggle,
  /** When provided (from GET /api/flights/{pnr}/checkin), this is the
   *  source of truth for availability — seats outside it are occupied. */
  availableSeats,
}: {
  flight: Flight;
  selected: string[];
  maxSeats: number;
  onToggle: (seat: string) => void;
  availableSeats?: string[];
}) {
  const occupied = useMemo(() => {
    if (availableSeats) {
      const free = new Set(availableSeats);
      const set = new Set<string>();
      for (let r = 1; r <= ROWS; r++) {
        for (const letter of SEAT_LETTERS) {
          const seat = `${r}${letter}`;
          if (!free.has(seat)) set.add(seat);
        }
      }
      return set;
    }
    const set = new Set<string>();
    const base = hashString(flight.id + flight.flightNumber);
    for (let r = 1; r <= ROWS; r++) {
      for (const letter of SEAT_LETTERS) {
        const h = hashString(`${base}:${r}${letter}`);
        if (h % 10 < 3) set.add(`${r}${letter}`); // ~30% occupied
      }
    }
    return set;
  }, [flight.id, flight.flightNumber, availableSeats]);

  const selectedSet = new Set(selected);
  const seatFees = selected.reduce((sum, s) => {
    const row = parseInt(s, 10);
    return sum + (Number.isNaN(row) ? 0 : seatFee(row));
  }, 0);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#0A1E2E]/60">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded border border-[#0A1E2E]/30 bg-white" />
          Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded bg-[#0E7490]" />
          Selected
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded bg-[#0A1E2E]/15" />
          Occupied
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded border-2 border-amber-500 bg-white" />
          Extra legroom · +{formatINR(EXTRA_LEGROOM_FEE)}
        </span>
      </div>

      <div className="mx-auto mt-4 max-w-sm rounded-t-[64px] border border-b-0 border-[#0A1E2E]/15 bg-[#FAF7F2] px-6 pb-4 pt-6">
        <p className="mb-4 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-[#0A1E2E]/40">
          ✈ {flight.flightNumber} · {flight.aircraft ?? "A320neo"} · Front
        </p>
        <div className="space-y-1.5">
          {Array.from({ length: ROWS }, (_, i) => i + 1).map((row) => (
            <div key={row} className="flex items-center gap-1.5">
              <span className="w-5 text-right text-[11px] font-semibold tabular-nums text-[#0A1E2E]/40">
                {row}
              </span>
              {SEAT_LETTERS.map((letter, idx) => {
                const seat = `${row}${letter}`;
                const isOccupied = occupied.has(seat);
                const isSelected = selectedSet.has(seat);
                const isLegroom = row <= 2;
                return (
                  <span key={seat} className="contents">
                    {idx === 3 ? (
                      <span className="w-5 shrink-0 text-center text-[10px] text-[#0A1E2E]/30">
                        ║
                      </span>
                    ) : null}
                    <button
                      type="button"
                      disabled={isOccupied}
                      aria-label={`Seat ${seat}${isOccupied ? " (occupied)" : ""}${isSelected ? " (selected)" : ""}`}
                      aria-pressed={isSelected}
                      onClick={() => onToggle(seat)}
                      className={cn(
                        "h-8 w-8 rounded-t-lg rounded-b-sm text-[11px] font-bold transition-colors sm:h-9 sm:w-9",
                        isOccupied &&
                          "cursor-not-allowed bg-[#0A1E2E]/15 text-[#0A1E2E]/30",
                        !isOccupied &&
                          !isSelected &&
                          "border border-[#0A1E2E]/25 bg-white text-[#0A1E2E]/70 hover:border-[#0E7490] hover:text-[#0E7490]",
                        !isOccupied &&
                          isSelected &&
                          "bg-[#0E7490] text-white shadow",
                        !isOccupied && isLegroom && !isSelected && "border-2 border-amber-500",
                      )}
                    >
                      {letter}
                    </button>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-[#0A1E2E]/40">
          Rear
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-[#0A1E2E]/70">
          {selected.length === 0 ? (
            <>Pick up to {maxSeats} seat{maxSeats > 1 ? "s" : ""} — or skip and we auto-assign at check-in.</>
          ) : (
            <>
              Selected:{" "}
              <span className="font-bold text-[#0A1E2E]">
                {selected.join(", ")}
              </span>
            </>
          )}
        </p>
        {seatFees > 0 ? (
          <p className="font-semibold text-[#0A1E2E]">
            Seat fees: {formatINR(seatFees)}
          </p>
        ) : null}
      </div>
    </div>
  );
}
