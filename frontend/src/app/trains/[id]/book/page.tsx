"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  apiGet,
  apiPost,
  formatDate,
  formatDuration,
  formatINR,
  formatTime,
  getErrorMessage,
  newIdempotencyKey,
  normalizeBooking,
  normalizeTrain,
  normalizeTraveller,
  type Train,
  type Traveller,
} from "../../../../components/trains/api";
import {
  Card,
  DemoBadge,
  EmptyState,
  ErrorState,
  PrimaryButton,
  SecondaryButton,
  Skeleton,
  Spinner,
} from "../../../../components/trains/ui";

/**
 * LAYOUT — "Checkout stepper": a 3-step progress header, a left column
 * that changes per step (passengers → mock payment → confirmation), and
 * a sticky right fare-summary panel. No other Tripora page uses a
 * stepper + sticky summary.
 */
const passengerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  age: z
    .number({ invalid_type_error: "Age is required" })
    .min(1, "Age must be at least 1")
    .max(100, "Age must be at most 100"),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  berthPreference: z.string().optional(),
  foodPreference: z.string().optional(),
});

const bookingFormSchema = z.object({
  passengers: z
    .array(passengerSchema)
    .min(1, "Add at least one passenger")
    .max(6, "At most 6 passengers per booking"),
});

type BookingFormValues = z.infer<typeof bookingFormSchema>;

type Step = "passengers" | "payment" | "done";

const STEPS: { key: Step; label: string }[] = [
  { key: "passengers", label: "Passengers" },
  { key: "payment", label: "Payment" },
  { key: "done", label: "Confirmation" },
];

