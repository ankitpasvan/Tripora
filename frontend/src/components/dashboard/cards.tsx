import Link from "next/link";
import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  sub,
  href,
}: {
  label: string;
  value: string | number;
  sub?: string;
  href?: string;
}) {
  const inner = (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(10,30,46,0.06)]">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1.5 text-2xl font-bold text-[#0A1E2E]">{value}</p>
      {sub ? <p className="mt-1 text-xs text-slate-500">{sub}</p> : null}
    </div>
  );
  if (href) {
    return (
      <Link href={href} className="block transition hover:-translate-y-0.5">
        {inner}
      </Link>
    );
  }
  return inner;
}

export function DashboardSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-[#0A1E2E]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function TripRow({
  title,
  meta,
  status,
  statusTone,
  href,
  cta,
}: {
  title: string;
  meta: string;
  status: string;
  statusTone: string;
  href?: string;
  cta?: string;
}) {
  const body = (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-[#0A1E2E]">
          {title}
        </p>
        <p className="mt-0.5 text-xs text-slate-500">{meta}</p>
      </div>
      <div className="flex items-center gap-3">
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${statusTone}`}
        >
          {status}
        </span>
        {cta ? (
          <span className="text-sm font-semibold text-[#0E7490]">{cta} →</span>
        ) : null}
      </div>
    </div>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}
