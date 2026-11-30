"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatINR, formatDate } from "@/lib/utils";
import {
  fetchOverview,
  asArray,
  num,
  str,
  pick,
  displayName,
  type Overview,
  type AdminBooking,
} from "@/components/admin/api";
import {
  CardsSkeleton,
  TableSkeleton,
  EmptyState,
  ErrorState,
  StatusBadge,
  Badge,
} from "@/components/admin/ui";

/**
 * OVERVIEW layout — "Command strip": one dark ink hero panel carrying the
 * headline numbers, then a two-column split: latest bookings as a feed on
 * the left, a Needs-attention rail on the right. No table anywhere.
 */
function bookingRoute(b: AdminBooking): string {
  return (b.type || (b.flightNumber ? "FLIGHT" : "TRAIN")).toString().toUpperCase();
}

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setOverview(await fetchOverview());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load the admin overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const recent: AdminBooking[] = overview ? asArray<AdminBooking>(overview.recentBookings) : [];
  const attention = num(overview?.pendingComplaints) + num(overview?.pendingRefunds);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Good day, Admin</h1>
          <p className="mt-1 text-sm text-muted">
            Live platform numbers from the Tripora backend. Zero means zero — nothing here is
            invented.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-600">
          DEMO MODE — seeded data, not real bookings
        </span>
      </div>

      {loading ? (
        <>
          <CardsSkeleton />
          <TableSkeleton />
        </>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <>
          {/* Dark command strip — the headline numbers live in one panel */}
          <div className="overflow-hidden rounded-lg bg-ink text-white shadow-card">
            <div className="grid grid-cols-2 divide-x divide-white/10 lg:grid-cols-4">
              <div className="px-5 py-5 sm:px-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-white/60">
                  Revenue
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  {formatINR(num(overview?.totalRevenue))}
                </p>
                <p className="mt-1 text-xs text-white/60">confirmed bookings</p>
              </div>
              <div className="px-5 py-5 sm:px-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-white/60">
                  Bookings
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  {num(overview?.totalBookings)}
                </p>
                <p className="mt-1 text-xs text-white/60">
                  {num(overview?.trainBookings)} train · {num(overview?.flightBookings)} flight
                </p>
              </div>
              <div className="px-5 py-5 sm:px-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-white/60">
                  Users
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  {num(overview?.totalUsers)}
                </p>
                <p className="mt-1 text-xs text-white/60">registered accounts</p>
              </div>
              <div className="px-5 py-5 sm:px-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-white/60">
                  Needs attention
                </p>
                <p
                  className={`mt-2 text-2xl font-bold tracking-tight sm:text-3xl ${
                    attention > 0 ? "text-amber" : ""
                  }`}
                >
                  {attention}
                </p>
                <p className="mt-1 text-xs text-white/60">
                  {num(overview?.pendingComplaints)} complaints · {num(overview?.pendingRefunds)}{" "}
                  refunds
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Latest bookings — feed rows, not a table */}
            <section className="rounded-lg border border-border bg-white shadow-card lg:col-span-2">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <h2 className="text-base font-bold tracking-tight text-ink">Latest bookings</h2>
                <Link
                  href="/admin/bookings"
                  className="text-sm font-semibold text-teal-700 hover:text-teal-600"
                >
                  View all →
                </Link>
              </div>
              {recent.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    title="No bookings yet"
                    message="Bookings will appear here as soon as users book a train or flight. The count above is the real total from the backend."
                  />
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {recent.slice(0, 8).map((b, i) => {
                    const d = pick(b, "travelDate", "departure", "departureTime", "date", "createdAt");
                    return (
                      <li key={String(b.id ?? i)} className="flex items-center gap-4 px-5 py-4">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                            bookingRoute(b) === "FLIGHT" ? "bg-blue-600" : "bg-teal"
                          }`}
                          aria-hidden
                        >
                          {bookingRoute(b) === "FLIGHT" ? "✈" : "▤"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">
                            {str(pick(b, "from", "fromCode", "origin"))} →{" "}
                            {str(pick(b, "to", "toCode", "destination"))}
                            <span className="ml-2 font-normal text-muted">
                              {str(pick(b, "trainName", "flightNumber", "airline"))}
                            </span>
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted">
                            {displayName(b)} · {str(pick(b, "pnr"))} ·{" "}
                            {d ? formatDate(String(d)) : "—"}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-bold text-ink">
                            {formatINR(num(pick(b, "fare", "amount", "totalFare", "price")))}
                          </p>
                          <div className="mt-1">
                            <StatusBadge status={str(pick(b, "status"), "UNKNOWN")} />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Needs-attention rail */}
            <div className="space-y-6">
              <section className="rounded-lg border border-border bg-white p-5 shadow-card">
                <h2 className="text-base font-bold tracking-tight text-ink">Needs attention</h2>
                <div className="mt-4 space-y-3">
                  <Link
                    href="/admin/complaints"
                    className="flex items-center justify-between rounded-md bg-paper px-4 py-3 hover:bg-paper-dark"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-ink">Complaints</span>
                      <span className="text-xs text-muted">respond or escalate</span>
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-sm font-bold text-amber-600">
                      {num(overview?.pendingComplaints)}
                    </span>
                  </Link>
                  <Link
                    href="/admin/refunds"
                    className="flex items-center justify-between rounded-md bg-paper px-4 py-3 hover:bg-paper-dark"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-ink">Refunds</span>
                      <span className="text-xs text-muted">awaiting approval</span>
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-sm font-bold text-amber-600">
                      {num(overview?.pendingRefunds)}
                    </span>
                  </Link>
                </div>
                <Link
                  href="/admin/reports"
                  className="mt-4 block rounded-md bg-ink px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-ink-700"
                >
                  Open reports →
                </Link>
              </section>

              <section className="rounded-lg border border-teal-100 bg-teal-50 p-5">
                <h2 className="text-sm font-bold text-ink">What&apos;s demo here?</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Train, flight and food data comes from seeded demo providers. Real IRCTC
                  booking needs partner approval and real flights need a live Duffel token —
                  both are go-live gates, not hidden. Every demo PNR starts with TRP.
                </p>
                <Badge tone="teal">DEMO — clearly labelled</Badge>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
