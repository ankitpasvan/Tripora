"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import SearchForm from "../../../components/trains/SearchForm";
import TrainCard from "../../../components/trains/TrainCard";
import {
  apiGet,
  formatDate,
  getErrorMessage,
  normalizeTrain,
  type Train,
  type TrainClassAvailability,
} from "../../../components/trains/api";
import {
  DemoBadge,
  EmptyState,
  ErrorState,
  PrimaryButton,
  TrainCardSkeleton,
} from "../../../components/trains/ui";

/**
 * LAYOUT — "Rail": a horizontal journey strip header (From ——— To),
 * then a sticky left filter sidebar + results column. This page keeps
 * the sidebar rail; flights/results now uses a top horizontal filter
 * bar instead, so the two results pages no longer share a composition.
 */
type SortKey = "price" | "duration" | "departure";

function ResultsContent() {
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const date = params.get("date") ?? "";
  const travelClass = params.get("class") ?? "";
  const quota = params.get("quota") ?? "GENERAL";

  const [trains, setTrains] = useState<Train[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sort, setSort] = useState<SortKey>("departure");
  const [departureFilter, setDepartureFilter] = useState("all");
  const [classFilter, setClassFilter] = useState(travelClass);
  const [maxDuration, setMaxDuration] = useState(0);
  const [showSearch, setShowSearch] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const load = async () => {
    if (!from || !to || !date) {
      setError("Please choose stations and a journey date first.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ from, to, date, quota });
      if (travelClass) query.set("class", travelClass);
      const raw = await apiGet<unknown[]>(
        `/api/trains/search?${query.toString()}`,
      );
      const list = Array.isArray(raw) ? raw : [];
      setTrains(list.map((r) => normalizeTrain(r as Record<string, unknown>)));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, date, travelClass, quota]);

  const visible = useMemo(() => {
    let list = [...trains];
    if (departureFilter !== "all") {
      list = list.filter((t) => {
        const h = Number((t.departureTime || "00:00").slice(0, 2));
        if (departureFilter === "morning") return h >= 5 && h < 12;
        if (departureFilter === "afternoon") return h >= 12 && h < 17;
        if (departureFilter === "evening") return h >= 17 && h < 21;
        return h >= 21 || h < 5;
      });
    }
    if (classFilter) {
      list = list.filter((t) =>
        t.classes.some((c) => c.classCode === classFilter),
      );
    }
    if (maxDuration > 0) {
      list = list.filter((t) => t.durationMinutes <= maxDuration);
    }
    if (sort === "price") {
      list.sort((a, b) => {
        const pa = Math.min(...a.classes.map((c) => c.fare), Infinity);
        const pb = Math.min(...b.classes.map((c) => c.fare), Infinity);
        return pa - pb;
      });
    } else if (sort === "duration") {
      list.sort((a, b) => a.durationMinutes - b.durationMinutes);
    } else {
      list.sort((a, b) => a.departureTime.localeCompare(b.departureTime));
    }
    return list;
  }, [trains, sort, departureFilter, classFilter, maxDuration]);

  const onSelect = (train: Train, cls: TrainClassAvailability) => {
    router.push(
      `/trains/${encodeURIComponent(train.id)}/book?date=${encodeURIComponent(date)}&class=${encodeURIComponent(cls.classCode)}`,
    );
  };

  const radioRow = (
    name: string,
    value: string,
    onChange: (v: string) => void,
    options: { value: string; label: string }[],
  ) => (
    <div className="space-y-1.5">
      {options.map((o) => (
        <label
          key={o.value}
          className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
        >
          <input
            type="radio"
            name={name}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="h-4 w-4 accent-[#0E7490]"
          />
          {o.label}
        </label>
      ))}
    </div>
  );

  const FiltersPanel = () => (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Sort by
        </h3>
        {radioRow("sort", sort, (v) => setSort(v as SortKey), [
          { value: "departure", label: "Departure — earliest" },
          { value: "price", label: "Price — lowest" },
          { value: "duration", label: "Duration — fastest" },
        ])}
      </div>
      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Departure time
        </h3>
        {radioRow("dep", departureFilter, setDepartureFilter, [
          { value: "all", label: "Any time" },
          { value: "morning", label: "Morning · 5 AM – 12 PM" },
          { value: "afternoon", label: "Afternoon · 12 – 5 PM" },
          { value: "evening", label: "Evening · 5 – 9 PM" },
          { value: "night", label: "Night · 9 PM – 5 AM" },
        ])}
      </div>
      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Class
        </h3>
        {radioRow("cls", classFilter, setClassFilter, [
          { value: "", label: "All classes" },
          ...["1A", "2A", "3A", "CC", "EC", "SL", "2S"].map((c) => ({
            value: c,
            label: c,
          })),
        ])}
      </div>
      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          Max duration
        </h3>
        {radioRow(
          "dur",
          String(maxDuration),
          (v) => setMaxDuration(Number(v)),
          [
            { value: "0", label: "Any duration" },
            { value: "360", label: "Under 6 hours" },
            { value: "600", label: "Under 10 hours" },
            { value: "960", label: "Under 16 hours" },
            { value: "1440", label: "Under 24 hours" },
          ],
        )}
      </div>
      <button
        onClick={() => {
          setSort("departure");
          setDepartureFilter("all");
          setClassFilter("");
          setMaxDuration(0);
        }}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-[#0A1E2E] hover:bg-slate-50"
      >
        Clear all filters
      </button>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* Journey strip header */}
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-5 shadow-[0_1px_2px_rgba(10,30,46,0.06)] sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setShowSearch((v) => !v)}
              className="text-sm font-semibold text-[#0E7490] hover:underline"
            >
              {showSearch ? "Hide search ↑" : "← Modify search"}
            </button>
            <DemoBadge />
          </div>
          <div className="mt-4 flex items-center gap-3 sm:gap-6">
            <div>
              <p className="text-2xl font-bold tracking-tight text-[#0A1E2E] sm:text-3xl">
                {from}
              </p>
              <p className="text-xs text-slate-500">Departure</p>
            </div>
            <div className="flex flex-1 flex-col items-center">
              <span className="rounded-full bg-[#0E7490]/10 px-3 py-0.5 text-xs font-semibold text-[#0E7490]">
                {formatDate(date)}
                {quota && quota !== "GENERAL" ? ` · ${quota}` : ""}
              </span>
              <div className="relative mt-2 h-px w-full bg-slate-300">
                <span className="absolute -left-1 -top-[5px] h-2.5 w-2.5 rounded-full border-2 border-[#0E7490] bg-white" />
                <span className="absolute -right-1 -top-[5px] h-2.5 w-2.5 rounded-full bg-[#0E7490]" />
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0A1E2E] px-2 py-0.5 text-[10px] font-bold text-white">
                  TRAIN
                </span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold tracking-tight text-[#0A1E2E] sm:text-3xl">
                {to}
              </p>
              <p className="text-xs text-slate-500">Arrival</p>
            </div>
          </div>
        </div>

        {showSearch ? (
          <div className="mt-4">
            <SearchForm
              initial={{ from, to, date, travelClass, quota }}
              compact
            />
          </div>
        ) : null}

        {/* Mobile filter toggle */}
        <button
          onClick={() => setShowFilters((v) => !v)}
          className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0A1E2E] lg:hidden"
        >
          {showFilters ? "Hide filters ↑" : "Filters & sorting ↓"}
        </button>
        {showFilters ? (
          <div className="mt-3 rounded-xl border border-slate-200 bg-white p-5 lg:hidden">
            <FiltersPanel />
          </div>
        ) : null}

        <div className="mt-4 grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Sticky filter sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-6 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(10,30,46,0.06)]">
              <h2 className="mb-4 text-base font-bold text-[#0A1E2E]">
                Filters
              </h2>
              <FiltersPanel />
            </div>
          </aside>

          {/* Results column */}
          <div>
            {loading ? (
              <div className="space-y-4">
                {[0, 1, 2].map((i) => (
                  <TrainCardSkeleton key={i} />
                ))}
              </div>
            ) : error ? (
              <ErrorState message={error} onRetry={load} />
            ) : trains.length === 0 ? (
              <EmptyState
                title="No trains found"
                message={`We could not find any trains from ${from} to ${to} on ${formatDate(date)}. Try a nearby date, or swap the stations and search again.`}
                action={
                  <Link href="/trains/search">
                    <PrimaryButton>New search</PrimaryButton>
                  </Link>
                }
              />
            ) : (
              <>
                <p className="mb-3 text-sm text-slate-600">
                  <span className="font-bold text-[#0A1E2E]">
                    {visible.length}
                  </span>{" "}
                  of {trains.length} trains
                  {visible.length !== trains.length
                    ? " match your filters"
                    : ""}
                </p>
                {visible.length === 0 ? (
                  <EmptyState
                    title="No trains match these filters"
                    message="Loosen a filter — try any departure time or all classes — to see the full list again."
                    action={
                      <PrimaryButton
                        onClick={() => {
                          setDepartureFilter("all");
                          setClassFilter("");
                          setMaxDuration(0);
                        }}
                      >
                        Clear filters
                      </PrimaryButton>
                    }
                  />
                ) : (
                  <div className="space-y-4">
                    {visible.map((train) => (
                      <TrainCard
                        key={train.id}
                        train={train}
                        selectedClass={classFilter || undefined}
                        onSelect={(cls) => onSelect(train, cls)}
                      />
                    ))}
                  </div>
                )}
                <p className="mt-6 text-xs leading-relaxed text-slate-500">
                  Demo timetable and fares for illustration only. Availability,
                  fares and confirmation chances are demo data, not live IRCTC
                  data. For a real journey, book on IRCTC — Tripora will
                  deep-link you there when the authorised partner integration
                  is live.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function TrainResultsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#FAF7F2] px-4 py-8">
          <div className="mx-auto max-w-6xl space-y-4">
            {[0, 1, 2].map((i) => (
              <TrainCardSkeleton key={i} />
            ))}
          </div>
        </main>
      }
    >
      <ResultsContent />
    </Suspense>
  );
}
