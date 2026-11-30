"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatINR, todayISO } from "@/lib/utils";
import {
  fetchReportSummary,
  num,
  str,
  pick,
  type ReportSummary,
  type DayPoint,
} from "@/components/admin/api";
import {
  CardsSkeleton,
  EmptyState,
  ErrorState,
  inputClass,
} from "@/components/admin/ui";

/**
 * REPORTS layout — "Trend-first report": date-range controls lead, then ONE
 * large full-width trend chart of daily bookings, with the period totals as
 * a single caption line — no stat-card row, so it no longer mirrors the
 * analytics dashboard. Bookings-by-type bars and top routes follow below.
 */
function thirtyDaysAgoISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

function dayLabel(p: DayPoint): string {
  const d = pick(p, "date", "label");
  if (!d) return "—";
  const s = String(d);
  return s.length > 10 ? s.slice(5, 10) : s.slice(5, 10) || s;
}

function dayCount(p: DayPoint): number {
  return num(pick(p, "count", "bookings"), 0);
}

function dayRevenue(p: DayPoint): number {
  return num(pick(p, "revenue", "amount"), 0);
}

export default function AdminReportsPage() {
  const [from, setFrom] = useState(thirtyDaysAgoISO());
  const [to, setTo] = useState(todayISO());
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (from > to) {
      setError("“From” date must be on or before the “To” date.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      setSummary(await fetchReportSummary(from, to));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load the report.");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const days: DayPoint[] = useMemo(() => {
    if (!summary) return [];
    const raw = summary.bookingsByDay ?? summary.revenueByDay ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [summary]);

  const maxCount = useMemo(() => Math.max(1, ...days.map(dayCount)), [days]);

  const byType = useMemo(() => {
    if (!summary || !Array.isArray(summary.bookingsByType)) return [];
    return summary.bookingsByType.map((t) => ({
      label: str(pick(t, "label", "type")),
      count: num(pick(t, "count")),
    }));
  }, [summary]);

  const maxType = Math.max(1, ...byType.map((t) => t.count));

  const totalFromDays = days.reduce((s, d) => s + dayCount(d), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Reports</h1>
        <p className="mt-1 text-sm text-muted">
          Bookings and revenue for the selected period, straight from the backend. No
          projections, no sample data.
        </p>
      </div>

      {/* Date controls */}
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-white p-4 shadow-card">
        <label className="text-xs font-semibold text-muted">
          From
          <input
            type="date"
            value={from}
            max={to}
            onChange={(e) => setFrom(e.target.value)}
            className={`${inputClass} mt-1 block`}
          />
        </label>
        <label className="text-xs font-semibold text-muted">
          To
          <input
            type="date"
            value={to}
            min={from}
            max={todayISO()}
            onChange={(e) => setTo(e.target.value)}
            className={`${inputClass} mt-1 block`}
          />
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setFrom(thirtyDaysAgoISO());
              setTo(todayISO());
            }}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm font-medium text-ink"
          >
            Last 30 days
          </button>
          <button
            type="button"
            onClick={() => {
              const d = new Date();
              d.setDate(d.getDate() - 7);
              setFrom(d.toISOString().slice(0, 10));
              setTo(todayISO());
            }}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm font-medium text-ink"
          >
            Last 7 days
          </button>
        </div>
        <p className="ml-auto text-xs text-muted">
          {from} → {to}
        </p>
      </div>

      {loading ? (
        <CardsSkeleton />
      ) : error ? (
        <ErrorState
          message={`${error} (Endpoint: GET /api/admin/reports/summary — if the backend has not implemented it yet, this page stays empty rather than showing invented figures.)`}
          onRetry={load}
        />
      ) : !summary ? (
        <EmptyState
          title="No report data"
          message="The backend returned no summary for this period."
        />
      ) : (
        <>
          {/* One large full-width trend chart leads — no stat-card row */}
          <section className="rounded-lg border border-border bg-white p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-bold tracking-tight text-ink">Bookings per day</h2>
              <p className="text-sm text-muted">
                <span className="font-bold text-ink">{num(summary.totalBookings, totalFromDays)} bookings</span>
                {" · "}
                <span className="font-bold text-ink">{formatINR(num(summary.totalRevenue))} revenue</span>
                {" · "}
                <span className="font-bold text-ink">{formatINR(num(summary.totalRefunds))} refunds</span>
                {" · "}
                <span className="font-bold text-ink">{num(summary.totalUsers)} new users</span>
                <span className="text-muted"> in selected period</span>
              </p>
            </div>
            {days.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No daily data"
                  message="The backend did not return a per-day breakdown for this period. Totals above are still the real summary figures."
                />
              </div>
            ) : (
              <>
                <div className="mt-6 flex h-64 items-end gap-1 sm:h-72 sm:gap-1.5" role="img" aria-label="Bar chart of bookings per day">
                  {days.map((d, i) => {
                    const h = Math.max(2, Math.round((dayCount(d) / maxCount) * 100));
                    return (
                      <div key={i} className="group flex h-full flex-1 flex-col items-center justify-end">
                        <span className="mb-1 text-[10px] font-bold text-ink opacity-0 transition-opacity group-hover:opacity-100">
                          {dayCount(d)}
                        </span>
                        <div
                          className="w-full rounded-t-sm bg-teal transition-all hover:bg-teal-600"
                          style={{ height: `${h}%` }}
                          title={`${dayLabel(d)}: ${dayCount(d)} bookings, ${formatINR(dayRevenue(d))}`}
                        />
                        <span className="mt-1 hidden text-[9px] text-muted sm:block">
                          {dayLabel(d)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-muted">
                  {totalFromDays} bookings across {days.length} days. Hover a bar for the exact
                  count and revenue.
                </p>
              </>
            )}
          </section>

          {/* Bookings by type */}
          <section className="rounded-lg border border-border bg-white p-5 shadow-card">
            <h2 className="text-base font-bold tracking-tight text-ink">Bookings by type</h2>
            {byType.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No breakdown available"
                  message="The backend did not return a train/flight split for this period."
                />
              </div>
            ) : (
              <ul className="mt-5 space-y-4">
                {byType.map((t) => (
                  <li key={t.label}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-ink">{t.label}</span>
                      <span className="font-bold text-ink">{t.count}</span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-paper-dark">
                      <div
                        className="h-full rounded-full bg-ink"
                        style={{ width: `${Math.max(2, Math.round((t.count / maxType) * 100))}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {Array.isArray(summary.topRoutes) && summary.topRoutes.length > 0 ? (
            <section className="rounded-lg border border-border bg-white p-5 shadow-card">
              <h2 className="text-base font-bold tracking-tight text-ink">Top routes</h2>
              <ol className="mt-4 space-y-2">
                {summary.topRoutes.map((r, i) => (
                  <li key={i} className="flex items-center justify-between text-sm">
                    <span className="font-medium text-ink">
                      <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-paper-dark text-xs font-bold">
                        {i + 1}
                      </span>
                      {str(pick(r, "route", "label"))}
                    </span>
                    <span className="font-bold text-ink">{num(pick(r, "count"))} bookings</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
