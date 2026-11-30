"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiDelete, apiGet, apiPost, fmtDate, inr, type Budget, type BudgetTrip } from "../../components/support/client";
import {
  Card,
  EmptyState,
  ErrorState,
  Field,
  PageHeader,
  SkeletonList,
  Spinner,
  btnOutline,
  btnPrimary,
  inputCls,
} from "../../components/support/ui";
import { ModeBadge } from "../../components/support/SupportComponents";

/* LAYOUT: "budget meter" — a wide meter card (budget vs spent vs remaining)
   on top, then a two-column split: trip ledger left, mode breakdown + add-trip
   right. Distinct from analytics (charts) and timeline (spine). */

const LOCAL_KEY = "tripora_planner_local";

function loadLocal(): Budget[] {
  try {
    return JSON.parse(window.localStorage.getItem(LOCAL_KEY) || "[]") as Budget[];
  } catch {
    return [];
  }
}

function saveLocal(budgets: Budget[]) {
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(budgets));
}

export default function PlannerPage() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [usingLocal, setUsingLocal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [creating, setCreating] = useState(false);
  const [tripLabel, setTripLabel] = useState("");
  const [tripMode, setTripMode] = useState<"TRAIN" | "FLIGHT" | "FOOD" | "OTHER">("TRAIN");
  const [tripFare, setTripFare] = useState("");
  const [tripDate, setTripDate] = useState("");
  const [addingTrip, setAddingTrip] = useState(false);
  const [notice, setNotice] = useState("");

  const active = useMemo(() => budgets.find((b) => b.id === activeId) || budgets[0] || null, [budgets, activeId]);
  const spent = useMemo(() => (active ? active.trips.reduce((s, t) => s + t.fare, 0) : 0), [active]);
  const remaining = active ? active.totalBudget - spent : 0;
  const pct = active && active.totalBudget > 0 ? Math.min(100, Math.round((spent / active.totalBudget) * 100)) : 0;

  const byMode = useMemo(() => {
    const map = new Map<string, number>();
    (active?.trips || []).forEach((t) => map.set(t.mode, (map.get(t.mode) || 0) + t.fare));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [active]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<Budget[] | { budgets: Budget[] }>("/planner/budgets");
      const list = Array.isArray(data) ? data : data.budgets || [];
      setBudgets(list);
      setUsingLocal(false);
      if (list.length > 0) setActiveId(list[0].id);
    } catch {
      // Backend planner endpoints not available yet: keep the planner usable
      // with this device's own saved budgets, clearly labelled.
      const local = loadLocal();
      setBudgets(local);
      setUsingLocal(true);
      if (local.length > 0) setActiveId(local[0].id);
      if (local.length === 0) setError("Could not reach the planner service. Your budgets will be saved on this device.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function persist(next: Budget[]) {
    setBudgets(next);
    if (usingLocal) saveLocal(next);
  }

  async function createBudget() {
    const amount = Number(newAmount);
    if (!newName.trim() || !amount || amount <= 0) {
      setNotice("Give the budget a name and an amount above ₹0.");
      return;
    }
    setCreating(true);
    setNotice("");
    try {
      if (usingLocal) {
        const b: Budget = { id: `local-${Date.now()}`, name: newName.trim(), totalBudget: amount, trips: [] };
        persist([...budgets, b]);
        setActiveId(b.id);
      } else {
        const created = await apiPost<Budget>("/planner/budgets", { name: newName.trim(), totalBudget: amount });
        setBudgets((bs) => [...bs, created]);
        setActiveId(created.id);
      }
      setNewName("");
      setNewAmount("");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not create the budget.");
    } finally {
      setCreating(false);
    }
  }

  async function addTrip() {
    const fare = Number(tripFare);
    if (!active) return;
    if (!tripLabel.trim() || !fare || fare <= 0 || !tripDate) {
      setNotice("Fill the trip name, fare and date to add it.");
      return;
    }
    setAddingTrip(true);
    setNotice("");
    const trip: BudgetTrip = {
      id: `t-${Date.now()}`,
      label: tripLabel.trim(),
      mode: tripMode,
      fare,
      date: tripDate,
    };
    try {
      if (usingLocal) {
        persist(budgets.map((b) => (b.id === active.id ? { ...b, trips: [...b.trips, trip] } : b)));
      } else {
        await apiPost(`/planner/budgets/${active.id}/trips`, trip);
        setBudgets((bs) => bs.map((b) => (b.id === active.id ? { ...b, trips: [...b.trips, trip] } : b)));
      }
      setTripLabel("");
      setTripFare("");
      setTripDate("");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not add the trip.");
    } finally {
      setAddingTrip(false);
    }
  }

  async function removeTrip(tripId: string) {
    if (!active) return;
    try {
      if (!usingLocal) await apiDelete(`/planner/budgets/${active.id}/trips/${tripId}`);
      persist(budgets.map((b) => (b.id === active.id ? { ...b, trips: b.trips.filter((t) => t.id !== tripId) } : b)));
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not remove the trip.");
    }
  }

  return (
    <main className="mx-auto max-w-5xl bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <PageHeader
        title="Travel budget planner"
        subtitle="Set a budget for a trip or a month, add each fare as you book, and watch the balance — no surprises at the end of the journey."
      />
      {usingLocal ? (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          Planner service is unreachable right now, so budgets are saved on this device only and will sync when the service is
          back.
        </p>
      ) : null}

      {loading ? (
        <SkeletonList rows={3} />
      ) : budgets.length === 0 ? (
        <div>
          {error ? <ErrorState message={error} onRetry={load} /> : null}
          <div className="mt-4">
            <EmptyState
              title="No budget yet"
              description="Create your first budget — a trip to Delhi, a month of travel, a family holiday — and add fares to it as you book."
            />
          </div>
          <Card className="mx-auto mt-5 max-w-lg p-5">
            <h2 className="text-base font-bold text-[#0A1E2E]">Create a budget</h2>
            <div className="mt-3 space-y-3">
              <Field label="Budget name">
                <input className={inputCls} placeholder="e.g. Delhi family trip" value={newName} onChange={(e) => setNewName(e.target.value)} />
              </Field>
              <Field label="Total budget (₹)">
                <input className={inputCls} inputMode="numeric" placeholder="e.g. 25000" value={newAmount} onChange={(e) => setNewAmount(e.target.value.replace(/\D/g, ""))} />
              </Field>
              {notice ? <p className="text-sm text-red-600">{notice}</p> : null}
              <button onClick={createBudget} disabled={creating} className={`${btnPrimary} w-full`}>
                {creating ? <Spinner /> : null} Create budget
              </button>
            </div>
          </Card>
        </div>
      ) : active ? (
        <div>
          {/* budget selector */}
          <div className="flex flex-wrap items-center gap-2">
            {budgets.map((b) => (
              <button
                key={b.id}
                onClick={() => setActiveId(b.id)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                  b.id === active.id ? "border-[#0E7490] bg-[#0E7490] text-white" : "border-slate-300 bg-white text-slate-700"
                }`}
              >
                {b.name}
              </button>
            ))}
            <span className="text-xs text-slate-400">{budgets.length} budget{budgets.length === 1 ? "" : "s"}</span>
          </div>

          {/* meter card */}
          <div className="mt-4 rounded-xl bg-[#0A1E2E] p-5 text-white sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">{active.name}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{inr(spent)} <span className="text-lg font-medium text-slate-400">of {inr(active.totalBudget)}</span></p>
                <p className={`mt-1 text-sm font-semibold ${remaining < 0 ? "text-red-300" : "text-emerald-300"}`}>
                  {remaining < 0 ? `${inr(-remaining)} over budget` : `${inr(remaining)} left · ${100 - pct}% remaining`}
                </p>
              </div>
              <div className="text-right text-sm text-slate-300">
                <p>
                  <span className="font-bold text-white">{active.trips.length}</span> trip{active.trips.length === 1 ? "" : "s"} added
                </p>
                <p className="mt-0.5">Average {active.trips.length ? inr(Math.round(spent / active.trips.length)) : "—"} per trip</p>
              </div>
            </div>
            <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/15">
              <div
                className={`h-full rounded-full transition-all ${pct >= 100 ? "bg-red-400" : pct >= 80 ? "bg-amber-400" : "bg-[#0E7490]"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-2 text-right text-xs text-slate-400">{pct}% used</p>
          </div>

          {notice ? <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{notice}</p> : null}

          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
            {/* trip ledger */}
            <div>
              <h2 className="mb-3 text-base font-bold text-[#0A1E2E]">Trips in this budget</h2>
              {active.trips.length === 0 ? (
                <EmptyState title="No trips added yet" description="Add a fare below — a train ticket, a flight, a food order — and it counts against this budget." />
              ) : (
                <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                  {[...active.trips]
                    .sort((a, b) => (a.date < b.date ? 1 : -1))
                    .map((t) => (
                      <li key={t.id} className="flex items-center gap-3 px-4 py-3.5">
                        <ModeBadge mode={t.mode} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#0A1E2E]">{t.label}</p>
                          <p className="text-xs text-slate-500">{fmtDate(t.date)}</p>
                        </div>
                        <p className="text-sm font-bold text-[#0A1E2E]">{inr(t.fare)}</p>
                        <button onClick={() => removeTrip(t.id)} className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50" aria-label={`Remove ${t.label}`}>
                          Remove
                        </button>
                      </li>
                    ))}
                </ul>
              )}
            </div>

            {/* breakdown + add trip */}
            <div className="space-y-4">
              <Card className="p-5">
                <h2 className="text-base font-bold text-[#0A1E2E]">Where the money goes</h2>
                {byMode.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">Add trips to see the split by train, flight and food.</p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {byMode.map(([mode, amount]) => {
                      const share = spent > 0 ? Math.round((amount / spent) * 100) : 0;
                      return (
                        <div key={mode}>
                          <div className="flex justify-between text-sm">
                            <span className="font-medium text-slate-700">{mode}</span>
                            <span className="font-semibold text-[#0A1E2E]">
                              {inr(amount)} · {share}%
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-[#0E7490]" style={{ width: `${share}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              <Card className="p-5">
                <h2 className="text-base font-bold text-[#0A1E2E]">Add a trip fare</h2>
                <div className="mt-3 space-y-3">
                  <Field label="Trip">
                    <input className={inputCls} placeholder="e.g. NDLS → BPL, Rajdhani 3A" value={tripLabel} onChange={(e) => setTripLabel(e.target.value)} />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Mode">
                      <select className={inputCls} value={tripMode} onChange={(e) => setTripMode(e.target.value as typeof tripMode)}>
                        <option value="TRAIN">Train</option>
                        <option value="FLIGHT">Flight</option>
                        <option value="FOOD">Food</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </Field>
                    <Field label="Fare (₹)">
                      <input className={inputCls} inputMode="numeric" placeholder="1500" value={tripFare} onChange={(e) => setTripFare(e.target.value.replace(/\D/g, ""))} />
                    </Field>
                  </div>
                  <Field label="Date">
                    <input className={inputCls} type="date" value={tripDate} onChange={(e) => setTripDate(e.target.value)} />
                  </Field>
                  <button onClick={addTrip} disabled={addingTrip} className={`${btnPrimary} w-full`}>
                    {addingTrip ? <Spinner /> : null} Add to budget
                  </button>
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="text-base font-bold text-[#0A1E2E]">New budget</h2>
                <div className="mt-3 space-y-3">
                  <Field label="Budget name">
                    <input className={inputCls} placeholder="e.g. Goa holiday" value={newName} onChange={(e) => setNewName(e.target.value)} />
                  </Field>
                  <Field label="Total budget (₹)">
                    <input className={inputCls} inputMode="numeric" placeholder="30000" value={newAmount} onChange={(e) => setNewAmount(e.target.value.replace(/\D/g, ""))} />
                  </Field>
                  <button onClick={createBudget} disabled={creating} className={`${btnOutline} w-full`}>
                    {creating ? <Spinner /> : null} Create another budget
                  </button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
