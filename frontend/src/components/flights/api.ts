// Tripora — Flights API client (self-contained).
// Wired to the REAL Spring Boot backend contract (verified 2026-12-01
// against backend/src/main/java/com/tripora/flight/**):
//   GET  /api/flights/search?origin&destination&date&tripType&passengers&cabin
//        -> { outbound: FlightDto[], inbound: FlightDto[], provider, demo }
//   POST /api/flights/search            (advanced search body)
//   POST /api/flights/search/multi-city -> one FlightSearchResponse per leg
//   GET  /api/flights/{id}              (id is a numeric Long)
//   GET  /api/flights/{id}/fares        (VALUE / CLASSIC / FLEX)
//   GET  /api/flights/{id}/status       (id is numeric — NOT the flight number)
//   GET  /api/flights/{pnr}/checkin     (window, seats, airline check-in URL)
//   POST /api/flight-bookings           (flightId, departureDate REQUIRED,
//        fareFamily enum, passengers, addons map, idempotencyKey)
//   GET  /api/flight-bookings           (Spring Page: { content: [...] })
//   GET  /api/flight-bookings/{pnr}
//   POST /api/flight-bookings/{pnr}/cancel
//   POST /api/flight-bookings/{pnr}/seats  { seats: [...] }
//
// All flight data is DEMO (mock provider / Duffel test mode). Every result
// carries a visible DEMO badge; no real ticket is ever issued.

import axios from "axios";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token =
      window.localStorage.getItem("tripora_token") ||
      window.localStorage.getItem("access_token") ||
      window.localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Surface the backend's message (ApiResponse.message) as a plain Error. */
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const e = error as {
      response?: { data?: { message?: string }; status?: number };
      message?: string;
    };
    const message =
      e.response?.data?.message || e.message || "Something went wrong.";
    const err = new Error(message) as Error & { status?: number };
    err.status = e.response?.status;
    return Promise.reject(err);
  },
);

/** Unwrap the backend ApiResponse envelope { success, data, message }. */
function unwrap<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === "object" &&
    "data" in (payload as Record<string, unknown>)
  ) {
    return (payload as Record<string, unknown>).data as T;
  }
  return payload as T;
}

// ---------------------------------------------------------------------------
// Types — page-facing (mapped from backend DTOs below)
// ---------------------------------------------------------------------------

export type TripType = "ONE_WAY" | "ROUND_TRIP" | "MULTI_CITY";
/** Backend CabinClass has no FIRST — only these three. */
export type Cabin = "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS";
export type SpecialFare =
  | "REGULAR"
  | "STUDENT"
  | "SENIOR_CITIZEN"
  | "ARMED_FORCES";

export const CABIN_LABELS: Record<Cabin, string> = {
  ECONOMY: "Economy",
  PREMIUM_ECONOMY: "Premium Economy",
  BUSINESS: "Business",
};

export const SPECIAL_FARE_LABELS: Record<SpecialFare, string> = {
  REGULAR: "Regular",
  STUDENT: "Student",
  SENIOR_CITIZEN: "Senior Citizen",
  ARMED_FORCES: "Armed Forces",
};

export interface FareFamily {
  /** Backend FareFamily enum: VALUE | CLASSIC | FLEX */
  id: string;
  name: string;
  price: number;
  cabinBag: string;
  checkinBag: string;
  cancellation: string;
  cancellationFee?: number;
  dateChangeFee?: number;
  seatSelection: string;
  meal: string;
  refundable: boolean;
}

export interface Flight {
  /** Backend Long id, carried as a string. */
  id: string;
  flightNumber: string;
  airline: string;
  airlineCode: string;
  origin: string;
  originCode: string;
  destination: string;
  destinationCode: string;
  departureTime: string; // ISO string
  arrivalTime: string; // ISO string
  durationMinutes: number;
  stops: number;
  stopCities?: string[];
  stopInfo?: string;
  terminal?: string;
  aircraft?: string;
  baseFare: number;
  taxes?: number;
  totalFare: number;
  refundable: boolean;
  availableSeats?: number;
  fareFamilies: FareFamily[];
  status?: string;
  gate?: string;
  delayMinutes?: number;
  demo?: boolean;
  provider?: string;
}

export interface FlightSearchParams {
  tripType: TripType;
  origin: string;
  destination: string;
  date: string; // YYYY-MM-DD
  returnDate?: string;
  adults: number;
  children: number;
  infants: number;
  cabin: Cabin;
  specialFare: SpecialFare;
}

