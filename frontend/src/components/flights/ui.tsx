// Tripora — Flights shared UI primitives.
// Brand: ink #0A1E2E, teal #0E7490, paper #FAF7F2, amber #F59E0B (alerts only).
// Self-contained: no dependency on the app design system, so the flights
// module compiles even if the foundation worker lands a different setup.

import type { ReactNode } from "react";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-amber-800",
        className,
      )}
      title="Demo data — test fares, not real flights. No real ticket is issued."
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-500" />
      DEMO — test fares, not real flights
    </span>
  );
}

export function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "outline" | "ghost" | "danger";
  disabled?: boolean;
  className?: string;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7490] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
  const variants: Record<string, string> = {
    primary: "bg-[#0E7490] text-white hover:bg-[#0b5e75]",
    outline:
      "border border-[#0A1E2E]/20 bg-white text-[#0A1E2E] hover:border-[#0E7490] hover:text-[#0E7490]",
    ghost: "text-[#0E7490] hover:bg-[#0E7490]/10",
    danger: "bg-red-600 text-white hover:bg-red-700",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(base, variants[variant], className)}
    >
      {children}
    </button>
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[#0A1E2E]/10 bg-white shadow-[0_1px_2px_rgba(10,30,46,0.06)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-bold tracking-tight text-[#0A1E2E]">
        {title}
      </h2>
      {subtitle ? (
        <p className="mt-0.5 text-sm text-[#0A1E2E]/60">{subtitle}</p>
      ) : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-lg bg-[#0A1E2E]/10", className)}
      aria-hidden="true"
    />
  );
}

export function FlightCardSkeleton() {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-64" />
        </div>
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="mt-4 flex gap-3">
        <Skeleton className="h-9 flex-1" />
        <Skeleton className="h-9 w-28" />
      </div>
    </Card>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <Card className="px-6 py-12 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#0E7490]/10 text-xl text-[#0E7490]">
        ✈
      </div>
      <h3 className="text-base font-semibold text-[#0A1E2E]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#0A1E2E]/60">
        {message}
      </p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </Card>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="border-red-200 bg-red-50/60 px-6 py-10 text-center">
      <h3 className="text-base font-semibold text-red-800">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-red-700/80">{message}</p>
      {onRetry ? (
        <div className="mt-5 flex justify-center">
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-[#0A1E2E]/60">
      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#0E7490]/30 border-t-[#0E7490]" />
      {label}
    </span>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-red-600">{message}</p>;
}

export const inputClass =
  "w-full rounded-lg border border-[#0A1E2E]/20 bg-white px-3 py-2.5 text-sm text-[#0A1E2E] placeholder:text-[#0A1E2E]/40 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/20";

export const labelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#0A1E2E]/60";
