"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, fmtDate, type TravelGroup } from "../../components/support/client";
import {
  Card,
  EmptyState,
  ErrorState,
  Field,
  PageHeader,
  SkeletonList,
  Spinner,
  btnDark,
  btnOutline,
  btnPrimary,
  inputCls,
} from "../../components/support/ui";

/* LAYOUT: "group card grid" — a create-group form that opens inline at the top,
   then a 2-column grid of group cards with avatar stacks (initial circles),
   trip summary and an expandable member list with add-member inline.
   Card-grid rhythm, unlike the planner meter or timeline spine. */

const LOCAL_KEY = "tripora_groups_local";

function loadLocal(): TravelGroup[] {
  try {
    return JSON.parse(window.localStorage.getItem(LOCAL_KEY) || "[]") as TravelGroup[];
  } catch {
    return [];
  }
}

function saveLocal(groups: TravelGroup[]) {
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(groups));
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const AVATAR_BG = ["bg-[#0E7490]", "bg-[#0A1E2E]", "bg-amber-500", "bg-emerald-600", "bg-rose-500", "bg-indigo-600"];

export default function GroupsPage() {
  const [groups, setGroups] = useState<TravelGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [usingLocal, setUsingLocal] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [tripLabel, setTripLabel] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");
  const [creating, setCreating] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<TravelGroup[] | { groups: TravelGroup[] }>("/groups");
      const list = Array.isArray(data) ? data : data.groups || [];
      setGroups(list);
      setUsingLocal(false);
    } catch {
      const local = loadLocal();
      setGroups(local);
      setUsingLocal(true);
      if (local.length === 0) setError("Could not reach the groups service. Groups you create will be saved on this device.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function persist(next: TravelGroup[]) {
    setGroups(next);
    if (usingLocal) saveLocal(next);
  }

  async function createGroup() {
    if (!name.trim()) {
      setNotice("Give the group a name — e.g. “Sharma family” or “College trip”.");
      return;
    }
    setCreating(true);
    setNotice("");
    const payload = { name: name.trim(), tripLabel: tripLabel.trim() || undefined, from: from.trim() || undefined, to: to.trim() || undefined, date: date || undefined };
    try {
      if (usingLocal) {
        const g: TravelGroup = { id: `local-${Date.now()}`, name: payload.name, tripLabel: payload.tripLabel, from: payload.from, to: payload.to, date: payload.date, members: [] };
        persist([...groups, g]);
      } else {
        const created = await apiPost<TravelGroup>("/groups", payload);
        setGroups((gs) => [...gs, created]);
      }
      setName("");
      setTripLabel("");
      setFrom("");
      setTo("");
      setDate("");
      setShowCreate(false);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not create the group.");
    } finally {
      setCreating(false);
    }
  }

  async function addMember(group: TravelGroup) {
    if (!memberName.trim()) {
      setNotice("Enter the traveller's name.");
      return;
    }
    setAddingMember(true);
    setNotice("");
    const member = { name: memberName.trim(), email: memberEmail.trim() || undefined };
    try {
      if (usingLocal) {
        persist(groups.map((g) => (g.id === group.id ? { ...g, members: [...g.members, { ...member, id: `m-${Date.now()}` }] } : g)));
      } else {
        await apiPost(`/groups/${group.id}/members`, member);
        setGroups((gs) => gs.map((g) => (g.id === group.id ? { ...g, members: [...g.members, member] } : g)));
      }
      setMemberName("");
      setMemberEmail("");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not add the traveller.");
    } finally {
      setAddingMember(false);
    }
  }

  const totalTravellers = useMemo(() => groups.reduce((s, g) => s + g.members.length, 0), [groups]);

  return (
    <main className="mx-auto max-w-5xl bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          title="Group travel"
          subtitle="Travel together, plan together — one shared trip, one list of travellers, no more booking the same journey five times in five chats."
        />
        <button onClick={() => setShowCreate(!showCreate)} className={btnPrimary}>
          {showCreate ? "Close form" : "+ Create a group"}
        </button>
      </div>

      {usingLocal ? (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          Groups service is unreachable right now, so groups are saved on this device only.
        </p>
      ) : null}
      {notice ? <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{notice}</p> : null}

      {showCreate ? (
        <Card className="mb-6 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-[#0A1E2E]">Create a travel group</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Group name">
              <input className={inputCls} placeholder="e.g. Sharma family trip" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Trip (optional)">
              <input className={inputCls} placeholder="e.g. Delhi → Jaipur weekend" value={tripLabel} onChange={(e) => setTripLabel(e.target.value)} />
            </Field>
            <Field label="From (optional)">
              <input className={inputCls} placeholder="e.g. New Delhi" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label="To (optional)">
              <input className={inputCls} placeholder="e.g. Jaipur" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
            <Field label="Travel date (optional)">
              <input className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
          </div>
          <div className="mt-4 flex gap-3">
            <button onClick={createGroup} disabled={creating} className={btnDark}>
              {creating ? <Spinner /> : null} Create group
            </button>
            <button onClick={() => setShowCreate(false)} className={btnOutline}>
              Cancel
            </button>
          </div>
        </Card>
      ) : null}

      {loading ? (
        <SkeletonList rows={3} />
      ) : error && groups.length === 0 ? (
        <ErrorState message={error} onRetry={load} />
      ) : groups.length === 0 ? (
        <EmptyState
          title="No groups yet"
          description="Create your first group — family, friends, colleagues — add the travellers, and everyone sees the same trip plan."
          action={
            <button onClick={() => setShowCreate(true)} className={btnDark}>
              Create your first group
            </button>
          }
        />
      ) : (
        <div>
          <p className="mb-4 text-sm text-slate-500">
            {groups.length} group{groups.length === 1 ? "" : "s"} · {totalTravellers} traveller{totalTravellers === 1 ? "" : "s"} in total
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {groups.map((g) => {
              const open = expanded === g.id;
              return (
                <Card key={g.id} className="flex flex-col p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-[#0A1E2E]">{g.name}</h2>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {g.tripLabel || (g.from && g.to ? `${g.from} → ${g.to}` : "No trip set yet")}
                      </p>
                      {g.date ? <p className="mt-0.5 text-xs text-slate-400">{fmtDate(g.date)}</p> : null}
                    </div>
                    <span className="shrink-0 rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-bold text-[#0E7490]">
                      {g.members.length} traveller{g.members.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {/* avatar stack */}
                  <div className="mt-4 flex items-center">
                    {g.members.length === 0 ? (
                      <p className="text-sm text-slate-400">No travellers added yet.</p>
                    ) : (
                      <div className="flex -space-x-2">
                        {g.members.slice(0, 6).map((m, i) => (
                          <span
                            key={m.id || m.name}
                            title={m.name}
                            className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white ${AVATAR_BG[i % AVATAR_BG.length]}`}
                          >
                            {initials(m.name)}
                          </span>
                        ))}
                        {g.members.length > 6 ? (
                          <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-xs font-bold text-slate-600">
                            +{g.members.length - 6}
                          </span>
                        ) : null}
                      </div>
                    )}
                    <span className="ml-3 truncate text-sm text-slate-500">
                      {g.members.map((m) => m.name).join(", ") || ""}
                    </span>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <button onClick={() => setExpanded(open ? null : g.id)} className="text-sm font-semibold text-[#0E7490] hover:underline">
                      {open ? "Hide travellers" : "Manage travellers →"}
                    </button>
                    {open ? (
                      <div className="mt-3">
                        <ul className="space-y-2">
                          {g.members.map((m) => (
                            <li key={m.id || m.name} className="flex items-center gap-2.5 rounded-lg bg-[#FAF7F2] px-3 py-2 text-sm">
                              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${AVATAR_BG[0]}`}>
                                {initials(m.name)}
                              </span>
                              <span className="font-medium text-[#0A1E2E]">{m.name}</span>
                              {m.email ? <span className="truncate text-xs text-slate-500">{m.email}</span> : null}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                          <input className={inputCls} placeholder="Traveller name" value={memberName} onChange={(e) => setMemberName(e.target.value)} />
                          <input className={inputCls} placeholder="Email (optional)" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} />
                          <button onClick={() => addMember(g)} disabled={addingMember} className={btnPrimary}>
                            {addingMember ? <Spinner /> : null} Add
                          </button>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-400">
                          Everyone in the group sees the same trip. Bookings themselves stay per person — add each traveller as a
                          saved passenger when you book.
                        </p>
                      </div>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </main>
  );
}
