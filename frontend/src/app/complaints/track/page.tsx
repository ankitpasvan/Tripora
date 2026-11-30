"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiGet, apiPost, fmtDateTime, type Complaint } from "../../../components/support/client";
import { Badge, Card, EmptyState, ErrorState, Spinner, btnDark, btnOutline } from "../../../components/support/ui";
import { StatusTimeline } from "../../../components/support/SupportComponents";

/* LAYOUT: "case dossier" — a 4-tile fact strip (number / category / status /
   filed), then a two-column dossier: vertical timeline left, admin responses +
   escalation right. Distinct from /complaints/new (split form) and /complaints (hub). */

const STATUS_STEPS = ["OPEN", "IN_PROGRESS", "RESOLVED"];

function statusIndex(s: string): number {
  const u = s.toUpperCase();
  if (u === "RESOLVED" || u === "CLOSED") return 2;
  if (u === "IN_PROGRESS" || u === "ESCALATED") return 1;
  return 0;
}

function statusTone(s: string): "green" | "amber" | "red" | "teal" {
  const u = s.toUpperCase();
  if (u === "RESOLVED" || u === "CLOSED") return "green";
  if (u === "ESCALATED") return "red";
  if (u === "IN_PROGRESS") return "amber";
  return "teal";
}

function TrackInner() {
  const params = useSearchParams();
  const [no, setNo] = useState(params.get("no") || "");
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [notice, setNotice] = useState("");

  const lookup = useCallback(async (n: string) => {
    const clean = n.trim();
    if (!clean) {
      setError("Enter your complaint number.");
      return;
    }
    setLoading(true);
    setError("");
    setSearched(true);
    try {
      const data = await apiGet<Complaint>(`/complaints/${encodeURIComponent(clean)}`);
      setComplaint(data);
    } catch (e) {
      setComplaint(null);
      setError(e instanceof Error ? e.message : "Could not find this complaint.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const pre = params.get("no");
    if (pre) lookup(pre);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function escalate() {
    if (!complaint) return;
    setEscalating(true);
    setNotice("");
    try {
      const updated = await apiPost<Complaint>(`/complaints/${encodeURIComponent(complaint.complaintNo)}/escalate`, {});
      setComplaint(updated);
      setNotice("Escalated. A senior support member will take over your complaint.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not escalate. Please try again.");
    } finally {
      setEscalating(false);
    }
  }

  const idx = complaint ? statusIndex(complaint.status) : 0;

  return (
    <main className="mx-auto max-w-5xl bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0A1E2E] sm:text-3xl">Track your complaint</h1>
          <p className="mt-1 text-sm text-slate-600">Status, admin responses and escalation — all on one page.</p>
        </div>
        <Link href="/complaints/new" className={btnOutline}>
          File a new complaint
        </Link>
      </div>

      {/* lookup bar */}
      <div className="mt-6 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:p-2 sm:pl-4">
        <input
          className="flex-1 rounded-lg px-1 py-2.5 text-sm text-[#0A1E2E] outline-none placeholder:text-slate-400"
          placeholder="Complaint number, e.g. TPC-1001"
          value={no}
          onChange={(e) => setNo(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") lookup(no);
          }}
        />
        <button onClick={() => lookup(no)} disabled={loading} className={btnDark}>
          {loading ? <Spinner /> : null} Look up
        </button>
      </div>

      {notice ? (
        <div className="mt-4 rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-[#0E7490]">{notice}</div>
      ) : null}

      <div className="mt-5">
        {loading ? (
          <Card className="p-6">
            <div className="h-5 w-1/2 animate-pulse rounded bg-slate-200" />
            <div className="mt-4 h-4 w-full animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-slate-200" />
          </Card>
        ) : error ? (
          <ErrorState message={error} onRetry={() => lookup(no)} />
        ) : complaint ? (
          <div>
            {/* fact strip */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                ["Complaint no.", complaint.complaintNo],
                ["Category", complaint.category.replaceAll("_", " ")],
                ["Filed", complaint.createdAt ? fmtDateTime(complaint.createdAt) : "—"],
                ["Last update", complaint.updatedAt ? fmtDateTime(complaint.updatedAt) : "—"],
              ].map(([label, value]) => (
                <Card key={label} className="px-4 py-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                  <p className="mt-1 break-words text-sm font-bold text-[#0A1E2E]">{value}</p>
                </Card>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm text-slate-600">Status:</span>
              <Badge tone={statusTone(complaint.status)}>{complaint.status.replaceAll("_", " ")}</Badge>
              {complaint.escalated ? <Badge tone="red">Escalated</Badge> : null}
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              <Card className="p-5 sm:p-6">
                <h2 className="text-base font-bold text-[#0A1E2E]">{complaint.subject}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{complaint.description}</p>
                {complaint.bookingRef ? (
                  <p className="mt-3 text-sm text-slate-500">
                    Booking reference: <span className="font-medium text-[#0A1E2E]">{complaint.bookingRef}</span>
                  </p>
                ) : null}
                <div className="mt-5 border-t border-slate-100 pt-5">
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">Progress</h3>
                  <StatusTimeline
                    currentIndex={idx}
                    steps={[
                      { label: "Complaint received", detail: "We have your complaint and a reference number was issued." },
                      {
                        label: "Under review",
                        detail: "Support is investigating with the train, flight or restaurant team.",
                      },
                      {
                        label: "Resolved",
                        detail: "A final response is shared here. You can still escalate if you disagree.",
                      },
                    ]}
                  />
                </div>
              </Card>

              <div className="space-y-4">
                <Card className="p-5 sm:p-6">
                  <h3 className="text-base font-bold text-[#0A1E2E]">Responses from support</h3>
                  {complaint.responses && complaint.responses.length > 0 ? (
                    <ul className="mt-4 space-y-3">
                      {complaint.responses.map((r, i) => (
                        <li key={i} className="rounded-lg bg-[#FAF7F2] p-3.5">
                          <p className="text-sm leading-relaxed text-slate-700">{r.message}</p>
                          <p className="mt-1.5 text-xs text-slate-400">
                            {r.by || "Tripora Support"}
                            {r.at ? ` · ${fmtDateTime(r.at)}` : ""}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm leading-relaxed text-slate-500">
                      No response yet. Our team usually replies within 24 hours — check back here, or escalate if it has been
                      longer.
                    </p>
                  )}
                </Card>
                <Card className="border-amber-200 bg-amber-50/70 p-5">
                  <h3 className="text-base font-bold text-amber-900">Not satisfied with the response?</h3>
                  <p className="mt-1 text-sm leading-relaxed text-amber-800">
                    Escalate and a senior support member takes over. Escalation does not close your complaint — it stays open
                    until you are satisfied or a final decision is shared.
                  </p>
                  <button
                    onClick={escalate}
                    disabled={escalating || complaint.status.toUpperCase() === "RESOLVED" || complaint.escalated}
                    className="mt-3 inline-flex items-center justify-center rounded-lg bg-[#0A1E2E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14334a] disabled:opacity-50"
                  >
                    {escalating ? <Spinner /> : null}
                    {complaint.escalated ? "Already escalated" : "Escalate this complaint"}
                  </button>
                </Card>
              </div>
            </div>
          </div>
        ) : !searched ? (
          <EmptyState
            title="No complaint looked up yet"
            description="Enter the complaint number you received when you filed it."
            action={
              <Link href="/complaints/new" className={btnDark}>
                File a complaint
              </Link>
            }
          />
        ) : null}
      </div>
    </main>
  );
}

export default function ComplaintTrackPage() {
  return (
    <Suspense>
      <TrackInner />
    </Suspense>
  );
}
