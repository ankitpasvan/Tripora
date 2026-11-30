"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatINR, formatDate } from "@/lib/utils";
import {
  fetchRefunds,
  updateRefund,
  num,
  str,
  pick,
  displayName,
  type Refund,
} from "@/components/admin/api";
import {
  TableSkeleton,
  EmptyState,
  ErrorState,
  Pagination,
  StatusBadge,
  inputClass,
  primaryBtnClass,
  dangerBtnClass,
} from "@/components/admin/ui";

/**
 * REFUNDS layout — "Decision queue": each refund is a decision card with a
 * big amount, the reason front and centre, and approve / reject with a note
 * inline. No table — deliberately different from every other page.
 */
const PAGE_SIZE = 10;

export default function AdminRefundsPage() {
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchRefunds({ page, size: PAGE_SIZE, status: status || undefined });
      setRefunds(res.items);
      setTotalPages(res.totalPages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load refunds.");
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(0);
  }, [status]);

  const pending = useMemo(
    () =>
      refunds.filter((r) => str(pick(r, "status"), "PENDING").toUpperCase() === "PENDING"),
    [refunds],
  );
  const pendingAmount = useMemo(
    () => pending.reduce((sum, r) => sum + num(pick(r, "amount")), 0),
    [pending],
  );

  async function decide(r: Refund, decision: "APPROVED" | "REJECTED") {
    const note = (notes[String(r.id)] || "").trim();
    if (decision === "REJECTED" && !note) {
      setNotice("A note is required when rejecting a refund.");
      return;
    }
    if (
      !window.confirm(
        `${decision === "APPROVED" ? "Approve" : "Reject"} refund of ${formatINR(num(pick(r, "amount")))} for PNR ${str(pick(r, "pnr"))}?`,
      )
    )
      return;
    setBusyId(String(r.id));
    setNotice("");
    try {
      await updateRefund(r.id, { status: decision, note: note || undefined });
      setRefunds((prev) =>
        prev.map((x) =>
          String(x.id) === String(r.id) ? { ...x, status: decision, note } : x,
        ),
      );
      setNotice(`Refund ${decision === "APPROVED" ? "approved" : "rejected"}.`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Failed to update refund.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Refunds</h1>
        <p className="mt-1 text-sm text-muted">
          Cancellation refunds, decided one at a time. Approved refunds are processed back to
          the original payment method; rejected ones need a note for the passenger.
        </p>
      </div>

      {notice ? (
        <p className="rounded-md border border-border bg-white px-4 py-3 text-sm text-ink" role="status">
          {notice}
        </p>
      ) : null}

      {/* Decision summary strip — computed from real loaded data only */}
      <div className="flex flex-wrap gap-4 rounded-lg border border-border bg-white p-5 shadow-card">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Pending on this page
          </p>
          <p className="mt-1 text-2xl font-bold text-ink">{pending.length}</p>
        </div>
        <div className="border-l border-border pl-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Pending amount
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{formatINR(pendingAmount)}</p>
        </div>
        <div className="ml-auto flex items-center">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter refunds by status"
            className={inputClass}
          >
            <option value="">All refunds</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="PROCESSED">Processed</option>
          </select>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : refunds.length === 0 ? (
        <EmptyState
          title="No refunds in this queue"
          message={
            status
              ? `No refunds with status ${status}. Try another filter.`
              : "No refunds have been raised yet. Cancellations that qualify for a refund will appear here."
          }
        />
      ) : (
        <div className="space-y-4">
          {refunds.map((r) => {
            const statusStr = str(pick(r, "status"), "PENDING");
            const isPending = statusStr.toUpperCase() === "PENDING";
            const amount = num(pick(r, "amount"));
            return (
              <article
                key={String(r.id)}
                className={`rounded-lg border bg-white p-5 shadow-card ${
                  isPending ? "border-amber-100" : "border-border"
                }`}
              >
                <div className="flex flex-wrap items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-2xl font-bold tracking-tight text-ink">
                        {formatINR(amount)}
                      </p>
                      <StatusBadge status={statusStr} />
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {str(pick(r, "bookingType"), "Booking")} · PNR{" "}
                      <span className="font-semibold text-ink">{str(pick(r, "pnr"))}</span> ·{" "}
                      {displayName(r)}
                      {r.createdAt ? ` · ${formatDate(r.createdAt)}` : ""}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-ink">
                      <span className="font-semibold">Reason: </span>
                      {str(pick(r, "reason"), "Cancellation refund")}
                    </p>
                    {pick(r, "note", "adminNote") ? (
                      <p className="mt-1 text-sm text-muted">
                        <span className="font-semibold text-ink">Admin note: </span>
                        {str(pick(r, "note", "adminNote"))}
                      </p>
                    ) : null}
                  </div>
                </div>

                {isPending ? (
                  <div className="mt-4 border-t border-border pt-4">
                    <label
                      htmlFor={`note-${String(r.id)}`}
                      className="text-xs font-semibold uppercase tracking-wide text-muted"
                    >
                      Decision note {`(required to reject)`}
                    </label>
                    <input
                      id={`note-${String(r.id)}`}
                      type="text"
                      value={notes[String(r.id)] || ""}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [String(r.id)]: e.target.value }))
                      }
                      placeholder="e.g. Approved — refund to original UPI within 3–5 days"
                      className={`${inputClass} mt-2 w-full`}
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === String(r.id)}
                        onClick={() => void decide(r, "APPROVED")}
                        className={primaryBtnClass}
                      >
                        {busyId === String(r.id) ? "Saving…" : "Approve refund"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === String(r.id)}
                        onClick={() => void decide(r, "REJECTED")}
                        className={dangerBtnClass}
                      >
                        Reject with note
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
      <Pagination page={page} totalPages={totalPages} onPage={setPage} />
      <p className="text-xs text-muted">
        Decisions call PUT /api/admin/refunds/{"{id}"} {"{status, note}"}. If that endpoint is
        not implemented yet, the decision fails with a clear error instead of pretending to work.
      </p>
    </div>
  );
}
