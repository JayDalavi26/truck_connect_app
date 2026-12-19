"use client";

import { CheckCircle2, CreditCard, RefreshCw, ShieldCheck } from "lucide-react";
import { useCallback, useState } from "react";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConnectionNotice } from "@/features/booking/connection-notice";
import { FareBreakdownView } from "@/features/booking/fare-breakdown";
import { FarePolicy } from "@/features/booking/fare-policy";
import { JourneyTimeline } from "@/features/booking/journey-timeline";
import { formatDate, inr } from "@/lib/format";
import { usePolling } from "@/lib/use-polling";
import { USE_API, bookingService } from "@/services/api";

const GUIDANCE = {
  Requested: "Waiting for this driver's response. Open the driver dashboard in a separate private browser window to accept or decline.",
  Accepted: "Your driver accepted. Review the saved fare below and simulate the advance to confirm this booking.",
  Confirmed: "Advance recorded as simulated. The driver can now mark arrival at pickup.",
  "At Pickup": "The driver has reported arrival. Confirm the assigned driver and cargo, then share your pickup code. Loading and transit remain blocked until verification.",
  Loading: "Loading is in progress. The driver starts the trip after goods are loaded.",
  "In Transit": "The shipment is in transit. Status is real backend data; customer-facing live driver tracking is not integrated.",
  "At Dropoff": "The driver reported arrival at delivery. Share your code only after inspecting and receiving the goods.",
  Delivered: "Delivery is recorded. New bookings require the recipient code. The remaining balance and carrier payout are not collected automatically.",
  Cancelled: "This request was declined or cancelled. Choose another truck to try again.",
} as const;

