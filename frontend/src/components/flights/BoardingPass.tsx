// Tripora — Designed e-ticket / boarding pass.
// A real ticket artefact: main stub + perforated detach stub, DEMO watermark,
// CSS barcode. Used on the booking confirmation and the check-in page.

"use client";

import {
  formatDateShort,
  formatDuration,
  formatTime,
  type Flight,
} from "./api";
import { cn } from "./ui";

export default function BoardingPass({
  flight,
  passengerName,
  seat,
  pnr,
  gate,
  terminal,
  boardingTime,
  boardingGroup,
  className,
}: {
  flight: Flight;
  passengerName: string;
  seat?: string;
  pnr: string;
  gate?: string;
  terminal?: string;
  boardingTime?: string;
  boardingGroup?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-[#0A1E2E]/15 bg-white shadow-[0_10px_30px_rgba(10,30,46,0.12)]",
        className,
      )}
    >
      {/* DEMO watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
      >
        <span className="-rotate-12 select-none whitespace-nowrap border-4 border-amber-500/50 px-6 py-2 text-3xl font-black uppercase tracking-[0.3em] text-amber-600/40">
          Demo ticket
        </span>
      </div>

      {/* Header strip */}
      <div className="flex items-center justify-between bg-[#0A1E2E] px-5 py-3 text-white">
        <p className="text-sm font-bold tracking-wide">
          TRIPORA <span className="font-normal text-white/60">· Boarding pass</span>
        </p>
        <p className="text-xs font-semibold uppercase tracking-widest text-white/60">
          {flight.airline} {flight.flightNumber}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row">
        {/* Main stub */}
        <div className="flex-1 px-5 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-2xl font-bold tabular-nums leading-none text-[#0A1E2E]">
                {formatTime(flight.departureTime)}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#0A1E2E]">
                {flight.origin} ({flight.originCode})
              </p>
              <p className="text-xs text-[#0A1E2E]/50">
                {formatDateShort(flight.departureTime)}
                {terminal ? ` · Terminal ${terminal}` : ""}
              </p>
            </div>
            <div className="text-center">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#0A1E2E]/40">
                {formatDuration(flight.durationMinutes)}
              </p>
              <div className="relative mx-1 my-2 h-px w-24 bg-[#0A1E2E]/25 sm:w-32">
                <span className="absolute -top-[5px] left-1/2 -translate-x-1/2 rounded-full bg-[#0E7490] px-1.5 py-0.5 text-[9px] font-bold text-white">
                  ✈
                </span>
              </div>
              <p className="text-[11px] text-[#0A1E2E]/50">
                {flight.stops === 0 ? "Non-stop" : `${flight.stops} stop`}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold tabular-nums leading-none text-[#0A1E2E]">
                {formatTime(flight.arrivalTime)}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#0A1E2E]">
                {flight.destination} ({flight.destinationCode})
              </p>
              <p className="text-xs text-[#0A1E2E]/50">
                {formatDateShort(flight.arrivalTime)}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-dashed border-[#0A1E2E]/20 pt-4 text-sm sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#0A1E2E]/40">
                Passenger
              </p>
              <p className="font-semibold text-[#0A1E2E]">{passengerName}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#0A1E2E]/40">
                Seat
              </p>
              <p className="font-semibold text-[#0A1E2E]">
                {seat ?? "Auto-assign"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#0A1E2E]/40">
                Gate
              </p>
              <p className="font-semibold text-[#0A1E2E]">{gate ?? "—"}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#0A1E2E]/40">
                Boarding
              </p>
              <p className="font-semibold text-[#0A1E2E]">
                {boardingTime ? formatTime(boardingTime) : "45 min before departure"}
              </p>
            </div>
          </div>
        </div>

        {/* Perforation */}
        <div className="relative hidden w-px border-l border-dashed border-[#0A1E2E]/25 sm:block">
          <span className="absolute -left-[7px] -top-[7px] h-3.5 w-3.5 rounded-full border border-[#0A1E2E]/15 bg-[#FAF7F2]" />
          <span className="absolute -bottom-[7px] -left-[7px] h-3.5 w-3.5 rounded-full border border-[#0A1E2E]/15 bg-[#FAF7F2]" />
        </div>

        {/* Detach stub */}
        <div className="flex w-full flex-row items-center justify-between gap-4 border-t border-dashed border-[#0A1E2E]/25 px-5 py-4 sm:w-44 sm:flex-col sm:justify-center sm:border-l sm:border-t-0">
          <div className="text-center">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#0A1E2E]/40">
              PNR
            </p>
            <p className="text-lg font-black tracking-[0.2em] text-[#0A1E2E]">
              {pnr}
            </p>
            {boardingGroup ? (
              <p className="mt-1 text-xs font-semibold text-[#0E7490]">
                Group {boardingGroup}
              </p>
            ) : null}
          </div>
          <div
            aria-hidden="true"
            className="h-10 w-28 bg-[repeating-linear-gradient(90deg,#0A1E2E_0_2px,transparent_2px_5px,#0A1E2E_5px_6px,transparent_6px_10px)]"
          />
        </div>
      </div>

      <p className="border-t border-[#0A1E2E]/10 bg-[#FAF7F2] px-5 py-2.5 text-[11px] leading-relaxed text-[#0A1E2E]/55">
        DEMO boarding pass — generated from test data. Not a valid travel
        document. Carry a government photo ID; report at the gate 45 minutes
        before departure.
      </p>
    </div>
  );
}
