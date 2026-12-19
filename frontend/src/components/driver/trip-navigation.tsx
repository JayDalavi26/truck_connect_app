"use client";

import { LocationMap } from "@/components/common/location-map";
import { directionsUrl, navigationTarget } from "@/features/booking/locations";
import type { BookingDetail } from "@/types";

export function TripNavigation({ trip }: { trip: BookingDetail }) {
  const target = navigationTarget(trip);
  if (!target) return null;
  return <div className="my-5 space-y-3 rounded-xl border border-slate-200 p-4">
    <LocationMap label={`Navigate to ${target.phase}`} value={target.point} address={target.address} />
    <a className="inline-flex rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white" href={directionsUrl(target.point)} target="_blank" rel="noopener noreferrer">Open driving directions in Google Maps</a>
    <p className="text-xs text-muted">The selected coordinates identify the target. This optional link opens the external Google Maps website for directions; it does not require an API key. {target.phase === "pickup" && "Destination directions unlock after the customer pickup code is verified."}</p>
  </div>;
}
