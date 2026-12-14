"use client";

import { MapPin, RefreshCw, Route } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/page-header";
import { LocationMap } from "@/components/common/location-map";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { ConnectionNotice } from "@/features/booking/connection-notice";
import { JourneyTimeline } from "@/features/booking/journey-timeline";
import { isActiveBooking } from "@/features/booking/workflow";
import { KEYS, load } from "@/lib/storage";
import { usePolling } from "@/lib/use-polling";
import { USE_API, bookingService } from "@/services/api";

function ShipmentTracking({ reference }: { reference: string }) {
  const loader = useCallback((signal: AbortSignal) => bookingService.get(reference, signal), [reference]);
  const { data: booking, error, refresh } = usePolling(loader);
  return (
    <>
      <PageHeader title="Shipment status & route" subtitle={`${reference} · Saved driver actions, not live GPS`} action={<Button variant="outline" onClick={refresh}><RefreshCw className="h-4 w-4" />Refresh</Button>} />
      {error && <p role="alert" className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error} Displayed data may be out of date.</p>}
      {!booking ? <p role="status">Loading shipment...</p> : (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <Card className="overflow-hidden p-0">
              <div className="border-b border-slate-200 bg-amber-50 p-4 text-sm text-amber-800">Saved locations and trip events, not live driver tracking. No live distance remaining or arrival prediction is available.</div>
              {booking.pickupLocation && booking.destinationLocation ? <div className="space-y-5 p-5">
                <LocationMap label="Saved pickup" value={booking.pickupLocation} address={booking.pickup} />
                <LocationMap label="Saved destination" value={booking.destinationLocation} address={booking.destination} />
                <p className="text-xs text-muted">Planning distance: {booking.fare.distanceKm} km, estimated from straight-line distance with a 1.3 multiplier. Google Maps navigation is separate.</p>
              </div> : (
              <div className="bg-surface px-6 py-12 sm:px-12">
                <div className="flex items-center justify-between gap-6">
                  <div className="text-center"><MapPin className="mx-auto h-8 w-8 text-success" /><p className="mt-2 font-semibold">{booking.pickup}</p><p className="text-xs text-muted">Pickup</p></div>
                  <div className="flex-1 border-t-2 border-dashed border-slate-300" />
                  <Route className="h-10 w-10 shrink-0 text-muted" />
                  <div className="flex-1 border-t-2 border-dashed border-slate-300" />
                  <div className="text-center"><MapPin className="mx-auto h-8 w-8 text-danger" /><p className="mt-2 font-semibold">{booking.destination}</p><p className="text-xs text-muted">Delivery</p></div>
                </div>
                <p className="mt-10 text-center text-sm text-muted">City-to-city planning estimate: {booking.fare.distanceKm} km. Not a routed navigation map.</p>
              </div>
              )}
            </Card>
            <Card>
              <CardHeader title={booking.driver.name} action={<StatusBadge status={booking.status} />} />
              <p className="text-sm text-muted">{booking.truck.name} · {booking.truck.detail}</p>
              <ButtonLink className="mt-4" href={`/customer/bookings/${encodeURIComponent(reference)}`}>Open booking, payment & delivery code</ButtonLink>
            </Card>
          </div>
          <Card><CardHeader title="Persisted trip timeline" subtitle="Refreshes every 4 seconds. No automatic stage advancement." /><JourneyTimeline booking={booking} /></Card>
        </div>
      )}
    </>
  );
}

export default function TrackingPage() {
  const [reference, setReference] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resolved, setResolved] = useState(false);
  useEffect(() => {
    if (!USE_API) return;
    let active = true;
    const resolve = async () => {
      try {
        const fromUrl = new URLSearchParams(window.location.search).get("ref");
        const saved = load<{ reference: string } | null>(KEYS.booking, null)?.reference;
        if (fromUrl || saved) {
          if (active) setReference(fromUrl ?? saved ?? null);
        } else {
          const bookings = await bookingService.mine();
          const chosen = bookings.find((booking) => isActiveBooking(booking.status)) ?? bookings[0];
          if (active) setReference(chosen?.id ?? null);
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Could not find your shipment.");
      } finally {
        if (active) setResolved(true);
      }
    };
    void resolve();
    return () => { active = false; };
  }, []);

  if (!USE_API) return <ConnectionNotice />;
  if (reference) return <ShipmentTracking key={reference} reference={reference} />;
  return <Card><p role={error ? "alert" : "status"} className="text-sm text-muted">{error ?? (resolved ? "No shipments yet. Book a truck to start a shared trip timeline." : "Finding your shipment...")}</p><ButtonLink className="mt-4" href="/customer/book">Book a truck</ButtonLink></Card>;
}
