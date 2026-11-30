"use client";

import type { Train, TrainClassAvailability } from "./api";
import {
  availabilityLabel,
  availabilityTone,
  formatDuration,
  formatINR,
  formatTime,
} from "./api";
import { Card, DemoBadge } from "./ui";

const DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_SHORT: Record<string, string> = {
  MONDAY: "Mon",
  TUESDAY: "Tue",
  WEDNESDAY: "Wed",
  THURSDAY: "Thu",
  FRIDAY: "Fri",
  SATURDAY: "Sat",
  SUNDAY: "Sun",
  MON: "Mon",
  TUE: "Tue",
  WED: "Wed",
  THU: "Thu",
  FRI: "Fri",
  SAT: "Sat",
  SUN: "Sun",
  M: "Mon",
  T: "Tue",
  W: "Wed",
  TH: "Thu",
  F: "Fri",
  S: "Sat",
  SU: "Sun",
};

function runningDaysDisplay(days: string[]): string {
  if (!days || days.length === 0) return "Runs daily";
  if (days.length === 7) return "Runs daily";
  const short = days.map((d) => DAY_SHORT[d.toUpperCase()] ?? d);
  const ordered = [...short].sort(
    (a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b),
  );
  return "Runs " + ordered.join(" · ");
}

export default function TrainCard({
  train,
  onSelect,
  selectedClass,
}: {
  train: Train;
  onSelect: (cls: TrainClassAvailability) => void;
  selectedClass?: string;
}) {
  const cheapest = train.classes.length
    ? train.classes.reduce((a, b) => (a.fare <= b.fare ? a : b))
    : undefined;

  return (
    <Card className="overflow-hidden">
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0A1E2E]">
              {train.name}
              <span className="ml-2 text-sm font-medium text-slate-500">
                #{train.number}
              </span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {runningDaysDisplay(train.runningDays)}
            </p>
          </div>
          <DemoBadge />
        </div>

        <div className="mt-4 flex items-center gap-3 sm:gap-5">
          <div>
            <p className="text-lg font-bold leading-none text-[#0A1E2E]">
              {formatTime(train.departureTime)}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-600">
              {train.fromStation} ({train.fromCode})
            </p>
          </div>
          <div className="flex flex-1 flex-col items-center">
            <span className="text-xs text-slate-400">
              {formatDuration(train.durationMinutes)}
            </span>
            <div className="relative mt-1 h-px w-full bg-slate-300">
              <span className="absolute -left-1 -top-[3px] h-2 w-2 rounded-full bg-[#0E7490]" />
              <span className="absolute -right-1 -top-[3px] h-2 w-2 rounded-full bg-[#0E7490]" />
            </div>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold leading-none text-[#0A1E2E]">
              {formatTime(train.arrivalTime)}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-600">
              {train.toStation} ({train.toCode})
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-[#FAF7F2]/60 px-5 py-4">
        {train.classes.length === 0 ? (
          <p className="text-sm text-slate-500">
            No fare or availability information for this train on the selected
            date.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {train.classes.map((cls) => {
              const disabled = cls.status === "NOT_AVBL";
              const active = selectedClass === cls.classCode;
              return (
                <button
                  key={cls.classCode}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelect(cls)}
                  className={`rounded-lg border bg-white p-3 text-left transition hover:border-[#0E7490] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-50 ${
                    active
                      ? "border-[#0E7490] ring-2 ring-[#0E7490]/30"
                      : "border-slate-200"
                  }`}
                >
                  <span className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#0A1E2E]">
                      {cls.classCode}
                    </span>
                    <span
                      className={`text-xs font-semibold ${availabilityTone(cls)}`}
                    >
                      {availabilityLabel(cls)}
                    </span>
                  </span>
                  <span className="mt-1 block text-[11px] text-slate-500">
                    {cls.className}
                  </span>
                  <span className="mt-1.5 block text-sm font-bold text-[#0A1E2E]">
                    {formatINR(cls.fare)}
                  </span>
                  {cls.status === "WL" &&
                  cls.confirmationChance !== undefined ? (
                    <span className="mt-0.5 block text-[11px] font-medium text-orange-700">
                      {cls.confirmationChance}% chance of confirmation
                    </span>
                  ) : null}
                  {cls.status === "RAC" ? (
                    <span className="mt-0.5 block text-[11px] text-slate-500">
                      RAC — shared berth if not confirmed
                    </span>
                  ) : null}
                  <span className="mt-1.5 block text-xs font-semibold text-[#0E7490]">
                    {disabled ? "Unavailable" : "Select →"}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {cheapest ? (
          <p className="mt-3 text-xs text-slate-500">
            Fares from {formatINR(cheapest.fare)} ({cheapest.classCode}).
            Demo fares for illustration — not real IRCTC fares.
          </p>
        ) : null}
      </div>
    </Card>
  );
}
