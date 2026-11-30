// Tripora — Flight booking page.
// LAYOUT: single-column vertical flow. One centred column stacks the steps
// top to bottom (passengers → seats & extras → payment → confirmation);
// completed steps collapse to a summary line with an Edit button, upcoming
// steps stay locked until reached. No step rail on top and no sticky fare
// rail — a collapsible fare bar is pinned to the BOTTOM of the screen
// instead (tap to expand the full fare breakdown). The confirmation step
// swaps the flow for a designed e-ticket + boarding pass. Distinct from
// the trains booking stepper + sticky side summary.
//
// Backend contract: POST /api/flight-bookings takes flightId (Long),
// departureDate (required), fareFamily enum (VALUE/CLASSIC/FLEX), cabin,
// tripType, passengers, addons map and idempotencyKey. Seats are selected
// afterwards via POST /api/flight-bookings/{pnr}/seats. No payment is
// processed in demo — the booking is created directly with the test provider.

"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  createFlightBooking,
  formatDateShort,
  formatDuration,
  formatINR,
  formatTime,
  getFlight,
  getFlightBookingByPnr,
  newIdempotencyKey,
  selectSeats,
  type BookingRequest,
  type Flight,
  type FlightBooking,
  type PassengerInput,
} from "../../../../components/flights/api";
import BoardingPass from "../../../../components/flights/BoardingPass";
import SeatMap, { seatFee } from "../../../../components/flights/SeatMap";
import {
  Button,
  Card,
  DemoBadge,
  ErrorState,
  FieldError,
  FlightCardSkeleton,
  Skeleton,
  Spinner,
  cn,
  inputClass,
  labelClass,
} from "../../../../components/flights/ui";

const passengerSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),
  age: z.number().min(0).max(120),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  type: z.enum(["ADULT", "CHILD", "INFANT"]),
});

const bookingFormSchema = z.object({
  passengers: z.array(passengerSchema).min(1),
});

type BookingFormValues = z.infer<typeof bookingFormSchema>;

const MEAL_OPTIONS = [
  { id: "none", label: "No meal", price: 0 },
  { id: "veg", label: "Veg meal", price: 249 },
  { id: "nonveg", label: "Non-veg meal", price: 299 },
  { id: "jain", label: "Jain meal", price: 249 },
];

const ADD_ONS = [
  { id: "EXTRA_BAGGAGE", label: "Extra 15 kg check-in bag", price: 999 },
  { id: "PRIORITY_BOARDING", label: "Priority boarding", price: 299 },
  { id: "TRAVEL_INSURANCE", label: "Travel insurance", price: 249 },
];

function StepHeading({
  n,
  title,
  state,
  onEdit,
}: {
  n: number;
  title: string;
  state: "done" | "current" | "locked";
  onEdit?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold",
            state === "done"
              ? "bg-[#0E7490] text-white"
              : state === "current"
                ? "bg-[#0A1E2E] text-white"
                : "bg-[#0A1E2E]/10 text-[#0A1E2E]/50",
          )}
        >
          {state === "done" ? "✓" : n}
        </span>
        <h2 className="text-lg font-bold text-[#0A1E2E]">{title}</h2>
        {state === "done" ? (
          <span className="rounded-full bg-[#0E7490]/10 px-2 py-0.5 text-xs font-bold text-[#0E7490]">
            Done
          </span>
        ) : state === "locked" ? (
          <span className="rounded-full bg-[#0A1E2E]/5 px-2 py-0.5 text-xs font-bold text-[#0A1E2E]/50">
            Locked
          </span>
        ) : null}
      </div>
      {state === "done" && onEdit ? (
        <button
          type="button"
          onClick={onEdit}
          className="text-sm font-semibold text-[#0E7490] hover:underline"
        >
          Edit
        </button>
      ) : null}
    </div>
  );
}

