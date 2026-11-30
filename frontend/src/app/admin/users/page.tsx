"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";
import {
  fetchUsers,
  setUserEnabled,
  str,
  type AdminUser,
} from "@/components/admin/api";
import {
  TableSkeleton,
  EmptyState,
  ErrorState,
  Pagination,
  Badge,
  inputClass,
  ghostBtnClass,
} from "@/components/admin/ui";

const PAGE_SIZE = 12;

/**
 * USERS layout — "Directory rows": a single-column list of horizontal rows
 * (initials avatar left, name/email middle, role + status + joined date,
 * enable/disable action right). No card grid — deliberately different from
 * the travellers person-card grid.
 */
function initials(name?: string, email?: string): string {
  const base = (name || email || "?").trim();
  const parts = base.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return base.slice(0, 2).toUpperCase();
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchUsers({ page, size: PAGE_SIZE, search: debouncedSearch || undefined });
      setUsers(res.items);
      setTotalPages(res.totalPages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleEnabled(u: AdminUser) {
    const next = !(u.enabled !== false);
    const label = next ? "enable" : "disable";
    if (!window.confirm(`Are you sure you want to ${label} ${u.email || "this user"}?`)) return;
    setBusyId(String(u.id));
    setNotice("");
    try {
      await setUserEnabled(u.id, next);
      setUsers((prev) =>
        prev.map((x) => (String(x.id) === String(u.id) ? { ...x, enabled: next } : x)),
      );
      setNotice(`${u.email || "User"} ${next ? "enabled" : "disabled"}.`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : `Failed to ${label} user.`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Users</h1>
          <p className="mt-1 text-sm text-muted">
            All registered accounts. Disabling a user blocks their sign-in; it does not delete
            their bookings.
          </p>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email…"
          aria-label="Search users"
          className={`${inputClass} w-full sm:max-w-xs`}
        />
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
      ) : users.length === 0 ? (
        <EmptyState
          title="No users found"
          message={
            debouncedSearch
              ? "No account matches that search. Try a different name or email."
              : "No users are registered yet."
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-white shadow-card">
          {users.map((u) => {
            const enabled = u.enabled !== false;
            const isAdmin = u.role === "ADMIN";
            return (
              <li
                key={String(u.id)}
                className={`flex flex-wrap items-center gap-3 px-4 py-3.5 sm:flex-nowrap sm:gap-4 sm:px-5 ${
                  enabled ? "" : "bg-red-50/60"
                }`}
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${
                    isAdmin ? "bg-ink" : "bg-teal"
                  }`}
                  aria-hidden
                >
                  {initials(u.name, u.email)}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-bold text-ink">{str(u.name)}</h2>
                  <p className="truncate text-xs text-muted">{str(u.email)}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    Joined {u.createdAt ? formatDate(u.createdAt) : "—"}
                    {" · "}
                    Email verified: {u.emailVerified ? "Yes" : "No"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone={isAdmin ? "blue" : "slate"}>{str(u.role, "USER")}</Badge>
                  <span
                    className={`text-xs font-semibold ${enabled ? "text-emerald-700" : "text-red-700"}`}
                  >
                    {enabled ? "Active" : "Disabled"}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={busyId === String(u.id) || isAdmin}
                  onClick={() => void toggleEnabled(u)}
                  title={isAdmin ? "Admin accounts cannot be disabled here" : undefined}
                  className={`${ghostBtnClass} w-full sm:w-auto`}
                >
                  {busyId === String(u.id) ? "Saving…" : enabled ? "Disable" : "Enable"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination page={page} totalPages={totalPages} onPage={setPage} />
    </div>
  );
}
