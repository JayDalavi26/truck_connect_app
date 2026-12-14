"use client";

import { ClipboardList, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConnectionNotice } from "@/features/booking/connection-notice";
import { FareBreakdownView } from "@/features/booking/fare-breakdown";
import { FarePolicy } from "@/features/booking/fare-policy";
import { payloadFit } from "@/features/booking/workflow";
import { formatDate } from "@/lib/format";
import { KEYS, load, save } from "@/lib/storage";
import { USE_API, bookingService, fareService } from "@/services/api";
import type { BookingSearch, FareBreakdown, Truck } from "@/types";

interface RequestIdentity { fingerprint: string; key: string }

export default function ConfirmPage() {
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<{ search: BookingSearch; truck: Truck; key: string } | null>(null);
  const [ready, setReady] = useState(false);
  const [fare, setFare] = useState<FareBreakdown | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const savedBooking = load<{ reference: string } | null>(KEYS.booking, null);
    if (savedBooking?.reference) {
      router.replace(`/customer/bookings/${encodeURIComponent(savedBooking.reference)}`);
      return;
    }
    const search = load<BookingSearch | null>(KEYS.search, null);
    const truck = load<Truck | null>(KEYS.truck, null);
    if (search && truck) {
      const fingerprint = JSON.stringify({ search, truckId: truck.id });
      const previous = load<RequestIdentity | null>(KEYS.request, null);
      const identity = previous?.fingerprint === fingerprint ? previous : { fingerprint, key: crypto.randomUUID() };
      save(KEYS.request, identity);
      setDraft({ search, truck, key: identity.key });
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (!draft || !USE_API) return;
    let active = true;
    setError(null);
    setFare(null);
    fareService.estimate(draft.truck, draft.search)
      .then((estimate) => { if (active) setFare(estimate); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load a server estimate."); });
    return () => { active = false; };
  }, [draft, revision]);

  const send = async () => {
    if (!draft || !fare) return;
    setSending(true);
    setError(null);
    try {
      const detail = await bookingService.create(draft.search, draft.truck, draft.key);
      save(KEYS.booking, { reference: detail.reference });
      toast("Request broadcast to eligible nearby drivers. The first valid acceptance wins.");
      router.push(`/customer/bookings/${encodeURIComponent(detail.reference)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send this request. Retry with the same request.");
    } finally {
      setSending(false);
    }
  };

  if (!ready) return <p role="status" className="p-6 text-muted">Loading your booking draft...</p>;
  if (!USE_API) return <ConnectionNotice />;
  if (!draft) return <EmptyState icon={ClipboardList} title="No request in progress" text="Choose your load, pickup window and a suitable truck first." action={<ButtonLink href="/customer/book">Book a truck</ButtonLink>} />;
  if (!draft.search.pickupLocation || !draft.search.destinationLocation) return <EmptyState icon={ClipboardList} title="Choose map pins first" text="This draft predates map-based dispatch. Pin pickup and destination before requesting." action={<ButtonLink href="/customer/book">Choose locations</ButtonLink>} />;

  const { search, truck } = draft;
  return (
    <>
      <PageHeader title="Review your truck request" subtitle="No money is taken now. Driver acceptance comes first, then you can simulate the advance." action={<ButtonLink href="/customer/trucks" variant="outline">Change truck</ButtonLink>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title={`${search.pickup} → ${search.destination}`} subtitle={`${formatDate(search.date)} · Pickup ${search.pickupWindowStart ?? "09:00"}–${search.pickupWindowEnd ?? "11:00"} (India time)`} />
            <p className="text-sm">{search.weightTons} t of {search.goodsCategory} · {truck.category}</p>
            <p className="mt-2 text-sm text-muted">Tariff example: {truck.category}. The first eligible nearby driver to accept will be assigned, not necessarily {truck.driverName}.</p>
            <p className="mt-4 rounded-xl bg-green-50 p-4 text-sm text-green-800">{payloadFit(truck, search.weightTons)} Dimensions, body type and handling requirements still need manual agreement.</p>
            {search.notes && <p className="mt-4 text-sm text-muted">Instructions: {search.notes}</p>}
          </Card>
          <Card>
            <CardHeader title="What happens next?" />
            <ol className="list-inside list-decimal space-y-3 text-sm text-muted">
              <li>Your request is shown to online, suitable drivers with a recent position within 10 km of your pickup.</li>
              <li>Only the first eligible acceptance can win. A decline hides it for that driver only.</li>
              <li>After acceptance, review the saved fare and simulate the 20% advance.</li>
              <li>At pickup, share the pickup code to unlock destination directions. Share the separate delivery code only at final handover.</li>
            </ol>
            <p className="mt-4 text-xs text-muted">Your saved offer fare is the same whichever eligible driver accepts. Vehicle category is enforced only if you required one. Pickup and destination remain approximate-distance pricing, not a Google road-distance quote. No payment gateway is connected.</p>
          </Card>
        </div>
        <Card className="h-fit space-y-5">
          <CardHeader title="Server fare estimate" />
          {error && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}<button className="ml-2 underline" onClick={() => setRevision((value) => value + 1)}>Reload estimate</button></div>}
          {fare ? <FareBreakdownView fare={fare} /> : <p role="status" className="text-sm text-muted">{error ? "A server estimate is required before requesting." : "Loading the server estimate..."}</p>}
          <Button className="w-full" onClick={send} disabled={!fare || sending || !truck.verified}><Send className="h-4 w-4" />{sending ? "Saving request..." : "Request nearby drivers"}</Button>
          <FarePolicy />
        </Card>
      </div>
    </>
  );
}
