"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  apiGet,
  fmtDate,
  fmtDateTime,
  inr,
  type BookingSummary,
  type FoodOrder,
} from "../../components/support/client";
import { Badge, EmptyState, ErrorState, PageHeader, SkeletonList, btnDark } from "../../components/support/ui";
import { ModeBadge } from "../../components/support/SupportComponents";

/* LAYOUT: "chronological spine" — disruption alerts pinned on top, then events
   grouped under date headers along a central vertical spine with time on the
   left and event cards on the right. Nothing else on Worker 9 uses a spine. */

interface TimelineEvent {
  key: string;
  when: string;
  title: string;
  sub: string;
  mode: "TRAIN" | "FLIGHT" | "FOOD";
  status: string;
  amount?: number;
  href?: string;
  linkLabel?: string;
}

function isDisrupted(status: string): boolean {
  const s = status.toUpperCase();
  return s.includes("DELAY") || s.includes("CANCEL");
}

export default function TimelinePage() {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      const collected: TimelineEvent[] = [];
      const failures: string[] = [];
      try {
        const trains = await apiGet<BookingSummary[] | { bookings: BookingSummary[] }>("/train/bookings/mine");
        const list = Array.isArray(trains) ? trains : trains.bookings || [];
        list.forEach((b) =>
          collected.push({
            key: `train-${b.id}`,
            when: b.date,
            title: `${b.from} → ${b.to}`,
            sub: `Train booking${b.ref ? ` · ${b.ref}` : ""}${b.departureTime ? ` · departs ${b.departureTime}` : ""}`,
            mode: "TRAIN",
            status: b.status,
            amount: b.amount,
            href: "/dashboard",
            linkLabel: "View booking",
          }),
        );
      } catch {
        failures.push("train bookings");
      }
      try {
        const flights = await apiGet<BookingSummary[] | { bookings: BookingSummary[] }>("/flight/bookings/mine");
        const list = Array.isArray(flights) ? flights : flights.bookings || [];
        list.forEach((b) =>
          collected.push({
            key: `flight-${b.id}`,
            when: b.date,
            title: `${b.from} → ${b.to}`,
            sub: `Flight booking${b.ref ? ` · ${b.ref}` : ""}${b.departureTime ? ` · departs ${b.departureTime}` : ""}`,
            mode: "FLIGHT",
            status: b.status,
            amount: b.amount,
            href: "/dashboard",
            linkLabel: "View booking",
          }),
        );
      } catch {
        failures.push("flight bookings");
      }
      try {
        const food = await apiGet<FoodOrder[] | { orders: FoodOrder[] }>("/food/orders");
        const list = Array.isArray(food) ? food : food.orders || [];
        list.forEach((o) =>
          collected.push({
            key: `food-${o.orderNo}`,
            when: o.createdAt || "",
            title: `Food order · ${o.restaurantName || "Restaurant"}`,
            sub: `Station ${o.stationCode || "—"} · Order ${o.orderNo}`,
            mode: "FOOD",
            status: o.status,
            amount: o.totalAmount,
            href: `/food/track?order=${encodeURIComponent(o.orderNo)}`,
            linkLabel: "Track food",
          }),
        );
      } catch {
        failures.push("food orders");
      }
      collected.sort((a, b) => (a.when < b.when ? -1 : a.when > b.when ? 1 : 0));
      setEvents(collected);
      if (failures.length === 3) setError("Could not load your trips. Your bookings may still be there — please try again.");
      else if (failures.length > 0) setError(`Some sources did not load (${failures.join(", ")}). Showing what we could fetch.`);
      setLoading(false);
    })();
  }, []);

  const upcoming = useMemo(() => events.filter((e) => e.when >= new Date().toISOString().slice(0, 10)), [events]);
  const disruptions = useMemo(() => upcoming.filter((e) => isDisrupted(e.status)), [upcoming]);

  const grouped = useMemo(() => {
    const map = new Map<string, TimelineEvent[]>();
    upcoming.forEach((e) => {
      const day = e.when ? e.when.slice(0, 10) : "No date";
      if (!map.has(day)) map.set(day, []);
      map.get(day)!.push(e);
    });
    return Array.from(map.entries());
  }, [upcoming]);

  return (
    <main className="mx-auto max-w-3xl bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <PageHeader
        title="Smart travel timeline"
        subtitle="Every upcoming journey — trains, flights and food — in one chronological line, so you always know what happens next."
      />

      {loading ? (
        <SkeletonList rows={4} />
      ) : error && events.length === 0 ? (
        <ErrorState message={error} />
      ) : upcoming.length === 0 ? (
        <EmptyState
          title="Nothing coming up"
          description="You have no upcoming trips. Book a train or a flight and it will appear here automatically, with food orders and status updates alongside."
          action={
            <Link href="/trains/search" className={btnDark}>
              Search trains
            </Link>
          }
        />
      ) : (
        <div>
          {error ? (
            <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">{error}</p>
          ) : null}

          {/* disruption assistant */}
          {disruptions.length > 0 ? (
            <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-5">
              <h2 className="text-base font-bold text-amber-900">Journey disruption assistant</h2>
              <p className="mt-1 text-sm leading-relaxed text-amber-800">
                {disruptions.length} upcoming trip{disruptions.length === 1 ? " has" : "s have"} a delay or cancellation. Check the
                latest status below, and rebook early — your refund for a cancelled booking is tracked on the dashboard.
              </p>
              <ul className="mt-3 space-y-1.5">
                {disruptions.map((d) => (
                  <li key={d.key} className="text-sm text-amber-900">
                    <span className="font-semibold">{d.title}</span> — {fmtDate(d.when)} ·{" "}
                    <span className="font-semibold">{d.status.replaceAll("_", " ")}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">✓</span>
              <p className="text-sm text-emerald-900">
                <span className="font-bold">All clear.</span> No delays or cancellations on your upcoming trips right now.
              </p>
            </div>
          )}

          {/* spine */}
          <div className="space-y-8">
            {grouped.map(([day, dayEvents]) => (
              <section key={day}>
                <div className="mb-3 flex items-center gap-3">
                  <h2 className="rounded-full bg-[#0A1E2E] px-3.5 py-1.5 text-xs font-bold tracking-wide text-white">
                    {fmtDate(day)}
                  </h2>
                  <span className="h-px flex-1 bg-slate-200" />
                  <span className="text-xs font-medium text-slate-500">
                    {dayEvents.length} event{dayEvents.length === 1 ? "" : "s"}
                  </span>
                </div>
                <ol className="relative ml-2 border-l-2 border-[#0E7490]/25 pl-6">
                  {dayEvents.map((e) => (
                    <li key={e.key} className="relative pb-5 last:pb-0">
                      <span
                        className={`absolute -left-[31px] top-4 flex h-3.5 w-3.5 rounded-full border-2 border-white ring-2 ${
                          isDisrupted(e.status) ? "bg-amber-500 ring-amber-200" : "bg-[#0E7490] ring-cyan-100"
                        }`}
                      />
                      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_3px_rgba(10,30,46,0.06)]">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <ModeBadge mode={e.mode} />
                            <span className="text-xs font-semibold text-slate-400">{fmtDateTime(e.when)}</span>
                          </div>
                          <Badge tone={isDisrupted(e.status) ? "amber" : "teal"}>{e.status.replaceAll("_", " ")}</Badge>
                        </div>
                        <h3 className="mt-2 text-base font-bold text-[#0A1E2E]">{e.title}</h3>
                        <p className="mt-0.5 text-sm text-slate-600">{e.sub}</p>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          {typeof e.amount === "number" ? (
                            <span className="text-sm font-bold text-[#0A1E2E]">{inr(e.amount)}</span>
                          ) : (
                            <span />
                          )}
                          {e.href ? (
                            <Link href={e.href} className="text-sm font-semibold text-[#0E7490] hover:underline">
                              {e.linkLabel || "View"} →
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>

          <p className="mt-8 text-center text-xs text-slate-400">
            Past trips and spending live in{" "}
            <Link href="/analytics" className="font-semibold text-[#0E7490] hover:underline">
              Travel analytics
            </Link>
            .
          </p>
        </div>
      )}
    </main>
  );
}
