"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiGet, inr, type BookingSummary, type FoodOrder } from "../../components/support/client";
import { EmptyState, ErrorState, PageHeader, SkeletonList, btnDark } from "../../components/support/ui";
import { StatCard } from "../../components/support/SupportComponents";

/* LAYOUT: "analytics dashboard" — 4 stat cards on top, a monthly bar chart,
   a mode-split bar, and a recent-trips table. Chart-led, unlike the planner's
   meter or the timeline's spine. All numbers come from real user bookings;
   with no data it shows an empty state, never invented figures. */

interface Row {
  type: "TRAIN" | "FLIGHT" | "FOOD";
  label: string;
  date: string;
  amount: number;
  status: string;
}

export default function AnalyticsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      const collected: Row[] = [];
      const failures: string[] = [];
      try {
        const trains = await apiGet<BookingSummary[] | { bookings: BookingSummary[] }>("/train/bookings/mine");
        const list = Array.isArray(trains) ? trains : trains.bookings || [];
        list.forEach((b) => collected.push({ type: "TRAIN", label: `${b.from} → ${b.to}`, date: b.date, amount: b.amount || 0, status: b.status }));
      } catch {
        failures.push("train bookings");
      }
      try {
        const flights = await apiGet<BookingSummary[] | { bookings: BookingSummary[] }>("/flight/bookings/mine");
        const list = Array.isArray(flights) ? flights : flights.bookings || [];
        list.forEach((b) => collected.push({ type: "FLIGHT", label: `${b.from} → ${b.to}`, date: b.date, amount: b.amount || 0, status: b.status }));
      } catch {
        failures.push("flight bookings");
      }
      try {
        const food = await apiGet<FoodOrder[] | { orders: FoodOrder[] }>("/food/orders");
        const list = Array.isArray(food) ? food : food.orders || [];
        list.forEach((o) =>
          collected.push({
            type: "FOOD",
            label: `Food · ${o.restaurantName || "Restaurant"}`,
            date: o.createdAt || "",
            amount: o.totalAmount || 0,
            status: o.status,
          }),
        );
      } catch {
        failures.push("food orders");
      }
      setRows(collected);
      if (failures.length === 3) setError("Could not load your travel history. Please try again.");
      else if (failures.length > 0) setError(`Some sources did not load (${failures.join(", ")}). Showing what we could fetch.`);
      setLoading(false);
    })();
  }, []);

  const totalSpent = useMemo(() => rows.reduce((s, r) => s + r.amount, 0), [rows]);
  const tripCount = rows.length;
  const avg = tripCount > 0 ? Math.round(totalSpent / tripCount) : 0;
  const refunded = useMemo(
    () => rows.filter((r) => r.status.toUpperCase().includes("CANCEL")).length,
    [rows],
  );

  const monthly = useMemo(() => {
    const map = new Map<string, number>();
    const now = new Date();
    const keys: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      keys.push(key);
      map.set(key, 0);
    }
    rows.forEach((r) => {
      const key = r.date ? r.date.slice(0, 7) : "";
      if (map.has(key)) map.set(key, (map.get(key) || 0) + r.amount);
    });
    return keys.map((k) => ({
      key: k,
      label: new Date(`${k}-01`).toLocaleDateString("en-IN", { month: "short" }),
      amount: map.get(k) || 0,
    }));
  }, [rows]);

  const maxMonth = Math.max(1, ...monthly.map((m) => m.amount));

  const byMode = useMemo(() => {
    const map = new Map<string, number>();
    rows.forEach((r) => map.set(r.type, (map.get(r.type) || 0) + r.amount));
    return (["TRAIN", "FLIGHT", "FOOD"] as const)
      .map((m) => ({ mode: m, amount: map.get(m) || 0 }))
      .filter((m) => m.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [rows]);

  const recent = useMemo(() => [...rows].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 8), [rows]);

  return (
    <main className="mx-auto max-w-5xl bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <PageHeader
        title="Travel history & expense analytics"
        subtitle="What you actually spent, where it went, and how it changed month to month — computed only from your real bookings."
      />

      {loading ? (
        <SkeletonList rows={4} />
      ) : error && rows.length === 0 ? (
        <ErrorState message={error} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No travel history yet"
          description="Once you book a train or flight, or order food on a journey, your spending will appear here — totals by month and by mode, with no made-up numbers."
          action={
            <Link href="/trains/search" className={btnDark}>
              Book your first trip
            </Link>
          }
        />
      ) : (
        <div>
          {error ? (
            <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">{error}</p>
          ) : null}

          {/* stat cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Total spent" value={inr(totalSpent)} sub={`${tripCount} bookings & orders`} />
            <StatCard label="Trips & orders" value={String(tripCount)} sub="Trains, flights and food" />
            <StatCard label="Average per booking" value={inr(avg)} sub="Across all travel" />
            <StatCard label="Cancelled" value={String(refunded)} sub="Bookings with a cancellation" />
          </div>

          {/* monthly chart */}
          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-[#0A1E2E]">Spending by month</h2>
              <p className="text-xs text-slate-500">Last 6 months · only months with real bookings count</p>
            </div>
            <div className="mt-6 flex items-end gap-3 sm:gap-5" style={{ height: 180 }}>
              {monthly.map((m) => (
                <div key={m.key} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-bold text-[#0A1E2E]">{m.amount > 0 ? inr(m.amount) : "—"}</span>
                  <div
                    className={`w-full max-w-[56px] rounded-t-lg ${m.amount > 0 ? "bg-[#0E7490]" : "bg-slate-100"}`}
                    style={{ height: `${Math.max(4, (m.amount / maxMonth) * 120)}px` }}
                    title={`${m.label}: ${inr(m.amount)}`}
                  />
                  <span className="text-xs font-medium text-slate-500">{m.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.4fr]">
            {/* mode split */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-base font-bold text-[#0A1E2E]">Spending by mode</h2>
              {byMode.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">No spending recorded yet.</p>
              ) : (
                <div>
                  <div className="mt-4 flex h-3 overflow-hidden rounded-full">
                    {byMode.map((m, i) => (
                      <div
                        key={m.mode}
                        className={i === 0 ? "bg-[#0E7490]" : i === 1 ? "bg-[#0A1E2E]" : "bg-amber-400"}
                        style={{ width: `${totalSpent > 0 ? (m.amount / totalSpent) * 100 : 0}%` }}
                      />
                    ))}
                  </div>
                  <ul className="mt-4 space-y-2.5">
                    {byMode.map((m, i) => (
                      <li key={m.mode} className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-slate-700">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${i === 0 ? "bg-[#0E7490]" : i === 1 ? "bg-[#0A1E2E]" : "bg-amber-400"}`}
                          />
                          {m.mode === "TRAIN" ? "Trains" : m.mode === "FLIGHT" ? "Flights" : "Food on train"}
                        </span>
                        <span className="font-semibold text-[#0A1E2E]">
                          {inr(m.amount)} · {totalSpent > 0 ? Math.round((m.amount / totalSpent) * 100) : 0}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* recent trips table */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-base font-bold text-[#0A1E2E]">Recent trips & orders</h2>
              <ul className="mt-3 divide-y divide-slate-100">
                {recent.map((r, i) => (
                  <li key={i} className="flex items-center gap-3 py-2.5 text-sm">
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        r.type === "TRAIN"
                          ? "bg-cyan-50 text-[#0E7490]"
                          : r.type === "FLIGHT"
                            ? "bg-slate-100 text-[#0A1E2E]"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {r.type}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-slate-700">{r.label}</span>
                    <span className="shrink-0 text-xs text-slate-400">{r.date ? r.date.slice(0, 10) : "—"}</span>
                    <span className="shrink-0 font-bold text-[#0A1E2E]">{inr(r.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Figures come only from your bookings on Tripora. Plan the next trip in the{" "}
            <Link href="/planner" className="font-semibold text-[#0E7490] hover:underline">
              Budget planner
            </Link>
            .
          </p>
        </div>
      )}
    </main>
  );
}
