"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatINR, formatDate } from "@/lib/utils";
import {
  fetchFoodOrders,
  updateFoodOrderStatus,
  num,
  str,
  pick,
  type FoodOrder,
} from "@/components/admin/api";
import {
  TableSkeleton,
  EmptyState,
  ErrorState,
  StatusBadge,
  primaryBtnClass,
  ghostBtnClass,
} from "@/components/admin/ui";

/**
 * FOOD layout — "Kitchen ops board": orders grouped into status columns
 * (Received → Preparing → Out for delivery → Delivered) with one-tap
 * advance buttons. No table — deliberately different from every other page.
 */
const COLUMNS = [
  { status: "PENDING", label: "Received", next: "PREPARING", nextLabel: "Start preparing" },
  { status: "PREPARING", label: "Preparing", next: "OUT_FOR_DELIVERY", nextLabel: "Out for delivery" },
  { status: "OUT_FOR_DELIVERY", label: "Out for delivery", next: "DELIVERED", nextLabel: "Mark delivered" },
  { status: "DELIVERED", label: "Delivered", next: null, nextLabel: "" },
] as const;

const CANCELLED = "CANCELLED";

function normStatus(s: string): string {
  const u = s.toUpperCase().replaceAll(" ", "_");
  if (u === "RECEIVED" || u === "CONFIRMED" || u === "PLACED") return "PENDING";
  if (u === "ON_THE_WAY" || u === "SHIPPED") return "OUT_FOR_DELIVERY";
  return u;
}

function orderTotal(o: FoodOrder): number {
  return num(pick(o, "totalAmount", "amount", "total"));
}

function orderItems(o: FoodOrder): string {
  const items = o.items;
  if (Array.isArray(items) && items.length > 0) {
    return items
      .map((it) => {
        const qty = num(pick(it, "qty", "quantity"), 1);
        return `${qty}× ${str(pick(it, "name"))}`;
      })
      .join(", ");
  }
  return str(pick(o, "itemsSummary", "summary"), "—");
}

export default function AdminFoodPage() {
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchFoodOrders({ page: 0, size: 100 });
      setOrders(res.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load food orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const grouped = useMemo(() => {
    const map = new Map<string, FoodOrder[]>();
    for (const col of COLUMNS) map.set(col.status, []);
    map.set(CANCELLED, []);
    for (const o of orders) {
      const s = normStatus(str(pick(o, "status"), "PENDING"));
      const bucket = map.has(s) ? s : "PENDING";
      map.get(bucket)?.push(o);
    }
    return map;
  }, [orders]);

  async function advance(o: FoodOrder, next: string) {
    setBusyId(String(o.id));
    setNotice("");
    try {
      await updateFoodOrderStatus(o.id, next);
      setOrders((prev) =>
        prev.map((x) => (String(x.id) === String(o.id) ? { ...x, status: next } : x)),
      );
      setNotice(`Order ${str(pick(o, "orderNumber")) || `#${String(o.id)}`} moved to ${next.replaceAll("_", " ")}.`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Failed to update order status.");
    } finally {
      setBusyId(null);
    }
  }

  async function cancel(o: FoodOrder) {
    if (!window.confirm("Cancel this food order? The customer will be refunded.")) return;
    await advance(o, CANCELLED);
  }

  const cancelled = grouped.get(CANCELLED) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Food orders</h1>
          <p className="mt-1 text-sm text-muted">
            Railway food orders, tracked station to seat. Move each order across the board as
            the kitchen and delivery progress. Demo orders only — no real delivery.
          </p>
        </div>
        <p className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
          {orders.length} orders loaded
        </p>
      </div>

      {notice ? (
        <p className="rounded-md border border-border bg-white px-4 py-3 text-sm text-ink" role="status">
          {notice}
        </p>
      ) : null}

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No food orders yet"
          message="Food orders placed against a PNR will appear here, grouped by their delivery status."
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((col) => {
              const list = grouped.get(col.status) ?? [];
              return (
                <section
                  key={col.status}
                  className="flex flex-col rounded-lg border border-border bg-paper p-3"
                  aria-label={col.label}
                >
                  <header className="flex items-center justify-between px-1 pb-3 pt-1">
                    <h2 className="text-sm font-bold text-ink">{col.label}</h2>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-ink ring-1 ring-border">
                      {list.length}
                    </span>
                  </header>
                  <div className="flex flex-1 flex-col gap-3">
                    {list.length === 0 ? (
                      <p className="rounded-md border border-dashed border-border bg-white/60 px-3 py-6 text-center text-xs text-muted">
                        Nothing here
                      </p>
                    ) : (
                      list.map((o) => (
                        <article
                          key={String(o.id)}
                          className="rounded-md border border-border bg-white p-3 shadow-card"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-ink">
                              {str(pick(o, "orderNumber")) || `#${String(o.id)}`}
                            </p>
                            <span className="text-sm font-bold text-teal-700">
                              {formatINR(orderTotal(o))}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted">
                            {str(pick(o, "restaurantName"))} ·{" "}
                            {str(pick(o, "station", "stationCode"))}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink">
                            {orderItems(o)}
                          </p>
                          <p className="mt-1 text-xs text-muted">
                            PNR {str(pick(o, "pnr"))}
                            {o.createdAt ? ` · ${formatDate(o.createdAt)}` : ""}
                          </p>
                          <div className="mt-3 flex gap-2">
                            {col.next ? (
                              <button
                                type="button"
                                disabled={busyId === String(o.id)}
                                onClick={() => void advance(o, col.next as string)}
                                className={`${primaryBtnClass} flex-1 px-2 py-1.5 text-xs`}
                              >
                                {busyId === String(o.id) ? "Saving…" : col.nextLabel}
                              </button>
                            ) : (
                              <span className="flex-1 text-center text-xs font-semibold text-emerald-700">
                                ✓ Delivered
                              </span>
                            )}
                            {col.next ? (
                              <button
                                type="button"
                                disabled={busyId === String(o.id)}
                                onClick={() => void cancel(o)}
                                className={`${ghostBtnClass} px-2 py-1.5 text-xs text-red-700`}
                              >
                                Cancel
                              </button>
                            ) : null}
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>

          {cancelled.length > 0 ? (
            <section className="rounded-lg border border-red-200 bg-red-50/50 p-4">
              <h2 className="text-sm font-bold text-red-800">
                Cancelled ({cancelled.length})
              </h2>
              <ul className="mt-2 space-y-1 text-sm text-red-700">
                {cancelled.map((o) => (
                  <li key={String(o.id)}>
                    {str(pick(o, "orderNumber")) || `#${String(o.id)}`} ·{" "}
                    {str(pick(o, "restaurantName"))} · {formatINR(orderTotal(o))}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
      <p className="text-xs text-muted">
        Status updates call PUT /api/admin/food-orders/{"{id}"}/status. If that endpoint is not
        implemented yet, the update fails with a clear error instead of pretending to work.
      </p>
    </div>
  );
}
