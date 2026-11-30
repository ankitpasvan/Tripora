"use client";

import { useCallback, useEffect, useState } from "react";
import { formatINR, formatDate } from "@/lib/utils";
import {
  fetchBookings,
  fetchBookingDetail,
  cancelBooking,
  num,
  str,
  pick,
  displayName,
  type AdminBooking,
} from "@/components/admin/api";
import {
  TableSkeleton,
  EmptyState,
  ErrorState,
  Pagination,
  Badge,
  StatusBadge,
  Modal,
  DetailRow,
  inputClass,
  ghostBtnClass,
  dangerBtnClass,
} from "@/components/admin/ui";

const PAGE_SIZE = 10;
const TYPE_TABS = [
  { value: "", label: "All" },
  { value: "TRAIN", label: "Trains" },
  { value: "FLIGHT", label: "Flights" },
] as const;

/**
 * BOOKINGS layout — "Journey cards": each booking is an itinerary card with
 * a route visual (origin ●━━━ destination), fare on the right and actions
 * below. No table — deliberately different from Overview and Users.
 */
function routeOf(b: AdminBooking): "TRAIN" | "FLIGHT" {
  const t = (b.type || (b.flightNumber ? "FLIGHT" : "TRAIN")).toString().toUpperCase();
  return t === "FLIGHT" ? "FLIGHT" : "TRAIN";
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [detail, setDetail] = useState<AdminBooking | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(0);
  }, [type, status, debouncedSearch]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchBookings({
        page,
        size: PAGE_SIZE,
        type: type || undefined,
        status: status || undefined,
        search: debouncedSearch || undefined,
      });
      setBookings(res.items);
      setTotalPages(res.totalPages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }, [page, type, status, debouncedSearch]);

  useEffect(() => {
    void load();
  }, [load]);

  async function openDetail(b: AdminBooking) {
    setDetail(b);
    setDetailLoading(true);
    try {
      const full = await fetchBookingDetail(b);
      setDetail(full);
    } catch {
      // Keep the list-row data in the modal if the detail endpoint fails.
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleCancel(b: AdminBooking) {
    const pnr = str(pick(b, "pnr"));
    if (!window.confirm(`Cancel booking ${pnr}? The passenger will be notified and a refund will be raised where applicable.`))
      return;
    setBusyId(String(b.id));
    setNotice("");
    try {
      await cancelBooking(b);
      setNotice(`Booking ${pnr} cancelled.`);
      setDetail(null);
      void load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Failed to cancel booking.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Bookings</h1>
        <p className="mt-1 text-sm text-muted">
          Train and flight bookings. All PNRs are DEMO-format (TRP…) — never presented as real
          IRCTC or airline PNRs.
        </p>
      </div>

      {notice ? (
        <p className="rounded-md border border-border bg-white px-4 py-3 text-sm text-ink" role="status">
          {notice}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex gap-2" role="tablist" aria-label="Booking type">
          {TYPE_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={type === t.value}
              onClick={() => setType(t.value)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
                type === t.value ? "bg-ink text-white" : "border border-border bg-white text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by status"
          className={inputClass}
        >
          <option value="">All statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PENDING">Pending</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="COMPLETED">Completed</option>
        </select>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search PNR or passenger…"
          aria-label="Search bookings"
          className={`${inputClass} w-full lg:max-w-xs`}
        />
      </div>

      {loading ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings found"
          message="No bookings match these filters. Try clearing the status or type filter."
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b, i) => {
            const route = routeOf(b);
            const statusStr = str(pick(b, "status"), "UNKNOWN");
            const cancelled = statusStr.toUpperCase() === "CANCELLED";
            const d = pick(b, "travelDate", "departure", "departureTime", "date");
            return (
              <article
                key={String(b.id ?? i)}
                className="rounded-lg border border-border bg-white p-5 shadow-card"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white ${
                      route === "FLIGHT" ? "bg-blue-600" : "bg-teal"
                    }`}
                    aria-hidden
                  >
                    {route === "FLIGHT" ? "✈" : "▤"}
                  </span>
                  <p className="text-sm font-bold text-ink">
                    {str(pick(b, "trainName", "flightNumber", "airline"))}
                  </p>
                  <Badge tone={route === "FLIGHT" ? "blue" : "teal"}>{route}</Badge>
                  <span className="text-xs font-semibold text-muted">
                    PNR {str(pick(b, "pnr"))}
                  </span>
                  <span className="ml-auto">
                    <StatusBadge status={statusStr} />
                  </span>
                </div>

                {/* Route visual */}
                <div className="mt-4 flex items-center gap-3">
                  <div className="text-center">
                    <p className="text-lg font-bold tracking-tight text-ink">
                      {str(pick(b, "from", "fromCode", "origin"))}
                    </p>
                    <p className="text-[11px] uppercase tracking-wide text-muted">From</p>
                  </div>
                  <div className="relative flex-1">
                    <div className="border-t-2 border-dashed border-teal-500/60" />
                    <span className="absolute -top-[5px] left-0 h-2.5 w-2.5 rounded-full bg-teal" />
                    <span className="absolute -top-[5px] right-0 h-2.5 w-2.5 rounded-full bg-ink" />
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold tracking-tight text-ink">
                      {str(pick(b, "to", "toCode", "destination"))}
                    </p>
                    <p className="text-[11px] uppercase tracking-wide text-muted">To</p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="text-lg font-bold text-ink">
                      {formatINR(num(pick(b, "fare", "amount", "totalFare", "price")))}
                    </p>
                    <p className="text-[11px] uppercase tracking-wide text-muted">Fare</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border pt-3 text-xs text-muted">
                  <span>
                    Passenger <span className="font-semibold text-ink">{displayName(b)}</span>
                  </span>
                  <span>
                    Date <span className="font-semibold text-ink">{d ? formatDate(String(d)) : "—"}</span>
                  </span>
                  <span>
                    Class <span className="font-semibold text-ink">{str(pick(b, "cls", "cabin", "travelClass"))}</span>
                  </span>
                  <span>
                    Payment{" "}
                    <span className="font-semibold text-ink">
                      {str(pick(b, "paymentStatus"), "—")}
                    </span>
                  </span>
                  <span className="ml-auto flex gap-2">
                    <button type="button" onClick={() => void openDetail(b)} className={ghostBtnClass}>
                      View details
                    </button>
                    <button
                      type="button"
                      disabled={cancelled || busyId === String(b.id)}
                      onClick={() => void handleCancel(b)}
                      className={dangerBtnClass}
                    >
                      {busyId === String(b.id) ? "Cancelling…" : "Cancel"}
                    </button>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Pagination page={page} totalPages={totalPages} onPage={setPage} />

      <Modal open={detail !== null} onClose={() => setDetail(null)} title="Booking details">
        {detail ? (
          <div>
            {detailLoading ? <p className="text-sm text-muted">Loading full details…</p> : null}
            <DetailRow label="PNR" value={str(pick(detail, "pnr"))} />
            <DetailRow label="Type" value={routeOf(detail)} />
            <DetailRow
              label="Service"
              value={str(pick(detail, "trainName", "flightNumber", "airline"))}
            />
            <DetailRow label="Passenger" value={displayName(detail)} />
            <DetailRow
              label="Route"
              value={`${str(pick(detail, "from", "fromCode"))} → ${str(pick(detail, "to", "toCode"))}`}
            />
            <DetailRow
              label="Class / cabin"
              value={str(pick(detail, "cls", "cabin", "travelClass"))}
            />
            <DetailRow
              label="Fare"
              value={formatINR(num(pick(detail, "fare", "amount", "totalFare", "price")))}
            />
            <DetailRow label="Status" value={<StatusBadge status={str(pick(detail, "status"), "UNKNOWN")} />} />
            <DetailRow
              label="Payment"
              value={<StatusBadge status={str(pick(detail, "paymentStatus"), "UNKNOWN")} />}
            />
            {pick(detail, "passengers") && Array.isArray(pick(detail, "passengers")) ? (
              <div className="mt-3">
                <p className="mb-2 text-sm font-semibold text-ink">Passengers</p>
                <ul className="list-inside list-disc text-sm text-muted">
                  {(pick(detail, "passengers") as Array<Record<string, unknown>>).map((p, i) => (
                    <li key={i}>
                      {str(pick(p, "name"))}
                      {pick(p, "age") ? `, ${String(pick(p, "age"))} yrs` : ""}
                      {pick(p, "berth") || pick(p, "seat") ? ` — ${str(pick(p, "berth", "seat"))}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={str(pick(detail, "status")).toUpperCase() === "CANCELLED"}
                onClick={() => void handleCancel(detail)}
                className={dangerBtnClass}
              >
                Cancel booking
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
