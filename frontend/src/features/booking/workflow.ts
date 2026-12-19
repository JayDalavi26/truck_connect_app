import type { BookingStatus, Truck } from "@/types";

export const JOURNEY_STAGES: BookingStatus[] = [
  "Requested", "Accepted", "Confirmed", "At Pickup", "Loading", "In Transit", "At Dropoff", "Delivered",
];

export const DRIVER_ACTIONS: Partial<Record<BookingStatus, { status: BookingStatus; label: string }>> = {
  Confirmed: { status: "At Pickup", label: "Mark arrived at pickup" },
  "At Pickup": { status: "Loading", label: "Confirm loading started" },
  Loading: { status: "In Transit", label: "Goods loaded - start trip" },
  "In Transit": { status: "At Dropoff", label: "Mark arrived at delivery" },
  "At Dropoff": { status: "Delivered", label: "Verify code and complete delivery" },
};

export function isActiveBooking(status: BookingStatus): boolean {
  return status !== "Delivered" && status !== "Cancelled";
}

export function nextIncomingRequest<T extends { reference: string; status: BookingStatus }>(requests: readonly T[], previousReference: string | null): T | null {
  return requests.find((request) => request.status === "Requested" && request.reference === previousReference)
    ?? requests.find((request) => request.status === "Requested") ?? null;
}

export function recommendTruck(trucks: Truck[], weightTons: number): Truck | null {
  if (!Number.isFinite(weightTons) || weightTons <= 0) return null;
  return [...trucks]
    .filter((truck) => truck.verified && truck.capacityTons >= weightTons)
    .sort((a, b) => a.distanceKm - b.distanceKm || a.capacityTons - b.capacityTons || b.driverRating - a.driverRating)[0] ?? null;
}

export function payloadFit(truck: Truck, weightTons: number): string {
  if (weightTons > truck.capacityTons) return "This truck cannot carry the requested weight.";
  return `${weightTons} t load fits ${truck.capacityTons} t payload, leaving ${(truck.capacityTons - weightTons).toFixed(1)} t spare.`;
}