function FareSummary({
  flight,
  farePrice,
  fareName,
  travellers,
  seats,
  meals,
  addOns,
}: {
  flight: Flight;
  farePrice: number;
  fareName: string;
  travellers: number;
  seats: string[];
  meals: string[];
  addOns: string[];
}) {
  const base = farePrice * travellers;
  const seatFees = seats.reduce(
    (s, seat) => s + seatFee(parseInt(seat, 10) || 0),
    0,
  );
  const mealFees = meals.reduce(
    (s, m) => s + (MEAL_OPTIONS.find((o) => o.id === m)?.price ?? 0),
    0,
  );
  const addOnFees = addOns.reduce(
    (s, a) => s + (ADD_ONS.find((o) => o.id === a)?.price ?? 0),
    0,
  );
  const total = base + seatFees + mealFees + addOnFees;
  return (
    <Card className="p-5">
      <h2 className="text-base font-bold text-[#0A1E2E]">Fare summary</h2>
      <div className="mt-3 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-[#0A1E2E]/60">
            {fareName} fare × {travellers} traveller{travellers > 1 ? "s" : ""}
          </span>
          <span className="font-semibold tabular-nums">{formatINR(base)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#0A1E2E]/60">Seat selection</span>
          <span className="font-semibold tabular-nums">
            {seatFees === 0 ? "Free" : formatINR(seatFees)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#0A1E2E]/60">Meals</span>
          <span className="font-semibold tabular-nums">
            {mealFees === 0 ? "—" : formatINR(mealFees)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#0A1E2E]/60">Add-ons</span>
          <span className="font-semibold tabular-nums">
            {addOnFees === 0 ? "—" : formatINR(addOnFees)}
          </span>
        </div>
        <div className="flex justify-between border-t border-[#0A1E2E]/10 pt-2 text-base font-bold text-[#0A1E2E]">
          <span>Total to pay</span>
          <span className="tabular-nums">{formatINR(total)}</span>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-[#0A1E2E]/50">
        Taxes included. Demo fares — no real money moves. Cancellation terms
        follow the {fareName} fare family.
      </p>
      <div className="mt-4 rounded-lg bg-[#FAF7F2] p-3 text-sm">
        <p className="font-semibold text-[#0A1E2E]">
          {flight.airline} {flight.flightNumber}
        </p>
        <p className="mt-0.5 text-[#0A1E2E]/60">
          {formatTime(flight.departureTime)} {flight.originCode} →{" "}
          {formatTime(flight.arrivalTime)} {flight.destinationCode} ·{" "}
          {formatDuration(flight.durationMinutes)}
        </p>
        <p className="mt-0.5 text-xs text-[#0A1E2E]/50">
          {formatDateShort(flight.departureTime)}
        </p>
      </div>
    </Card>
  );
}

function BookContent() {
  const params = useParams<{ id: string }>();
  const sp = useSearchParams();
  const flightId = decodeURIComponent(params.id);

  const adults = Number(sp.get("adults") ?? 1);
  const children = Number(sp.get("children") ?? 0);
  const infants = Number(sp.get("infants") ?? 0);
  const totalTravellers = Math.max(1, adults + children + infants);
  const cabin = sp.get("cabin") ?? "ECONOMY";
  const tripType = sp.get("tripType") ?? "ONE_WAY";
  const fareFamilyIdParam = sp.get("fareFamilyId");
  const departureDate = sp.get("date") ?? "";
  const returnDate = sp.get("returnDate") ?? undefined;
  const returnFlightId = sp.get("returnFlightId") ?? undefined;

  const [step, setStep] = useState(0);
  const [seats, setSeats] = useState<string[]>([]);
  const [meals, setMeals] = useState<string[]>(
    Array.from({ length: totalTravellers }, () => "none"),
  );
  const [addOns, setAddOns] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [seatWarning, setSeatWarning] = useState<string | null>(null);
  const [booking, setBooking] = useState<FlightBooking | null>(null);
  const [fareBarOpen, setFareBarOpen] = useState(false);

  const flightQuery = useQuery({
    queryKey: ["flight", flightId],
    queryFn: () => getFlight(flightId),
  });
  const flight = flightQuery.data;
  const families = flight?.fareFamilies ?? [];
  const selectedFamily =
    families.find((f) => f.id === fareFamilyIdParam) ??
    (families.length > 0
      ? families.reduce((a, b) => (a.price <= b.price ? a : b))
      : null);
  const farePrice = selectedFamily?.price ?? flight?.totalFare ?? 0;

  const defaultPassengers: PassengerInput[] = useMemo(() => {
    const list: PassengerInput[] = [];
    for (let i = 0; i < adults; i++)
      list.push({ firstName: "", lastName: "", age: 30, gender: "FEMALE", type: "ADULT" });
    for (let i = 0; i < children; i++)
      list.push({ firstName: "", lastName: "", age: 7, gender: "FEMALE", type: "CHILD" });
    for (let i = 0; i < infants; i++)
      list.push({ firstName: "", lastName: "", age: 1, gender: "FEMALE", type: "INFANT" });
    return list;
  }, [adults, children, infants]);

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: { passengers: defaultPassengers },
  });
  const { fields } = useFieldArray({
    control: form.control,
    name: "passengers",
  });

  const toggleSeat = (seat: string) => {
    setSeats((prev) =>
      prev.includes(seat)
        ? prev.filter((s) => s !== seat)
        : prev.length >= totalTravellers
          ? prev
          : [...prev, seat],
    );
  };

  const total =
    farePrice * totalTravellers +
    seats.reduce((s, seat) => s + seatFee(parseInt(seat, 10) || 0), 0) +
    meals.reduce(
      (s, m) => s + (MEAL_OPTIONS.find((o) => o.id === m)?.price ?? 0),
      0,
    ) +
    addOns.reduce(
      (s, a) => s + (ADD_ONS.find((o) => o.id === a)?.price ?? 0),
      0,
    );

  const pay = async () => {
    if (!flight || !departureDate) {
      setPayError(
        "The departure date is missing from this booking link — please search again.",
      );
      return;
    }
    setPaying(true);
    setPayError(null);
    setSeatWarning(null);
    try {
      const mealCount = meals.filter((m) => m !== "none").length;
      const addons: Record<string, number> = {};
      if (mealCount > 0) addons.MEAL = mealCount;
      for (const a of addOns) addons[a] = 1;

      const payload: BookingRequest = {
        flightId: flight.id,
        returnFlightId,
        departureDate,
        returnDate,
        fareFamily: selectedFamily?.id ?? "VALUE",
        cabin: cabin as BookingRequest["cabin"],
        tripType: tripType as BookingRequest["tripType"],
        passengers: form.getValues("passengers"),
        addons,
        idempotencyKey: newIdempotencyKey(),
      };
      let result = await createFlightBooking(payload);

      // Seats are a separate step on the backend — confirm them now.
      if (seats.length > 0) {
        try {
          result = await selectSeats(result.pnr, seats);
        } catch {
          setSeatWarning(
            "Your seats could not be confirmed on this demo flight — the booking itself is confirmed. Pick seats again from Manage trips or at check-in.",
          );
        }
      }
      // Refresh so seatNumbers / totals reflect the server state.
      try {
        result = await getFlightBookingByPnr(result.pnr);
      } catch {
        /* keep the create response */
      }
      setBooking({ ...result, flight });
      setStep(3);
    } catch (e) {
      const status = (e as { status?: number })?.status;
      setPayError(
        status === 401
          ? "Please sign in to complete this demo booking — your trip details are saved on this page."
          : e instanceof Error
            ? e.message
            : "The demo booking could not be completed. Please try again.",
      );
    } finally {
      setPaying(false);
    }
  };

  if (flightQuery.isPending) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <FlightCardSkeleton />
        <FlightCardSkeleton />
      </div>
    );
  }

  if (flightQuery.isError || !flight) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ErrorState
          title="Flight not found"
          message="This flight could not be loaded. It may have been removed from the demo schedule — please search again."
          onRetry={() => flightQuery.refetch()}
        />
        <div className="mt-4 text-center">
          <Link
            href="/flights/search"
            className="text-sm font-semibold text-[#0E7490] hover:underline"
          >
            ← Back to flight search
          </Link>
        </div>
      </div>
    );
  }

  // ---- Confirmation ----
  if (booking && step === 3) {
    const first = booking.passengers[0];
    return (
      <div className="min-h-screen bg-[#FAF7F2] px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
              ✓
            </span>
            <h1 className="mt-4 text-2xl font-bold text-[#0A1E2E] sm:text-3xl">
              Booking confirmed — demo ticket issued
            </h1>
            <p className="mt-2 text-[#0A1E2E]/60">
              PNR{" "}
              <span className="font-mono text-lg font-bold tracking-[0.2em] text-[#0A1E2E]">
                {booking.pnr}
              </span>{" "}
              · {formatINR(booking.totalAmount)} ·{" "}
              {booking.status}
            </p>
            <DemoBadge className="mt-3" />
            {seatWarning ? (
              <p className="mx-auto mt-3 max-w-lg rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
                {seatWarning}
              </p>
            ) : null}
          </div>

          <div className="mt-8">
            <BoardingPass
              flight={booking.flight ?? flight}
              passengerName={
                first ? `${first.firstName} ${first.lastName}` : "Passenger"
              }
              seat={booking.seats?.[0] ?? booking.passengers[0]?.seatNumber}
              pnr={booking.pnr}
              gate={booking.flight?.gate}
              terminal={booking.flight?.terminal}
            />
          </div>

          <Card className="mt-5 p-5">
            <h2 className="font-bold text-[#0A1E2E]">Passengers</h2>
            <ul className="mt-2 divide-y divide-[#0A1E2E]/5 text-sm">
              {booking.passengers.map((p, i) => (
                <li key={i} className="flex justify-between py-2">
                  <span className="text-[#0A1E2E]">
                    {p.firstName} {p.lastName} · {p.type.toLowerCase()}
                  </span>
                  <span className="font-semibold text-[#0A1E2E]/60">
                    Seat {booking.seats?.[i] ?? p.seatNumber ?? "Auto-assign"}
                  </span>
                </li>
              ))}
            </ul>
            {booking.returnFlightId ? (
              <p className="mt-3 rounded-lg bg-[#0E7490]/5 px-3 py-2 text-sm text-[#0A1E2E]/70">
                Return flight linked to this booking (flight id{" "}
                {booking.returnFlightId}). Manage it from the same PNR.
              </p>
            ) : null}
          </Card>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={() => window.print()}>Print e-ticket</Button>
            <Link
              href={`/flights/manage?pnr=${encodeURIComponent(booking.pnr)}`}
            >
              <Button variant="outline">Manage booking</Button>
            </Link>
            <Link
              href={`/flights/check-in?pnr=${encodeURIComponent(booking.pnr)}`}
            >
              <Button variant="outline">Check in</Button>
            </Link>
          </div>
          <p className="mt-4 text-center text-xs text-[#0A1E2E]/50">
            This is a demo booking. No real ticket, seat or payment exists —
            use the PNR above to try Manage trips and Check-in.
          </p>
        </div>
      </div>
    );
  }

  // ---- Single-column vertical flow ----
  const passengerSummary = form
    .getValues("passengers")
    .map((p) => `${p.firstName} ${p.lastName}`.trim() || "Unnamed passenger")
    .join(", ");
  const seatsSummary = [
    seats.length > 0 ? `Seats ${seats.join(", ")}` : "No seats selected",
    `${meals.filter((m) => m !== "none").length} meal${meals.filter((m) => m !== "none").length === 1 ? "" : "s"}`,
    addOns.length > 0 ? `${addOns.length} add-on${addOns.length === 1 ? "" : "s"}` : "No add-ons",
  ].join(" · ");

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-36">
      <section className="border-b border-[#0A1E2E]/10 bg-white px-4 py-5 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#0A1E2E] sm:text-2xl">
                {flight.airline} {flight.flightNumber} ·{" "}
                {flight.originCode} → {flight.destinationCode}
              </h1>
              <p className="text-sm text-[#0A1E2E]/60">
                {formatDateShort(flight.departureTime)} ·{" "}
                {formatTime(flight.departureTime)} –{" "}
                {formatTime(flight.arrivalTime)} ·{" "}
                {formatDuration(flight.durationMinutes)} ·{" "}
                {selectedFamily?.name ?? "Standard"} fare
                {returnFlightId ? " · Return flight linked" : ""}
              </p>
            </div>
            <DemoBadge />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#0A1E2E]/60">
            Step {Math.min(step + 1, 3)} of 3 —{" "}
            {step === 0
              ? "Passenger details"
              : step === 1
                ? "Seats, meals & extras"
                : "Payment"}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
        {/* Step 1 — Passengers */}
        <section aria-label="Passenger details">
          <Card className="p-5 sm:p-6">
            <StepHeading
              n={1}
              title="Passenger details"
              state={step > 0 ? "done" : "current"}
              onEdit={step > 0 ? () => setStep(0) : undefined}
            />
            {step === 0 ? (
              <>
                <p className="mt-1 text-sm text-[#0A1E2E]/60">
                  Names must match a government photo ID exactly.
                </p>
                <div className="mt-5 space-y-5">
                  {fields.map((field, i) => (
                    <fieldset
                      key={field.id}
                      className="rounded-xl border border-[#0A1E2E]/10 bg-[#FAF7F2] p-4"
                    >
                      <legend className="px-1 text-sm font-bold text-[#0A1E2E]">
                        Passenger {i + 1} · {field.type.toLowerCase()}
                      </legend>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className={labelClass}>First name</label>
                          <input
                            className={inputClass}
                            placeholder="Aarav"
                            {...form.register(`passengers.${i}.firstName`)}
                          />
                          <FieldError
                            message={
                              form.formState.errors.passengers?.[i]?.firstName
                                ?.message
                            }
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Last name</label>
                          <input
                            className={inputClass}
                            placeholder="Sharma"
                            {...form.register(`passengers.${i}.lastName`)}
                          />
                          <FieldError
                            message={
                              form.formState.errors.passengers?.[i]?.lastName
                                ?.message
                            }
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Age</label>
                          <input
                            type="number"
                            min={0}
                            max={120}
                            className={inputClass}
                            {...form.register(`passengers.${i}.age`, {
                              valueAsNumber: true,
                            })}
                          />
                          <FieldError
                            message={
                              form.formState.errors.passengers?.[i]?.age?.message
                            }
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Gender</label>
                          <select
                            className={inputClass}
                            {...form.register(`passengers.${i}.gender`)}
                          >
                            <option value="FEMALE">Female</option>
                            <option value="MALE">Male</option>
                            <option value="OTHER">Other</option>
                          </select>
                        </div>
                      </div>
                    </fieldset>
                  ))}
                </div>
                <div className="mt-6 flex justify-end">
                  <Button
                    onClick={async () => {
                      const ok = await form.trigger("passengers");
                      if (ok) setStep(1);
                    }}
                  >
                    Continue to seats →
                  </Button>
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-[#0A1E2E]/70">
                {passengerSummary}
              </p>
            )}
          </Card>
        </section>

        {/* Step 2 — Seats, meals & extras */}
        <section aria-label="Seats, meals and extras" className="mt-5">
          <Card className="p-5 sm:p-6">
            <StepHeading
              n={2}
              title="Seats, meals & extras"
              state={step > 1 ? "done" : step === 1 ? "current" : "locked"}
              onEdit={step > 1 ? () => setStep(1) : undefined}
            />
            {step === 1 ? (
              <>
                <div className="mt-5">
                  <SeatMap
                    flight={flight}
                    selected={seats}
                    maxSeats={totalTravellers}
                    onToggle={toggleSeat}
                  />
                </div>

                <h3 className="mt-8 text-base font-bold text-[#0A1E2E]">
                  Meals
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {form.getValues("passengers").map((p, i) => (
                    <div key={i}>
                      <label className={labelClass}>
                        Meal — {p.firstName || `Passenger ${i + 1}`}
                      </label>
                      <select
                        className={inputClass}
                        value={meals[i] ?? "none"}
                        onChange={(e) =>
                          setMeals((prev) => {
                            const next = [...prev];
                            next[i] = e.target.value;
                            return next;
                          })
                        }
                      >
                        {MEAL_OPTIONS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                            {m.price > 0 ? ` · ${formatINR(m.price)}` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                <h3 className="mt-8 text-base font-bold text-[#0A1E2E]">
                  Add-ons
                </h3>
                <div className="mt-3 space-y-2">
                  {ADD_ONS.map((a) => (
                    <label
                      key={a.id}
                      className="flex cursor-pointer items-center justify-between rounded-lg border border-[#0A1E2E]/10 px-4 py-3 text-sm"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={addOns.includes(a.id)}
                          onChange={() =>
                            setAddOns((prev) =>
                              prev.includes(a.id)
                                ? prev.filter((x) => x !== a.id)
                                : [...prev, a.id],
                            )
                          }
                          className="h-4 w-4 accent-[#0E7490]"
                        />
                        {a.label}
                      </span>
                      <span className="font-semibold">{formatINR(a.price)}</span>
                    </label>
                  ))}
                </div>

                <div className="mt-6 flex justify-between">
                  <Button variant="outline" onClick={() => setStep(0)}>
                    ← Back
                  </Button>
                  <Button onClick={() => setStep(2)}>
                    Continue to payment →
                  </Button>
                </div>
              </>
            ) : step > 1 ? (
              <p className="mt-2 text-sm text-[#0A1E2E]/70">{seatsSummary}</p>
            ) : (
              <p className="mt-2 text-sm text-[#0A1E2E]/50">
                Complete passenger details first — then pick seats, meals and
                extras here.
              </p>
            )}
          </Card>
        </section>

        {/* Step 3 — Payment */}
        <section aria-label="Payment" className="mt-5">
          <Card className="p-5 sm:p-6">
            <StepHeading
              n={3}
              title="Payment"
              state={step === 2 ? "current" : "locked"}
            />
            {step === 2 ? (
              <>
                <p className="mt-1 text-sm text-[#0A1E2E]/60">
                  Demo checkout — the booking is created directly with the test
                  provider. No payment is processed and no money moves. In
                  production this step uses Razorpay with webhook verification.
                </p>
                <div
                  className="mt-5 space-y-2"
                  role="radiogroup"
                  aria-label="Preferred payment method"
                >
                  {(
                    [
                      ["UPI", "UPI — GPay / PhonePe / Paytm"],
                      ["CARD", "Credit / Debit card"],
                      ["NETBANKING", "Net banking"],
                      ["WALLET", "Wallet"],
                    ] as Array<[string, string]>
                  ).map(([value, label]) => (
                    <label
                      key={value}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm font-semibold",
                        paymentMethod === value
                          ? "border-[#0E7490] bg-[#0E7490]/5 text-[#0A1E2E]"
                          : "border-[#0A1E2E]/15 text-[#0A1E2E]/70",
                      )}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === value}
                        onChange={() => setPaymentMethod(value)}
                        className="h-4 w-4 accent-[#0E7490]"
                      />
                      {label}
                    </label>
                  ))}
                </div>

                {payError ? (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {payError}
                    {payError.includes("sign in") ? (
                      <span>
                        {" "}
                        <Link href="/login" className="font-bold underline">
                          Sign in
                        </Link>
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <div className="mt-6 flex justify-between">
                  <Button variant="outline" onClick={() => setStep(1)}>
                    ← Back
                  </Button>
                  <Button onClick={pay} disabled={paying} className="px-6">
                    {paying ? (
                      <Spinner label="Creating demo booking…" />
                    ) : (
                      `Confirm booking · ${formatINR(total)} (Demo)`
                    )}
                  </Button>
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-[#0A1E2E]/50">
                Choose seats and extras first — payment opens here as the last
                step.
              </p>
            )}
          </Card>
        </section>

        <p className="mt-5 text-center text-xs leading-relaxed text-[#0A1E2E]/50">
          By continuing you agree to the demo fare terms. Cancellation and
          date-change rules follow the selected fare family.
        </p>
      </div>

      {/* Collapsible fare bar pinned to the bottom */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#0A1E2E]/10 bg-white shadow-[0_-8px_24px_rgba(10,30,46,0.12)]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          {fareBarOpen ? (
            <div className="max-h-[55vh] overflow-y-auto py-4">
              <FareSummary
                flight={flight}
                farePrice={farePrice}
                fareName={selectedFamily?.name ?? "Standard"}
                travellers={totalTravellers}
                seats={seats}
                meals={meals}
                addOns={addOns}
              />
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#0A1E2E]/50">
                Total to pay · {selectedFamily?.name ?? "Standard"} fare ×{" "}
                {totalTravellers}
              </p>
              <p className="text-lg font-bold tabular-nums text-[#0A1E2E]">
                {formatINR(total)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFareBarOpen((v) => !v)}
              aria-expanded={fareBarOpen}
              className="rounded-lg border border-[#0A1E2E]/15 px-4 py-2.5 text-sm font-semibold text-[#0A1E2E] hover:border-[#0E7490] hover:text-[#0E7490]"
            >
              {fareBarOpen ? "Hide fare breakdown ↑" : "Fare breakdown ↓"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FlightBookPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <Skeleton className="h-8 w-72" />
          <div className="mt-6">
            <FlightCardSkeleton />
          </div>
        </div>
      }
    >
      <BookContent />
    </Suspense>
  );
}
