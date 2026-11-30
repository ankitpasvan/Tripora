// Tripora — Manage flight bookings page.
// LAYOUT: dark ink hero band with a PNR lookup console, then a tabbed
// data-table of bookings — horizontal rows (route · date · PNR · status ·
// amount · actions) that expand inline for the e-ticket and cancellation.
// Distinct from the hero search, sidebar results, wizard booking,
// narrow check-in and split-screen status pages.
//
// Backend contract: bookings are FLAT (FlightBookingResponse — no nested
// flight object). The e-ticket is rendered from a minimal Flight view built
// from the booking fields. Cancel returns the updated booking with the REAL
// refundAmount — the preview honestly says the confirmed refund is computed
// at cancellation time.

"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelFlightBooking,
  flightFromBooking,
  formatDateShort,
  formatINR,
  formatTime,
  getFlightBookingByPnr,
  getMyFlightBookings,
  type FlightBooking,
} from "../../../components/flights/api";
import BoardingPass from "../../../components/flights/BoardingPass";
import {
  Button,
  Card,
  DemoBadge,
  EmptyState,
  ErrorState,
  Skeleton,
  Spinner,
  cn,
} from "../../../components/flights/ui";

function statusStyle(status: string): string {
  switch (status) {
    case "CONFIRMED":
      return "bg-emerald-100 text-emerald-800";
    case "CANCELLED":
      return "bg-red-100 text-red-800";
    case "COMPLETED":
      return "bg-[#0E7490]/10 text-[#0E7490]";
    default:
      return "bg-[#0A1E2E]/5 text-[#0A1E2E]/70";
  }
}