export interface FlightSegment {
  origin: string;
  destination: string;
  date: string;
}

export interface PassengerInput {
  firstName: string;
  lastName: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  type: "ADULT" | "CHILD" | "INFANT";
  seatNumber?: string;
}

/** Page-facing booking input. Mapped to FlightBookingRequest in create(). */
export interface BookingRequest {
  /** Numeric flight id (backend Long) as a string. */
  flightId: string;
  returnFlightId?: string;
  /** Outbound travel date — REQUIRED by the backend. */
  departureDate: string;
  returnDate?: string;
  /** Backend FareFamily enum: VALUE | CLASSIC | FLEX */
  fareFamily: string;
  cabin: Cabin;
  tripType: TripType;
  passengers: PassengerInput[];
  /** Add-on code -> quantity, e.g. { EXTRA_BAGGAGE: 1, MEAL: 2 } */
  addons?: Record<string, number>;
  idempotencyKey: string;
}

/** Flattened booking view — mirrors FlightBookingResponse (no nested flight). */
export interface FlightBooking {
  pnr: string;
  status: "CONFIRMED" | "CANCELLED" | "COMPLETED";
  flightNumber: string;
  airlineCode: string;
  airline?: string;
  originCode: string;
  destinationCode: string;
  departure: string;
  arrival: string;
  /** Backend FareFamily enum string. */
  fareFamily: string;
  fareFamilyName?: string;
  cabinClass: string;
  tripType: string;
  returnFlightId?: number | null;
  passengers: PassengerInput[];
  addons?: Record<string, number>;
  /** Comma-separated seats from the backend, e.g. "12A,12B". */
  seatNumbers?: string;
  /** Derived from seatNumbers. */
  seats?: string[];
  totalAmount: number;
  currency?: string;
  paymentStatus?: string;
  refundAmount?: number;
  refundStatus?: string;
  provider?: string;
  demo?: boolean;
  createdAt?: string;
  /** Attached client-side when the full Flight is known (book flow). */
  flight?: Flight;
}

export interface CancelResult {
  pnr: string;
  status: string;
  refundAmount: number;
  cancellationFee: number;
  refundStatus?: string;
}

export interface FlightStatus {
  flightId?: number;
  flightNumber: string;
  airlineCode?: string;
  originCode?: string;
  origin?: string;
  destinationCode?: string;
  destination?: string;
  scheduledDeparture?: string;
  estimatedDeparture?: string;
  scheduledArrival?: string;
  estimatedArrival?: string;
  /** ON_TIME | DELAYED | BOARDING | DEPARTED | ARRIVED | CANCELLED */
  status: string;
  delayMinutes?: number;
  terminal?: string;
  gate?: string;
  baggageBelt?: string;
  provider?: string;
  demo?: boolean;
}

/** Mirrors CheckinResponse: window + seats + airline check-in URL. */
export interface CheckInInfo {
  pnr: string;
  flightNumber: string;
  airlineCode: string;
  departure: string;
  checkinOpensAt?: string;
  checkinClosesAt?: string;
  checkinAvailable: boolean;
  boardingPassAvailable: boolean;
  checkinUrl?: string | null;
  availableSeats: string[];
  provider?: string;
  demo?: boolean;
  note?: string;
}

export interface SearchResult {
  outbound: Flight[];
  inbound: Flight[];
  demo: boolean;
  message?: string;
}

// ---------------------------------------------------------------------------
// Backend DTOs (raw JSON) + mappers
// ---------------------------------------------------------------------------

interface FareDtoRaw {
  family: string;
  cabinBagKg: number;
  checkinBagKg: number;
  cancelFee: number;
  changeFee: number;
  seatIncluded: boolean;
  mealIncluded: boolean;
  price: number;
}

interface FlightDtoRaw {
  id: number;
  flightNumber: string;
  airlineCode: string;
  airlineName: string;
  originCode: string;
  originCity: string;
  destinationCode: string;
  destinationCity: string;
  departure: string;
  arrival: string;
  durationMinutes: number;
  stops: number;
  stopInfo?: string;
  aircraft?: string;
  basePrice: number;
  fares?: FareDtoRaw[];
  offerId?: string;
  provider?: string;
  demo?: boolean;
}

interface FlightSearchResponseRaw {
  outbound?: FlightDtoRaw[];
  inbound?: FlightDtoRaw[];
  provider?: string;
  demo?: boolean;
  message?: string;
}

