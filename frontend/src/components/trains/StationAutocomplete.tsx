"use client";

import { useEffect, useRef, useState } from "react";
import { searchStations, findStation, type Station } from "./stations";

interface Props {
  label: string;
  value: string;
  onChange: (code: string) => void;
  placeholder?: string;
  error?: string;
  excludeCode?: string;
}

export default function StationAutocomplete({
  label,
  value,
  onChange,
  placeholder = "Type city or station",
  error,
  excludeCode,
}: Props) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const selected = value ? findStation(value) : undefined;

  useEffect(() => {
    setText(selected ? `${selected.name} (${selected.code})` : "");
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const query = text.includes("(")
    ? text.slice(0, text.indexOf("(")).trim()
    : text;
  const results = searchStations(query || "").filter(
    (s) => s.code !== excludeCode,
  );

  const pick = (s: Station) => {
    onChange(s.code);
    setText(`${s.name} (${s.code})`);
    setOpen(false);
  };

  return (
    <div ref={boxRef} className="relative">
      <label className="mb-1.5 block text-sm font-medium text-[#0A1E2E]">
        {label}
      </label>
      <input
        type="text"
        value={text}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          setHighlight(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlight((h) => Math.min(h + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === "Enter" && open && results[highlight]) {
            e.preventDefault();
            pick(results[highlight]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#0A1E2E] outline-none placeholder:text-slate-400 focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20 ${
          error ? "border-red-400" : "border-slate-300"
        }`}
      />
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
      {open && results.length > 0 ? (
        <ul className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {results.map((s, i) => (
            <li key={s.code}>
              <button
                type="button"
                onClick={() => pick(s)}
                onMouseEnter={() => setHighlight(i)}
                className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-sm ${
                  i === highlight ? "bg-[#0E7490]/10" : ""
                }`}
              >
                <span className="text-[#0A1E2E]">
                  {s.name}
                  <span className="text-slate-400"> · {s.city}</span>
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-600">
                  {s.code}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {open && results.length === 0 ? (
        <div className="absolute z-30 mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-500 shadow-lg">
          No station matches “{query}”. Try a city name or station code.
        </div>
      ) : null}
    </div>
  );
}
