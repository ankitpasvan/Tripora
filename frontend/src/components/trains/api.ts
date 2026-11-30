import axios from "axios";

/* ------------------------------------------------------------------ */
/* API client — base URL comes from NEXT_PUBLIC_API_URL. JWT (if any)   */
/* is read from localStorage key `tripora_token` (set by the auth flow). */
/* ------------------------------------------------------------------ */
export const api = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080",
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("tripora_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Unwrap either a raw payload or a { success, data, message } envelope. */
export function unwrap<T>(res: { data: unknown }): T {
  const d = res.data as Record<string, unknown> | unknown;
  if (d && typeof d === "object" && "data" in (d as Record<string, unknown>)) {
    return (d as Record<string, unknown>).data as T;
  }
  return d as T;
}

export async function apiGet<T>(url: string): Promise<T> {
  const res = await api.get(url);
  return unwrap<T>(res);
}

export async function apiPost<T>(url: string, body: unknown): Promise<T> {
  const res = await api.post(url, body);
  return unwrap<T>(res);
}

export async function apiPut<T>(url: string, body: unknown): Promise<T> {
  const res = await api.put(url, body);
  return unwrap<T>(res);
}

export async function apiDelete<T>(url: string): Promise<T> {
  const res = await api.delete(url);
  return unwrap<T>(res);
}

/** GET that returns null instead of throwing (for optional dashboard sections). */
export async function optionalGet<T>(url: string): Promise<T | null> {
  try {
    return await apiGet<T>(url);
  } catch {
    return null;
  }
}

export function getErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; error?: string }
      | undefined;
    if (data?.message) return data.message;
    if (data?.error) return data.error;
    if (err.response?.status === 401)
      return "Please log in again to continue.";
    if (err.response?.status === 404) return "Not found.";
    if (err.response) return `Request failed (${err.response.status}).`;
    return "Could not reach the server. Please check your connection.";
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong.";
}

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */
export type AvailabilityStatus = "AVL" | "RAC" | "WL" | "NOT_AVBL";

export interface TrainClassAvailability {
  classCode: string;
  className: string;
  fare: number;
  status: AvailabilityStatus;
  availableCount?: number;
  waitlistCount?: number;
  confirmationChance?: number;
}

export interface Train {
  id: string;
  number: string;
  name: string;
  fromCode: string;
  fromStation: string;
  toCode: string;
  toStation: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  runningDays: string[];
  classes: TrainClassAvailability[];
}

export interface PassengerInput {
  name: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  berthPreference?: string;
  foodPreference?: string;
  id?: string;
}

export interface Traveller {
  id: string;
  name: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  berthPreference?: string;
  foodPreference?: string;
  relation?: string;
}

export interface TrainBooking {
  id: string;
  pnr: string;
  trainNumber: string;
  trainName: string;
  fromCode: string;
  fromStation: string;
  toCode: string;
  toStation: string;
  journeyDate: string;
  departureTime: string;
  arrivalTime: string;
  travelClass: string;
  className?: string;
  status: string;
  totalFare: number;
  passengers: PassengerInput[];
  bookingDate?: string;
  refundAmount?: number;
  refundStatus?: string;
  paymentStatus?: string;
  paymentMethod?: string;
}

export interface LiveStationStop {
  stationCode: string;
  stationName: string;
  scheduledArrival?: string | null;
  scheduledDeparture?: string | null;
  actualArrival?: string | null;
  actualDeparture?: string | null;
  delayMinutes?: number;
  platform?: string | null;
  status?: string;
}

export interface LiveTrainStatus {
  trainNumber: string;
  trainName: string;
  journeyDate: string;
  currentStationCode?: string;
  currentStationName?: string;
  lastUpdated?: string;
  delayMinutes: number;
  status: string;
  progressPercent: number;
  stops: LiveStationStop[];
}

/* ------------------------------------------------------------------ */
/* Normalisers — tolerate backend field-name variants.                 */
/* ------------------------------------------------------------------ */
const CLASS_NAMES: Record<string, string> = {
  "1A": "AC First Class",
  "2A": "AC 2 Tier",
  "3A": "AC 3 Tier",
  CC: "AC Chair Car",
  EC: "Executive Chair Car",
  SL: "Sleeper",
  "2S": "Second Sitting",
  FC: "First Class",
};

