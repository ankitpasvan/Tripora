"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchSettings, type PlatformSettings } from "@/components/admin/api";
import {
  TableSkeleton,
  EmptyState,
  ErrorState,
  Badge,
} from "@/components/admin/ui";

/**
 * SETTINGS layout — "Config panels": grouped read-only panels for provider
 * modes, feature flags and security. Nothing here is editable in this
 * release — values come from the backend, and where the endpoint is absent
 * the documented defaults are shown, clearly labelled as such.
 * No table — deliberately different from every other page.
 */
const DOCUMENTED_MODES: Array<{ key: string; label: string; mode: string; note: string }> = [
  { key: "rail", label: "Trains", mode: "DEMO", note: "MockRailProvider — seeded timetable. Real IRCTC booking needs partner approval." },
  { key: "flight", label: "Flights", mode: "DEMO", note: "MockFlightProvider — synthetic ZZ fares. Duffel test mode behind a flag + live token." },
  { key: "food", label: "Food ordering", mode: "DEMO", note: "MockFoodProvider — seeded restaurants. Real e-catering needs an authorised aggregator." },
  { key: "payment", label: "Payments", mode: "TEST", note: "Razorpay test mode. Live payments need business KYC." },
  { key: "email", label: "Email", mode: "FREE TIER", note: "Resend free tier (3,000/month). No card required." },
];

const DOCUMENTED_FLAGS: Array<{ key: string; label: string; on: boolean; note: string }> = [
  { key: "demoMode", label: "Demo mode", on: true, note: "All demo data is labelled DEMO on every screen." },
  { key: "liveTracking", label: "Live train tracking", on: true, note: "Mock GPS progress on seeded trains." },
  { key: "foodOrdering", label: "Food ordering", on: true, note: "PNR-first flow against demo restaurants." },
  { key: "groupTravel", label: "Group travel", on: true, note: "Group trips and shared itineraries." },
  { key: "budgetPlanner", label: "Budget planner", on: true, note: "Per-trip budget plans and expense analytics." },
];

function modeTone(mode: string): "amber" | "teal" | "green" | "slate" {
  const m = mode.toUpperCase();
  if (m.includes("DEMO")) return "amber";
  if (m.includes("TEST")) return "teal";
  if (m.includes("LIVE")) return "green";
  return "slate";
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSettings(await fetchSettings());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Settings endpoint unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const apiModes = settings?.providerModes;
  const apiFlags = settings?.featureFlags;

  const modes = DOCUMENTED_MODES.map((d) => ({
    ...d,
    mode: apiModes?.[d.key] || apiModes?.[d.label.toLowerCase()] || d.mode,
    fromApi: Boolean(apiModes),
  }));

  const flags = DOCUMENTED_FLAGS.map((f) => ({
    ...f,
    on: apiFlags && typeof apiFlags[f.key] === "boolean" ? (apiFlags[f.key] as boolean) : f.on,
    fromApi: Boolean(apiFlags),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Platform settings</h1>
        <p className="mt-1 text-sm text-muted">
          Read-only configuration. Values come from the backend; provider modes and flags are
          changed by deployment configuration, not from this screen.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <div className="space-y-6">
          <ErrorState
            message={`${error} Showing the documented defaults from SPEC.md instead — these are the modes the platform was built with, not live values.`}
            onRetry={load}
          />
          <SettingsPanels modes={modes} flags={flags} fromApi={false} />
        </div>
      ) : (
        <SettingsPanels modes={modes} flags={flags} fromApi={Boolean(apiModes || apiFlags)} />
      )}

      <section className="rounded-lg border border-border bg-white p-5 shadow-card">
        <h2 className="text-base font-bold tracking-tight text-ink">Security</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex flex-wrap justify-between gap-2 border-b border-border pb-2">
            <dt className="text-muted">Admin access</dt>
            <dd className="font-semibold text-ink">ROLE_ADMIN only — verified on every /admin page via /api/auth/me</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 border-b border-border pb-2">
            <dt className="text-muted">JWT lifetime</dt>
            <dd className="font-semibold text-ink">24 hours (backend default)</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 border-b border-border pb-2">
            <dt className="text-muted">Secrets</dt>
            <dd className="font-semibold text-ink">Environment variables only — never committed to the repo</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-muted">Seeded admin</dt>
            <dd className="font-semibold text-ink">admin@tripora.in (see repo README for demo accounts)</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

function SettingsPanels({
  modes,
  flags,
  fromApi,
}: {
  modes: Array<{ key: string; label: string; mode: string; note: string; fromApi: boolean }>;
  flags: Array<{ key: string; label: string; on: boolean; note: string; fromApi: boolean }>;
  fromApi: boolean;
}) {
  return (
    <>
      <section className="rounded-lg border border-border bg-white p-5 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold tracking-tight text-ink">Provider modes</h2>
          <Badge tone={fromApi ? "green" : "amber"}>
            {fromApi ? "LIVE CONFIG" : "DOCUMENTED DEFAULTS"}
          </Badge>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {modes.map((m) => (
            <div key={m.key} className="rounded-md border border-border bg-paper p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-ink">{m.label}</p>
                <Badge tone={modeTone(m.mode)}>{m.mode}</Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted">{m.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-white p-5 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold tracking-tight text-ink">Feature flags</h2>
          <Badge tone={fromApi ? "green" : "amber"}>
            {fromApi ? "LIVE CONFIG" : "DOCUMENTED DEFAULTS"}
          </Badge>
        </div>
        <ul className="mt-4 divide-y divide-border">
          {flags.map((f) => (
            <li key={f.key} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
              <span
                className={`relative h-6 w-11 shrink-0 rounded-full ${f.on ? "bg-teal" : "bg-slate-300"}`}
                aria-hidden
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    f.on ? "left-[22px]" : "left-0.5"
                  }`}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">
                  {f.label} <span className="font-normal text-muted">— {f.on ? "On" : "Off"}</span>
                </p>
                <p className="text-xs text-muted">{f.note}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted">
          Flags are display-only here. To change a flag, update the backend configuration and
          redeploy.
        </p>
      </section>
    </>
  );
}
