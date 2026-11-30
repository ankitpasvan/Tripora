"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import {
  apiGet,
  formatDate,
  formatTime,
  getErrorMessage,
  normalizeLiveStatus,
  todayISO,
  type LiveTrainStatus,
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
 * LAYOUT — "Tracking board": a progress rail header (train position as a
 * percentage bar), a vertical station timeline on the left and a
 * "Right now" panel on the right. No other Tripora page uses a vertical
 * timeline or a progress rail.
 */
const liveSchema = z.object({
  trainNumber: z
    .string()
    .min(3, "Enter a train number")
    .max(5, "Train numbers are up to 5 digits"),
  date: z.string().min(1, "Select a date"),
});

const EXAMPLE_TRAINS = [
  { number: "12951", name: "Mumbai Rajdhani Express" },
  { number: "12002", name: "Bhopal Shatabdi Express" },
  { number: "12625", name: "Kerala Express" },
];

function LiveContent() {
  const searchParams = useSearchParams();
  const [trainNumber, setTrainNumber] = useState(
    searchParams.get("train") ?? "",
  );
  const [date, setDate] = useState(
    searchParams.get("date") ?? todayISO(),
  );
  const [status, setStatus] = useState<LiveTrainStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [searched, setSearched] = useState(false);

  const track = async (num?: string, d?: string) => {
    const number = (num ?? trainNumber).trim();
    const journeyDate = d ?? date;
    const parsed = liveSchema.safeParse({
      trainNumber: number,
      date: journeyDate,
    });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    setFieldError("");
    setError("");
    setSearched(true);
    setLoading(true);
    try {
      const raw = await apiGet<Record<string, unknown>>(
        `/api/trains/${encodeURIComponent(number)}/live?date=${encodeURIComponent(journeyDate)}`,
      );
      setStatus(normalizeLiveStatus(raw));
    } catch (err) {
      setStatus(null);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get("train")) {
      track(searchParams.get("train") ?? "", searchParams.get("date") ?? todayISO());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentIndex = status
    ? status.stops.findIndex(
        (s) => s.stationCode === status.currentStationCode,
      )
    : -1;
  const nextStop =
    status && currentIndex >= 0 ? status.stops[currentIndex + 1] : status?.stops[0];
  const delayed = (status?.delayMinutes ?? 0) > 0;

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0E7490]">
              Live train tracking
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0A1E2E] sm:text-3xl">
              Where is my train right now?
            </h1>
          </div>
          <DemoBadge />
        </div>

        {/* Search bar — full-width band */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            track();
          }}
          className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(10,30,46,0.06)] sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label className="mb-1.5 block text-sm font-medium text-[#0A1E2E]">
              Train number or name
            </label>
            <input
              value={trainNumber}
              onChange={(e) => setTrainNumber(e.target.value)}
              placeholder="e.g. 12951"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#0A1E2E]">
              Date of journey
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
            />
          </div>
          <PrimaryButton type="submit" disabled={loading} className="px-8">
            {loading ? "Tracking…" : "Track train"}
          </PrimaryButton>
        </form>
        {fieldError ? (
          <p className="mt-2 text-sm text-red-600">{fieldError}</p>
        ) : null}

        {!searched && !loading ? (
          <div className="mt-8">
            <EmptyState
              title="Track any train"
              message="Enter a train number and date to see its current station, upcoming stops, delay and platform. Try one of the examples below — demo data, clearly labelled."
              action={
                <span className="flex flex-wrap justify-center gap-2">
                  {EXAMPLE_TRAINS.map((t) => (
                    <button
                      key={t.number}
                      onClick={() => {
                        setTrainNumber(t.number);
                        track(t.number, date);
                      }}
                      className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0A1E2E] hover:border-[#0E7490]"
                    >
                      {t.number} · {t.name}
                    </button>
                  ))}
                </span>
              }
            />
          </div>
        ) : null}

        {loading ? <Spinner label="Locating your train…" /> : null}

        {!loading && error && searched ? (
          <div className="mt-6">
            <ErrorState message={error} onRetry={() => track()} />
          </div>
        ) : null}

        {!loading && !error && status ? (
          <div className="mt-6">
            {/* Progress rail */}
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0A1E2E] px-5 py-4 text-white">
                <div>
                  <p className="text-lg font-bold">
                    {status.trainName}{" "}
                    <span className="font-medium text-slate-300">
                      #{status.trainNumber}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {formatDate(status.journeyDate)}
                    {status.lastUpdated
                      ? ` · Last updated ${status.lastUpdated}`
                      : ""}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-sm font-bold ${
                    delayed
                      ? "bg-amber-400 text-amber-950"
                      : "bg-emerald-400 text-emerald-950"
                  }`}
                >
                  {delayed
                    ? `Running ${status.delayMinutes} min late`
                    : "On time"}
                </span>
              </div>
              <div className="px-5 py-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>
                    {status.stops[0]?.stationName ?? "Origin"}
                  </span>
                  <span className="font-bold text-[#0E7490]">
                    {status.progressPercent}% of journey complete
                  </span>
                  <span>
                    {status.stops[status.stops.length - 1]?.stationName ??
                      "Destination"}
                  </span>
                </div>
                <div className="relative mt-2 h-2.5 rounded-full bg-slate-200">
                  <div
                    className="h-2.5 rounded-full bg-[#0E7490] transition-all"
                    style={{
                      width: `${Math.max(0, Math.min(100, status.progressPercent))}%`,
                    }}
                  />
                  <span
                    className="absolute -top-1.5 h-5 w-5 -translate-x-1/2 rounded-full border-[3px] border-white bg-[#0A1E2E] shadow"
                    style={{
                      left: `${Math.max(2, Math.min(98, status.progressPercent))}%`,
                    }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Demo position — simulated from the demo timetable, not live
                  GPS. For real running status, see NTES.
                </p>
              </div>
            </Card>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
              {/* Vertical timeline */}
              <Card className="p-5 sm:p-6">
                <h2 className="mb-5 text-base font-bold text-[#0A1E2E]">
                  Route &amp; halts
                </h2>
                {status.stops.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No station list available for this train on the selected
                    date.
                  </p>
                ) : (
                  <ol className="relative ml-2 space-y-0 border-l-2 border-slate-200 pl-6">
                    {status.stops.map((stop, i) => {
                      const isCurrent = i === currentIndex;
                      const isPassed = currentIndex >= 0 && i < currentIndex;
                      return (
                        <li key={`${stop.stationCode}-${i}`} className="relative pb-6 last:pb-0">
                          <span
                            className={`absolute -left-[31px] top-0 flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                              isCurrent
                                ? "border-[#0E7490] bg-[#0E7490] ring-4 ring-[#0E7490]/20"
                                : isPassed
                                  ? "border-emerald-600 bg-emerald-600"
                                  : "border-slate-300 bg-white"
                            }`}
                          >
                            {isPassed ? (
                              <span className="text-[9px] font-bold text-white">✓</span>
                            ) : null}
                          </span>
                          <div
                            className={`rounded-lg p-3 ${
                              isCurrent
                                ? "bg-[#0E7490]/10 ring-1 ring-[#0E7490]/40"
                                : ""
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-bold text-[#0A1E2E]">
                                {stop.stationName} ({stop.stationCode})
                                {isCurrent ? (
                                  <span className="ml-2 rounded-full bg-[#0E7490] px-2 py-0.5 text-[11px] font-bold text-white">
                                    Current station
                                  </span>
                                ) : null}
                              </p>
                              {stop.platform ? (
                                <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                                  Platform {stop.platform}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              Scheduled:{" "}
                              {stop.scheduledArrival
                                ? `arr ${formatTime(stop.scheduledArrival)}`
                                : ""}
                              {stop.scheduledDeparture
                                ? ` · dep ${formatTime(stop.scheduledDeparture)}`
                                : ""}
                              {stop.actualArrival || stop.actualDeparture ? (
                                <>
                                  {" · "}Actual:{" "}
                                  {stop.actualArrival
                                    ? `arr ${formatTime(stop.actualArrival)}`
                                    : ""}
                                  {stop.actualDeparture
                                    ? ` dep ${formatTime(stop.actualDeparture)}`
                                    : ""}
                                </>
                              ) : null}
                              {(stop.delayMinutes ?? 0) > 0
                                ? ` · ${stop.delayMinutes} min late`
                                : ""}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </Card>

              {/* Right now panel */}
              <aside>
                <div className="sticky top-6 space-y-4">
                  <Card className="p-5">
                    <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Right now
                    </h2>
                    <p className="mt-3 text-2xl font-bold leading-tight text-[#0A1E2E]">
                      {status.currentStationName ?? "—"}
                    </p>
                    <p className="text-sm text-slate-500">
                      {status.currentStationCode
                        ? `Station ${status.currentStationCode}`
                        : "Position not reported yet"}
                    </p>
                    <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Status</dt>
                        <dd className="font-semibold text-[#0A1E2E]">
                          {status.status}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Delay</dt>
                        <dd className="font-semibold text-[#0A1E2E]">
                          {delayed
                            ? `${status.delayMinutes} min late`
                            : "On time"}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Next stop</dt>
                        <dd className="font-semibold text-[#0A1E2E]">
                          {nextStop
                            ? `${nextStop.stationName} (${nextStop.stationCode})`
                            : "—"}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Next arrival</dt>
                        <dd className="font-semibold text-[#0A1E2E]">
                          {nextStop?.scheduledArrival
                            ? formatTime(nextStop.scheduledArrival)
                            : "—"}
                        </dd>
                      </div>
                    </dl>
                  </Card>
                  <Card className="p-5">
                    <h2 className="text-sm font-bold text-[#0A1E2E]">
                      Going on this train?
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      Check your PNR, or order food for delivery at an
                      upcoming station.
                    </p>
                    <div className="mt-3 flex flex-col gap-2">
                      <Link href="/pnr-status">
                        <PrimaryButton className="w-full">
                          Check PNR status →
                        </PrimaryButton>
                      </Link>
                      <button
                        onClick={() => track()}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0A1E2E] hover:bg-slate-50"
                      >
                        Refresh status
                      </button>
                    </div>
                  </Card>
                </div>
              </aside>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}

export default function LiveTrainPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#FAF7F2] px-4 py-8">
          <div className="mx-auto max-w-6xl">
            <Spinner label="Loading live train…" />
          </div>
        </main>
      }
    >
      <LiveContent />
    </Suspense>
  );
}
