"use client";

import { CheckCircle2, ClipboardList, Inbox, RefreshCw, Route } from "lucide-react";
import { useCallback, useState } from "react";
import { KpiCard } from "@/components/common/kpi-card";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { ActiveTrip } from "@/components/driver/active-trip";
import { DriverLocation } from "@/components/driver/driver-location";
import { RequestCard } from "@/components/driver/request-card";
import { DriverRequestAlerts } from "@/components/driver/request-alerts";
import { ReturnLoadDemo } from "@/components/driver/return-load-demo";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConnectionNotice } from "@/features/booking/connection-notice";
import { isActiveBooking } from "@/features/booking/workflow";
import { formatDate } from "@/lib/format";
import { usePolling } from "@/lib/use-polling";
import { USE_API, driverService } from "@/services/api";
import type { BookingDetail, BookingStatus } from "@/types";

export default function DriverDashboard() {
  const toast = useToast();
  const loader = useCallback((signal: AbortSignal) => driverService.workspace(signal), []);
  const { data, error, refresh, setData } = usePolling(loader, USE_API);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const requests = data?.bookings.filter((booking) => booking.status === "Requested") ?? [];
  const assigned = data?.bookings.filter((booking) => booking.status !== "Requested" && booking.status !== "Cancelled") ?? [];
  const active = assigned.filter((booking) => isActiveBooking(booking.status));
  const trip = assigned.find((booking) => booking.reference === selected) ?? active[0] ?? assigned[0] ?? null;

  const perform = async (operation: () => Promise<unknown>, message: string): Promise<boolean> => {
    setBusy(true);
    setActionError(null);
    try {
      await operation();
      refresh();
      toast(message);
      return true;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not save your action.");
      refresh();
      return false;
    } finally {
      setBusy(false);
    }
  };

  const respond = (booking: BookingDetail, action: "accept" | "reject") => perform(async () => {
    const updated = await driverService.respond(booking.reference, action);
    if (action === "accept") setSelected(updated.reference);
    setData((current) => current && ({ ...current, bookings: action === "reject"
      ? current.bookings.filter((item) => item.reference !== updated.reference)
      : current.bookings.map((item) => item.reference === updated.reference ? updated : item) }));
  }, action === "accept" ? "You won the request. Pickup directions are ready; waiting for customer advance." : "Request hidden for you. Other eligible drivers can still accept.");

  const progress = (status: BookingStatus, code?: string) => perform(async () => {
    if (!trip) throw new Error("Select a trip first.");
    const updated = await driverService.progress(trip.reference, status, code);
    setData((current) => current && ({ ...current, bookings: current.bookings.map((item) => item.reference === updated.reference ? updated : item) }));
  }, status === "Delivered" ? "Delivery code verified. Trip saved as delivered." : "Trip event saved. The customer will see the update.");

  if (!USE_API) return <ConnectionNotice />;
  return (
    <>
      <PageHeader title="Driver dispatch workspace" subtitle="Requests, availability and trip events are saved in the backend. Refreshes every 4 seconds." action={<Button variant="outline" onClick={refresh}><RefreshCw className="h-4 w-4" />Refresh</Button>} />
      <DriverRequestAlerts requests={requests} online={data?.online ?? false} disabled={busy || !!error} error={actionError ?? error} onRespond={respond} />
      {(error || actionError) && <div role="alert" className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">{actionError ?? error} {error && "Displayed data may be out of date."}</div>}
      {!data ? <p role="status">{error ? "Unable to load your driver workspace." : "Loading driver workspace..."}</p> : (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-navy p-6 text-white">
            <div><h2 className="font-semibold">{data.online ? "You are online for requests" : "You are offline"}</h2><p className="mt-1 text-sm text-white/70">Availability is shared with customer search. Active trips remain visible when offline.</p></div>
            <Button disabled={busy || !!error} variant={data.online ? "outline" : "success"} onClick={() => perform(async () => setData(await driverService.availability(!data.online)), data.online ? "You are now offline." : "You are now online.")}>{data.online ? "Go offline" : "Go online"}</Button>
          </div>
          <div className="mb-6"><DriverLocation online={data.online} location={data.location} updatedAt={data.locationUpdatedAt} onSaved={refresh} /></div>
          <div className="grid gap-4 sm:grid-cols-3">
            <KpiCard icon={ClipboardList} label="Requests for you" value={String(requests.length)} />
            <KpiCard icon={Route} label="Accepted / active trips" value={String(active.length)} />
            <KpiCard icon={CheckCircle2} label="Delivered in this list" value={String(assigned.filter((booking) => booking.status === "Delivered").length)} hint="Backend records, not lifetime earnings" />
          </div>
          <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
            <div className="space-y-6">
              <Card id="requests">
                <CardHeader title="Booking requests" subtitle={data.online ? "Nearby eligible requests; the first valid acceptance wins" : "Go online before accepting new requests"} />
                <div className="space-y-4">{requests.length ? requests.map((booking) => <RequestCard key={booking.reference} request={booking} disabled={busy || !data.online || !!error} onAccept={() => respond(booking, "accept")} onReject={() => respond(booking, "reject")} />) : <p className="flex items-center gap-2 py-6 text-sm text-muted"><Inbox className="h-5 w-5" />No eligible requests. Share a recent position near the pickup and check payload, category and schedule.</p>}</div>
              </Card>
              <Card>
                <CardHeader title="Your trips and pickup windows" />
                <div className="space-y-3">{assigned.length ? assigned.map((booking) => <button key={booking.reference} onClick={() => setSelected(booking.reference)} aria-pressed={trip?.reference === booking.reference} className={`w-full rounded-xl border p-4 text-left ${trip?.reference === booking.reference ? "border-accent bg-orange-50" : "border-slate-200"}`}><div className="flex flex-wrap justify-between gap-2"><span className="text-sm font-semibold">{booking.pickup} → {booking.destination}</span><StatusBadge status={booking.status} /></div><p className="mt-2 text-xs text-muted">{booking.reference} · {formatDate(booking.pickupDate)} · {booking.pickupWindowStart}–{booking.pickupWindowEnd} IST</p></button>) : <p className="text-sm text-muted">No accepted trips yet.</p>}</div>
              </Card>
              <ReturnLoadDemo key={trip?.reference ?? "none"} trip={trip} />
            </div>
            <ActiveTrip key={trip?.reference ?? "none"} trip={trip} busy={busy || !!error} onProgress={progress} />
          </div>
        </>
      )}
    </>
  );
}
