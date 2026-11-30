"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";
import {
  fetchAuditLogs,
  str,
  pick,
  type AuditLog,
} from "@/components/admin/api";
import {
  TableSkeleton,
  EmptyState,
  ErrorState,
  Pagination,
  Badge,
} from "@/components/admin/ui";

/**
 * AUDIT LOGS layout — "Timeline feed": a vertical chronological feed with a
 * rail and dots, one entry per action. No table — deliberately different
 * from every other page.
 */
const PAGE_SIZE = 25;

function actionTone(action: string): "green" | "amber" | "red" | "slate" | "blue" {
  const a = action.toUpperCase();
  if (a.includes("DELETE") || a.includes("REJECT") || a.includes("CANCEL")) return "red";
  if (a.includes("APPROVE") || a.includes("CREATE") || a.includes("RESOLVE")) return "green";
  if (a.includes("ESCALAT") || a.includes("DISABLE") || a.includes("UPDATE")) return "amber";
  if (a.includes("LOGIN") || a.includes("AUTH")) return "blue";
  return "slate";
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAuditLogs({ page, size: PAGE_SIZE });
      setLogs(res.items);
      setTotalPages(res.totalPages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Audit logs</h1>
        <p className="mt-1 text-sm text-muted">
          Every admin action, newest first. This trail is append-only — nothing here can be
          edited or deleted from the panel.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : logs.length === 0 ? (
        <EmptyState
          title="No audit entries yet"
          message="Admin actions (user changes, booking cancellations, refund decisions, complaint replies) are recorded here automatically."
        />
      ) : (
        <ol className="relative space-y-0 border-l-2 border-border pl-6">
          {logs.map((log, i) => {
            const action = str(pick(log, "action"));
            return (
              <li key={String(log.id ?? i)} className="relative pb-6 last:pb-0">
                <span
                  className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center"
                  aria-hidden
                >
                  <span className="h-3 w-3 rounded-full bg-teal ring-4 ring-paper" />
                </span>
                <article className="rounded-lg border border-border bg-white p-4 shadow-card">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={actionTone(action)}>{action}</Badge>
                    <span className="text-xs font-semibold text-muted">
                      {str(pick(log, "entityType"))}
                      {pick(log, "entityId") ? ` #${String(pick(log, "entityId"))}` : ""}
                    </span>
                    <span className="ml-auto text-xs text-muted">
                      {log.createdAt ? formatDate(log.createdAt) : ""}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink">
                    {str(pick(log, "details", "description"), "—")}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    By {str(pick(log, "actor", "actorEmail"), "system")}
                  </p>
                </article>
              </li>
            );
          })}
        </ol>
      )}
      <Pagination page={page} totalPages={totalPages} onPage={setPage} />
    </div>
  );
}
