"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  apiGet,
  formatDate,
  formatINR,
  formatTime,
  getErrorMessage,
  normalizeBooking,
  optionalGet,
  statusLabel,
  statusTone,
  todayISO,
  type TrainBooking,
} from "../../components/trains/api";
import {
  Card,
  DemoBadge,
  EmptyState,
  ErrorState,
  PrimaryButton,
  Skeleton,
} from "../../components/trains/ui";
import {
  DashboardSection,
  StatCard,
  TripRow,
} from "../../components/dashboard/cards";

/**
 * LAYOUT — "Bento": a greeting header, a 4-stat row, then a bento grid
 * (one large "Next journey" tile + a stacked right column of refund /
 * support tiles), followed by full-width trip lists. No other Tripora
 * page uses a bento grid.
 */
interface FoodOrderSummary {
  id: string;
  status?: string;
  totalAmount?: number;
  restaurantName?: string;
  deliveryStation?: string;
  orderDate?: string;
}

interface ComplaintSummary {
  id: string;
  complaintNumber?: string;
  category?: string;
  status?: string;
  subject?: string;
}

interface NotificationItem {
  id: string;
  title?: string;
  message?: string;
  createdAt?: string;
  read?: boolean;
}

function daysUntil(dateISO: string): number {
  const d = new Date(
    dateISO.length === 10 ? dateISO + "T00:00:00" : dateISO,
  );
  return Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

export default function DashboardPage() {
  const [bookings, setBookings] = useState<TrainBooking[]>([]);
  const [foodOrders, setFoodOrders] = useState<FoodOrderSummary[]>([]);
  const [complaints, setComplaints] = useState<ComplaintSummary[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [rawBookings, rawFood, rawComplaints, rawNotes] =
        await Promise.all([
          apiGet<unknown[]>("/api/train-bookings"),
          optionalGet<unknown[]>("/api/food-orders"),
          optionalGet<unknown[]>("/api/complaints"),
          optionalGet<unknown[]>("/api/notifications"),
        ]);
      setBookings(
        (Array.isArray(rawBookings) ? rawBookings : []).map((r) =>
          normalizeBooking(r as Record<string, unknown>),
        ),
      );
      setFoodOrders(
        (Array.isArray(rawFood) ? rawFood : []).map((r) => {
          const o = r as Record<string, unknown>;
          return {
            id: String(o.id ?? ""),
            status: o.status ? String(o.status) : undefined,
            totalAmount:
              o.totalAmount !== undefined ? Number(o.totalAmount) : undefined,
            restaurantName: o.restaurantName
              ? String(o.restaurantName)
              : undefined,
            deliveryStation: o.deliveryStation
              ? String(o.deliveryStation)
              : undefined,
            orderDate: o.orderDate ? String(o.orderDate) : undefined,
          };
        }),
      );
      setComplaints(
        (Array.isArray(rawComplaints) ? rawComplaints : []).map((r) => {
          const o = r as Record<string, unknown>;
          return {
            id: String(o.id ?? ""),
            complaintNumber: o.complaintNumber
              ? String(o.complaintNumber)
              : undefined,
            category: o.category ? String(o.category) : undefined,
            status: o.status ? String(o.status) : undefined,
            subject: o.subject ? String(o.subject) : undefined,
          };
        }),
      );
      setNotifications(
        (Array.isArray(rawNotes) ? rawNotes : []).map((r) => {
          const o = r as Record<string, unknown>;
          return {
            id: String(o.id ?? ""),
            title: o.title ? String(o.title) : undefined,
            message: o.message ? String(o.message) : undefined,
            createdAt: o.createdAt ? String(o.createdAt) : undefined,
            read: Boolean(o.read),
          };
        }),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const { upcoming, past, nextJourney, refundPending, openComplaints } =
    useMemo(() => {
      const today = todayISO();
      const active = bookings.filter(
        (b) => b.status.toUpperCase() !== "CANCELLED",
      );
      const up = active
        .filter((b) => b.journeyDate >= today)
        .sort((a, b) => a.journeyDate.localeCompare(b.journeyDate));
      const pa = bookings
        .filter(
          (b) =>
            b.journeyDate < today || b.status.toUpperCase() === "CANCELLED",
        )
        .sort((a, b) => b.journeyDate.localeCompare(a.journeyDate));
      const refunds = bookings.filter(
        (b) =>
          b.status.toUpperCase() === "CANCELLED" &&
          (b.refundStatus ?? "").toUpperCase() !== "REFUNDED",
      );
      const open = complaints.filter(
        (c) =>
          (c.status ?? "").toUpperCase() !== "RESOLVED" &&
          (c.status ?? "").toUpperCase() !== "CLOSED",
      );
      return {
        upcoming: up,
        past: pa,
        nextJourney: up[0] ?? null,
        refundPending: refunds,
        openComplaints: open,
      };
    }, [bookings, complaints]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF7F2] px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Skeleton className="h-9 w-80" />
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
          <Skeleton className="mt-6 h-64 w-full" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#FAF7F2] px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <ErrorState message={error} onRetry={load} />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* Greeting header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0E7490]">
              My dashboard
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0A1E2E] sm:text-3xl">
              Your journeys, in one place
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Upcoming trips, past trips, food orders, refunds and support —
              everything from your Tripora bookings.
            </p>
          </div>
          <div className="flex gap-2">
            <DemoBadge />
            <Link href="/trains/search">
              <PrimaryButton>Book a train →</PrimaryButton>
            </Link>
          </div>
        </div>

        {/* Stat row */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Upcoming trips"
            value={upcoming.length}
            sub="Trains booked and waiting"
            href="#upcoming"
          />
          <StatCard
            label="Past trips"
            value={past.length}
            sub="Completed & cancelled"
            href="#past"
          />
          <StatCard
            label="Refunds pending"
            value={refundPending.length}
            sub={
              refundPending.length
                ? `${formatINR(refundPending.reduce((s, b) => s + (b.refundAmount ?? 0), 0))} in progress`
                : "Nothing pending"
            }
          />
          <StatCard
            label="Open complaints"
            value={openComplaints.length}
            sub="Awaiting a response"
            href="/support"
          />
        </div>

        {/* Bento grid */}
        <div className="mt-6 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          {/* Next journey — hero tile */}
          {nextJourney ? (
            <div className="overflow-hidden rounded-xl bg-[#0A1E2E] text-white shadow-[0_8px_30px_rgba(10,30,46,0.20)]">
              <div className="p-6 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
                  {daysUntil(nextJourney.journeyDate) <= 0
                    ? "Travelling today"
                    : `Next journey · in ${daysUntil(nextJourney.journeyDate)} day${daysUntil(nextJourney.journeyDate) === 1 ? "" : "s"}`}
                </p>
                <h2 className="mt-3 text-2xl font-bold leading-tight sm:text-3xl">
                  {nextJourney.trainName}{" "}
                  <span className="font-medium text-slate-300">
                    #{nextJourney.trainNumber}
                  </span>
                </h2>
                <div className="mt-5 flex items-center gap-4">
                  <div>
                    <p className="text-2xl font-bold">
                      {formatTime(nextJourney.departureTime)}
                    </p>
                    <p className="text-xs text-slate-300">
                      {nextJourney.fromStation} ({nextJourney.fromCode})
                    </p>
                  </div>
                  <div className="flex-1 border-t border-dashed border-white/40" />
                  <div className="text-right">
                    <p className="text-2xl font-bold">
                      {formatTime(nextJourney.arrivalTime)}
                    </p>
                    <p className="text-xs text-slate-300">
                      {nextJourney.toStation} ({nextJourney.toCode})
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-sm text-slate-300">
                  {formatDate(nextJourney.journeyDate)} ·{" "}
                  {nextJourney.travelClass} · PNR{" "}
                  <b className="text-white">{nextJourney.pnr}</b> ·{" "}
                  {statusLabel(nextJourney.status)}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href={`/bookings/${encodeURIComponent(nextJourney.pnr)}`}>
                    <span className="inline-flex rounded-lg bg-[#0E7490] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5d73]">
                      View ticket →
                    </span>
                  </Link>
                  <Link
                    href={`/live-train?train=${encodeURIComponent(nextJourney.trainNumber)}&date=${encodeURIComponent(nextJourney.journeyDate)}`}
                  >
                    <span className="inline-flex rounded-lg bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/20">
                      Track live
                    </span>
                  </Link>
                  <Link href={`/food?pnr=${encodeURIComponent(nextJourney.pnr)}`}>
                    <span className="inline-flex rounded-lg bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/20">
                      Order food
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <Card className="flex flex-col items-start justify-center p-6 sm:p-8">
              <h2 className="text-xl font-bold text-[#0A1E2E]">
                No upcoming journeys
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                You have nothing booked yet. Search a train, pick a class and
                your next journey will appear here with its ticket, live
                tracking and food options.
              </p>
              <Link href="/trains/search" className="mt-5">
                <PrimaryButton>Search trains →</PrimaryButton>
              </Link>
            </Card>
          )}

          {/* Right column: refund + support tiles */}
          <div className="grid gap-4">
            <Card className="p-5">
              <h2 className="text-sm font-bold text-[#0A1E2E]">
                Refund status
              </h2>
              {refundPending.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">
                  No refunds pending. Cancelled demo bookings show their
                  refund here.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {refundPending.slice(0, 3).map((b) => (
                    <li
                      key={b.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="font-medium text-[#0A1E2E]">
                        {b.pnr} · {b.trainName}
                      </span>
                      <span className="font-bold text-amber-700">
                        {formatINR(b.refundAmount ?? 0)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="p-5">
              <h2 className="text-sm font-bold text-[#0A1E2E]">
                Support &amp; complaints
              </h2>
              {complaints.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">
                  No complaints raised. If something goes wrong on a journey,
                  raise one and track it here.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {complaints.slice(0, 3).map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="font-medium text-[#0A1E2E]">
                        {c.complaintNumber ?? c.id} ·{" "}
                        {c.subject ?? c.category ?? "Complaint"}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {c.status ?? "Open"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href="/support"
                className="mt-3 inline-block text-sm font-semibold text-[#0E7490] hover:underline"
              >
                Go to support →
              </Link>
            </Card>
            <Card className="p-5">
              <h2 className="text-sm font-bold text-[#0A1E2E]">
                Quick links
              </h2>
              <div className="mt-3 flex flex-col gap-2 text-sm font-medium">
                <Link href="/pnr-status" className="text-[#0E7490] hover:underline">
                  Check PNR status →
                </Link>
                <Link href="/live-train" className="text-[#0E7490] hover:underline">
                  Track a live train →
                </Link>
                <Link href="/travellers" className="text-[#0E7490] hover:underline">
                  Saved travellers →
                </Link>
              </div>
            </Card>
          </div>
        </div>

        {/* Upcoming trips */}
        <DashboardSection
          title="Upcoming trips"
          action={
            <Link href="/trains/search" className="text-sm font-semibold text-[#0E7490] hover:underline">
              Book another →
            </Link>
          }
        >
          <div id="upcoming">
            {upcoming.length === 0 ? (
              <EmptyState
                title="Nothing coming up"
                message="Your upcoming train journeys will list here once you book. Demo bookings appear instantly."
                action={
                  <Link href="/trains/search">
                    <PrimaryButton>Search trains</PrimaryButton>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {upcoming.map((b) => (
                  <TripRow
                    key={b.id}
                    title={`${b.trainName} · #${b.trainNumber}`}
                    meta={`${formatDate(b.journeyDate)} · ${formatTime(b.departureTime)} ${b.fromCode} → ${formatTime(b.arrivalTime)} ${b.toCode} · ${b.travelClass} · PNR ${b.pnr} · ${formatINR(b.totalFare)}`}
                    status={statusLabel(b.status)}
                    statusTone={statusTone(b.status)}
                    href={`/bookings/${encodeURIComponent(b.pnr)}`}
                    cta="View ticket"
                  />
                ))}
              </div>
            )}
          </div>
        </DashboardSection>

        {/* Food orders */}
        <DashboardSection title="Food orders">
          {foodOrders.length === 0 ? (
            <EmptyState
              title="No food orders yet"
              message="Order food for delivery at a station from any upcoming trip — it will show up here with live delivery status."
            />
          ) : (
            <div className="space-y-2.5">
              {foodOrders.map((o) => (
                <TripRow
                  key={o.id}
                  title={o.restaurantName ?? "Food order"}
                  meta={`${o.deliveryStation ? `Delivery at ${o.deliveryStation} · ` : ""}${o.orderDate ? formatDate(o.orderDate) + " · " : ""}${o.totalAmount !== undefined ? formatINR(o.totalAmount) : ""}`}
                  status={o.status ?? "Placed"}
                  statusTone={statusTone(o.status ?? "")}
                />
              ))}
            </div>
          )}
        </DashboardSection>

        {/* Past trips */}
        <DashboardSection title="Past trips">
          <div id="past">
            {past.length === 0 ? (
              <EmptyState
                title="No past trips yet"
                message="Completed and cancelled journeys will appear here with their tickets and refund status."
              />
            ) : (
              <div className="space-y-2.5">
                {past.map((b) => (
                  <TripRow
                    key={b.id}
                    title={`${b.trainName} · #${b.trainNumber}`}
                    meta={`${formatDate(b.journeyDate)} · ${b.fromCode} → ${b.toCode} · ${b.travelClass} · PNR ${b.pnr}`}
                    status={statusLabel(b.status)}
                    statusTone={statusTone(b.status)}
                    href={`/bookings/${encodeURIComponent(b.pnr)}`}
                    cta="View ticket"
                  />
                ))}
              </div>
            )}
          </div>
        </DashboardSection>

        {/* Notifications */}
        <DashboardSection title="Notifications">
          {notifications.length === 0 ? (
            <Card className="px-5 py-6">
              <p className="text-sm text-slate-500">
                No notifications yet. Booking confirmations, PNR updates and
                delay alerts will appear here.
              </p>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <Card key={n.id} className="px-5 py-4">
                  <p className="text-sm font-semibold text-[#0A1E2E]">
                    {n.title ?? "Notification"}
                  </p>
                  {n.message ? (
                    <p className="mt-0.5 text-sm text-slate-500">{n.message}</p>
                  ) : null}
                  {n.createdAt ? (
                    <p className="mt-1 text-xs text-slate-400">
                      {formatDate(n.createdAt)}
                    </p>
                  ) : null}
                </Card>
              ))}
            </div>
          )}
        </DashboardSection>
      </div>
    </main>
  );
}
