// Tripora — Flight check-in page.
// LAYOUT: narrow centered column (max-w-2xl) with a vertical 3-step flow —
// PNR entry → flight & seat review → boarding pass artefact — plus a
// baggage strip at the bottom. Deliberately the calmest, most focused page
// in the flights module: one column, one job at a time.
//
// Backend contract (verified against FlightStatusService):
// GET /api/flights/{pnr}/checkin returns the check-in window (opens 48h
// before departure, closes 1h before), availableSeats, boardingPassAvailable
// and the AIRLINE's own checkinUrl — Tripora does not check in on the
// airline's behalf. Seats are confirmed via POST
// /api/flight-bookings/{pnr}/seats, then the demo boarding pass is rendered
// from the booking itself.

"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import BoardingPass from "../../../components/flights/BoardingPass";
import SeatMap from "../../../components/flights/SeatMap";
import {
  flightFromBooking,
  formatDateShort,
  formatTime,
  getCheckInInfo,
  getFlightBookingByPnr,
  selectSeats,
  type CheckInInfo,
  type FlightBooking,
} from "../../../components/flights/api";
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
  labelClass,
} from "../../../components/flights/ui";

const STEPS = ["Enter PNR", "Review & pick seats", "Boarding pass"];

function MiniStepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center justify-center gap-0">
      {STEPS.map((label, i) => (
        <li key={label} className="flex items-center">
          <div className="flex flex-col items-center">
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold",
                i < step
                  ? "bg-[#0E7490] text-white"
                  : i === step
                    ? "bg-[#0A1E2E] text-white"
                    : "bg-[#0A1E2E]/10 text-[#0A1E2E]/50",
              )}
            >
              {i < step ? "✓" : i + 1}
            </span>
            <span
              className={cn(
                "mt-1.5 whitespace-nowrap text-[11px] font-semibold",
                i === step ? "text-[#0A1E2E]" : "text-[#0A1E2E]/45",
              )}
            >
              {label}
            </span>
          </div>
          {i < STEPS.length - 1 ? (
            <span
              className={cn(
                "mx-2 mb-5 h-px w-10 sm:w-16",
                i < step ? "bg-[#0E7490]" : "bg-[#0A1E2E]/15",
              )}
            />
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function CheckInContent() {
  const sp = useSearchParams();
  const [pnr, setPnr] = useState(sp.get("pnr") ?? "");
  const [info, setInfo] = useState<CheckInInfo | null>(null);
  const [booking, setBooking] = useState<FlightBooking | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [savingSeats, setSavingSeats] = useState(false);
  const [checkedIn, setCheckedIn] = useState(false);

  const step = !info || !booking ? 0 : checkedIn ? 2 : 1;

  const fetchInfo = async (value: string) => {
    const clean = value.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setCheckedIn(false);
    setSelectedSeats([]);
    try {
      const [checkin, bk] = await Promise.all([
        getCheckInInfo(clean),
        getFlightBookingByPnr(clean),
      ]);
      setInfo(checkin);
      setBooking({ ...bk, flight: flightFromBooking(bk) });
      setSelectedSeats(bk.seats ?? []);
      setCheckedIn((bk.seats ?? []).length > 0 && checkin.boardingPassAvailable);
    } catch (e) {
      setInfo(null);
      setBooking(null);
      setError(
        e instanceof Error
          ? e.message
          : "No check-in found for this PNR. Check the code and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const confirmSeats = async () => {
    if (!booking || !info) return;
    setSavingSeats(true);
    setError(null);
    try {
      const updated = await selectSeats(booking.pnr, selectedSeats);
      setBooking({ ...updated, flight: flightFromBooking(updated) });
      setCheckedIn(true);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Seats could not be saved. Please try different seats.",
      );
    } finally {
      setSavingSeats(false);
    }
  };

  const flight = booking ? (booking.flight ?? flightFromBooking(booking)) : null;
  const firstPassenger = booking?.passengers[0];

  return (
    <div className="min-h-screen bg-[#FAF7F2] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="text-center">
          <DemoBadge />
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#0A1E2E]">
            Web check-in
          </h1>
          <p className="mt-2 text-sm text-[#0A1E2E]/60">
            Confirm your seats and get your boarding pass. Demo check-in — no
            real flight is affected.
          </p>
        </div>

        <div className="mt-8">
          <MiniStepper step={step} />
        </div>

        {/* Step 1 — PNR */}
        <Card className="mt-8 p-5 sm:p-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchInfo(pnr);
            }}
          >
            <label className={labelClass} htmlFor="checkin-pnr">
              Booking PNR
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="checkin-pnr"
                value={pnr}
                onChange={(e) => setPnr(e.target.value.toUpperCase())}
                placeholder="e.g. TRP123"
                maxLength={10}
                className={cn(inputClass, "font-mono tracking-[0.2em]")}
              />
              <Button type="submit" disabled={loading} className="sm:shrink-0">
                {loading ? <Spinner label="Finding…" /> : "Find booking"}
              </Button>
            </div>
          </form>
          {error && !info ? (
            <div className="mt-4">
              <ErrorState
                title="Check-in not found"
                message={error}
                onRetry={() => fetchInfo(pnr)}
              />
            </div>
          ) : null}
        </Card>

        {loading ? (
          <div className="mt-5 space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : null}

        {/* Step 2 — review + seats */}
        {info && booking && flight && !checkedIn ? (
          <Card className="mt-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-[#0A1E2E]">
                  {booking.airlineCode} {booking.flightNumber}
                </p>
                <p className="text-sm text-[#0A1E2E]/60">
                  {formatTime(booking.departure)} {booking.originCode} →{" "}
                  {formatTime(booking.arrival)} {booking.destinationCode} ·{" "}
                  {formatDateShort(booking.departure)}
                </p>
                <p className="mt-1 text-xs text-[#0A1E2E]/50">
                  PNR {info.pnr} · {booking.fareFamilyName ?? booking.fareFamily} fare
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-bold",
                  info.checkinAvailable
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800",
                )}
              >
                {info.checkinAvailable
                  ? "Check-in open"
                  : "Check-in opens 48h before departure"}
              </span>
            </div>

            {info.note ? (
              <p className="mt-4 rounded-lg bg-[#FAF7F2] px-4 py-3 text-sm leading-relaxed text-[#0A1E2E]/70">
                {info.note}
              </p>
            ) : null}
            {info.checkinOpensAt ? (
              <p className="mt-2 text-xs text-[#0A1E2E]/50">
                Window: {formatDateShort(info.checkinOpensAt)}{" "}
                {formatTime(info.checkinOpensAt)} →{" "}
                {formatDateShort(info.checkinClosesAt ?? "")}{" "}
                {info.checkinClosesAt ? formatTime(info.checkinClosesAt) : ""}
              </p>
            ) : null}

            <h2 className="mt-5 text-sm font-bold uppercase tracking-wide text-[#0A1E2E]/60">
              Pick seats ({booking.passengers.length} passenger
              {booking.passengers.length > 1 ? "s" : ""})
            </h2>
            <div className="mt-3">
              <SeatMap
                flight={flight}
                selected={selectedSeats}
                maxSeats={booking.passengers.length}
                availableSeats={info.availableSeats}
                onToggle={(seat) =>
                  setSelectedSeats((prev) =>
                    prev.includes(seat)
                      ? prev.filter((s) => s !== seat)
                      : prev.length >= booking.passengers.length
                        ? prev
                        : [...prev, seat],
                  )
                }
              />
            </div>
            <p className="mt-2 text-xs text-[#0A1E2E]/50">
              Seats shown are the airline&apos;s live availability for this
              demo flight (rows 1–14).
            </p>

            {error ? (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
              {info.checkinUrl ? (
                <a
                  href={info.checkinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center rounded-lg border border-[#0A1E2E]/20 px-4 py-2.5 text-sm font-semibold text-[#0A1E2E] hover:border-[#0E7490] hover:text-[#0E7490]"
                >
                  Airline check-in ↗
                </a>
              ) : null}
              <Button
                onClick={confirmSeats}
                disabled={!info.checkinAvailable || savingSeats}
              >
                {savingSeats ? (
                  <Spinner label="Saving seats…" />
                ) : info.checkinAvailable ? (
                  "Confirm seats & get boarding pass"
                ) : (
                  "Check-in not open yet"
                )}
              </Button>
            </div>
          </Card>
        ) : null}

        {/* Step 3 — boarding pass */}
        {info && booking && flight && checkedIn && firstPassenger ? (
          <div className="mt-5">
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              ✓ Seats confirmed. Show this demo boarding pass at the gate with
              a photo ID.
            </div>
            <BoardingPass
              flight={flight}
              passengerName={`${firstPassenger.firstName} ${firstPassenger.lastName}`}
              seat={booking.seats?.[0] ?? firstPassenger.seatNumber}
              pnr={info.pnr}
            />
            {booking.passengers.length > 1 ? (
              <Card className="mt-4 p-5">
                <h2 className="text-sm font-bold text-[#0A1E2E]">
                  Other passengers on this PNR
                </h2>
                <ul className="mt-2 divide-y divide-[#0A1E2E]/5 text-sm">
                  {booking.passengers.slice(1).map((p, i) => (
                    <li key={i} className="flex justify-between py-2">
                      <span className="text-[#0A1E2E]">
                        {p.firstName} {p.lastName}
                      </span>
                      <span className="text-[#0A1E2E]/60">
                        Seat {booking.seats?.[i + 1] ?? p.seatNumber ?? "Auto-assign"}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}
            <div className="mt-5 flex justify-center gap-3">
              <Button onClick={() => window.print()}>Print boarding pass</Button>
              <Link href="/flights/manage">
                <Button variant="outline">Manage trips</Button>
              </Link>
            </div>
          </div>
        ) : null}

        {!info && !loading ? (
          <div className="mt-5">
            <EmptyState
              title="No booking loaded"
              message="Enter the 6-character PNR from your demo e-ticket to pull up the flight and check in."
            />
          </div>
        ) : null}

        {/* Baggage strip */}
        {flight ? (
          <div className="mt-6 rounded-xl border border-[#0A1E2E]/10 bg-white p-4">
            <h2 className="text-sm font-bold text-[#0A1E2E]">
              Baggage allowance
            </h2>
            <p className="mt-1 text-sm text-[#0A1E2E]/60">
              Cabin: {flight.fareFamilies?.[0]?.cabinBag ?? "7 kg cabin"} ·
              Check-in: {flight.fareFamilies?.[0]?.checkinBag ?? "15 kg"} ·
              Extra bags can be added at booking or at the airport counter.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function FlightCheckInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] px-4 py-10">
          <div className="mx-auto max-w-2xl">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="mt-6 h-64 w-full" />
          </div>
        </div>
      }
    >
      <CheckInContent />
    </Suspense>
  );
}
