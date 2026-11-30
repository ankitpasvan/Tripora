/* Tripora API client (Worker 9 scope).
   Base URL: NEXT_PUBLIC_API_URL is expected to include the /api prefix,
   e.g. http://localhost:8080/api (dev) or https://<render-host>/api (prod).
   JWT is read from localStorage key "tripora_token" (shared auth convention).
   Responses may be enveloped { success, data } or raw JSON — both handled. */

export const API_BASE =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api").replace(/\/$/, "");

export const TOKEN_KEY = "tripora_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function isAuthed(): boolean {
  return !!getToken();
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function unwrap<T>(json: unknown): T {
  if (json && typeof json === "object" && "data" in (json as Record<string, unknown>)) {
    return (json as Record<string, unknown>).data as T;
  }
  return json as T;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = { ...(init.headers as Record<string, string> | undefined) };
  if (!(init.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Could not reach the server. Check your connection and try again.");
  }
  if (res.status === 401) {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(TOKEN_KEY);
      window.location.href = "/auth/login";
    }
    throw new ApiError(401, "Your session has expired. Please sign in again.");
  }
  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  if (!res.ok) {
    const body: Record<string, unknown> =
      json && typeof json === "object" ? (json as Record<string, unknown>) : {};
    const msg =
      (typeof body.message === "string" ? body.message : "") ||
      (typeof body.error === "string" ? body.error : "") ||
      `Request failed (${res.status})`;
    throw new ApiError(res.status, msg);
  }
  return unwrap<T>(json);
}

export const apiGet = <T,>(path: string) => request<T>(path, { method: "GET" });
export const apiPost = <T,>(path: string, body?: unknown) =>
  request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });
export const apiPut = <T,>(path: string, body?: unknown) =>
  request<T>(path, { method: "PUT", body: body === undefined ? undefined : JSON.stringify(body) });
export const apiDelete = <T,>(path: string) => request<T>(path, { method: "DELETE" });

export function apiPostForm<T>(path: string, form: FormData): Promise<T> {
  return request<T>(path, { method: "POST", body: form });
}

/* ---------- shared types ---------- */

export interface Station {
  code: string;
  name: string;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine?: string;
  rating?: number;
  vegOnly?: boolean;
  deliveryFee?: number;
  minOrder?: number;
  etaMinutes?: number;
  stationCode?: string;
  imageUrl?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  veg: boolean;
  category: string;
  available?: boolean;
}

export interface FoodOrderItem {
  name: string;
  quantity: number;
  price: number;
}

export interface FoodOrder {
  orderNo: string;
  status: string;
  restaurantName?: string;
  restaurantId?: string;
  stationCode?: string;
  pnr?: string;
  totalAmount: number;
  items: FoodOrderItem[];
  createdAt?: string;
  deliveryTime?: string;
  rating?: number;
  ratingComment?: string;
}

export type ComplaintCategory =
  | "TRAIN_BOOKING"
  | "FLIGHT_BOOKING"
  | "FOOD_ORDER"
  | "REFUND"
  | "TRAIN_DELAY"
  | "CLEANLINESS"
  | "STAFF_BEHAVIOUR"
  | "OTHER";

export const COMPLAINT_CATEGORIES: { value: ComplaintCategory; label: string }[] = [
  { value: "TRAIN_BOOKING", label: "Train booking" },
  { value: "FLIGHT_BOOKING", label: "Flight booking" },
  { value: "FOOD_ORDER", label: "Food order" },
  { value: "REFUND", label: "Refund" },
  { value: "TRAIN_DELAY", label: "Train delay" },
  { value: "CLEANLINESS", label: "Cleanliness" },
  { value: "STAFF_BEHAVIOUR", label: "Staff behaviour" },
  { value: "OTHER", label: "Other" },
];

export interface ComplaintResponse {
  message: string;
  by?: string;
  at?: string;
}

export interface Complaint {
  complaintNo: string;
  category: string;
  subject: string;
  description: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
  bookingRef?: string;
  responses?: ComplaintResponse[];
  escalated?: boolean;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface BookingSummary {
  id: string | number;
  type: "TRAIN" | "FLIGHT";
  ref?: string;
  from: string;
  to: string;
  date: string;
  departureTime?: string;
  amount: number;
  status: string;
}

export interface BudgetTrip {
  id: string;
  label: string;
  mode: "TRAIN" | "FLIGHT" | "FOOD" | "OTHER";
  fare: number;
  date: string;
}

export interface Budget {
  id: string;
  name: string;
  totalBudget: number;
  trips: BudgetTrip[];
  createdAt?: string;
}

export interface GroupMember {
  id?: string;
  name: string;
  email?: string;
  role?: string;
}

export interface TravelGroup {
  id: string;
  name: string;
  tripLabel?: string;
  from?: string;
  to?: string;
  date?: string;
  mode?: string;
  members: GroupMember[];
  createdAt?: string;
}

/* ---------- formatters ---------- */

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export function fmtDate(d?: string): string {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function fmtDateTime(d?: string): string {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
