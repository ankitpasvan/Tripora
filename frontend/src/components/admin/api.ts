import { api, unwrap, type ApiResponse } from "@/lib/api";

/* ------------------------------------------------------------------ */
/* Types (fields are optional-tolerant: the backend is landing in      */
/* parallel, so every page renders empty states instead of crashing   */
/* when a field is absent).                                            */
/* ------------------------------------------------------------------ */

export interface PageResult<T> {
  items: T[];
  total: number;
  totalPages: number;
  page: number;
}

/** Accepts a Spring Page, an {items,total} envelope, or a bare array. */
export function parsePage<T>(data: unknown): PageResult<T> {
  if (Array.isArray(data)) {
    return { items: data as T[], total: data.length, totalPages: 1, page: 0 };
  }
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (Array.isArray(d.content)) {
      return {
        items: d.content as T[],
        total: typeof d.totalElements === "number" ? d.totalElements : d.content.length,
        totalPages: typeof d.totalPages === "number" ? d.totalPages : 1,
        page: typeof d.number === "number" ? d.number : 0,
      };
    }
    if (Array.isArray(d.items)) {
      return {
        items: d.items as T[],
        total: typeof d.total === "number" ? d.total : d.items.length,
        totalPages: typeof d.totalPages === "number" ? d.totalPages : 1,
        page: typeof d.page === "number" ? d.page : 0,
      };
    }
    if (Array.isArray(d.data)) {
      return { items: d.data as T[], total: d.data.length, totalPages: 1, page: 0 };
    }
  }
  return { items: [], total: 0, totalPages: 1, page: 0 };
}

export function asArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (Array.isArray(d.content)) return d.content as T[];
    if (Array.isArray(d.items)) return d.items as T[];
    if (Array.isArray(d.data)) return d.data as T[];
  }
  return [];
}

export function str(v: unknown, fallback = "—"): string {
  if (v === null || v === undefined || v === "") return fallback;
  return String(v);
}

export function num(v: unknown, fallback = 0): number {
  const n = typeof v === "string" ? Number(v) : (v as number);
  return Number.isFinite(n) ? n : fallback;
}

/** Picks the first present field, e.g. pick(b, "userName", "user", "email"). */
export function pick(obj: unknown, ...keys: string[]): unknown {
  if (!obj || typeof obj !== "object") return undefined;
  const o = obj as Record<string, unknown>;
  for (const k of keys) {
    const v = o[k];
    if (v !== null && v !== undefined && v !== "") return v;
  }
  return undefined;
}

export function displayName(obj: unknown): string {
  const u = pick(obj, "userName", "user", "name");
  if (u && typeof u === "object") {
    const name = pick(u, "name", "email");
    return str(name);
  }
  return str(u);
}

/* ------------------------------- Entities ------------------------------ */

export interface AdminUser {
  id: number | string;
  name?: string;
  email?: string;
  role?: string;
  enabled?: boolean;
  emailVerified?: boolean;
  createdAt?: string;
}

export type BookingType = "TRAIN" | "FLIGHT";