interface FlightBookingResponseRaw {
  pnr: string;
  flightNumber: string;
  airlineCode: string;
  originCode: string;
  destinationCode: string;
  departure: string;
  arrival: string;
  fareFamily: string;
  cabinClass: string;
  tripType: string;
  returnFlightId?: number | null;
  passengers?: Array<{
    firstName: string;
    lastName: string;
    age: number;
    gender: string;
    type: string;
    seatNumber?: string;
  }>;
  addons?: Record<string, number>;
  seatNumbers?: string;
  totalAmount: number;
  currency?: string;
  status: string;
  paymentStatus?: string;
  refundAmount?: number;
  refundStatus?: string;
  provider?: string;
  demo?: boolean;
  createdAt?: string;
}

function prettyFamily(family: string): string {
  switch (family) {
    case "VALUE":
      return "Value";
    case "CLASSIC":
      return "Classic";
    case "FLEX":
      return "Flex";
    default:
      return family.charAt(0) + family.slice(1).toLowerCase();
  }
}

function mapFare(dto: FareDtoRaw): FareFamily {
  const price = Number(dto.price ?? 0);
  const cancelFee = Number(dto.cancelFee ?? 0);
  const changeFee = Number(dto.changeFee ?? 0);
  return {
    id: dto.family,
    name: prettyFamily(dto.family),
    price,
    cabinBag: `${dto.cabinBagKg ?? 0} kg cabin`,
    checkinBag: `${dto.checkinBagKg ?? 0} kg`,
    cancellation:
      cancelFee === 0
        ? "Free cancellation"
        : `Cancellation fee ${formatINR(cancelFee)}`,
    cancellationFee: cancelFee,
    dateChangeFee: changeFee,
    seatSelection: dto.seatIncluded ? "Included" : "Paid",
    meal: dto.mealIncluded ? "Included" : "Paid",
    refundable: cancelFee < price,
  };
}

function mapFlight(dto: FlightDtoRaw): Flight {
  const fares = (dto.fares ?? []).map(mapFare);
  const totalFare =
    fares.length > 0
      ? Math.min(...fares.map((f) => f.price))
      : Number(dto.basePrice ?? 0);
  const stopCities = dto.stopInfo
    ? [...dto.stopInfo.matchAll(/via\s+([A-Z]{3})/g)].map((m) => m[1])
    : [];
  return {
    id: String(dto.id),
    flightNumber: dto.flightNumber,
    airline: dto.airlineName,
    airlineCode: dto.airlineCode,
    origin: dto.originCity,
    originCode: dto.originCode,
    destination: dto.destinationCity,
    destinationCode: dto.destinationCode,
    departureTime: dto.departure,
    arrivalTime: dto.arrival,
    durationMinutes: dto.durationMinutes,
    stops: dto.stops,
    stopCities: stopCities.length > 0 ? stopCities : undefined,
    stopInfo: dto.stopInfo,
    aircraft: dto.aircraft,
    baseFare: Number(dto.basePrice ?? 0),
    totalFare,
    refundable: fares.some((f) => f.refundable),
    fareFamilies: fares,
    demo: dto.demo,
    provider: dto.provider,
  };
}

/** Build a minimal Flight view from a flattened booking (manage/check-in). */
export function flightFromBooking(b: FlightBooking): Flight {
  const dep = new Date(b.departure).getTime();
  const arr = new Date(b.arrival).getTime();
  const duration = Number.isFinite(dep) && Number.isFinite(arr)
    ? Math.max(0, Math.round((arr - dep) / 60000))
    : 0;
  return {
    id: "0",
    flightNumber: b.flightNumber,
    airline: b.airline ?? b.airlineCode,
    airlineCode: b.airlineCode,
    origin: b.originCode,
    originCode: b.originCode,
    destination: b.destinationCode,
    destinationCode: b.destinationCode,
    departureTime: b.departure,
    arrivalTime: b.arrival,
    durationMinutes: duration,
    stops: 0,
    baseFare: b.totalAmount,
    totalFare: b.totalAmount,
    refundable: false,
    fareFamilies: [],
  };
}

