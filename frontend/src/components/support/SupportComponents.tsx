"use client";

import { useState } from "react";
import { Badge, Card } from "./ui";

/* Support components (Worker 9 scope): generic status timeline + FAQ accordion. */

export interface TimelineStep {
  label: string;
  detail?: string;
  at?: string;
}

export function StatusTimeline({ steps, currentIndex }: { steps: TimelineStep[]; currentIndex: number }) {
  return (
    <ol className="space-y-0">
      {steps.map((step, i) => {
        const done = i < currentIndex;
        const current = i === currentIndex;
        return (
          <li key={step.label} className="relative flex gap-3 pb-5 last:pb-0">
            {i < steps.length - 1 ? (
              <span className={`absolute left-[9px] top-5 h-full w-0.5 ${done || current ? "bg-[#0E7490]" : "bg-slate-200"}`} />
            ) : null}
            <span
              className={`z-10 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full border-2 ${
                done
                  ? "border-[#0E7490] bg-[#0E7490] text-white"
                  : current
                    ? "border-[#0E7490] bg-white"
                    : "border-slate-300 bg-white"
              }`}
            >
              {done ? <span className="text-[10px] leading-none">✓</span> : current ? <span className="h-2 w-2 rounded-full bg-[#0E7490]" /> : null}
            </span>
            <div>
              <p className={`text-sm font-semibold ${done || current ? "text-[#0A1E2E]" : "text-slate-400"}`}>{step.label}</p>
              {step.detail ? <p className="text-xs leading-relaxed text-slate-500">{step.detail}</p> : null}
              {step.at ? <p className="mt-0.5 text-xs text-slate-400">{step.at}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function FaqAccordion({ items }: { items: { question: string; answer: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.question}>
            <button
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              aria-expanded={isOpen}
            >
              <span className="text-sm font-semibold text-[#0A1E2E]">{item.question}</span>
              <span className="shrink-0 text-lg leading-none text-[#0E7490]">{isOpen ? "−" : "+"}</span>
            </button>
            {isOpen ? <p className="px-5 pb-4 text-sm leading-relaxed text-slate-600">{item.answer}</p> : null}
          </div>
        );
      })}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <Card className="p-4 sm:p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#0A1E2E]">{value}</p>
      {sub ? <p className="mt-1 text-xs text-slate-500">{sub}</p> : null}
    </Card>
  );
}

export function ModeBadge({ mode }: { mode: string }) {
  const m = mode.toUpperCase();
  return <Badge tone={m === "TRAIN" ? "teal" : m === "FLIGHT" ? "neutral" : m === "FOOD" ? "amber" : "grey"}>{m}</Badge>;
}
