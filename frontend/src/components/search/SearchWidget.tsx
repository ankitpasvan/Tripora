"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeftRight, CalendarDays, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  AIRPORTS,
  CABIN_CLASSES,
  STATIONS,
  TRAIN_CLASSES,
} from "@/lib/search-data";
import { todayISO } from "@/lib/utils";
import { cn } from "@/lib/utils";

type Tab = "trains" | "flights";

export function SearchWidget() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("trains");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState(todayISO());
  const [returnDate, setReturnDate] = useState("");
  const [tripType, setTripType] = useState<"ONE_WAY" | "ROUND_TRIP">("ONE_WAY");
  const [passengers, setPassengers] = useState("1");
  const [trainClass, setTrainClass] = useState("3A");
  const [cabin, setCabin] = useState("ECONOMY");
  const [error, setError] = useState("");

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!from.trim() || !to.trim()) {
      setError("Please choose both a departure and a destination.");
      return;
    }
    if (from.trim().toUpperCase() === to.trim().toUpperCase()) {
      setError("Departure and destination cannot be the same.");
      return;
    }
    if (!date) {
      setError("Please choose a journey date.");
      return;
    }
    if (tab === "trains") {
      const params = new URLSearchParams({
        from: from.trim().toUpperCase(),
        to: to.trim().toUpperCase(),
        date,
        passengers,
        class: trainClass,
      });
      router.push(`/trains/search?${params.toString()}`);
    } else {
      if (tripType === "ROUND_TRIP" && !returnDate) {
        setError("Please choose a return date for a round trip.");
        return;
      }
      const params = new URLSearchParams({
        from: from.trim().toUpperCase(),
        to: to.trim().toUpperCase(),
        date,
        passengers,
        cabin,
        tripType,
      });
      if (tripType === "ROUND_TRIP") params.set("returnDate", returnDate);
      router.push(`/flights/search?${params.toString()}`);
    }
  };

  const options = tab === "trains" ? STATIONS : AIRPORTS;

  return (
    <div className="rounded-lg border border-border bg-white shadow-lift">
      <div className="flex items-center gap-2 border-b border-border px-4 pt-4 sm:px-6">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "trains"}
          onClick={() => setTab("trains")}
          className={cn(
            "rounded-t-md px-4 py-2.5 text-sm font-semibold",
            tab === "trains"
              ? "bg-teal-700 text-white"
              : "text-muted hover:bg-paper-dark hover:text-ink-900",
          )}
        >
          Trains
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "flights"}
          onClick={() => setTab("flights")}
          className={cn(
            "rounded-t-md px-4 py-2.5 text-sm font-semibold",
            tab === "flights"
              ? "bg-teal-700 text-white"
              : "text-muted hover:bg-paper-dark hover:text-ink-900",
          )}
        >
          Flights
        </button>
        <span className="ml-auto hidden sm:block">
          <Badge variant="demo">Demo data — no real booking</Badge>
        </span>
      </div>

      <form onSubmit={submit} className="p-4 sm:p-6">
        {tab === "flights" && (
          <div className="mb-4 flex gap-2" role="radiogroup" aria-label="Trip type">
            {(["ONE_WAY", "ROUND_TRIP"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={tripType === t}
                onClick={() => setTripType(t)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium",
                  tripType === t
                    ? "border-teal-700 bg-teal-50 text-teal-700"
                    : "border-border bg-white text-muted hover:text-ink-900",
                )}
              >
                {t === "ONE_WAY" ? "One way" : "Round trip"}
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
          <div>
            <Label htmlFor="search-from">
              {tab === "trains" ? "From station" : "From airport"}
            </Label>
            <Input
              id="search-from"
              list="tripora-from-list"
              placeholder={tab === "trains" ? "e.g. NDLS — New Delhi" : "e.g. DEL — New Delhi"}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              autoComplete="off"
            />
            <datalist id="tripora-from-list">
              {options.map((o) => (
                <option key={o.code} value={o.code}>
                  {o.name}, {o.city}
                </option>
              ))}
            </datalist>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={swap}
            aria-label="Swap departure and destination"
            className="mx-auto hidden md:flex"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </Button>

          <div>
            <Label htmlFor="search-to">
              {tab === "trains" ? "To station" : "To airport"}
            </Label>
            <Input
              id="search-to"
              list="tripora-to-list"
              placeholder={tab === "trains" ? "e.g. BPL — Bhopal" : "e.g. BOM — Mumbai"}
              value={to}
              onChange={(e) => setTo(e.target.value)}
              autoComplete="off"
            />
            <datalist id="tripora-to-list">
              {options.map((o) => (
                <option key={o.code} value={o.code}>
                  {o.name}, {o.city}
                </option>
              ))}
            </datalist>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="search-date">
              <CalendarDays className="mr-1 inline h-4 w-4" />
              {tab === "trains" ? "Journey date" : "Departure date"}
            </Label>
            <Input
              id="search-date"
              type="date"
              min={todayISO()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          {tab === "flights" && tripType === "ROUND_TRIP" && (
            <div>
              <Label htmlFor="search-return">Return date</Label>
              <Input
                id="search-return"
                type="date"
                min={date || todayISO()}
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
              />
            </div>
          )}

          <div>
            <Label htmlFor="search-passengers">
              <Users className="mr-1 inline h-4 w-4" />
              Passengers
            </Label>
            <Select value={passengers} onValueChange={setPassengers}>
              <SelectTrigger id="search-passengers">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["1", "2", "3", "4", "5", "6"].map((n) => (
                  <SelectItem key={n} value={n}>
                    {n} {Number(n) === 1 ? "passenger" : "passengers"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="search-class">
              {tab === "trains" ? "Class" : "Cabin"}
            </Label>
            {tab === "trains" ? (
              <Select value={trainClass} onValueChange={setTrainClass}>
                <SelectTrigger id="search-class">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRAIN_CLASSES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Select value={cabin} onValueChange={setCabin}>
                <SelectTrigger id="search-class">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CABIN_CLASSES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-600">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <Button type="submit" size="lg" className="w-full rounded-full sm:w-auto">
            <Search className="h-4 w-4" />
            Search {tab === "trains" ? "trains" : "flights"}
          </Button>
          <p className="text-xs text-muted">
            Results are demonstration data. No payment is taken and no real
            ticket is issued.
          </p>
        </div>
      </form>
    </div>
  );
}