function mapBooking(dto: FlightBookingResponseRaw): FlightBooking {
  const seats = dto.seatNumbers
    ? dto.seatNumbers.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  return {
    pnr: dto.pnr,
    status: dto.status as FlightBooking["status"],
    flightNumber: dto.flightNumber,
    airlineCode: dto.airlineCode,
    originCode: dto.originCode,
    destinationCode: dto.destinationCode,
    departure: dto.departure,
    arrival: dto.arrival,
    fareFamily: dto.fareFamily,
    fareFamilyName: prettyFamily(dto.fareFamily),
    cabinClass: dto.cabinClass,
    tripType: dto.tripType,
    returnFlightId: dto.returnFlightId,
    passengers: (dto.passengers ?? []).map((p) => ({
      firstName: p.firstName,
      lastName: p.lastName,
      age: p.age,
      gender: (p.gender ?? "OTHER") as PassengerInput["gender"],
      type: (p.type ?? "ADULT") as PassengerInput["type"],
      seatNumber: p.seatNumber,
    })),
    addons: dto.addons,
    seatNumbers: dto.seatNumbers,
    seats,
    totalAmount: Number(dto.totalAmount ?? 0),
    currency: dto.currency,
    paymentStatus: dto.paymentStatus,
    refundAmount:
      dto.refundAmount === undefined || dto.refundAmount === null
        ? undefined
        : Number(dto.refundAmount),
    refundStatus: dto.refundStatus,
    provider: dto.provider,
    demo: dto.demo,
    createdAt: dto.createdAt,
  };
}

