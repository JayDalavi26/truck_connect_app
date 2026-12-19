import { DEMO_PASSWORD, DEMO_USERS } from "@/constants/catalog";
import type { RegisterInput } from "@/features/authentication/schemas";
import { calculateFare } from "@/lib/fare";
import { getToken, type Session } from "@/lib/session";
import { KEYS, load } from "@/lib/storage";
import { KYC_QUEUE, TRUCKS } from "@/mock-data";
import type { Booking, BookingDetail, BookingSearch, BookingStatus, DriverWorkspace, FareBreakdown, GeoPoint, KycDocument, KycStatus, OwnerDriver, OwnerTruck, Role, Truck } from "@/types";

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
    if (search) {
      params.set("pickupDate", search.date);
      params.set("destination", search.destination);
      params.set("pickupWindowStart", search.pickupWindowStart ?? "09:00");
      params.set("pickupWindowEnd", search.pickupWindowEnd ?? "11:00");
      if (search.pickupLocation && search.destinationLocation) {
        params.set("pickupLat", String(search.pickupLocation.lat)); params.set("pickupLng", String(search.pickupLocation.lng));
        params.set("destinationLat", String(search.destinationLocation.lat)); params.set("destinationLng", String(search.destinationLocation.lng));
      }
    }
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
      pickupLocation: search.pickupLocation,
      destinationLocation: search.destinationLocation,
    });
  },
};

export const bookingService = {
  async create(search: BookingSearch, truck: Truck, idempotencyKey: string): Promise<BookingDetail> {
    return request<BookingDetail>("/bookings", { method: "POST", headers: { "Idempotency-Key": idempotencyKey }, body: JSON.stringify({
      truckId: Number(truck.id),
      pickup: search.pickup,
      destination: search.destination,
      pickupDate: search.date,
      goodsCategory: search.goodsCategory,
      truckCategory: search.truckCategory,
      weightTons: search.weightTons,
      goodsValue: search.goodsValue,
      notes: search.notes,
      pickupWindowStart: search.pickupWindowStart ?? "09:00",
      pickupWindowEnd: search.pickupWindowEnd ?? "11:00",
      pickupLocation: search.pickupLocation,
      destinationLocation: search.destinationLocation,
    }) });
  },

  async payAdvance(reference: string): Promise<BookingDetail> {
    return post<BookingDetail>(`/bookings/${encodeURIComponent(reference)}/advance-payment`);
  },

  async cancel(reference: string): Promise<BookingDetail> {
    return post<BookingDetail>(`/bookings/${encodeURIComponent(reference)}/cancel`);
  },

  async mine(): Promise<Booking[]> {
    return request<Booking[]>("/bookings/mine");
  },

  async get(reference: string, signal?: AbortSignal): Promise<BookingDetail> {
    return request<BookingDetail>(`/bookings/${encodeURIComponent(reference)}`, { signal });
  },

  async adminList(status?: string, q?: string): Promise<Booking[]> {
    const params = new URLSearchParams();
    if (status && status !== "All") params.set("status", status);
    if (q) params.set("q", q);
    const qs = params.toString();
    return request<Booking[]>(`/admin/bookings${qs ? `?${qs}` : ""}`);
  },
};

export const driverService = {
  workspace(signal?: AbortSignal): Promise<DriverWorkspace> {
    return request<DriverWorkspace>("/driver/workspace", { signal });
  },

  availability(online: boolean): Promise<DriverWorkspace> {
    return request<DriverWorkspace>("/driver/availability", { method: "PUT", body: JSON.stringify({ online }) });
  },

  location(point: GeoPoint): Promise<DriverWorkspace> {
    return request<DriverWorkspace>("/driver/location", { method: "PUT", body: JSON.stringify(point) });
  },

  respond(reference: string, action: "accept" | "reject"): Promise<BookingDetail> {
    return post<BookingDetail>(`/driver/bookings/${encodeURIComponent(reference)}/${action}`);
  },

  progress(reference: string, status: BookingStatus, code?: string): Promise<BookingDetail> {
    return post<BookingDetail>(`/driver/bookings/${encodeURIComponent(reference)}/progress`, {
      status, deliveryCode: status === "Delivered" ? code : undefined, pickupCode: status === "Loading" ? code : undefined,
    });
  },
};

export const ownerService = {
  createTruck(truck: { registration: string; category: string; capacityTons: number; ratePerKm: number }): Promise<OwnerTruck> {
    return post<OwnerTruck>("/owner/trucks", truck);
  },
  drivers(signal?: AbortSignal): Promise<OwnerDriver[]> {
    return request<OwnerDriver[]>("/owner/drivers", { signal });
  },
  trucks(signal?: AbortSignal): Promise<OwnerTruck[]> {
    return request<OwnerTruck[]>("/owner/trucks", { signal });
  },
  assign(truckId: string, driverId: number | null): Promise<OwnerTruck> {
    return request<OwnerTruck>(`/owner/trucks/${encodeURIComponent(truckId)}/driver`, {
      method: "PUT", body: JSON.stringify({ driverId }),
    });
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
