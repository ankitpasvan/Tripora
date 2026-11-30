"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  apiGet,
  apiPost,
  formatDate,
  formatINR,
  formatTime,
  getErrorMessage,
  normalizeBooking,
  statusLabel,
  statusTone,
  type TrainBooking,
} from "../../../components/trains/api";
import {
  Card,
  DemoBadge,
  EmptyState,
  ErrorState,
  PrimaryButton,
  SecondaryButton,
  Skeleton,
} from "../../../components/trains/ui";

/**
 * LAYOUT — "Ticket artifact": a centred paper ticket with a status
 * banner, a perforated divider (dashed rule + punched circles), a
 * passenger manifest and fare block. No other Tripora page renders a
 * ticket as a physical object.
 */
export default function BookingTicketPage() {
  const params = useParams();
  const pnr = String(params.pnr ?? "");
  const [booking, setBooking] = useState<TrainBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const raw = await apiGet<Record<string, unknown>>(
        `/api/train-bookings/${encodeURIComponent(pnr)}`,
      );
      setBooking(normalizeBooking(raw));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pnr]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF7F2] px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <Skeleton className="h-10 w-64" />
          <Card className="mt-6 p-6">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="mt-4 h-32 w-full" />
            <Skeleton className="mt-4 h-20 w-full" />
          </Card>
        </div>
      </main>
    );
  }

  if (error || !booking) {
    return (
      <main className="min-h-screen bg-[#FAF7F2] px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <ErrorState
            message={error || "Booking not found."}
            onRetry={load}
          />
          <div className="mt-4 flex gap-4">
            <Link href="/dashboard" className="text-sm font-semibold text-[#0E7490] hover:underline">
              ← My trips
            </Link>
            <Link href="/pnr-status" className="text-sm font-semibold text-[#0E7490] hover:underline">
              Check another PNR →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const cancelled =
    booking.status.toUpperCase() === "CANCELLED" ||
    booking.status.toUpperCase() === "CAN";
  const journey = new Date(
    booking.journeyDate.length === 10
      ? booking.journeyDate + "T00:00:00"
      : booking.journeyDate,
  );
  const hoursToJourney =
    (journey.getTime() - Date.now()) / (1000 * 60 * 60);
  // Demo refund policy: 75% if >48h away, 50% if 12–48h, 25% if <12h.
  const refundRate = hoursToJourney > 48 ? 0.75 : hoursToJourney > 12 ? 0.5 : 0.25;
  const estimatedRefund = Math.round(booking.totalFare * refundRate);

  const doCancel = async () => {
    setCancelError("");
    setCancelling(true);
    try {
      const raw = await apiPost<Record<string, unknown>>(
        `/api/train-bookings/${encodeURIComponent(pnr)}/cancel`,
        {},
      );
      setBooking(normalizeBooking(raw));
      setShowCancel(false);
    } catch (err) {
      setCancelError(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-[#0E7490] hover:underline"
          >
            ← My trips
          </Link>
          <DemoBadge />
        </div>

        {/* Status banner */}
        <div
          className={`rounded-t-xl px-5 py-4 text-white ${
            cancelled ? "bg-red-700" : "bg-[#0A1E2E]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-lg font-bold">
              {cancelled ? "Booking cancelled" : "Your ticket"}
            </p>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${statusTone(booking.status)}`}
            >
              {statusLabel(booking.status)}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-300">
            {booking.trainName} · {booking.trainNumber} ·{" "}
            {formatDate(booking.journeyDate)}
          </p>
        </div>

        {/* Ticket body */}
        <div className="rounded-b-xl border border-t-0 border-slate-200 bg-white shadow-[0_8px_30px_rgba(10,30,46,0.10)]">
          <div className="p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-3xl font-bold leading-none text-[#0A1E2E]">
                  {formatTime(booking.departureTime)}
                </p>
                <p className="mt-1.5 text-sm font-medium text-slate-600">
                  {booking.fromStation} ({booking.fromCode})
                </p>
              </div>
              <div className="flex flex-1 flex-col items-center px-2">
                <span className="text-xs font-semibold text-[#0E7490]">
                  {booking.travelClass}
                  {booking.className ? ` · ${booking.className}` : ""}
                </span>
                <div className="relative mt-2 h-px w-full bg-slate-300">
                  <span className="absolute -left-1 -top-[4px] text-[#0E7490]">●</span>
                  <span className="absolute -right-1 -top-[4px] text-[#0E7490]">●</span>
                </div>
                <span className="mt-1.5 text-[11px] uppercase tracking-widest text-slate-400">
                  Direct · Demo
                </span>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold leading-none text-[#0A1E2E]">
                  {formatTime(booking.arrivalTime)}
                </p>
                <p className="mt-1.5 text-sm font-medium text-slate-600">
                  {booking.toStation} ({booking.toCode})
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl bg-[#FAF7F2] p-4 text-center sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  PNR
                </p>
                <p className="mt-1 text-lg font-bold tracking-wider text-[#0E7490]">
                  {booking.pnr}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Total fare
                </p>
                <p className="mt-1 text-lg font-bold text-[#0A1E2E]">
                  {formatINR(booking.totalFare)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Payment
                </p>
                <p className="mt-1 text-sm font-semibold text-[#0A1E2E]">
                  {booking.paymentStatus ?? "Demo paid"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Booked on
                </p>
                <p className="mt-1 text-sm font-semibold text-[#0A1E2E]">
                  {booking.bookingDate ? formatDate(booking.bookingDate) : "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Perforation */}
          <div className="relative">
            <div className="border-t-2 border-dashed border-slate-300" />
            <span className="absolute -left-3 -top-[11px] h-6 w-6 rounded-full border border-slate-200 bg-[#FAF7F2]" />
            <span className="absolute -right-3 -top-[11px] h-6 w-6 rounded-full border border-slate-200 bg-[#FAF7F2]" />
          </div>

          {/* Passengers */}
          <div className="p-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
              Passengers · {booking.passengers.length}
            </h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {booking.passengers.map((p, i) => (
                <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span className="text-sm font-semibold text-[#0A1E2E]">
                    {i + 1}. {p.name}
                    <span className="ml-2 font-normal text-slate-500">
                      {p.age} yrs · {p.gender}
                    </span>
                  </span>
                  <span className="text-xs text-slate-500">
                    {p.berthPreference && p.berthPreference !== "NO_PREFERENCE"
                      ? `Berth: ${p.berthPreference} · `
                      : ""}
                    {p.foodPreference ? `Food: ${p.foodPreference}` : ""}
                  </span>
                </li>
              ))}
            </ul>

            {cancelled && booking.refundAmount !== undefined ? (
              <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
                Refund {formatINR(booking.refundAmount)} ·{" "}
                {booking.refundStatus ?? "Refund initiated"} — demo refund,
                credited to the original demo payment method within 3–5
                working days.
              </p>
            ) : null}

            {/* Actions */}
            <div className="mt-6 flex flex-wrap gap-3">
              <PrimaryButton onClick={() => window.print()}>
                Download / print ticket
              </PrimaryButton>
              <Link
                href={`/live-train?train=${encodeURIComponent(booking.trainNumber)}&date=${encodeURIComponent(booking.journeyDate)}`}
              >
                <SecondaryButton>Track this train →</SecondaryButton>
              </Link>
              <Link href={`/food?pnr=${encodeURIComponent(booking.pnr)}`}>
                <SecondaryButton>Order food →</SecondaryButton>
              </Link>
              {!cancelled ? (
                <button
                  onClick={() => setShowCancel((v) => !v)}
                  className="rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
                >
                  Cancel booking
                </button>
              ) : null}
            </div>

            {showCancel && !cancelled ? (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
                <h3 className="text-sm font-bold text-red-800">
                  Cancel this booking?
                </h3>
                <p className="mt-1 text-sm text-red-700">
                  Demo refund policy: {Math.round(refundRate * 100)}% of the
                  fare is refunded for this journey (
                  {hoursToJourney > 48
                    ? "more than 48 hours away"
                    : hoursToJourney > 12
                      ? "12–48 hours away"
                      : "less than 12 hours away"}
                  ). Estimated refund:{" "}
                  <b>{formatINR(estimatedRefund)}</b> of{" "}
                  {formatINR(booking.totalFare)}.
                </p>
                {cancelError ? (
                  <p className="mt-2 text-sm font-medium text-red-700">
                    {cancelError}
                  </p>
                ) : null}
                <div className="mt-3 flex gap-3">
                  <button
                    onClick={doCancel}
                    disabled={cancelling}
                    className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    {cancelling ? "Cancelling…" : "Yes, cancel booking"}
                  </button>
                  <SecondaryButton onClick={() => setShowCancel(false)}>
                    Keep booking
                  </SecondaryButton>
                </div>
              </div>
            ) : null}

            <p className="mt-6 text-center text-xs leading-relaxed text-slate-400">
              This is a DEMO ticket. The PNR above is not a real IRCTC PNR
              and cannot be used to travel. Carry a government ID for real
              journeys booked on IRCTC.
            </p>
          </div>
        </div>

        {booking.passengers.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="No passengers on this booking"
              message="This booking has no passenger details attached."
            />
          </div>
        ) : null}
      </div>
    </main>
  );
}