function BookContent() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const trainId = String(params.id ?? "");
  const date = searchParams.get("date") ?? "";
  const travelClass = searchParams.get("class") ?? "";

  const [train, setTrain] = useState<Train | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [step, setStep] = useState<Step>("passengers");
  const [savedTravellers, setSavedTravellers] = useState<Traveller[]>([]);
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [upiId, setUpiId] = useState("");
  const [paying, setPaying] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [pnr, setPnr] = useState("");
  const [bookingStatus, setBookingStatus] = useState("");

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      passengers: [
        { name: "", age: 30, gender: "MALE", berthPreference: "NO_PREFERENCE", foodPreference: "VEG" },
      ],
    },
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "passengers",
  });

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const raw = await apiGet<Record<string, unknown>>(
          `/api/trains/${encodeURIComponent(trainId)}`,
        );
        setTrain(normalizeTrain(raw));
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
    apiGet<unknown[]>("/api/passengers")
      .then((list) =>
        setSavedTravellers(
          (Array.isArray(list) ? list : []).map((r) =>
            normalizeTraveller(r as Record<string, unknown>),
          ),
        ),
      )
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trainId]);

  const selectedClass = train?.classes.find(
    (c) => c.classCode === travelClass,
  );
  const farePerPassenger = selectedClass?.fare ?? 0;
  const passengerCount = fields.length;
  const convenienceFee = travelClass.startsWith("1A") ||
    travelClass.startsWith("2A") ||
    travelClass.startsWith("3A") ||
    travelClass === "CC" ||
    travelClass === "EC"
    ? 30
    : 15;
  const total = farePerPassenger * passengerCount + convenienceFee;

  const addTraveller = (t: Traveller) => {
    if (fields.length >= 6) return;
    append({
      name: t.name,
      age: t.age,
      gender: t.gender,
      berthPreference: t.berthPreference ?? "NO_PREFERENCE",
      foodPreference: t.foodPreference ?? "VEG",
    });
  };

  const confirmBooking = async () => {
    if (upiId && paymentMethod === "UPI" && !/^\S+@\S+$/.test(upiId)) {
      setSubmitError("Enter a valid UPI ID (e.g. name@okhdfcbank).");
      return;
    }
    setSubmitError("");
    setPaying(true);
    try {
      // Demo payment — simulated delay, no real money moves.
      await new Promise((r) => setTimeout(r, 1200));
      const raw = await apiPost<Record<string, unknown>>(
        "/api/train-bookings",
        {
          trainId,
          journeyDate: date,
          travelClass,
          passengers: form.getValues("passengers"),
          paymentMethod: `DEMO_${paymentMethod}`,
          idempotencyKey: newIdempotencyKey(),
        },
      );
      const booking = normalizeBooking(raw);
      setPnr(booking.pnr);
      setBookingStatus(booking.status);
      setStep("done");
    } catch (err) {
      setSubmitError(getErrorMessage(err));
    } finally {
      setPaying(false);
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.key === step);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF7F2] px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Skeleton className="h-8 w-72" />
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
            <Card className="p-6">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="mt-4 h-24 w-full" />
              <Skeleton className="mt-4 h-24 w-full" />
            </Card>
            <Card className="h-72 p-6">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="mt-4 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-full" />
            </Card>
          </div>
        </div>
      </main>
    );
  }

  if (error || !train) {
    return (
      <main className="min-h-screen bg-[#FAF7F2] px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <ErrorState
            message={error || "Train not found."}
            onRetry={() => router.refresh()}
          />
          <div className="mt-4">
            <Link
              href="/trains/search"
              className="text-sm font-semibold text-[#0E7490] hover:underline"
            >
              ← Back to train search
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* Stepper header */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="text-sm font-medium text-[#0E7490] hover:underline"
          >
            ← Back
          </button>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#0A1E2E]">
            Review &amp; book
          </h1>
          <div className="mt-2">
            <DemoBadge />
          </div>
          <ol className="mt-6 flex items-center gap-0">
            {STEPS.map((s, i) => (
              <li key={s.key} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${
                      i < stepIndex
                        ? "bg-emerald-600 text-white"
                        : i === stepIndex
                          ? "bg-[#0E7490] text-white ring-4 ring-[#0E7490]/20"
                          : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {i < stepIndex ? "✓" : i + 1}
                  </span>
                  <span
                    className={`mt-1.5 text-xs font-semibold ${
                      i === stepIndex ? "text-[#0E7490]" : "text-slate-500"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 ? (
                  <div
                    className={`mx-2 mb-5 h-0.5 flex-1 ${
                      i < stepIndex ? "bg-emerald-600" : "bg-slate-200"
                    }`}
                  />
                ) : null}
              </li>
            ))}
          </ol>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* Left: step content */}
          <div>
            {/* Journey recap strip */}
            <Card className="mb-5 overflow-hidden">
              <div className="flex flex-wrap items-center gap-4 bg-[#0A1E2E] px-5 py-4 text-white">
                <div>
                  <p className="text-lg font-bold leading-none">
                    {train.name} <span className="font-medium text-slate-300">#{train.number}</span>
                  </p>
                  <p className="mt-1.5 text-xs text-slate-300">
                    {formatDate(date)} · {selectedClass?.className ?? travelClass} ·{" "}
                    {formatDuration(train.durationMinutes)}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-3 text-sm">
                  <span>
                    <b>{formatTime(train.departureTime)}</b>{" "}
                    <span className="text-slate-300">{train.fromCode}</span>
                  </span>
                  <span aria-hidden>→</span>
                  <span>
                    <b>{formatTime(train.arrivalTime)}</b>{" "}
                    <span className="text-slate-300">{train.toCode}</span>
                  </span>
                </div>
              </div>
            </Card>

            {step === "passengers" && (
              <Card className="p-5 sm:p-6">
                <h2 className="text-base font-bold text-[#0A1E2E]">
                  Passenger details
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Names must match a government ID. Up to 6 passengers.
                </p>

                {savedTravellers.length > 0 ? (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                      Saved travellers — tap to add
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {savedTravellers.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          disabled={fields.length >= 6}
                          onClick={() => addTraveller(t)}
                          className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-[#0A1E2E] hover:border-[#0E7490] disabled:opacity-40"
                        >
                          + {t.name} · {t.age}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <form
                  onSubmit={form.handleSubmit(() => setStep("payment"))}
                  className="mt-5 space-y-5"
                >
                  {fields.map((field, i) => (
                    <div
                      key={field.id}
                      className="rounded-xl border border-slate-200 bg-[#FAF7F2]/60 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-sm font-bold text-[#0A1E2E]">
                          Passenger {i + 1}
                        </span>
                        {fields.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => remove(i)}
                            className="text-xs font-semibold text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Full name
                          </label>
                          <input
                            {...form.register(`passengers.${i}.name`)}
                            placeholder="As on ID proof"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
                          />
                          {form.formState.errors.passengers?.[i]?.name ? (
                            <p className="mt-1 text-xs text-red-600">
                              {form.formState.errors.passengers[i]?.name?.message}
                            </p>
                          ) : null}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-600">
                              Age
                            </label>
                            <input
                              type="number"
                              {...form.register(`passengers.${i}.age`, {
                                valueAsNumber: true,
                              })}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
                            />
                            {form.formState.errors.passengers?.[i]?.age ? (
                              <p className="mt-1 text-xs text-red-600">
                                {form.formState.errors.passengers[i]?.age?.message}
                              </p>
                            ) : null}
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-600">
                              Gender
                            </label>
                            <select
                              {...form.register(`passengers.${i}.gender`)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0E7490]"
                            >
                              <option value="MALE">Male</option>
                              <option value="FEMALE">Female</option>
                              <option value="OTHER">Other</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Berth preference
                          </label>
                          <select
                            {...form.register(`passengers.${i}.berthPreference`)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0E7490]"
                          >
                            <option value="NO_PREFERENCE">No preference</option>
                            <option value="LOWER">Lower</option>
                            <option value="MIDDLE">Middle</option>
                            <option value="UPPER">Upper</option>
                            <option value="SIDE_LOWER">Side lower</option>
                            <option value="SIDE_UPPER">Side upper</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Food preference
                          </label>
                          <select
                            {...form.register(`passengers.${i}.foodPreference`)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0E7490]"
                          >
                            <option value="VEG">Veg</option>
                            <option value="NON_VEG">Non-veg</option>
                            <option value="JAIN">Jain</option>
                            <option value="NO_FOOD">No food</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                  {form.formState.errors.passengers?.message ? (
                    <p className="text-sm text-red-600">
                      {form.formState.errors.passengers.message as string}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-3">
                    <SecondaryButton
                      type="button"
                      disabled={fields.length >= 6}
                      onClick={() =>
                        append({
                          name: "",
                          age: 30,
                          gender: "MALE",
                          berthPreference: "NO_PREFERENCE",
                          foodPreference: "VEG",
                        })
                      }
                    >
                      + Add passenger
                    </SecondaryButton>
                    <PrimaryButton type="submit">
                      Continue to payment →
                    </PrimaryButton>
                  </div>
                </form>
              </Card>
            )}

            {step === "payment" && (
              <Card className="p-5 sm:p-6">
                <h2 className="text-base font-bold text-[#0A1E2E]">
                  Demo payment
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  This is a test checkout. No real money is charged, no card
                  is debited, and no real ticket is issued.
                </p>
                <div className="mt-5 space-y-2">
                  {[
                    { value: "UPI", label: "UPI", hint: "GPay / PhonePe / Paytm" },
                    { value: "CARD", label: "Card", hint: "Test card — no charge" },
                    { value: "NETBANKING", label: "Net banking", hint: "Test mode" },
                  ].map((m) => (
                    <label
                      key={m.value}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${
                        paymentMethod === m.value
                          ? "border-[#0E7490] bg-[#0E7490]/5 ring-2 ring-[#0E7490]/20"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pay"
                        checked={paymentMethod === m.value}
                        onChange={() => setPaymentMethod(m.value)}
                        className="h-4 w-4 accent-[#0E7490]"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-[#0A1E2E]">
                          {m.label}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {m.hint}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
                {paymentMethod === "UPI" ? (
                  <div className="mt-4">
                    <label className="mb-1 block text-sm font-medium text-[#0A1E2E]">
                      UPI ID (demo — any valid format works)
                    </label>
                    <input
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="name@okhdfcbank"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
                    />
                  </div>
                ) : null}
                {submitError ? (
                  <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {submitError}
                  </p>
                ) : null}
                <div className="mt-6 flex gap-3">
                  <SecondaryButton onClick={() => setStep("passengers")}>
                    ← Back
                  </SecondaryButton>
                  <PrimaryButton
                    onClick={confirmBooking}
                    disabled={paying}
                    className="flex-1"
                  >
                    {paying ? "Processing demo payment…" : `Pay ${formatINR(total)} (Demo)`}
                  </PrimaryButton>
                </div>
                {paying ? <Spinner label="Confirming your demo booking…" /> : null}
              </Card>
            )}

            {step === "done" && (
              <Card className="p-6 text-center sm:p-10">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-700">
                  ✓
                </span>
                <h2 className="mt-4 text-2xl font-bold text-[#0A1E2E]">
                  Demo booking confirmed
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {bookingStatus ? `${bookingStatus} · ` : ""}
                  This PNR is a demo reference only — it is not a real IRCTC
                  PNR and cannot be used to travel.
                </p>
                <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                  Demo PNR
                </p>
                <p className="mt-1 text-4xl font-bold tracking-[0.15em] text-[#0E7490]">
                  {pnr || "—"}
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Link href={`/bookings/${encodeURIComponent(pnr)}`}>
                    <PrimaryButton>View ticket →</PrimaryButton>
                  </Link>
                  <Link href="/dashboard">
                    <SecondaryButton>Go to dashboard</SecondaryButton>
                  </Link>
                  <Link href="/trains/search">
                    <SecondaryButton>Book another train</SecondaryButton>
                  </Link>
                </div>
              </Card>
            )}
          </div>

          {/* Right: sticky fare summary */}
          <aside>
            <div className="sticky top-6">
              <Card className="p-5">
                <h2 className="text-base font-bold text-[#0A1E2E]">
                  Fare summary
                </h2>
                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">
                      {selectedClass?.className ?? travelClass} × {passengerCount}{" "}
                      passenger{passengerCount > 1 ? "s" : ""}
                    </dt>
                    <dd className="font-semibold text-[#0A1E2E]">
                      {formatINR(farePerPassenger * passengerCount)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Convenience fee</dt>
                    <dd className="font-semibold text-[#0A1E2E]">
                      {formatINR(convenienceFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-dashed border-slate-200 pt-2.5">
                    <dt className="font-bold text-[#0A1E2E]">Total</dt>
                    <dd className="text-lg font-bold text-[#0A1E2E]">
                      {formatINR(total)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800 ring-1 ring-amber-200">
                  Demo fare — shown for illustration. Cancellation and refund
                  rules follow the demo policy shown on the ticket page.
                </p>
                {selectedClass?.status === "WL" ? (
                  <p className="mt-3 rounded-lg bg-orange-50 px-3 py-2 text-xs leading-relaxed text-orange-800 ring-1 ring-orange-200">
                    Waitlisted class — confirmation chance{" "}
                    {selectedClass.confirmationChance ?? "—"}%. You can still
                    book; status updates appear on the ticket page.
                  </p>
                ) : null}
              </Card>
              <p className="mt-3 text-center text-xs text-slate-500">
                Need help?{" "}
                <Link href="/support" className="font-semibold text-[#0E7490] hover:underline">
                  Contact support
                </Link>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default function TrainBookPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#FAF7F2] px-4 py-8">
          <div className="mx-auto max-w-6xl">
            <Spinner label="Loading booking…" />
          </div>
        </main>
      }
    >
      <BookContent />
    </Suspense>
  );
}
