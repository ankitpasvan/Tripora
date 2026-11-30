// Tripora — Flight search form.
// React Hook Form + Zod. Trip types: one-way / round-trip / multi-city.
// Submits by navigating to /flights/results with the search encoded in the URL.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AIRPORTS } from "./airports";
import { addDaysISO, todayISO } from "./api";
import {
  Button,
  FieldError,
  cn,
  inputClass,
  labelClass,
} from "./ui";

const legSchema = z.object({
  origin: z.string().min(3, "Pick an airport"),
  destination: z.string().min(3, "Pick an airport"),
  date: z.string().min(1, "Pick a date"),
});

const formSchema = z
  .object({
    tripType: z.enum(["ONE_WAY", "ROUND_TRIP", "MULTI_CITY"]),
    origin: z.string().min(3, "Pick an airport"),
    destination: z.string().min(3, "Pick an airport"),
    date: z.string().min(1, "Pick a date"),
    returnDate: z.string().optional(),
    adults: z.number().min(1).max(9),
    children: z.number().min(0).max(8),
    infants: z.number().min(0).max(4),
    cabin: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"]),
    specialFare: z.enum(["REGULAR", "STUDENT", "SENIOR_CITIZEN", "ARMED_FORCES"]),
    legs: z.array(legSchema).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.tripType !== "MULTI_CITY" && v.origin === v.destination) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["destination"],
        message: "Origin and destination must be different",
      });
    }
    if (v.tripType === "ROUND_TRIP") {
      if (!v.returnDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["returnDate"],
          message: "Pick a return date",
        });
      } else if (v.returnDate <= v.date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["returnDate"],
          message: "Return must be after departure",
        });
      }
    }
    if (v.infants > v.adults) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["infants"],
        message: "Infants cannot exceed adults (one lap infant per adult)",
      });
    }
    if (v.tripType === "MULTI_CITY" && v.legs) {
      if (v.legs.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["legs"],
          message: "Add at least 2 legs for a multi-city trip",
        });
      }
      v.legs.forEach((leg, i) => {
        if (leg.origin === leg.destination) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["legs", i, "destination"],
            message: "Origin and destination must be different",
          });
        }
        if (i > 0 && leg.date < (v.legs?.[i - 1]?.date ?? "")) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["legs", i, "date"],
            message: "Each leg must depart on or after the previous leg",
          });
        }
      });
    }
  });

export type FlightSearchFormValues = z.infer<typeof formSchema>;

const TRIP_TYPES = [
  { value: "ONE_WAY", label: "One-way" },
  { value: "ROUND_TRIP", label: "Round-trip" },
  { value: "MULTI_CITY", label: "Multi-city" },
] as const;

const CABINS = [
  { value: "ECONOMY", label: "Economy" },
  { value: "PREMIUM_ECONOMY", label: "Premium Economy" },
  { value: "BUSINESS", label: "Business" },
] as const;

const SPECIAL_FARES = [
  { value: "REGULAR", label: "Regular", hint: "" },
  { value: "STUDENT", label: "Student", hint: "Extra baggage" },
  { value: "SENIOR_CITIZEN", label: "Senior Citizen", hint: "60+ yrs" },
  { value: "ARMED_FORCES", label: "Armed Forces", hint: "Serving / retired" },
] as const;