export function normalizeTrainClass(raw: Record<string, unknown>): TrainClassAvailability {
  const code = String(raw.classCode ?? raw.code ?? raw.class ?? "SL").toUpperCase();
  const statusRaw = String(raw.status ?? raw.availabilityStatus ?? "AVL").toUpperCase();
  const status: AvailabilityStatus =
    statusRaw === "AVAILABLE" || statusRaw === "AVL"
      ? "AVL"
      : statusRaw === "RAC"
        ? "RAC"
        : statusRaw === "WAITLIST" || statusRaw.startsWith("WL")
          ? "WL"
          : statusRaw === "NOT_AVAILABLE" || statusRaw === "NOT_AVBL"
            ? "NOT_AVBL"
            : "AVL";
  return {
    classCode: code,
    className: String(raw.className ?? CLASS_NAMES[code] ?? code),
    fare: Number(raw.fare ?? raw.price ?? 0),
    status,
    availableCount:
      raw.availableCount !== undefined ? Number(raw.availableCount) : undefined,
    waitlistCount:
      raw.waitlistCount !== undefined ? Number(raw.waitlistCount) : undefined,
    confirmationChance:
      raw.confirmationChance !== undefined
        ? Number(raw.confirmationChance)
        : raw.confirmationProbability !== undefined
          ? Number(raw.confirmationProbability)
          : undefined,
  };
}

export function normalizeTrain(raw: Record<string, unknown>): Train {
  const classesRaw = (raw.classes ??
    raw.classAvailability ??
    raw.availability ??
    []) as Record<string, unknown>[];
  const daysRaw = raw.runningDays ?? raw.days ?? [];
  return {
    id: String(raw.id ?? raw.trainId ?? raw.number ?? ""),
    number: String(raw.number ?? raw.trainNumber ?? ""),
    name: String(raw.name ?? raw.trainName ?? "Train"),
    fromCode: String(raw.fromCode ?? raw.sourceCode ?? raw.from ?? ""),
    fromStation: String(
      raw.fromStation ?? raw.sourceStation ?? raw.fromStationName ?? raw.fromCode ?? "",
    ),
    toCode: String(raw.toCode ?? raw.destinationCode ?? raw.to ?? ""),
    toStation: String(
      raw.toStation ?? raw.destinationStation ?? raw.toStationName ?? raw.toCode ?? "",
    ),
    departureTime: String(raw.departureTime ?? raw.departure ?? raw.depTime ?? ""),
    arrivalTime: String(raw.arrivalTime ?? raw.arrival ?? raw.arrTime ?? ""),
    durationMinutes: Number(
      raw.durationMinutes ?? raw.durationInMinutes ?? parseDurationToMinutes(raw.duration),
    ),
    runningDays: Array.isArray(daysRaw)
      ? daysRaw.map((d) => String(d))
      : typeof daysRaw === "string"
        ? daysRaw.split(/[,\s]+/).filter(Boolean)
        : [],
    classes: classesRaw.map(normalizeTrainClass),
  };
}

export function normalizeBooking(raw: Record<string, unknown>): TrainBooking {
  const passengersRaw = (raw.passengers ?? []) as Record<string, unknown>[];
  return {
    id: String(raw.id ?? raw.bookingId ?? raw.pnr ?? ""),
    pnr: String(raw.pnr ?? ""),
    trainNumber: String(raw.trainNumber ?? raw.trainNo ?? ""),
    trainName: String(raw.trainName ?? ""),
    fromCode: String(raw.fromCode ?? raw.sourceCode ?? ""),
    fromStation: String(raw.fromStation ?? raw.sourceStation ?? ""),
    toCode: String(raw.toCode ?? raw.destinationCode ?? ""),
    toStation: String(raw.toStation ?? raw.destinationStation ?? ""),
    journeyDate: String(raw.journeyDate ?? raw.date ?? ""),
    departureTime: String(raw.departureTime ?? ""),
    arrivalTime: String(raw.arrivalTime ?? ""),
    travelClass: String(raw.travelClass ?? raw.classCode ?? raw.class ?? ""),
    className: raw.className ? String(raw.className) : undefined,
    status: String(raw.status ?? "CONFIRMED"),
    totalFare: Number(raw.totalFare ?? raw.totalAmount ?? raw.fare ?? 0),
    passengers: passengersRaw.map((p) => ({
      name: String(p.name ?? ""),
      age: Number(p.age ?? 0),
      gender: (String(p.gender ?? "MALE").toUpperCase() === "FEMALE"
        ? "FEMALE"
        : String(p.gender ?? "").toUpperCase() === "OTHER"
          ? "OTHER"
          : "MALE") as PassengerInput["gender"],
      berthPreference: p.berthPreference ? String(p.berthPreference) : undefined,
      foodPreference: p.foodPreference ? String(p.foodPreference) : undefined,
    })),
    bookingDate: raw.bookingDate ? String(raw.bookingDate) : undefined,
    refundAmount:
      raw.refundAmount !== undefined ? Number(raw.refundAmount) : undefined,
    refundStatus: raw.refundStatus ? String(raw.refundStatus) : undefined,
    paymentStatus: raw.paymentStatus ? String(raw.paymentStatus) : undefined,
    paymentMethod: raw.paymentMethod ? String(raw.paymentMethod) : undefined,
  };
}

