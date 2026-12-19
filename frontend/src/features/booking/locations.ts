import type { BookingDetail, GeoPoint } from "@/types";

export function routeDistanceKm(from: GeoPoint, to: GeoPoint): number {
  const radians = (value: number) => value * Math.PI / 180;
  const h = Math.sin(radians(to.lat - from.lat) / 2) ** 2
    + Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(radians(to.lng - from.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function navigationTarget(trip: Pick<BookingDetail, "status" | "pickupVerified" | "pickupLocation" | "destinationLocation" | "pickup" | "destination">) {
  if (["Requested", "Delivered", "Cancelled"].includes(trip.status)) return null;
  const point = trip.pickupVerified ? trip.destinationLocation : trip.pickupLocation;
  return point ? { point, address: trip.pickupVerified ? trip.destination : trip.pickup, phase: trip.pickupVerified ? "destination" : "pickup" } : null;
}

export function directionsUrl(point: GeoPoint): string {
  const query = new URLSearchParams({ api: "1", destination: `${point.lat},${point.lng}`, travelmode: "driving", dir_action: "navigate" });
  return `https://www.google.com/maps/dir/?${query}`;
}

export function customerCallUrl(phone: string | null | undefined): string | null {
  return phone && /^\+?[0-9]{10,15}$/.test(phone) ? `tel:${phone}` : null;
}
