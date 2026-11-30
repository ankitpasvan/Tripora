"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiGet, fmtDateTime, inr, type FoodOrder } from "../../../components/support/client";
import { Badge, Card, EmptyState, ErrorState, Spinner } from "../../../components/support/ui";
import { FOOD_STATUS_STEPS, statusTone } from "../../../components/food/FoodComponents";

/* LAYOUT: "tracking console" — ink hero band with a big lookup bar, a horizontal
   5-node progress rail, then a two-column order summary (items | delivery facts).
   Deliberately different from /food (stepper wizard) and /food/orders (ledger). */

const STEP_LABELS = ["Order placed", "Confirmed", "Preparing", "Out for delivery", "Delivered"];

function HorizontalTracker({ status }: { status: string }) {
  const idx = FOOD_STATUS_STEPS.indexOf(status as (typeof FOOD_STATUS_STEPS)[number]);
  const current = idx >= 0 ? idx : 0;
  const cancelled = status === "CANCELLED";
  if (cancelled) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
        This order was cancelled. If you paid online, the refund is tracked on your dashboard.
      </div>
    );
  }
  return (
    <div className="px-1 py-2">
      <div className="relative flex items-start justify-between">
        <div className="absolute left-0 right-0 top-[11px] h-0.5 bg-slate-200" />
        <div
          className="absolute left-0 top-[11px] h-0.5 bg-[#0E7490] transition-all"
          style={{ width: `${(current / (STEP_LABELS.length - 1)) * 100}%` }}
        />
        {STEP_LABELS.map((label, i) => {
          const done = i < current;
          const now = i === current;
          return (
            <div key={label} className="relative z-10 flex w-1/5 flex-col items-center text-center">
              <span
                className={`flex h-[23px] w-[23px] items-center justify-center rounded-full border-2 text-[11px] font-bold ${
                  done
                    ? "border-[#0E7490] bg-[#0E7490] text-white"
                    : now
                      ? "border-[#0E7490] bg-white text-[#0E7490] ring-4 ring-cyan-100"
                      : "border-slate-300 bg-white text-slate-400"
                }`}
              >
                {done ? "✓" : i + 1}
              </span>
              <span className={`mt-2 text-[11px] leading-tight font-semibold sm:text-xs ${done || now ? "text-[#0A1E2E]" : "text-slate-400"}`}>
                {label}
              </span>
              {now ? <span className="mt-0.5 text-[10px] font-medium text-[#0E7490]">Current</span> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TrackInner() {
  const params = useSearchParams();
  const [orderNo, setOrderNo] = useState(params.get("order") || "");
  const [order, setOrder] = useState<FoodOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const lookup = useCallback(async (no: string) => {
    const clean = no.trim();
    if (!clean) {
      setError("Enter your order number.");
      return;
    }
    setLoading(true);
    setError("");
    setSearched(true);
    try {
      const data = await apiGet<FoodOrder>(`/food/orders/${encodeURIComponent(clean)}`);
      setOrder(data);
    } catch (e) {
      setOrder(null);
      setError(e instanceof Error ? e.message : "Could not find this order.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const pre = params.get("order");
    if (pre) lookup(pre);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="bg-[#FAF7F2] pb-12">
      {/* ink hero band with lookup */}
      <section className="bg-[#0A1E2E] px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Track your food order</h1>
            <span className="rounded-full border border-amber-300/60 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-amber-300">
              DEMO — statuses are simulated
            </span>
          </div>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
            Enter the order number from your confirmation and see exactly where your meal is — from the kitchen to your seat.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <input
              className="flex-1 rounded-lg border border-slate-600 bg-white/10 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30"
              placeholder="Order number, e.g. TPFOOD-1001"
              value={orderNo}
              onChange={(e) => setOrderNo(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") lookup(orderNo);
              }}
            />
            <button
              onClick={() => lookup(orderNo)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E7490] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0b5e74] disabled:opacity-50"
            >
              {loading ? <Spinner /> : null} Track order
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
        {loading ? (
          <Card className="p-6">
            <div className="h-5 w-1/2 animate-pulse rounded bg-slate-200" />
            <div className="mt-6 h-3 w-full animate-pulse rounded bg-slate-200" />
            <div className="mt-3 h-4 w-2/3 animate-pulse rounded bg-slate-200" />
          </Card>
        ) : error ? (
          <ErrorState message={error} onRetry={() => lookup(orderNo)} />
        ) : order ? (
          <div className="space-y-4">
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Order number</p>
                  <h2 className="mt-0.5 text-xl font-bold tracking-tight text-[#0A1E2E]">{order.orderNo}</h2>
                </div>
                <Badge tone={statusTone(order.status)}>{order.status.replaceAll("_", " ")}</Badge>
              </div>
              <div className="mt-6">
                <HorizontalTracker status={order.status} />
              </div>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="p-5">
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">What you ordered</h3>
                <div className="mt-3 space-y-2 text-sm">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex justify-between gap-2">
                      <span className="text-slate-700">
                        {item.quantity} × {item.name}
                      </span>
                      <span className="font-medium text-[#0A1E2E]">{inr(item.price * item.quantity)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-[#0A1E2E]">
                    <span>Total paid</span>
                    <span>{inr(order.totalAmount)}</span>
                  </div>
                </div>
              </Card>
              <Card className="p-5">
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Delivery details</h3>
                <dl className="mt-3 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Restaurant</dt>
                    <dd className="font-medium text-[#0A1E2E]">{order.restaurantName || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Delivery station</dt>
                    <dd className="font-medium text-[#0A1E2E]">{order.stationCode || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">PNR</dt>
                    <dd className="font-medium text-[#0A1E2E]">{order.pnr || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Placed</dt>
                    <dd className="font-medium text-[#0A1E2E]">{fmtDateTime(order.createdAt)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Expected delivery</dt>
                    <dd className="font-medium text-[#0A1E2E]">
                      {order.deliveryTime ? fmtDateTime(order.deliveryTime) : "At your station halt"}
                    </dd>
                  </div>
                </dl>
              </Card>
            </div>
          </div>
        ) : !searched ? (
          <EmptyState
            title="No order looked up yet"
            description="Enter the order number from your confirmation to see its live status."
          />
        ) : null}

        <p className="mt-8 text-center text-sm text-slate-500">
          Food arrived late or wrong?{" "}
          <Link href="/complaints/new" className="font-semibold text-[#0E7490] hover:underline">
            Raise a complaint
          </Link>{" "}
          or visit{" "}
          <Link href="/support" className="font-semibold text-[#0E7490] hover:underline">
            Support
          </Link>
          .
        </p>
      </div>
    </main>
  );
}

export default function FoodTrackPage() {
  return (
    <Suspense>
      <TrackInner />
    </Suspense>
  );
}