function mapSearchResponse(raw: FlightSearchResponseRaw): SearchResult {
  return {
    outbound: (raw.outbound ?? []).map(mapFlight),
    inbound: (raw.inbound ?? []).map(mapFlight),
    demo: raw.demo ?? true,
    message: raw.message,
  };
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

export async function searchFlights(
  params: FlightSearchParams,
): Promise<SearchResult> {
  const query: Record<string, string | number> = {
    origin: params.origin,
    destination: params.destination,
    date: params.date,
    tripType: params.tripType,
    // Backend takes a single total passenger count.
    passengers: params.adults + params.children + params.infants,
    cabin: params.cabin,
    sort: "price",
  };
  if (params.returnDate) query.returnDate = params.returnDate;
  const res = await api.get("/api/flights/search", { params: query });
  return mapSearchResponse(unwrap<FlightSearchResponseRaw>(res.data));
}

/** Multi-city: one result set per leg via POST /api/flights/search/multi-city. */
export async function searchMultiCity(
  segments: FlightSegment[],
  common: Omit<FlightSearchParams, "origin" | "destination" | "date" | "tripType">,
): Promise<Flight[][]> {
  const res = await api.post("/api/flights/search/multi-city", {
    legs: segments.map((s) => ({
      origin: s.origin,
      destination: s.destination,
      date: s.date,
    })),
    passengers: common.adults + common.children + common.infants,
    cabin: common.cabin,
    sort: "price",
  });
  const list = unwrap<FlightSearchResponseRaw[]>(res.data);
  return (Array.isArray(list) ? list : []).map(
    (r) => mapSearchResponse(r).outbound,
  );
}

export async function searchAirports(q: string): Promise<
  Array<{ code: string; city: string; name: string }>
> {
  const res = await api.get("/api/flights/airports", { params: { q } });
  return unwrap<Array<{ code: string; city: string; name: string }>>(res.data);
}

export async function getFlight(id: string): Promise<Flight> {
  const res = await api.get(`/api/flights/${encodeURIComponent(id)}`);
  return mapFlight(unwrap<FlightDtoRaw>(res.data));
}

export async function getFares(id: string): Promise<FareFamily[]> {
  const res = await api.get(`/api/flights/${encodeURIComponent(id)}/fares`);
  return (unwrap<FareDtoRaw[]>(res.data) ?? []).map(mapFare);
}

export async function createFlightBooking(
  payload: BookingRequest,
): Promise<FlightBooking> {
  const body = {
    flightId: Number(payload.flightId),
    returnFlightId: payload.returnFlightId
      ? Number(payload.returnFlightId)
      : undefined,
    departureDate: payload.departureDate,
    returnDate: payload.returnDate,
    fareFamily: payload.fareFamily,
    cabin: payload.cabin,
    tripType: payload.tripType,
    passengers: payload.passengers.map((p) => ({
      firstName: p.firstName,
      lastName: p.lastName,
      age: p.age,
      gender: p.gender,
      type: p.type,
    })),
    addons: payload.addons ?? {},
    idempotencyKey: payload.idempotencyKey,
  };
  const res = await api.post("/api/flight-bookings", body, {
    headers: { "Idempotency-Key": payload.idempotencyKey },
  });
  return mapBooking(unwrap<FlightBookingResponseRaw>(res.data));
}

/** Seat selection after booking: POST /api/flight-bookings/{pnr}/seats */
export async function selectSeats(
  pnr: string,
  seats: string[],
): Promise<FlightBooking> {
  const res = await api.post(
    `/api/flight-bookings/${encodeURIComponent(pnr.trim().toUpperCase())}/seats`,
    { seats },
  );
  return mapBooking(unwrap<FlightBookingResponseRaw>(res.data));
}

export async function getMyFlightBookings(): Promise<FlightBooking[]> {
  const res = await api.get("/api/flight-bookings", {
    params: { page: 0, size: 50 },
  });
  const data = unwrap<
    FlightBookingResponseRaw[] | { content?: FlightBookingResponseRaw[] }
  >(res.data);
  const list = Array.isArray(data)
    ? data
    : (data?.content ?? []);
  return list.map(mapBooking);
}

export async function getFlightBookingByPnr(
  pnr: string,
): Promise<FlightBooking> {
  const res = await api.get(
    `/api/flight-bookings/${encodeURIComponent(pnr.trim().toUpperCase())}`,
  );
  return mapBooking(unwrap<FlightBookingResponseRaw>(res.data));
}

export async function cancelFlightBooking(
  pnr: string,
): Promise<CancelResult> {
  const res = await api.post(
    `/api/flight-bookings/${encodeURIComponent(pnr.trim().toUpperCase())}/cancel`,
  );
  const booking = mapBooking(unwrap<FlightBookingResponseRaw>(res.data));
  const refund = booking.refundAmount ?? 0;
  return {
    pnr: booking.pnr,
    status: booking.status,
    refundAmount: refund,
    cancellationFee: Math.max(0, booking.totalAmount - refund),
    refundStatus: booking.refundStatus,
  };
}

/**
 * Live status by NUMERIC flight id (backend Long) — not the flight number.
 * Resolve the id via search first (see the status page).
 */
export async function getFlightStatus(
  flightId: string | number,
): Promise<FlightStatus> {
  const res = await api.get(
    `/api/flights/${encodeURIComponent(String(flightId))}/status`,
  );
  const d = unwrap<{
    flightId: number;
    flightNumber: string;
    airlineCode: string;
    originCode: string;
    destinationCode: string;
    scheduledDeparture: string;
    estimatedDeparture: string;
    scheduledArrival: string;
    estimatedArrival: string;
    status: string;
    delayMinutes: number;
    terminal: string;
    gate: string;
    baggageBelt: string;
    provider?: string;
    demo?: boolean;
  }>(res.data);
  return {
    flightId: d.flightId,
    flightNumber: d.flightNumber,
    airlineCode: d.airlineCode,
    originCode: d.originCode,
    origin: d.originCode,
    destinationCode: d.destinationCode,
    destination: d.destinationCode,
    scheduledDeparture: d.scheduledDeparture,
    estimatedDeparture: d.estimatedDeparture,
    scheduledArrival: d.scheduledArrival,
    estimatedArrival: d.estimatedArrival,
    status: d.status,
    delayMinutes: d.delayMinutes,
    terminal: d.terminal,
    gate: d.gate,
    baggageBelt: d.baggageBelt,
    provider: d.provider,
    demo: d.demo,
  };
}

export async function getCheckInInfo(pnr: string): Promise<CheckInInfo> {
  const res = await api.get(
    `/api/flights/${encodeURIComponent(pnr.trim().toUpperCase())}/checkin`,
  );
  const d = unwrap<{
    pnr: string;
    flightNumber: string;
    airlineCode: string;
    departure: string;
    checkinOpensAt: string;
    checkinClosesAt: string;
    checkinAvailable: boolean;
    boardingPassAvailable: boolean;
    checkinUrl?: string | null;
    availableSeats?: string[];
    provider?: string;
    demo?: boolean;
    note?: string;
  }>(res.data);
  return {
    pnr: d.pnr,
    flightNumber: d.flightNumber,
    airlineCode: d.airlineCode,
    departure: d.departure,
    checkinOpensAt: d.checkinOpensAt,
    checkinClosesAt: d.checkinClosesAt,
    checkinAvailable: d.checkinAvailable,
    boardingPassAvailable: d.boardingPassAvailable,
    checkinUrl: d.checkinUrl,
    availableSeats: d.availableSeats ?? [],
    provider: d.provider,
    demo: d.demo,
    note: d.note,
  };
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

export function timeBucket(hour: number): string {
  if (hour < 6) return "Before 6 AM";
  if (hour < 12) return "6 AM – 12 PM";
  if (hour < 18) return "12 PM – 6 PM";
  return "After 6 PM";
}

export function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `trip-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysISO(dateISO: string, days: number): string {
  const d = new Date(`${dateISO}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
