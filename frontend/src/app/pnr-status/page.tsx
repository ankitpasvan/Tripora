"use client";

import { useState } from "react";
import Link from "next/link";
import { z } from "zod";
import {
  apiGet,
  formatDate,
  formatTime,
  getErrorMessage,
  normalizeBooking,
  statusLabel,
  statusTone,
  type TrainBooking,
} from "../../components/trains/api";
import {
  Card,
  DemoBadge,
  EmptyState,
  ErrorState,
  PrimaryButton,
  Spinner,
} from "../../components/trains/ui";

/**
 * LAYOUT — "Utility console": a narrow centred column, one oversized
 * 10-digit PNR input as the hero, then a status board. No other Tripora
 * page is a single-column console.
 */
const pnrSchema = z
  .string()
  .regex(/^\d{10}$/, "PNR must be exactly 10 digits");

export default function PnrStatusPage() {
  const [pnrInput, setPnrInput] = useState("");
  const [booking, setBooking] = useState<TrainBooking | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [searched, setSearched] = useState(false);

  const check = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const parsed = pnrSchema.safeParse(pnrInput.trim());
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Invalid PNR");
      return;
    }
    setFieldError("");
    setError("");
    setSearched(true);
    setLoading(true);
    try {
      const raw = await apiGet<Record<string, unknown>>(
        `/api/train-bookings/${encodeURIComponent(pnrInput.trim())}`,
      );
      setBooking(normalizeBooking(raw));
    } catch (err) {
      setBooking(null);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-xl">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0E7490]">
            PNR Status
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0A1E2E] sm:text-4xl">
            Where is my ticket?
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            Enter your 10-digit PNR to see confirmation status, coach and
            berth details for every passenger.
          </p>
          <div className="mt-3 flex justify-center">
            <DemoBadge />
          </div>
        </div>

        <form onSubmit={check} className="mt-8">
          <Card className="p-2 shadow-[0_8px_30px_rgba(10,30,46,0.10)]">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={pnrInput}
                onChange={(e) =>
                  setPnrInput(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                inputMode="numeric"
                placeholder="10-digit PNR"
                aria-label="10-digit PNR"
                className="flex-1 rounded-lg border-0 bg-transparent px-4 py-3 text-center text-2xl font-bold tracking-[0.3em] text-[#0A1E2E] outline-none placeholder:text-slate-300 sm:text-left"
              />
              <PrimaryButton type="submit" disabled={loading} className="px-6 py-3">
                {loading ? "Checking…" : "Check status"}
              </PrimaryButton>
            </div>
          </Card>
          {fieldError ? (
            <p className="mt-2 text-center text-sm text-red-600">
              {fieldError}
            </p>
          ) : (
            <p className="mt-2 text-center text-xs text-slate-400">
              Demo PNRs only — a real IRCTC PNR will not resolve until the
              authorised partner integration is live.
            </p>
          )}
        </form>

        {loading ? <Spinner label="Fetching PNR status…" /> : null}

        {!loading && error && searched ? (
          <div className="mt-6">
            <ErrorState message={error} onRetry={() => check()} />
          </div>
        ) : null}

        {!loading && !error && booking ? (
          <Card className="mt-8 overflow-hidden">
            {/* Status board header */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0A1E2E] px-5 py-4 text-white">
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-400">
                  PNR {booking.pnr}
                </p>
                <p className="mt-1 text-lg font-bold">
                  {booking.trainName} · #{booking.trainNumber}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-sm font-bold ring-1 ${statusTone(booking.status)}`}
              >
                {statusLabel(booking.status)}
              </span>
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between gap-4 text-center">
                <div>
                  <p className="text-xl font-bold text-[#0A1E2E]">
                    {formatTime(booking.departureTime)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {booking.fromStation} ({booking.fromCode})
                  </p>
                </div>
                <div className="flex-1 border-t-2 border-dashed border-slate-300" />
                <div>
                  <p className="text-xl font-bold text-[#0A1E2E]">
                    {formatTime(booking.arrivalTime)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {booking.toStation} ({booking.toCode})
                  </p>
                </div>
              </div>
              <p className="mt-3 text-center text-sm text-slate-600">
                {formatDate(booking.journeyDate)} ·{" "}
                {booking.travelClass}
                {booking.className ? ` (${booking.className})` : ""}
              </p>

              <h2 className="mb-2 mt-6 text-xs font-bold uppercase tracking-wide text-slate-500">
                Passengers
              </h2>
              <ul className="divide-y divide-slate-100">
                {booking.passengers.map((p, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-sm font-semibold text-[#0A1E2E]">
                      {p.name}
                      <span className="ml-2 font-normal text-slate-500">
                        {p.age} yrs · {p.gender}
                      </span>
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${statusTone(booking.status)}`}
                    >
                      {statusLabel(booking.status)}
                    </span>
                  </li>
                ))}
              </ul>
              {booking.passengers.length === 0 ? (
                <p className="py-2 text-sm text-slate-500">
                  No passenger details on this booking.
                </p>
              ) : null}

              <div className="mt-6 grid grid-cols-2 gap-3">
                <Link href={`/bookings/${encodeURIComponent(booking.pnr)}`}>
                  <PrimaryButton className="w-full">View ticket →</PrimaryButton>
                </Link>
                <Link
                  href={`/live-train?train=${encodeURIComponent(booking.trainNumber)}&date=${encodeURIComponent(booking.journeyDate)}`}
                >
                  <PrimaryButton className="w-full bg-[#0A1E2E] hover:bg-[#12324a]">
                    Track live →
                  </PrimaryButton>
                </Link>
              </div>
            </div>
          </Card>
        ) : null}

        {!loading && !error && !booking && !searched ? (
          <div className="mt-8">
            <EmptyState
              title="No PNR checked yet"
              message="Your PNR is on your ticket and in the booking confirmation. Demo bookings made on Tripora show their DEMO PNR on the ticket page and dashboard."
              action={
                <Link href="/dashboard">
                  <PrimaryButton>Go to my trips</PrimaryButton>
                </Link>
              }
            />
          </div>
        ) : null}

        <p className="mt-8 text-center text-xs leading-relaxed text-slate-400">
          PNR statuses shown here are demo data. For a real journey, check
          your PNR on IRCTC or by SMS “PNR &lt;number&gt;” to 139.
        </p>
      </div>
    </main>
  );
}
