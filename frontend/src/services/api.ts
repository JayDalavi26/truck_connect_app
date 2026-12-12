import { DEMO_PASSWORD, DEMO_USERS } from "@/constants/catalog";
import type { RegisterInput } from "@/features/authentication/schemas";
import { calculateFare } from "@/lib/fare";
import { getToken, type Session } from "@/lib/session";
import { KEYS, load } from "@/lib/storage";
import { KYC_QUEUE, TRUCKS } from "@/mock-data";
import type { Booking, BookingDetail, BookingSearch, FareBreakdown, KycDocument, KycStatus, Role, Truck } from "@/types";

/**
 * With NEXT_PUBLIC_API_BASE_URL set (see .env.example) every call below goes to the Spring Boot API.
 * Without it the app falls back to the original mock data, so the UI still runs standalone.
 */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
export const USE_API = API_BASE_URL.length > 0;

export class ApiError extends Error {
  constructor(message: string, public status: number, public fieldErrors: Record<string, string> = {}) {
    super(message);
  }
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError("Can’t reach the TruckConnect API. Check that the backend is running.", 0);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string; fieldErrors?: Record<string, string> } | null;
    const fallback = res.status === 401 ? "Your session has expired. Please log in again." : `Request failed (${res.status})`;
    throw new ApiError(body?.message ?? fallback, res.status, body?.fieldErrors ?? {});
  }
  return (await res.json()) as T;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const post = <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });

interface AuthResponse { token: string; user: { id: number; name: string; email: string; mobile?: string; role: Role; city?: string } }
export interface UserProfile { id: number; name: string; email: string; mobile: string; role: Role; city: string }

export const authService = {
  async login(identifier: string, password: string): Promise<Session> {
    if (USE_API) {
      const r = await post<AuthResponse>("/auth/login", { identifier, password });
      return { token: r.token, user: r.user };
    }
    await wait(400);
    const user = DEMO_USERS[identifier.toLowerCase()];
    if (!user || password !== DEMO_PASSWORD) throw new ApiError("Email or password is incorrect. Use a demo account below.", 401);
    return { token: null, user: { id: null, name: user.name, email: identifier.toLowerCase(), role: user.role } };
  },

  async register(v: RegisterInput): Promise<Session> {
    if (USE_API) {
      const { role, fullName, mobile, email, city, extra, password } = v;
      const r = await post<AuthResponse>("/auth/register", { role, fullName, mobile, email, city, extra, password });
      return { token: r.token, user: r.user };
    }
    await wait(500);
    return { token: null, user: { id: null, name: v.fullName, email: v.email, role: v.role } };
  },

  async me(): Promise<UserProfile> {
    return request<UserProfile>("/auth/me");
  },
};

export const truckService = {
  async available(search: BookingSearch | null): Promise<Truck[]> {
    if (!USE_API) { await wait(500); return TRUCKS; }
    const params = new URLSearchParams({
      pickup: search?.pickup ?? "Nagpur",
      weightTons: String(search?.weightTons ?? 0),
      category: search?.truckCategory ?? "Any",
    });
    return request<Truck[]>(`/trucks/available?${params}`);
  },
};

export const fareService = {
  async estimate(truck: Truck, search: BookingSearch): Promise<FareBreakdown> {
    if (!USE_API) return calculateFare(truck, search.tripKm);
    return post<FareBreakdown>("/fares/estimate", {
      truckId: Number(truck.id),
      pickup: search.pickup,
      destination: search.destination,
    });
  },
};

export interface ConfirmedBooking { reference: string; paidAt: string; fare: FareBreakdown; detail?: BookingDetail }

export const bookingService = {
  /** Creates the booking and records the simulated 20% advance. */
  async confirm(search: BookingSearch, truck: Truck): Promise<ConfirmedBooking> {
    if (!USE_API) {
      await wait(900);
      return { reference: `TC-${Math.floor(25000 + Math.random() * 9000)}`, paidAt: new Date().toISOString(), fare: calculateFare(truck, search.tripKm) };
    }
    const created = await post<BookingDetail>("/bookings", {
      truckId: Number(truck.id),
      pickup: search.pickup,
      destination: search.destination,
      pickupDate: search.date,
      goodsCategory: search.goodsCategory,
      weightTons: search.weightTons,
      goodsValue: search.goodsValue,
      notes: search.notes,
    });
    const paid = await post<BookingDetail>(`/bookings/${created.reference}/advance-payment`);
    return { reference: paid.reference, paidAt: new Date().toISOString(), fare: paid.fare, detail: paid };
  },

  async mine(): Promise<Booking[]> {
    return request<Booking[]>("/bookings/mine");
  },

  async get(reference: string): Promise<BookingDetail> {
    return request<BookingDetail>(`/bookings/${encodeURIComponent(reference)}`);
  },

  async adminList(status?: string, q?: string): Promise<Booking[]> {
    const params = new URLSearchParams();
    if (status && status !== "All") params.set("status", status);
    if (q) params.set("q", q);
    const qs = params.toString();
    return request<Booking[]>(`/admin/bookings${qs ? `?${qs}` : ""}`);
  },
};

export const kycService = {
  async list(): Promise<KycDocument[]> {
    if (USE_API) return request<KycDocument[]>("/admin/kyc");
    return load<KycDocument[]>(KEYS.kyc, KYC_QUEUE);
  },

  async review(doc: KycDocument, status: KycStatus): Promise<KycDocument> {
    if (USE_API) return request<KycDocument>(`/admin/kyc/${doc.id.replace("K-", "")}`, { method: "PATCH", body: JSON.stringify({ status }) });
    return { ...doc, status };
  },
};
