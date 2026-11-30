"use client";

// LAYOUT: Stepper wizard — PNR → station → restaurant → menu → done,
// with cart, veg filter and categories. Distinct from the other wizards.

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  apiGet,
  apiPost,
  fmtDate,
  inr,
  type FoodOrder,
  type MenuItem,
  type Restaurant,
  type Station,
} from "../../components/support/client";
import {
  Card,
  EmptyState,
  ErrorState,
  Field,
  PageHeader,
  SkeletonList,
  Spinner,
  btnDark,
  btnOutline,
  btnPrimary,
  inputCls,
} from "../../components/support/ui";
import { MenuItemRow, RestaurantCard } from "../../components/food/FoodComponents";

type Step = "pnr" | "station" | "restaurant" | "menu" | "done";

export default function FoodPage() {
  const [step, setStep] = useState<Step>("pnr");
  const [pnr, setPnr] = useState("");
  const [pnrError, setPnrError] = useState("");
  const [stations, setStations] = useState<Station[]>([]);
  const [station, setStation] = useState<Station | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [vegOnly, setVegOnly] = useState(false);
  const [category, setCategory] = useState("All");
  const [coach, setCoach] = useState("");
  const [seat, setSeat] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<FoodOrder | null>(null);
  const [placing, setPlacing] = useState(false);

  const categories = useMemo(() => ["All", ...Array.from(new Set(menu.map((m) => m.category)))], [menu]);

  const visibleMenu = useMemo(
    () =>
      menu.filter(
        (m) => (!vegOnly || m.veg) && (category === "All" || m.category === category),
      ),
    [menu, vegOnly, category],
  );

  const cartItems = useMemo(
    () =>
      menu
        .filter((m) => (cart[m.id] || 0) > 0)
        .map((m) => ({ ...m, qty: cart[m.id] })),
    [menu, cart],
  );
  const subtotal = cartItems.reduce((s, i) => s + i.price * i.qty, 0);
  const deliveryFee = restaurant?.deliveryFee ?? 0;
  const total = subtotal + (cartItems.length > 0 ? deliveryFee : 0);

  async function findStations() {
    const clean = pnr.trim();
    if (!/^\d{10}$/.test(clean)) {
      setPnrError("Enter your 10-digit PNR number.");
      return;
    }
    setPnrError("");
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<Station[] | { stations: Station[] }>(`/food/stations?pnr=${clean}`);
      const list = Array.isArray(data) ? data : data.stations || [];
      setStations(list);
      setStep("station");
      if (list.length === 0) setError("No delivery stations found for this PNR in the demo. Try PNR 1234567890.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not look up stations for this PNR.");
    } finally {
      setLoading(false);
    }
  }

  async function loadRestaurants(s: Station) {
    setStation(s);
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<Restaurant[] | { restaurants: Restaurant[] }>(
        `/food/restaurants?station=${encodeURIComponent(s.code)}`,
      );
      setRestaurants(Array.isArray(data) ? data : data.restaurants || []);
      setStep("restaurant");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load restaurants for this station.");
    } finally {
      setLoading(false);
    }
  }

  async function loadMenu(r: Restaurant) {
    setRestaurant(r);
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<MenuItem[] | { items: MenuItem[] }>(`/food/restaurants/${r.id}/menu`);
      setMenu(Array.isArray(data) ? data : data.items || []);
      setCart({});
      setStep("menu");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this restaurant's menu.");
    } finally {
      setLoading(false);
    }
  }

  function setQty(id: string, delta: number) {
    setCart((c) => {
      const next = Math.max(0, (c[id] || 0) + delta);
      const copy = { ...c };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  }

  async function placeOrder() {
    if (!restaurant || !station || cartItems.length === 0) return;
    setPlacing(true);
    setError("");
    try {
      const created = await apiPost<FoodOrder>("/food/orders", {
        pnr: pnr.trim(),
        stationCode: station.code,
        restaurantId: restaurant.id,
        coach: coach.trim() || undefined,
        seat: seat.trim() || undefined,
        items: cartItems.map((i) => ({ menuItemId: i.id, quantity: i.qty })),
      });
      setOrder(created);
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not place the order. Please try again.");
    } finally {
      setPlacing(false);
    }
  }

  function reset() {
    setStep("pnr");
    setPnr("");
    setStations([]);
    setStation(null);
    setRestaurants([]);
    setRestaurant(null);
    setMenu([]);
    setCart({});
    setOrder(null);
    setError("");
  }

  return (
    <main className="mx-auto max-w-5xl bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <PageHeader
        title="Food on train"
        subtitle="Order from FSSAI-approved restaurants and get it delivered to your seat at a station on your route. Start with your PNR — we find the stations where delivery is possible."
        demo="DEMO — no real food will be delivered"
      />

      {/* stepper */}
      <ol className="mb-6 flex flex-wrap gap-2 text-xs font-medium">
        {[
          ["pnr", "1. PNR"],
          ["station", "2. Station"],
          ["restaurant", "3. Restaurant"],
          ["menu", "4. Menu & cart"],
        ].map(([key, label]) => {
          const orderIdx = ["pnr", "station", "restaurant", "menu"].indexOf(step === "done" ? "menu" : step);
          const idx = ["pnr", "station", "restaurant", "menu"].indexOf(key);
          const active = idx === orderIdx;
          const done = idx < orderIdx;
          return (
            <li
              key={key}
              className={`rounded-full border px-3 py-1.5 ${
                active
                  ? "border-[#0E7490] bg-[#0E7490] text-white"
                  : done
                    ? "border-[#0E7490]/40 bg-cyan-50 text-[#0E7490]"
                    : "border-slate-200 bg-white text-slate-500"
              }`}
            >
              {label}
            </li>
          );
        })}
      </ol>

      {error && step !== "done" ? (
        <div className="mb-4">
          <ErrorState message={error} onRetry={() => setError("")} />
        </div>
      ) : null}

      {step === "pnr" && (
        <Card className="p-5 sm:p-6">
          <Field label="PNR number" hint="10-digit PNR from your train ticket. Demo PNR: 1234567890." error={pnrError}>
            <input
              className={inputCls}
              inputMode="numeric"
              maxLength={10}
              placeholder="e.g. 1234567890"
              value={pnr}
              onChange={(e) => setPnr(e.target.value.replace(/\D/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") findStations();
              }}
            />
          </Field>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button onClick={findStations} disabled={loading} className={btnPrimary}>
              {loading ? <Spinner /> : null} Find delivery stations
            </button>
            <p className="text-xs text-slate-500">
              Works even on waitlisted tickets in the demo. Your PNR is only used to find stations.
            </p>
          </div>
        </Card>
      )}

      {step === "station" && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-slate-600">
              Delivery stations for PNR <span className="font-semibold text-[#0A1E2E]">{pnr}</span>
            </p>
            <button onClick={() => setStep("pnr")} className={btnOutline}>
              Change PNR
            </button>
          </div>
          {loading ? (
            <SkeletonList rows={3} />
          ) : stations.length === 0 ? (
            <EmptyState
              title="No delivery stations found"
              description="This PNR has no demo delivery stations. Check the PNR and try again, or try the demo PNR 1234567890."
              action={
                <button onClick={() => setStep("pnr")} className={btnDark}>
                  Try another PNR
                </button>
              }
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {stations.map((s) => (
                <Card key={s.code} className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold text-[#0A1E2E]">{s.name}</p>
                    <p className="text-sm text-slate-500">Station code: {s.code}</p>
                  </div>
                  <button onClick={() => loadRestaurants(s)} className={btnPrimary}>
                    See restaurants
                  </button>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {step === "restaurant" && station && (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600">
              Restaurants delivering at <span className="font-semibold text-[#0A1E2E]">{station.name} ({station.code})</span>
            </p>
            <button onClick={() => setStep("station")} className={btnOutline}>
              Change station
            </button>
          </div>
          {loading ? (
            <SkeletonList rows={3} />
          ) : restaurants.length === 0 ? (
            <EmptyState
              title="No restaurants at this station yet"
              description="No demo restaurants serve this station. Pick another station on your route."
              action={
                <button onClick={() => setStep("station")} className={btnDark}>
                  Choose another station
                </button>
              }
            />
          ) : (
            <div className="grid gap-3">
              {restaurants.map((r) => (
                <RestaurantCard key={r.id} r={r} onSelect={() => loadMenu(r)} />
              ))}
            </div>
          )}
        </div>
      )}

      {step === "menu" && restaurant && station && (
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#0A1E2E]">{restaurant.name}</h2>
                <p className="text-sm text-slate-500">
                  Delivering at {station.name} ({station.code}) · PNR {pnr}
                </p>
              </div>
              <button onClick={() => setStep("restaurant")} className={btnOutline}>
                Change restaurant
              </button>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-2">
              <button
                onClick={() => setVegOnly(!vegOnly)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  vegOnly ? "border-green-600 bg-green-50 text-green-700" : "border-slate-300 bg-white text-slate-600"
                }`}
              >
                Veg only
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                    category === c
                      ? "border-[#0E7490] bg-[#0E7490] text-white"
                      : "border-slate-300 bg-white text-slate-600"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            {loading ? (
              <SkeletonList rows={4} />
            ) : visibleMenu.length === 0 ? (
              <EmptyState title="No dishes match these filters" description="Try clearing the veg filter or picking another category." />
            ) : (
              <Card className="px-4 py-1">
                {visibleMenu.map((item) => (
                  <MenuItemRow
                    key={item.id}
                    item={item}
                    qty={cart[item.id] || 0}
                    onAdd={() => setQty(item.id, 1)}
                    onRemove={() => setQty(item.id, -1)}
                  />
                ))}
              </Card>
            )}
          </div>

          <aside>
            <Card className="sticky top-4 p-5">
              <h3 className="text-base font-bold text-[#0A1E2E]">Your order</h3>
              {cartItems.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">Your cart is empty. Add dishes from the menu.</p>
              ) : (
                <div className="mt-3 space-y-2">
                  {cartItems.map((i) => (
                    <div key={i.id} className="flex justify-between gap-2 text-sm">
                      <span className="text-slate-700">
                        {i.qty} × {i.name}
                      </span>
                      <span className="font-medium text-[#0A1E2E]">{inr(i.price * i.qty)}</span>
                    </div>
                  ))}
                  <div className="border-t border-slate-100 pt-2 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span>{inr(subtotal)}</span>
                    </div>
                    <div className="mt-1 flex justify-between text-slate-600">
                      <span>Delivery</span>
                      <span>{deliveryFee === 0 ? "Free" : inr(deliveryFee)}</span>
                    </div>
                    <div className="mt-2 flex justify-between text-base font-bold text-[#0A1E2E]">
                      <span>Total</span>
                      <span>{inr(total)}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <input className={inputCls} placeholder="Coach (optional)" value={coach} onChange={(e) => setCoach(e.target.value)} />
                    <input className={inputCls} placeholder="Seat (optional)" value={seat} onChange={(e) => setSeat(e.target.value)} />
                  </div>
                  <button onClick={placeOrder} disabled={placing} className={`${btnPrimary} mt-3 w-full`}>
                    {placing ? <Spinner /> : null} Place demo order · {inr(total)}
                  </button>
                  <p className="text-center text-[11px] leading-relaxed text-slate-400">
                    Demo checkout — no payment is taken and no food is delivered.
                  </p>
                </div>
              )}
            </Card>
          </aside>
        </div>
      )}

      {step === "done" && order && (
        <Card className="p-6 text-center sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</div>
          <h2 className="mt-4 text-xl font-bold text-[#0A1E2E]">Order placed (demo)</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            Your demo order is confirmed with the restaurant. No payment was taken and no food will be delivered — this is a
            demonstration of the ordering flow.
          </p>
          <div className="mx-auto mt-5 max-w-sm rounded-xl border border-slate-200 bg-[#FAF7F2] p-4 text-left text-sm">
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Order number</span>
              <span className="font-semibold text-[#0A1E2E]">{order.orderNo}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Restaurant</span>
              <span className="font-medium text-[#0A1E2E]">{order.restaurantName || restaurant?.name || "—"}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Station</span>
              <span className="font-medium text-[#0A1E2E]">{order.stationCode || station?.code || "—"}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Total</span>
              <span className="font-semibold text-[#0A1E2E]">{inr(order.totalAmount)}</span>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/food/track?order=${encodeURIComponent(order.orderNo)}`} className={btnDark}>
              Track this order
            </Link>
            <Link href="/food/orders" className={btnOutline}>
              My food orders
            </Link>
            <button onClick={reset} className={btnOutline}>
              Order more food
            </button>
          </div>
          <p className="mt-4 text-xs text-slate-400">Placed {order.createdAt ? fmtDate(order.createdAt) : "just now"}</p>
        </Card>
      )}
    </main>
  );
}