function AirportSelect({
  value,
  onChange,
  label,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  error?: string;
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
        aria-label={label}
      >
        <option value="">Select airport</option>
        {AIRPORTS.map((a) => (
          <option key={a.code} value={a.code}>
            {a.city} ({a.code}) — {a.name}
          </option>
        ))}
      </select>
      <FieldError message={error} />
    </div>
  );
}

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <div>
        <p className="text-sm font-semibold text-[#0A1E2E]">{label}</p>
        <p className="text-xs text-[#0A1E2E]/50">{hint}</p>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#0A1E2E]/20 text-lg font-semibold text-[#0E7490] disabled:opacity-30"
        >
          −
        </button>
        <span className="w-5 text-center text-sm font-bold text-[#0A1E2E]">
          {value}
        </span>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#0A1E2E]/20 text-lg font-semibold text-[#0E7490] disabled:opacity-30"
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function SearchForm({
  initial,
}: {
  initial?: Partial<FlightSearchFormValues>;
}) {
  const router = useRouter();
  const [travellersOpen, setTravellersOpen] = useState(false);

  const form = useForm<FlightSearchFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      tripType: initial?.tripType ?? "ONE_WAY",
      origin: initial?.origin ?? "DEL",
      destination: initial?.destination ?? "BOM",
      date: initial?.date ?? addDaysISO(todayISO(), 7),
      returnDate: initial?.returnDate ?? addDaysISO(todayISO(), 10),
      adults: initial?.adults ?? 1,
      children: initial?.children ?? 0,
      infants: initial?.infants ?? 0,
      cabin: initial?.cabin ?? "ECONOMY",
      specialFare: initial?.specialFare ?? "REGULAR",
      legs: initial?.legs ?? [
        { origin: "DEL", destination: "BOM", date: addDaysISO(todayISO(), 7) },
        { origin: "BOM", destination: "GOI", date: addDaysISO(todayISO(), 10) },
      ],
    },
  });

  const { register, handleSubmit, watch, setValue, formState } = form;
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "legs",
  });
  const tripType = watch("tripType");
  const adults = watch("adults");
  const children = watch("children");
  const infants = watch("infants");
  const totalTravellers = adults + children + infants;
  const cabin = watch("cabin");
  const specialFare = watch("specialFare");

  const onSubmit = (v: FlightSearchFormValues) => {
    const q = new URLSearchParams();
    q.set("tripType", v.tripType);
    q.set("adults", String(v.adults));
    q.set("children", String(v.children));
    q.set("infants", String(v.infants));
    q.set("cabin", v.cabin);
    q.set("specialFare", v.specialFare);
    if (v.tripType === "MULTI_CITY") {
      const legs = (v.legs ?? [])
        .map((l) => `${l.origin}-${l.destination}:${l.date}`)
        .join("|");
      q.set("legs", legs);
    } else {
      q.set("origin", v.origin);
      q.set("destination", v.destination);
      q.set("date", v.date);
      if (v.tripType === "ROUND_TRIP" && v.returnDate)
        q.set("returnDate", v.returnDate);
    }
    router.push(`/flights/results?${q.toString()}`);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {/* Trip-type segmented control */}
      <div
        role="tablist"
        aria-label="Trip type"
        className="inline-flex rounded-full border border-[#0A1E2E]/15 bg-[#FAF7F2] p-1"
      >
        {TRIP_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tripType === t.value}
            onClick={() => setValue("tripType", t.value)}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
              tripType === t.value
                ? "bg-[#0A1E2E] text-white shadow"
                : "text-[#0A1E2E]/60 hover:text-[#0A1E2E]",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tripType === "MULTI_CITY" ? (
        <div className="mt-5 space-y-4">
          {fields.map((field, i) => (
            <div
              key={field.id}
              className="grid grid-cols-1 gap-3 rounded-xl border border-[#0A1E2E]/10 bg-[#FAF7F2] p-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0E7490] text-xs font-bold text-white">
                  {i + 1}
                </span>
                <AirportSelect
                  label={`From — Leg ${i + 1}`}
                  value={watch(`legs.${i}.origin`) ?? ""}
                  onChange={(v) => setValue(`legs.${i}.origin`, v)}
                  error={formState.errors.legs?.[i]?.origin?.message}
                />
              </div>
              <AirportSelect
                label={`To — Leg ${i + 1}`}
                value={watch(`legs.${i}.destination`) ?? ""}
                onChange={(v) => setValue(`legs.${i}.destination`, v)}
                error={formState.errors.legs?.[i]?.destination?.message}
              />
              <div>
                <label className={labelClass}>Departure</label>
                <input
                  type="date"
                  min={todayISO()}
                  className={inputClass}
                  {...register(`legs.${i}.date`)}
                />
                <FieldError
                  message={formState.errors.legs?.[i]?.date?.message}
                />
              </div>
              {fields.length > 2 ? (
                <button
                  type="button"
                  onClick={() => remove(i)}
                  className="text-sm font-semibold text-red-600 hover:underline"
                >
                  Remove
                </button>
              ) : null}
            </div>
          ))}
          <FieldError message={formState.errors.legs?.message} />
          {fields.length < 4 ? (
            <Button
              variant="outline"
              onClick={() =>
                append({
                  origin: "",
                  destination: "",
                  date: addDaysISO(todayISO(), 14),
                })
              }
            >
              + Add another flight
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AirportSelect
            label="From"
            value={watch("origin")}
            onChange={(v) => setValue("origin", v)}
            error={formState.errors.origin?.message}
          />
          <AirportSelect
            label="To"
            value={watch("destination")}
            onChange={(v) => setValue("destination", v)}
            error={formState.errors.destination?.message}
          />
          <div>
            <label className={labelClass}>Departure date</label>
            <input
              type="date"
              min={todayISO()}
              className={inputClass}
              {...register("date")}
            />
            <FieldError message={formState.errors.date?.message} />
          </div>
          {tripType === "ROUND_TRIP" ? (
            <div>
              <label className={labelClass}>Return date</label>
              <input
                type="date"
                min={watch("date") || todayISO()}
                className={inputClass}
                {...register("returnDate")}
              />
              <FieldError message={formState.errors.returnDate?.message} />
            </div>
          ) : (
            <div>
              <label className={labelClass}>Travellers &amp; cabin</label>
              <button
                type="button"
                onClick={() => setTravellersOpen((o) => !o)}
                className={cn(inputClass, "text-left")}
                aria-expanded={travellersOpen}
              >
                {totalTravellers} traveller{totalTravellers > 1 ? "s" : ""} ·{" "}
                {CABINS.find((c) => c.value === cabin)?.label}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Travellers & cabin */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="relative">
          <label className={labelClass}>Travellers &amp; cabin</label>
          <button
            type="button"
            onClick={() => setTravellersOpen((o) => !o)}
            className={cn(inputClass, "text-left")}
            aria-expanded={travellersOpen}
          >
            {totalTravellers} traveller{totalTravellers > 1 ? "s" : ""} ·{" "}
            {CABINS.find((c) => c.value === cabin)?.label}
          </button>
          {travellersOpen ? (
            <div className="absolute left-0 right-0 z-20 mt-2 rounded-xl border border-[#0A1E2E]/10 bg-white p-4 shadow-xl">
              <Stepper
                label="Adults"
                hint="12 years and above"
                value={adults}
                min={1}
                max={9}
                onChange={(v) => setValue("adults", v)}
              />
              <Stepper
                label="Children"
                hint="2 – 11 years"
                value={children}
                min={0}
                max={8}
                onChange={(v) => setValue("children", v)}
              />
              <Stepper
                label="Infants"
                hint="Under 2 years, on lap"
                value={infants}
                min={0}
                max={4}
                onChange={(v) => setValue("infants", v)}
              />
              <FieldError message={formState.errors.infants?.message} />
              <div className="mt-3 border-t border-[#0A1E2E]/10 pt-3">
                <p className={labelClass}>Cabin class</p>
                <div className="flex flex-wrap gap-2">
                  {CABINS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setValue("cabin", c.value)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-semibold",
                        cabin === c.value
                          ? "border-[#0E7490] bg-[#0E7490] text-white"
                          : "border-[#0A1E2E]/20 text-[#0A1E2E]/70 hover:border-[#0E7490]",
                      )}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <Button onClick={() => setTravellersOpen(false)}>Done</Button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Special fares */}
        <div>
          <label className={labelClass}>Special fares</label>
          <div className="flex flex-wrap gap-2">
            {SPECIAL_FARES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setValue("specialFare", s.value)}
                title={s.hint}
                className={cn(
                  "rounded-full border px-3 py-2 text-xs font-semibold",
                  specialFare === s.value
                    ? "border-[#0E7490] bg-[#0E7490]/10 text-[#0E7490]"
                    : "border-[#0A1E2E]/20 text-[#0A1E2E]/70 hover:border-[#0E7490]",
                )}
              >
                {s.label}
                {s.hint ? (
                  <span className="ml-1 font-normal opacity-70">· {s.hint}</span>
                ) : null}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-[#0A1E2E]/50">
            Special fares are noted on the booking and may need ID proof at
            check-in. Demo fares are shown before any fare-type adjustment.
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#0A1E2E]/50">
          Demo fares shown. No real ticket is issued — test data only.
        </p>
        <Button
          type="submit"
          disabled={formState.isSubmitting}
          className="w-full rounded-full px-8 py-3 text-base sm:w-auto"
        >
          {formState.isSubmitting ? "Searching…" : "Search Flights →"}
        </Button>
      </div>
    </form>
  );
}
