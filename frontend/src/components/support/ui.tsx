import React from "react";

/* Tripora shared UI primitives (Worker 9 scope).
   Brand: ink #0A1E2E, teal #0E7490, paper #FAF7F2. Radii 8-12px, no gradients. */

export const INK = "#0A1E2E";
export const TEAL = "#0E7490";
export const PAPER = "#FAF7F2";

export function DemoBadge({ label = "DEMO — no real service" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-amber-800">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-500" />
      {label}
    </span>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "teal" | "green" | "amber" | "red" | "grey";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    teal: "bg-cyan-50 text-[#0E7490] border-cyan-200",
    green: "bg-emerald-50 text-emerald-700 border-emerald-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
    grey: "bg-slate-50 text-slate-500 border-slate-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(10,30,46,0.06)] ${className}`}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  demo,
}: {
  title: string;
  subtitle?: string;
  demo?: string;
}) {
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-[#0A1E2E] sm:text-3xl">{title}</h1>
        {demo ? <DemoBadge label={demo} /> : null}
      </div>
      {subtitle ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">{subtitle}</p> : null}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}

export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Card key={i} className="p-4">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="mt-2 h-4 w-1/2" />
          <Skeleton className="mt-3 h-8 w-28" />
        </Card>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-50 text-xl font-bold text-[#0E7490]">i</div>
      <h3 className="mt-4 text-base font-semibold text-[#0A1E2E]">{title}</h3>
      {description ? <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </Card>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card className="border-red-200 bg-red-50/60 px-6 py-8 text-center">
      <h3 className="text-base font-semibold text-red-800">Something went wrong</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-red-700">{message}</p>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="mt-4 rounded-lg bg-[#0A1E2E] px-4 py-2 text-sm font-medium text-white hover:bg-[#14334a]"
        >
          Try again
        </button>
      ) : null}
    </Card>
  );
}

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <span
      className={`inline-block animate-spin rounded-full border-2 border-slate-300 border-t-[#0E7490] ${className}`}
      aria-label="Loading"
    />
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-[#0A1E2E]">{label}</span>
      {children}
      {hint && !error ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
      {error ? <span className="mt-1 block text-xs font-medium text-red-600">{error}</span> : null}
    </label>
  );
}

export const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0A1E2E] outline-none placeholder:text-slate-400 focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20 disabled:bg-slate-50 disabled:text-slate-400";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E7490] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b5e74] disabled:cursor-not-allowed disabled:opacity-50";

export const btnDark =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A1E2E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#14334a] disabled:cursor-not-allowed disabled:opacity-50";

export const btnOutline =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0A1E2E] transition hover:border-[#0E7490] hover:text-[#0E7490] disabled:cursor-not-allowed disabled:opacity-50";

export const btnGhost =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-[#0E7490] hover:bg-cyan-50 disabled:opacity-50";