export interface AdminBooking {
  id: number | string;
  type?: BookingType;
  pnr?: string;
  userName?: string;
  userEmail?: string;
  from?: string;
  to?: string;
  travelDate?: string;
  departure?: string;
  trainName?: string;
  flightNumber?: string;
  airline?: string;
  cls?: string;
  cabin?: string;
  fare?: number;
  amount?: number;
  status?: string;
  paymentStatus?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface FoodOrder {
  id: number | string;
  orderNumber?: string;
  pnr?: string;
  userName?: string;
  station?: string;
  stationCode?: string;
  restaurantName?: string;
  items?: Array<{ name?: string; qty?: number; quantity?: number; price?: number }>;
  totalAmount?: number;
  amount?: number;
  status?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface Complaint {
  id: number | string;
  number?: string;
  userName?: string;
  category?: string;
  subject?: string;
  description?: string;
  status?: string;
  adminResponse?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export interface Refund {
  id: number | string;
  bookingType?: string;
  bookingId?: number | string;
  pnr?: string;
  userName?: string;
  amount?: number;
  status?: string;
  reason?: string;
  note?: string;
  adminNote?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface Payment {
  id: number | string;
  bookingType?: string;
  bookingId?: number | string;
  pnr?: string;
  userName?: string;
  method?: string;
  amount?: number;
  status?: string;
  transactionId?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface Overview {
  totalUsers?: number;
  totalBookings?: number;
  trainBookings?: number;
  flightBookings?: number;
  totalRevenue?: number;
  pendingComplaints?: number;
  pendingRefunds?: number;
  recentBookings?: AdminBooking[];
  [key: string]: unknown;
}

export interface DayPoint {
  date?: string;
  label?: string;
  count?: number;
  bookings?: number;
  revenue?: number;
  amount?: number;
}

export interface ReportSummary {
  totalBookings?: number;
  totalRevenue?: number;
  totalRefunds?: number;
  totalUsers?: number;
  bookingsByDay?: DayPoint[];
  revenueByDay?: DayPoint[];
  bookingsByType?: Array<{ type?: string; label?: string; count?: number }>;
  topRoutes?: Array<{ route?: string; label?: string; count?: number }>;
  [key: string]: unknown;
}

export interface AuditLog {
  id: number | string;
  actor?: string;
  actorEmail?: string;
  action?: string;
  entityType?: string;
  entityId?: string | number;
  details?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface PlatformSettings {
  demoMode?: boolean;
  providerModes?: Record<string, string>;
  featureFlags?: Record<string, boolean>;
  [key: string]: unknown;
}

export interface MeUser {
  id?: number | string;
  name?: string;
  email?: string;
  role?: string;
  [key: string]: unknown;
}

/* -------------------------------- API ---------------------------------- */

export async function fetchMe(): Promise<MeUser> {
  const data = await unwrap<MeUser | { user?: MeUser }>(api.get("/api/auth/me"));
  if (data && typeof data === "object" && "user" in (data as Record<string, unknown>)) {
    return (data as { user: MeUser }).user;
  }
  return data as MeUser;
}

export async function fetchOverview(): Promise<Overview> {
  return unwrap<Overview>(api.get("/api/admin/overview"));
}

export interface ListParams {
  page?: number;
  size?: number;
  search?: string;
  status?: string;
  type?: string;
  from?: string;
  to?: string;
}

function params(p: ListParams): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  if (p.page !== undefined) out.page = p.page;
  if (p.size !== undefined) out.size = p.size;
  if (p.search) out.search = p.search;
  if (p.status) out.status = p.status;
  if (p.type) out.type = p.type;
  if (p.from) out.from = p.from;
  if (p.to) out.to = p.to;
  return out;
}

export async function fetchUsers(p: ListParams): Promise<PageResult<AdminUser>> {
  const data = await unwrap<unknown>(api.get("/api/admin/users", { params: params(p) }));
  return parsePage<AdminUser>(data);
}

/** Assumed contract (not in SPEC.md): PUT /api/admin/users/{id}/status {enabled}. */
export async function setUserEnabled(id: number | string, enabled: boolean): Promise<void> {
  await unwrap<unknown>(api.put(`/api/admin/users/${id}/status`, { enabled }));
}

export async function fetchBookings(p: ListParams): Promise<PageResult<AdminBooking>> {
  const data = await unwrap<unknown>(api.get("/api/admin/bookings", { params: params(p) }));
  return parsePage<AdminBooking>(data);
}

export async function fetchBookingDetail(b: AdminBooking): Promise<AdminBooking> {
  const type = (b.type || (b.flightNumber ? "FLIGHT" : "TRAIN")).toString().toUpperCase();
  const path = type === "FLIGHT" ? `/api/bookings/flights/${b.id}` : `/api/bookings/trains/${b.id}`;
  const data = await unwrap<AdminBooking>(api.get(path));
  return { ...data, type: type as BookingType };
}

export async function cancelBooking(b: AdminBooking): Promise<void> {
  const type = (b.type || (b.flightNumber ? "FLIGHT" : "TRAIN")).toString().toUpperCase();
  const path =
    type === "FLIGHT"
      ? `/api/bookings/flights/${b.id}/cancel`
      : `/api/bookings/trains/${b.id}/cancel`;
  await unwrap<unknown>(api.post(path, {}));
}

export async function fetchFoodOrders(p: ListParams): Promise<PageResult<FoodOrder>> {
  const data = await unwrap<unknown>(
    api.get("/api/admin/food-orders", { params: params(p) }),
  );
  return parsePage<FoodOrder>(data);
}

/** Assumed contract (not in SPEC.md): PUT /api/admin/food-orders/{id}/status {status}. */
export async function updateFoodOrderStatus(id: number | string, status: string): Promise<void> {
  await unwrap<unknown>(api.put(`/api/admin/food-orders/${id}/status`, { status }));
}

export async function fetchComplaints(p: ListParams): Promise<PageResult<Complaint>> {
  const data = await unwrap<unknown>(
    api.get("/api/admin/complaints", { params: params(p) }),
  );
  return parsePage<Complaint>(data);
}

/** SPEC.md: PUT /api/admin/complaints/{id} {status, adminResponse}. */
export async function updateComplaint(
  id: number | string,
  body: { status?: string; adminResponse?: string },
): Promise<void> {
  await unwrap<unknown>(api.put(`/api/admin/complaints/${id}`, body));
}

export async function fetchRefunds(p: ListParams): Promise<PageResult<Refund>> {
  const data = await unwrap<unknown>(api.get("/api/admin/refunds", { params: params(p) }));
  return parsePage<Refund>(data);
}

/** Assumed contract (not in SPEC.md): PUT /api/admin/refunds/{id} {status, note}. */
export async function updateRefund(
  id: number | string,
  body: { status: "APPROVED" | "REJECTED"; note?: string },
): Promise<void> {
  await unwrap<unknown>(api.put(`/api/admin/refunds/${id}`, body));
}

/** Endpoint listed in the admin brief; falls back to an honest error state if absent. */
export async function fetchPayments(p: ListParams): Promise<PageResult<Payment>> {
  const data = await unwrap<unknown>(api.get("/api/admin/payments", { params: params(p) }));
  return parsePage<Payment>(data);
}

/** Endpoint listed in the admin brief; falls back to an honest error state if absent. */
export async function fetchReportSummary(from: string, to: string): Promise<ReportSummary> {
  return unwrap<ReportSummary>(
    api.get("/api/admin/reports/summary", { params: { from, to } }),
  );
}

export async function fetchAuditLogs(p: ListParams): Promise<PageResult<AuditLog>> {
  const data = await unwrap<unknown>(
    api.get("/api/admin/audit-logs", { params: params(p) }),
  );
  return parsePage<AuditLog>(data);
}

/** Tries /api/admin/settings, then /api/admin/config; throws if neither exists. */
export async function fetchSettings(): Promise<PlatformSettings> {
  try {
    return await unwrap<PlatformSettings>(api.get("/api/admin/settings"));
  } catch {
    return await unwrap<PlatformSettings>(api.get("/api/admin/config"));
  }
}

/** Keeps the raw ApiResponse (used by the guard for role checks). */
export async function fetchRaw<T>(url: string): Promise<ApiResponse<T>> {
  const res = await api.get<ApiResponse<T>>(url);
  return res.data;
}
