"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import StationAutocomplete from "./StationAutocomplete";
import { addDaysISO, todayISO } from "./api";
import { PrimaryButton } from "./ui";

export const trainSearchSchema = z
  .object({
    from: z.string().min(2, "Select a departure station"),
    to: z.string().min(2, "Select a destination station"),
    date: z
      .string()
      .min(1, "Select a journey date")
      .refine((d) => d >= todayISO(), "Journey date cannot be in the past")
      .refine(
        (d) => d <= addDaysISO(120),
        "Bookings open up to 120 days ahead",
      ),
    travelClass: z.string().optional(),
    quota: z.string().optional(),
  })
  .refine((v) => v.from !== v.to, {
    message: "From and To stations must be different",
    path: ["to"],
  });

export type TrainSearchValues = z.infer<typeof trainSearchSchema>;

const CLASSES = [
  { value: "", label: "All classes" },
  { value: "1A", label: "AC First Class (1A)" },
  { value: "2A", label: "AC 2 Tier (2A)" },
  { value: "3A", label: "AC 3 Tier (3A)" },
  { value: "CC", label: "AC Chair Car (CC)" },
  { value: "EC", label: "Executive Chair Car (EC)" },
  { value: "SL", label: "Sleeper (SL)" },
  { value: "2S", label: "Second Sitting (2S)" },
];

const QUOTAS = [
  { value: "GENERAL", label: "General" },
  { value: "TATKAL", label: "Tatkal" },
  { value: "LADIES", label: "Ladies" },
  { value: "LOWER_BERTH", label: "Lower Berth / Senior Citizen" },
  { value: "PWD", label: "Person with Disability" },
];

export default function SearchForm({
  initial,
  compact = false,
}: {
  initial?: Partial<TrainSearchValues>;
  compact?: boolean;
}) {
  const router = useRouter();
  const [from, setFrom] = useState(initial?.from ?? "");
  const [to, setTo] = useState(initial?.to ?? "");
  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [travelClass, setTravelClass] = useState(initial?.travelClass ?? "");
  const [quota, setQuota] = useState(initial?.quota ?? "GENERAL");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const parsed = trainSearchSchema.safeParse({
      from,
      to,
      date,
      travelClass,
      quota,
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fieldErrors[String(issue.path[0] ?? "form")] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    const params = new URLSearchParams({
      from,
      to,
      date,
      quota,
    });
    if (travelClass) params.set("class", travelClass);
    router.push(`/trains/results?${params.toString()}`);
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <form
      onSubmit={submit}
      className={`rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(10,30,46,0.06)] ${
        compact ? "" : ""
      }`}
    >
      <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
        <StationAutocomplete
          label="From"
          value={from}
          onChange={(c) => setFrom(c)}
          placeholder="Departure station"
          error={errors.from}
        />
        <button
          type="button"
          onClick={swap}
          aria-label="Swap stations"
          title="Swap stations"
          className="mx-auto hidden h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-lg text-[#0E7490] hover:bg-slate-50 md:flex"
        >
          ⇄
        </button>
        <StationAutocomplete
          label="To"
          value={to}
          onChange={(c) => setTo(c)}
          placeholder="Destination station"
          error={errors.to}
          excludeCode={from}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#0A1E2E]">
            Journey date
          </label>
          <input
            type="date"
            value={date}
            min={todayISO()}
            max={addDaysISO(120)}
            onChange={(e) => setDate(e.target.value)}
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#0A1E2E] outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20 ${
              errors.date ? "border-red-400" : "border-slate-300"
            }`}
          />
          {errors.date ? (
            <p className="mt-1 text-xs text-red-600">{errors.date}</p>
          ) : null}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#0A1E2E]">
            Class
          </label>
          <select
            value={travelClass}
            onChange={(e) => setTravelClass(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0A1E2E] outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
          >
            {CLASSES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#0A1E2E]">
            Quota
          </label>
          <select
            value={quota}
            onChange={(e) => setQuota(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0A1E2E] outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
          >
            {QUOTAS.map((q) => (
              <option key={q.value} value={q.value}>
                {q.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {formError ? (
        <p className="mt-3 text-sm text-red-600">{formError}</p>
      ) : null}
      {errors.to && from === to && from !== "" ? (
        <p className="mt-3 text-sm text-red-600">{errors.to}</p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <PrimaryButton type="submit" className="px-8">
          Search trains →
        </PrimaryButton>
        <p className="text-xs text-slate-500">
          Demo timetable &amp; fares — real booking needs an authorised IRCTC
          partner. <span className="font-medium text-slate-600">No money is charged in demo.</span>
        </p>
      </div>
    </form>
  );
}
