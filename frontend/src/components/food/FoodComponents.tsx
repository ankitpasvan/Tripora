"use client";

import { Badge, Card, btnOutline } from "../support/ui";
import { inr, type MenuItem, type Restaurant } from "../support/client";

/* Food components (Worker 9 scope). */

export function VegMark({ veg }: { veg: boolean }) {
  return (
    <span
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border-2 ${
        veg ? "border-green-600" : "border-red-700"
      }`}
      title={veg ? "Veg" : "Non-veg"}
    >
      <span className={`h-2 w-2 rounded-full ${veg ? "bg-green-600" : "bg-red-700"}`} />
    </span>
  );
}

export function RestaurantCard({
  r,
  selected,
  onSelect,
}: {
  r: Restaurant;
  selected?: boolean;
  onSelect: () => void;
}) {
  return (
    <Card className={`p-4 transition ${selected ? "ring-2 ring-[#0E7490]" : "hover:border-[#0E7490]/50"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#0A1E2E]">{r.name}</h3>
          <p className="mt-0.5 text-sm text-slate-600">
            {r.cuisine || "Indian"} {r.vegOnly ? "· Pure veg" : ""}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {typeof r.rating === "number" ? <Badge tone="green">★ {r.rating.toFixed(1)}</Badge> : null}
            {typeof r.etaMinutes === "number" ? <Badge>{r.etaMinutes} min</Badge> : null}
            {typeof r.minOrder === "number" ? <Badge>Min {inr(r.minOrder)}</Badge> : null}
            {typeof r.deliveryFee === "number" ? (
              <Badge tone={r.deliveryFee === 0 ? "green" : "neutral"}>
                {r.deliveryFee === 0 ? "Free delivery" : `Delivery ${inr(r.deliveryFee)}`}
              </Badge>
            ) : null}
          </div>
        </div>
        <button onClick={onSelect} className={btnOutline}>
          {selected ? "Selected" : "View menu"}
        </button>
      </div>
    </Card>
  );
}

export function MenuItemRow({
  item,
  qty,
  onAdd,
  onRemove,
}: {
  item: MenuItem;
  qty: number;
  onAdd: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-3 last:border-0">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5">
          <VegMark veg={item.veg} />
        </span>
        <div>
          <p className="text-sm font-semibold text-[#0A1E2E]">{item.name}</p>
          {item.description ? <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{item.description}</p> : null}
          <p className="mt-1 text-sm font-semibold text-[#0A1E2E]">{inr(item.price)}</p>
        </div>
      </div>
      {item.available === false ? (
        <Badge tone="grey">Unavailable</Badge>
      ) : qty === 0 ? (
        <button onClick={onAdd} className="rounded-lg border border-[#0E7490] px-3 py-1.5 text-sm font-semibold text-[#0E7490] hover:bg-cyan-50">
          ADD
        </button>
      ) : (
        <span className="inline-flex items-center rounded-lg border border-[#0E7490] text-sm font-semibold text-[#0E7490]">
          <button onClick={onRemove} className="px-2.5 py-1.5 hover:bg-cyan-50" aria-label="Remove one">
            −
          </button>
          <span className="px-1.5">{qty}</span>
          <button onClick={onAdd} className="px-2.5 py-1.5 hover:bg-cyan-50" aria-label="Add one">
            +
          </button>
        </span>
      )}
    </div>
  );
}

export const FOOD_STATUS_STEPS = ["PLACED", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"] as const;

export function statusIndex(status: string): number {
  const i = FOOD_STATUS_STEPS.indexOf(status as (typeof FOOD_STATUS_STEPS)[number]);
  return i >= 0 ? i : 0;
}

export function OrderStatusTimeline({ status, cancelled }: { status: string; cancelled?: boolean }) {
  if (cancelled || status === "CANCELLED") {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
        This order was cancelled. If you paid online, the refund is tracked on your dashboard.
      </div>
    );
  }
  const idx = statusIndex(status);
  const labels = ["Order placed", "Confirmed by restaurant", "Being prepared", "Out for delivery", "Delivered"];
  return (
    <ol className="space-y-0">
      {labels.map((label, i) => {
        const done = i < idx;
        const current = i === idx;
        return (
          <li key={label} className="relative flex gap-3 pb-5 last:pb-0">
            {i < labels.length - 1 ? (
              <span
                className={`absolute left-[9px] top-5 h-full w-0.5 ${done || current ? "bg-[#0E7490]" : "bg-slate-200"}`}
              />
            ) : null}
            <span
              className={`z-10 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full border-2 ${
                done
                  ? "border-[#0E7490] bg-[#0E7490] text-white"
                  : current
                    ? "border-[#0E7490] bg-white"
                    : "border-slate-300 bg-white"
              }`}
            >
              {done ? <span className="text-[10px] leading-none">✓</span> : current ? <span className="h-2 w-2 rounded-full bg-[#0E7490]" /> : null}
            </span>
            <div>
              <p className={`text-sm font-semibold ${done || current ? "text-[#0A1E2E]" : "text-slate-400"}`}>{label}</p>
              {current ? <p className="text-xs text-[#0E7490]">Current status</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function statusTone(status: string): "green" | "amber" | "red" | "neutral" | "teal" {
  const s = status.toUpperCase();
  if (s === "DELIVERED" || s === "CONFIRMED" || s === "RESOLVED" || s === "COMPLETED") return "green";
  if (s === "CANCELLED" || s === "REJECTED") return "red";
  if (s === "PREPARING" || s === "OUT_FOR_DELIVERY" || s === "IN_PROGRESS" || s === "ESCALATED") return "amber";
  if (s === "PLACED" || s === "OPEN" || s === "PENDING") return "teal";
  return "neutral";
}
