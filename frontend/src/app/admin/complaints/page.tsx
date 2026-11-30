"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";
import {
  fetchComplaints,
  updateComplaint,
  str,
  pick,
  displayName,
  type Complaint,
} from "@/components/admin/api";
import {
  TableSkeleton,
  EmptyState,
  ErrorState,
  Pagination,
  StatusBadge,
  inputClass,
  primaryBtnClass,
  ghostBtnClass,
  dangerBtnClass,
} from "@/components/admin/ui";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;
const STATUS_FILTERS = ["", "OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED"] as const;

/**
 * COMPLAINTS layout — "Support inbox": master-detail split. The complaint
 * list on the left, the selected complaint with its reply thread and
 * respond/escalate/resolve actions on the right. No table.
 */
export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<Complaint | null>(null);
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchComplaints({
        page,
        size: PAGE_SIZE,
        status: status || undefined,
      });
      setComplaints(res.items);
      setTotalPages(res.totalPages);
      setSelected((prev) => {
        if (!prev) return res.items[0] ?? null;
        return res.items.find((c) => String(c.id) === String(prev.id)) ?? res.items[0] ?? null;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load complaints.");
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

  useEffect(() => {
    setResponse(str(pick(selected, "adminResponse"), ""));
  }, [selected?.id]);

  async function act(body: { status?: string; adminResponse?: string }, successMsg: string) {
    if (!selected) return;
    setBusy(true);
    setNotice("");
    try {
      await updateComplaint(selected.id, body);
      setSelected((prev) => (prev ? { ...prev, ...body } : prev));
      setComplaints((prev) =>
        prev.map((c) => (String(c.id) === String(selected.id) ? { ...c, ...body } : c)),
      );
      setNotice(successMsg);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  const openCount = complaints.filter((c) =>
    ["OPEN", "IN_PROGRESS", "ESCALATED"].includes(str(pick(c, "status"), "").toUpperCase()),
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Complaints</h1>
          <p className="mt-1 text-sm text-muted">
            Passenger complaints, answered in one place. {openCount} open on this page.
          </p>
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter complaints by status"
          className={inputClass}
        >
          <option value="">All statuses</option>
          {STATUS_FILTERS.slice(1).map((s) => (
            <option key={s} value={s}>
              {s.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </div>

      {notice ? (
        <p className="rounded-md border border-border bg-white px-4 py-3 text-sm text-ink" role="status">
          {notice}
        </p>
      ) : null}

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No complaints here"
          message={
            status
              ? `No complaints with status ${status}. Try another filter.`
              : "No complaints have been registered yet. New passenger complaints will land in this inbox."
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-5">
          {/* Inbox list */}
          <div className="space-y-2 lg:col-span-2" role="listbox" aria-label="Complaints">
            {complaints.map((c) => {
              const active = selected && String(selected.id) === String(c.id);
              return (
                <button
                  key={String(c.id)}
                  type="button"
                  role="option"
                  aria-selected={active ?? false}
                  onClick={() => setSelected(c)}
                  className={cn(
                    "w-full rounded-lg border bg-white p-4 text-left shadow-card",
                    active ? "border-teal ring-2 ring-teal-100" : "border-border hover:border-teal-500",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-ink">
                      {str(pick(c, "number")) || `#${String(c.id)}`}
                    </span>
                    <StatusBadge status={str(pick(c, "status"), "OPEN")} />
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-ink">
                    {str(pick(c, "subject", "category"))}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">
                    {str(pick(c, "description"))}
                  </p>
                  <p className="mt-2 text-xs text-muted">
                    {displayName(c)} · {str(pick(c, "category"))}
                    {c.createdAt ? ` · ${formatDate(c.createdAt)}` : ""}
                  </p>
                </button>
              );
            })}
            <Pagination page={page} totalPages={totalPages} onPage={setPage} />
          </div>

          {/* Detail + reply panel */}
          <section className="rounded-lg border border-border bg-white p-5 shadow-card lg:col-span-3">
            {selected ? (
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold tracking-tight text-ink">
                    {str(pick(selected, "number")) || `#${String(selected.id)}`}
                  </h2>
                  <StatusBadge status={str(pick(selected, "status"), "OPEN")} />
                  <span className="ml-auto text-xs text-muted">
                    {selected.createdAt ? formatDate(selected.createdAt) : ""}
                  </span>
                </div>
                <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                  <div className="flex gap-3">
                    <dt className="w-24 shrink-0 text-muted">Passenger</dt>
                    <dd className="font-medium text-ink">{displayName(selected)}</dd>
                  </div>
                  <div className="flex gap-3">
                    <dt className="w-24 shrink-0 text-muted">Category</dt>
                    <dd className="font-medium text-ink">{str(pick(selected, "category"))}</dd>
                  </div>
                  <div className="flex gap-3">
                    <dt className="w-24 shrink-0 text-muted">Subject</dt>
                    <dd className="font-medium text-ink">
                      {str(pick(selected, "subject", "category"))}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 rounded-md bg-paper p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Passenger&apos;s complaint
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-ink">
                    {str(pick(selected, "description"))}
                  </p>
                </div>

                {pick(selected, "adminResponse") ? (
                  <div className="mt-4 rounded-md border border-teal-100 bg-teal-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                      Admin response
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-ink">
                      {str(pick(selected, "adminResponse"))}
                    </p>
                  </div>
                ) : null}

                <label htmlFor="admin-response" className="mt-5 block text-sm font-semibold text-ink">
                  Reply to passenger
                </label>
                <textarea
                  id="admin-response"
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  rows={4}
                  placeholder="Write a clear, helpful response — what happened, what you are doing about it, and by when."
                  className={`${inputClass} mt-2 w-full resize-y`}
                />
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy || !response.trim()}
                    onClick={() =>
                      void act(
                        { adminResponse: response.trim(), status: "IN_PROGRESS" },
                        "Response saved and complaint marked in progress.",
                      )
                    }
                    className={primaryBtnClass}
                  >
                    {busy ? "Saving…" : "Send response"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void act({ status: "ESCALATED" }, "Complaint escalated.")
                    }
                    className={ghostBtnClass}
                  >
                    Escalate
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void act({ status: "RESOLVED" }, "Complaint marked resolved.")
                    }
                    className={dangerBtnClass}
                  >
                    Mark resolved
                  </button>
                </div>
                <p className="mt-3 text-xs text-muted">
                  Replies and status changes call PUT /api/admin/complaints/{"{id}"} (SPEC.md).
                </p>
              </div>
            ) : (
              <EmptyState
                title="Select a complaint"
                message="Choose a complaint from the inbox to read it and reply."
              />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