function BookingRow({
  booking,
  onCancelled,
}: {
  booking: FlightBooking;
  onCancelled: (b: FlightBooking) => void;
}) {
  const [expanded, setExpanded] = useState<"none" | "ticket" | "cancel">("none");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const doCancel = async () => {
    setCancelling(true);
    setCancelError(null);
    try {
      const result = await cancelFlightBooking(booking.pnr);
      onCancelled({
        ...booking,
        status: "CANCELLED",
        refundAmount: result.refundAmount,
      });
      setExpanded("none");
    } catch (e) {
      setCancelError(
        e instanceof Error ? e.message : "Cancellation failed. Please try again.",
      );
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
        <div className="min-w-[180px] flex-1">
          <p className="text-sm font-bold text-[#0A1E2E]">
            {booking.airlineCode} {booking.flightNumber}
          </p>
          <p className="text-sm text-[#0A1E2E]/60">
            {formatTime(booking.departure)} {booking.originCode} →{" "}
            {formatTime(booking.arrival)} {booking.destinationCode} ·{" "}
            {formatDateShort(booking.departure)}
          </p>
        </div>
        <div className="text-sm">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#0A1E2E]/40">
            PNR
          </p>
          <p className="font-mono font-bold tracking-[0.15em] text-[#0A1E2E]">
            {booking.pnr}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-bold",
            statusStyle(booking.status),
          )}
        >
          {booking.status}
        </span>
        <p className="text-base font-bold tabular-nums text-[#0A1E2E]">
          {formatINR(booking.totalAmount)}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() =>
              setExpanded(expanded === "ticket" ? "none" : "ticket")
            }
          >
            {expanded === "ticket" ? "Hide ticket" : "View ticket"}
          </Button>
          {booking.status === "CONFIRMED" ? (
            <Button
              variant="ghost"
              onClick={() =>
                setExpanded(expanded === "cancel" ? "none" : "cancel")
              }
              className="text-red-600 hover:bg-red-50"
            >
              Cancel
            </Button>
          ) : null}
        </div>
      </div>

      {booking.status === "CANCELLED" && booking.refundAmount !== undefined ? (
        <p className="border-t border-[#0A1E2E]/5 bg-[#FAF7F2] px-5 py-3 text-sm text-[#0A1E2E]/70">
          Cancelled. Refund of{" "}
          <span className="font-bold text-[#0A1E2E]">
            {formatINR(booking.refundAmount)}
          </span>{" "}
          ({booking.refundStatus ?? "PROCESSING"}) will reach your original
          payment method in 3–5 business days (demo — no real money moves).
        </p>
      ) : null}

      {expanded === "ticket" ? (
        <div className="border-t border-[#0A1E2E]/10 bg-[#FAF7F2] p-5">
          <BoardingPass
            flight={booking.flight ?? flightFromBooking(booking)}
            passengerName={
              booking.passengers[0]
                ? `${booking.passengers[0].firstName} ${booking.passengers[0].lastName}`
                : "Passenger"
            }
            seat={booking.seats?.[0] ?? booking.passengers[0]?.seatNumber}
            pnr={booking.pnr}
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href={`/flights/check-in?pnr=${encodeURIComponent(booking.pnr)}`}
            >
              <Button variant="outline">Check in</Button>
            </Link>
            <Link
              href={`/flights/status?origin=${booking.originCode}&destination=${booking.destinationCode}&date=${booking.departure.slice(0, 10)}`}
            >
              <Button variant="outline">Flight status</Button>
            </Link>
            <Link
              href={`/flights/search?origin=${booking.originCode}&destination=${booking.destinationCode}&date=${booking.departure.slice(0, 10)}`}
            >
              <Button variant="outline">Change flight</Button>
            </Link>
          </div>
          <p className="mt-3 text-xs text-[#0A1E2E]/50">
            Rescheduling is done by booking the new flight above — the fare
            difference is shown at checkout, and the old booking can be
            cancelled here for its fare-family refund.
          </p>
        </div>
      ) : null}

      {expanded === "cancel" && booking.status === "CONFIRMED" ? (
        <div className="border-t border-[#0A1E2E]/10 bg-red-50/50 p-5">
          <h3 className="font-bold text-[#0A1E2E]">Cancel this booking?</h3>
          <dl className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div className="rounded-lg bg-white p-3">
              <dt className="text-xs text-[#0A1E2E]/50">Paid</dt>
              <dd className="font-bold tabular-nums">
                {formatINR(booking.totalAmount)}
              </dd>
            </div>
            <div className="rounded-lg bg-white p-3">
              <dt className="text-xs text-[#0A1E2E]/50">Fare family</dt>
              <dd className="font-bold">
                {booking.fareFamilyName ?? booking.fareFamily}
              </dd>
            </div>
          </dl>
          <p className="mt-2 text-xs leading-relaxed text-[#0A1E2E]/55">
            The refund is calculated from the {booking.fareFamilyName ?? booking.fareFamily}{" "}
            fare rules when you confirm — the confirmed refund amount is shown
            here right after cancellation. Demo bookings move no real money.
          </p>
          {cancelError ? (
            <p className="mt-3 text-sm font-medium text-red-700">{cancelError}</p>
          ) : null}
          <div className="mt-4 flex gap-3">
            <Button variant="danger" onClick={doCancel} disabled={cancelling}>
              {cancelling ? <Spinner label="Cancelling…" /> : "Confirm cancellation"}
            </Button>
            <Button variant="outline" onClick={() => setExpanded("none")}>
              Keep booking
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}

function ManageContent() {
  const sp = useSearchParams();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"find" | "mine">("find");
  const [pnrInput, setPnrInput] = useState(sp.get("pnr") ?? "");
  const [lookedUp, setLookedUp] = useState<FlightBooking | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const myBookings = useQuery({
    queryKey: ["flight-bookings", "mine"],
    queryFn: getMyFlightBookings,
    enabled: tab === "mine",
    retry: false,
  });

  const lookup = async (pnr: string) => {
    const clean = pnr.trim().toUpperCase();
    if (!clean) return;
    setLookupLoading(true);
    setLookupError(null);
    try {
      const b = await getFlightBookingByPnr(clean);
      setLookedUp(b);
    } catch (e) {
      setLookedUp(null);
      setLookupError(
        e instanceof Error
          ? e.message
          : "No booking found for this PNR. Check the 6-character code and try again.",
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCancelled = (b: FlightBooking) => {
    setLookedUp((prev) => (prev && prev.pnr === b.pnr ? b : prev));
    queryClient.setQueryData<FlightBooking[]>(
      ["flight-bookings", "mine"],
      (old) => old?.map((x) => (x.pnr === b.pnr ? b : x)),
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-16">
      {/* Dark hero band with PNR console */}
      <section className="bg-[#0A1E2E] px-4 pb-10 pt-12 text-white sm:px-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-center gap-3">
            <DemoBadge />
            <span className="text-xs font-semibold uppercase tracking-widest text-white/50">
              Manage trips
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Your flight, under control.
          </h1>
          <p className="mt-2 max-w-xl text-white/70">
            Look up any demo booking by PNR — view the ticket, check in, or
            cancel with a confirmed refund amount.
          </p>
          <form
            className="mt-6 flex max-w-xl flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              setTab("find");
              lookup(pnrInput);
            }}
          >
            <input
              value={pnrInput}
              onChange={(e) => setPnrInput(e.target.value.toUpperCase())}
              placeholder="Enter 6-character PNR, e.g. TRP123"
              maxLength={10}
              aria-label="Booking PNR"
              className="flex-1 rounded-lg border border-white/20 bg-white/10 px-4 py-3 font-mono text-sm tracking-[0.2em] text-white placeholder:text-white/40 placeholder:tracking-normal focus:border-[#5EC8D8] focus:outline-none"
            />
            <Button
              type="submit"
              disabled={lookupLoading}
              className="rounded-lg bg-[#0E7490] px-6 hover:bg-[#0b5e75]"
            >
              {lookupLoading ? <Spinner label="Looking up…" /> : "Find booking"}
            </Button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Booking views"
          className="flex gap-1 rounded-full border border-[#0A1E2E]/10 bg-white p-1"
        >
          {(
            [
              ["find", "Find by PNR"],
              ["mine", "My bookings"],
            ] as Array<["find" | "mine", string]>
          ).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "flex-1 rounded-full px-4 py-2.5 text-sm font-semibold sm:flex-none sm:px-6",
                tab === key
                  ? "bg-[#0A1E2E] text-white"
                  : "text-[#0A1E2E]/60 hover:text-[#0A1E2E]",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-4">
          {tab === "find" ? (
            lookupLoading ? (
              <Skeleton className="h-28 w-full" />
            ) : lookupError ? (
              <ErrorState
                title="Booking not found"
                message={lookupError}
                onRetry={() => lookup(pnrInput)}
              />
            ) : lookedUp ? (
              <BookingRow booking={lookedUp} onCancelled={handleCancelled} />
            ) : (
              <EmptyState
                title="No booking looked up yet"
                message="Enter your PNR above — it was shown on your e-ticket right after booking. Demo PNRs work here too."
              />
            )
          ) : myBookings.isPending ? (
            <Skeleton className="h-28 w-full" />
          ) : myBookings.isError ? (
            <Card className="px-6 py-10 text-center">
              <h3 className="font-semibold text-[#0A1E2E]">
                Sign in to see your bookings
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-[#0A1E2E]/60">
                Your bookings are tied to your account. Or look one up by PNR
                in the tab above — no sign-in needed.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <Link href="/login">
                  <Button>Sign in</Button>
                </Link>
                <Button variant="outline" onClick={() => setTab("find")}>
                  Find by PNR
                </Button>
              </div>
            </Card>
          ) : (myBookings.data ?? []).length === 0 ? (
            <EmptyState
              title="No flight bookings yet"
              message="When you book a demo flight, it will appear here with its PNR, ticket and refund status."
              action={
                <Link href="/flights/search">
                  <Button>Search flights</Button>
                </Link>
              }
            />
          ) : (
            (myBookings.data ?? []).map((b) => (
              <BookingRow
                key={b.pnr}
                booking={b}
                onCancelled={handleCancelled}
              />
            ))
          )}
        </div>

        <p className="mt-8 text-center text-xs text-[#0A1E2E]/45">
          Refunds on demo bookings move no real money. Cancellation terms follow
          the fare family you booked.
        </p>
      </div>
    </div>
  );
}

export default function FlightManagePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] px-4 py-10">
          <div className="mx-auto max-w-5xl">
            <Skeleton className="h-40 w-full" />
          </div>
        </div>
      }
    >
      <ManageContent />
    </Suspense>
  );
}
