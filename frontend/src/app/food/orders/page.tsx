"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiPost, fmtDateTime, inr, type FoodOrder } from "../../../components/support/client";
import {
  Badge,
  DemoBadge,
  EmptyState,
  ErrorState,
  SkeletonList,
  btnDark,
  btnOutline,
} from "../../../components/support/ui";
import { statusTone } from "../../../components/food/FoodComponents";

/* LAYOUT: "ledger" — borderless rows with a bold date rail on the left, order
   detail in the middle, total + status + actions on the right. No cards, no
   centered column: deliberately different from /food/track (hero console). */

function dateParts(d?: string): { day: string; mon: string } {
  if (!d) return { day: "—", mon: "" };
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return { day: "—", mon: "" };
  return {
    day: String(dt.getDate()).padStart(2, "0"),
    mon: dt.toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
  };
}

export default function FoodOrdersPage() {
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ratingFor, setRatingFor] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<FoodOrder[] | { orders: FoodOrder[] }>("/food/orders");
      setOrders(Array.isArray(data) ? data : data.orders || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your food orders.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submitRating(orderNo: string) {
    setSaving(true);
    setNotice("");
    try {
      await apiPost(`/food/orders/${encodeURIComponent(orderNo)}/rating`, { rating, comment: comment.trim() || undefined });
      setOrders((os) => os.map((o) => (o.orderNo === orderNo ? { ...o, rating, ratingComment: comment.trim() } : o)));
      setRatingFor(null);
      setComment("");
      setNotice("Thanks — your rating was saved.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not save your rating.");
    } finally {
      setSaving(false);
    }
  }

  const totalSpent = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);

  return (
    <main className="mx-auto max-w-4xl bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#0A1E2E] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#0A1E2E] sm:text-3xl">My food orders</h1>
            <DemoBadge label="DEMO — no real food was delivered" />
          </div>
          <p className="mt-1 text-sm text-slate-600">A running record of everything you ordered on a train.</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Total spent on food</p>
          <p className="text-2xl font-bold tracking-tight text-[#0A1E2E]">{inr(totalSpent)}</p>
          <p className="text-xs text-slate-500">
            {orders.length} order{orders.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {notice ? (
        <div className="mt-4 rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-[#0E7490]">{notice}</div>
      ) : null}

      <div className="mt-2">
        {loading ? (
          <div className="pt-4">
            <SkeletonList rows={3} />
          </div>
        ) : error ? (
          <div className="pt-4">
            <ErrorState message={error} onRetry={load} />
          </div>
        ) : orders.length === 0 ? (
          <div className="pt-4">
            <EmptyState
              title="No food orders yet"
              description="You haven't ordered food on a train yet. Start with your PNR and pick a restaurant at a station on your route."
              action={
                <Link href="/food" className={btnDark}>
                  Order food on train
                </Link>
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {orders.map((o) => {
              const { day, mon } = dateParts(o.createdAt);
              return (
                <li key={o.orderNo} className="py-5">
                  <div className="flex gap-4 sm:gap-6">
                    {/* date rail */}
                    <div className="w-14 shrink-0 text-center">
                      <p className="text-2xl font-bold leading-none text-[#0A1E2E]">{day}</p>
                      <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{mon}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-bold text-[#0A1E2E]">{o.orderNo}</h2>
                        <Badge tone={statusTone(o.status)}>{o.status.replaceAll("_", " ")}</Badge>
                      </div>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {o.restaurantName || "Restaurant"} · Station {o.stationCode || "—"}
                        {o.pnr ? ` · PNR ${o.pnr}` : ""}
                      </p>
                      <p className="mt-1 truncate text-sm text-slate-500">
                        {o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">{fmtDateTime(o.createdAt)}</p>

                      {o.rating ? (
                        <p className="mt-2 text-sm text-slate-600">
                          Your rating: <span className="font-semibold text-amber-500">{"★".repeat(o.rating)}</span>
                          {o.ratingComment ? ` — “${o.ratingComment}”` : ""}
                        </p>
                      ) : o.status === "DELIVERED" ? (
                        ratingFor === o.orderNo ? (
                          <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
                            <p className="text-sm font-medium text-[#0A1E2E]">How was the food?</p>
                            <div className="mt-1 flex gap-1">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                  key={n}
                                  onClick={() => setRating(n)}
                                  className={`text-2xl ${n <= rating ? "text-amber-500" : "text-slate-300"}`}
                                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                                >
                                  ★
                                </button>
                              ))}
                            </div>
                            <input
                              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0E7490]"
                              placeholder="Tell us about the food (optional)"
                              value={comment}
                              onChange={(e) => setComment(e.target.value)}
                            />
                            <div className="mt-2 flex gap-2">
                              <button onClick={() => submitRating(o.orderNo)} disabled={saving} className={btnDark}>
                                Save rating
                              </button>
                              <button
                                onClick={() => {
                                  setRatingFor(null);
                                  setComment("");
                                }}
                                className={btnOutline}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setRatingFor(o.orderNo);
                              setRating(5);
                            }}
                            className="mt-2 text-sm font-semibold text-[#0E7490] hover:underline"
                          >
                            Rate this order
                          </button>
                        )
                      ) : (
                        <p className="mt-2 text-xs text-slate-400">You can rate this order once it is delivered.</p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end justify-between gap-2">
                      <p className="text-lg font-bold text-[#0A1E2E]">{inr(o.totalAmount)}</p>
                      <Link href={`/food/track?order=${encodeURIComponent(o.orderNo)}`} className={btnOutline}>
                        Track
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
