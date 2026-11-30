"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatINR, formatDate } from "@/lib/utils";
import {
  fetchPayments,
  num,
  str,
  pick,
  displayName,
  type Payment,
} from "@/components/admin/api";
import {
  TableSkeleton,
  EmptyState,
  ErrorState,
  Pagination,
  StatusBadge,
  Badge,
  inputClass,
} from "@/components/admin/ui";

/**
 * PAYMENTS layout — "Ledger": a summary strip computed from the loaded
 * payments, then compact ledger rows with a left status rail. No table —
 * deliberately different from every other page.
 */
const PAGE_SIZE = 20;

function isSuccess(status: string): boolean {
  return ["PAID", "SUCCESS", "COMPLETED", "CAPTURED"].includes(status.toUpperCase());
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchPayments({ page, size: PAGE_SIZE, status: status || undefined });
      setPayments(res.items);
      setTotalPages(res.totalPages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load payments.");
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

  const summary = useMemo(() => {
    const successful = payments.filter((p) => isSuccess(str(pick(p, "status"), "")));
    const collected = successful.reduce((s, p) => s + num(pick(p, "amount")), 0);
    const failed = payments.filter((p) =>
      ["FAILED", "REFUNDED"].includes(str(pick(p, "status"), "").toUpperCase()),
    );
    return {
      collected,
      successCount: successful.length,
      failedCount: failed.length,
      total: payments.length,
    };
  }, [payments]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Payments</h1>
          <p className="mt-1 text-sm text-muted">
            Every payment attempt against a booking. Razorpay test mode — no real money moves.
          </p>
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter payments by status"
          className={inputClass}
        >
          <option value="">All statuses</option>
          <option value="PAID">Paid</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorState
          message={`${error} (Endpoint: GET /api/admin/payments — if the backend has not implemented it yet, this page stays empty rather than showing invented payments.)`}
          onRetry={load}
        />
      ) : payments.length === 0 ? (
        <EmptyState
          title="No payments found"
          message="No payments match this filter. Successful demo payments will appear here once users complete a checkout."
        />
      ) : (
        <>
          {/* Summary strip — computed from the loaded payments only */}
          <div className="grid gap-4 rounded-lg border border-border bg-white p-5 shadow-card sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Collected (loaded page)
              </p>
              <p className="mt-1 text-2xl font-bold text-ink">{formatINR(summary.collected)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Successful
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">
                {summary.successCount} <span className="text-sm font-medium text-muted">of {summary.total}</span>
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Failed / refunded
              </p>
              <p className="mt-1 text-2xl font-bold text-red-700">{summary.failedCount}</p>
            </div>
          </div>

          {/* Ledger rows */}
          <ol className="space-y-2">
            {payments.map((p, i) => {
              const statusStr = str(pick(p, "status"), "UNKNOWN");
              const ok = isSuccess(statusStr);
              return (
                <li
                  key={String(p.id ?? i)}
                  className={`flex items-center gap-4 rounded-lg border bg-white px-4 py-3 shadow-card ${
                    ok ? "border-l-4 border-l-emerald-500" : "border-l-4 border-l-red-400"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {str(pick(p, "transactionId")) || `#${String(p.id)}`}
                      <span className="ml-2 font-normal text-muted">
                        {str(pick(p, "bookingType"), "Booking")} · PNR {str(pick(p, "pnr"))}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {displayName(p)} · {str(pick(p, "method"), "—")}
                      {p.createdAt ? ` · ${formatDate(p.createdAt)}` : ""}
                    </p>
                  </div>
                  <Badge tone={ok ? "green" : statusStr.toUpperCase() === "PENDING" ? "amber" : "red"}>
                    {statusStr}
                  </Badge>
                  <p className="w-24 shrink-0 text-right text-sm font-bold text-ink">
                    {formatINR(num(pick(p, "amount")))}
                  </p>
                  <span className="hidden shrink-0 sm:block">
                    <StatusBadge status={statusStr} />
                  </span>
                </li>
              );
            })}
          </ol>
          <Pagination page={page} totalPages={totalPages} onPage={setPage} />
        </>
      )}
    </div>
  );
}