export function normalizeLiveStatus(raw: Record<string, unknown>): LiveTrainStatus {
  const stopsRaw = (raw.stops ?? raw.stations ?? raw.route ?? []) as Record<
    string,
    unknown
  >[];
  return {
    trainNumber: String(raw.trainNumber ?? raw.number ?? ""),
    trainName: String(raw.trainName ?? raw.name ?? ""),
    journeyDate: String(raw.journeyDate ?? raw.date ?? ""),
    currentStationCode: raw.currentStationCode
      ? String(raw.currentStationCode)
      : undefined,
    currentStationName: raw.currentStationName
      ? String(raw.currentStationName)
      : undefined,
    lastUpdated: raw.lastUpdated ? String(raw.lastUpdated) : undefined,
    delayMinutes: Number(raw.delayMinutes ?? raw.delay ?? 0),
    status: String(raw.status ?? raw.runningStatus ?? "RUNNING"),
    progressPercent: Number(raw.progressPercent ?? raw.progress ?? 0),
    stops: stopsRaw.map((s) => ({
      stationCode: String(s.stationCode ?? s.code ?? ""),
      stationName: String(s.stationName ?? s.name ?? s.stationCode ?? ""),
      scheduledArrival: s.scheduledArrival ? String(s.scheduledArrival) : null,
      scheduledDeparture: s.scheduledDeparture
        ? String(s.scheduledDeparture)
        : null,
      actualArrival: s.actualArrival ? String(s.actualArrival) : null,
      actualDeparture: s.actualDeparture ? String(s.actualDeparture) : null,
      delayMinutes: s.delayMinutes !== undefined ? Number(s.delayMinutes) : 0,
      platform: s.platform ? String(s.platform) : null,
      status: s.status ? String(s.status) : undefined,
    })),
  };
}

export function normalizeTraveller(raw: Record<string, unknown>): Traveller {
  return {
    id: String(raw.id ?? ""),
    name: String(raw.name ?? ""),
    age: Number(raw.age ?? 0),
    gender: (String(raw.gender ?? "MALE").toUpperCase() === "FEMALE"
      ? "FEMALE"
      : String(raw.gender ?? "").toUpperCase() === "OTHER"
        ? "OTHER"
        : "MALE") as Traveller["gender"],
    berthPreference: raw.berthPreference ? String(raw.berthPreference) : undefined,
    foodPreference: raw.foodPreference ? String(raw.foodPreference) : undefined,
    relation: raw.relation ? String(raw.relation) : undefined,
  };
}

/* ------------------------------------------------------------------ */
/* Formatting helpers                                                  */
/* ------------------------------------------------------------------ */
export function formatINR(n: number | undefined | null): string {
  return "₹" + Math.round(n ?? 0).toLocaleString("en-IN");
}

export function parseDurationToMinutes(raw: unknown): number {
  if (typeof raw === "number") return raw;
  if (typeof raw === "string") {
    const m = raw.match(/(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?/);
    if (m) return (Number(m[1] || 0) * 60) + Number(m[2] || 0);
  }
  return 0;
}

export function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function formatDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTime(t: string): string {
  if (!t) return "—";
  return t.slice(0, 5);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function statusLabel(status: string): string {
  const s = status.toUpperCase();
  if (s === "CONFIRMED" || s === "CNF") return "Confirmed";
  if (s === "CANCELLED" || s === "CAN") return "Cancelled";
  if (s === "RAC") return "RAC";
  if (s === "WAITLISTED" || s === "WL") return "Waitlisted";
  if (s === "PENDING") return "Pending";
  if (s === "REFUNDED") return "Refunded";
  if (s === "REFUND_INITIATED") return "Refund initiated";
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

export function statusTone(status: string): string {
  const s = status.toUpperCase();
  if (s === "CONFIRMED" || s === "CNF" || s === "REFUNDED")
    return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (s === "CANCELLED" || s === "CAN")
    return "bg-red-50 text-red-700 ring-red-200";
  if (s === "RAC" || s === "WAITLISTED" || s === "WL" || s === "PENDING")
    return "bg-amber-50 text-amber-700 ring-amber-200";
  return "bg-slate-100 text-slate-700 ring-slate-200";
}

export function availabilityLabel(c: TrainClassAvailability): string {
  if (c.status === "AVL")
    return c.availableCount !== undefined
      ? `Available ${c.availableCount}`
      : "Available";
  if (c.status === "RAC") return "RAC";
  if (c.status === "WL")
    return c.waitlistCount !== undefined ? `WL ${c.waitlistCount}` : "Waitlist";
  return "Not available";
}

export function availabilityTone(c: TrainClassAvailability): string {
  if (c.status === "AVL") return "text-emerald-700";
  if (c.status === "RAC") return "text-amber-700";
  if (c.status === "WL") return "text-orange-700";
  return "text-slate-400";
}

export function newIdempotencyKey(): string {
  return `trip-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