export function CustomerJourney({ reference }: { reference: string }) {
  const toast = useToast();
  const loader = useCallback((signal: AbortSignal) => bookingService.get(reference, signal), [reference]);
  const { data: booking, error, refresh, setData } = usePolling(loader, USE_API);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const act = async (action: "pay" | "cancel") => {
    setBusy(true);
    setActionError(null);
    try {
      const result = await (action === "pay" ? bookingService.payAdvance(reference) : bookingService.cancel(reference));
      setData(result);
      refresh();
      toast(action === "pay" ? "Simulated advance recorded. No real money moved." : "Request cancelled.");
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not save this action.");
      refresh();
    } finally {
      setBusy(false);
    }
  };

  if (!USE_API) return <ConnectionNotice />;
  return (
    <>
      <PageHeader title="Your shipment" subtitle={`Booking ${reference} · Server state refreshes every 4 seconds`} action={<Button variant="outline" onClick={refresh}><RefreshCw className="h-4 w-4" />Refresh</Button>} />
      {(error || actionError) && <div role="alert" className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">{actionError ?? error} {error && "Displayed data may be out of date."}</div>}
      {!booking ? <p role="status" className="p-6 text-muted">{error ? "Unable to load this booking. Check access and retry." : "Loading your shipment..."}</p> : (
        <>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-navy p-6 text-white" aria-live="polite">
            <div className="min-w-0"><p className="text-xs uppercase tracking-wider text-white/60">Shipment status</p><h2 className="mt-2 break-words text-2xl font-semibold">{booking.pickup} → {booking.destination}</h2><p className="mt-3 max-w-2xl text-sm text-white/80">{booking.broadcast && booking.status === "Requested" ? "Waiting for a nearby eligible driver. The first valid acceptance wins; other drivers cannot claim the same request." : GUIDANCE[booking.status]}</p></div>
            <StatusBadge status={booking.status} />
          </div>
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <div className="space-y-6">
              <Card>
                <CardHeader title="Shipment timeline" subtitle="Only saved events appear as completed. Nothing advances on a timer." />
                <JourneyTimeline booking={booking} />
                {booking.status === "Requested" && <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{booking.broadcast ? "Broadcast to online, verified, payload/category-compatible drivers within 10 km, with recent location and no schedule conflict. A driver's decline does not cancel your request. Cancel explicitly if you no longer need a truck." : `Assigned driver: ${booking.driver.name}. This older request is not broadcast.`}</p>}
              </Card>
              <Card>
                <CardHeader title="Your pickup and vehicle" subtitle={`${formatDate(booking.pickupDate)} · ${booking.pickupWindowStart}–${booking.pickupWindowEnd} IST`} />
                <div className="grid gap-4 text-sm sm:grid-cols-2">
                  <div><p className="text-xs text-muted">Driver</p><p className="font-semibold">{booking.driver.name}</p><p className="mt-1 text-muted">{booking.driver.detail}</p></div>
                  <div><p className="text-xs text-muted">{booking.broadcast && booking.status === "Requested" ? "Tariff example, not assigned yet" : "Vehicle"}</p><p className="font-semibold">{booking.truck.name}</p><p className="mt-1 text-muted">{booking.truck.detail} · {booking.truck.extra}</p></div>
                  <div><p className="text-xs text-muted">Cargo</p><p>{booking.weightTons} t · {booking.goodsCategory}</p></div>
                  <div><p className="text-xs text-muted">Declared value (not coverage)</p><p>{inr(booking.goodsValue)}</p></div>
                </div>
                {booking.notes && <p className="mt-4 text-sm text-muted">{booking.notes}</p>}
              </Card>
              {booking.pickupCode && !booking.pickupVerified && booking.status !== "Cancelled" && booking.status !== "Delivered" && (
                <Card className="border border-orange-200 bg-orange-50">
                  <h2 className="font-semibold">Pickup verification</h2>
                  <p className="mt-2 text-sm">Share this pickup code only when your assigned driver is at the pickup and you are ready to hand over the load. Verification unlocks destination directions. It is not your final delivery code.</p>
                  <p className="mt-4 font-mono text-3xl font-semibold tracking-[0.3em]" aria-label={`Pickup code ${booking.pickupCode}`}>{booking.pickupCode}</p>
                </Card>
              )}
              {booking.deliveryCode && booking.status !== "Cancelled" && booking.status !== "Delivered" && (
                <Card className="border border-green-200 bg-green-50">
                  <h2 className="flex items-center gap-2 font-semibold text-green-800"><ShieldCheck className="h-5 w-5" /> Delivery verification</h2>
                  <p className="mt-2 text-sm">Keep this code private until goods have been handed over. The driver cannot retrieve it from their dashboard.</p>
                  <p className="mt-4 font-mono text-3xl font-semibold tracking-[0.3em]" aria-label={`Delivery code ${booking.deliveryCode}`}>{booking.deliveryCode}</p>
                </Card>
              )}
              <Card>
                <CardHeader title="Tracking availability" />
                <p className="text-sm text-muted">Your saved pickup/destination pins and driver actions are available. Live customer-facing driver tracking and road ETA are not connected.</p>
                <ButtonLink className="mt-4" variant="outline" href={`/customer/tracking?ref=${encodeURIComponent(reference)}`}>Open map pins and status</ButtonLink>
              </Card>
            </div>
            <div className="space-y-6">
              <Card className="space-y-5">
                <CardHeader title="Saved fare" />
                <FareBreakdownView fare={booking.fare} />
                {booking.advancePaid && <p className="flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-800"><CheckCircle2 className="h-4 w-4 shrink-0" />{inr(booking.fare.advance)} simulated advance recorded</p>}
                {booking.status === "Accepted" && <Button className="w-full" onClick={() => act("pay")} disabled={busy || !!error}><CreditCard className="h-4 w-4" />{busy ? "Recording..." : `Simulate ${inr(booking.fare.advance)} advance`}</Button>}
                {["Requested", "Accepted"].includes(booking.status) && <Button className="w-full" variant="danger" onClick={() => act("cancel")} disabled={busy || !!error}>Cancel unpaid request</Button>}
                <FarePolicy />
              </Card>
              <Card>
                <CardHeader title={booking.status === "Delivered" ? "What is still simulated?" : "Try the full workflow"} />
                <p className="text-sm text-muted">Use customer and driver accounts in different browser profiles or a private window. Bookings, map pins and driver actions are persisted. Payments, customer-facing live tracking, insurance and settlements are not production integrations.</p>
                <ButtonLink href="/customer/book" className="mt-4" variant="outline">Book another load</ButtonLink>
              </Card>
            </div>
          </div>
        </>
      )}
    </>
  );
}
