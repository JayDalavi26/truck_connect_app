"use client";

import { CheckCircle2, ClipboardList, CreditCard, MapPinned } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { FareBreakdownView } from "@/features/booking/fare-breakdown";
import { calculateFare } from "@/lib/fare";
import { formatDate, inr } from "@/lib/format";
import { getSession } from "@/lib/session";
import { KEYS, load, save } from "@/lib/storage";
import { ApiError, USE_API, authService, bookingService, fareService, type ConfirmedBooking, type UserProfile } from "@/services/api";
import type { BookingSearch, FareBreakdown, Truck } from "@/types";

export default function ConfirmPage() {
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const [search, setSearch] = useState<BookingSearch | null>(null);
  const [truck, setTruck] = useState<Truck | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);
  const [estimate, setEstimate] = useState<FareBreakdown | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    const s = load<BookingSearch | null>(KEYS.search, null);
    const t = load<Truck | null>(KEYS.truck, null);
    setSearch(s);
    setTruck(t);
    setConfirmed(load<ConfirmedBooking | null>(KEYS.booking, null));
    if (USE_API) {
      if (getSession()?.token) authService.me().then(setProfile).catch(() => {});
      if (s && t) fareService.estimate(t, s).then(setEstimate).catch(() => {});
    }
    setReady(true);
  }, []);

  if (!ready) return <div className="h-96 animate-pulse rounded-2xl bg-slate-200/70" />;
  if (!search || !truck) {
    return <EmptyState icon={ClipboardList} title="No booking in progress" text="Search for a route and select a truck to see your booking here." action={<ButtonLink href="/customer/book">Book a Truck</ButtonLink>} />;
  }

  const fare = confirmed?.fare ?? estimate ?? calculateFare(truck, search.tripKm);
  const sessionUser = getSession()?.user;
  const customerRows: [string, string][] = confirmed?.detail
    ? [
        ["Name", confirmed.detail.customer.name],
        ["Mobile", confirmed.detail.customer.detail],
        ["Company", confirmed.detail.customer.extra ?? "Individual shipper"],
      ]
    : [
        ["Name", profile?.name ?? sessionUser?.name ?? "Parth Deshmukh"],
        ["Mobile", profile?.mobile ? `+91 ${profile.mobile}` : "+91 98XXX XXX21 (demo)"],
        ["City", profile?.city ?? search.pickup],
      ];

  const pay = async () => {
    setPaying(true);
    try {
      const c = await bookingService.confirm(search, truck);
      save(KEYS.booking, c);
      setConfirmed(c);
      toast(`Booking ${c.reference} confirmed. Advance payment simulated.`);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Couldn’t complete the booking. Please try again.", "error");
    } finally {
      setPaying(false);
    }
  };

  const rows = (items: [string, string][]) => (
    <dl className="space-y-2 text-sm">{items.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl>
  );

  return (
    <>
      <PageHeader
        title={confirmed ? "Booking confirmed" : "Review and confirm"}
        subtitle={confirmed ? `Reference ${confirmed.reference}. Your driver has been notified (simulated).` : "Check the details, then pay the 20% advance to lock in this truck."}
        action={confirmed && <ButtonLink href="/customer/tracking"><MapPinned className="h-4 w-4" /> Track shipment</ButtonLink>}
      />
      {confirmed && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl bg-green-50 p-4 text-sm text-green-800 ring-1 ring-green-600/20">
          <CheckCircle2 className="h-5 w-5" /> Advance of {inr(fare.advance)} recorded as a demo payment. No real money moved.
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid gap-6 sm:grid-cols-2 lg:col-span-2">
          <Card><CardHeader title="Customer" />{rows(customerRows)}</Card>
          <Card><CardHeader title="Driver" />{rows([["Name", truck.driverName], ["Rating", `${truck.driverRating} ★ · ${truck.trips} trips`], ["Verification", truck.verified ? "Verified" : "Pending"]])}</Card>
          <Card><CardHeader title="Truck" />{rows([["Type", truck.category], ["Registration", truck.registration], ["Capacity", `${truck.capacityTons} t`]])}</Card>
          <Card><CardHeader title="Pickup and delivery" />{rows([["Route", `${search.pickup} → ${search.destination}`], ["Pickup date", formatDate(search.date)], ["Goods", `${search.weightTons} t ${search.goodsCategory}`], ["Declared value", inr(search.goodsValue)]])}</Card>
        </div>
        <Card className="h-fit">
          <CardHeader title="Fare breakdown" action={<Badge tone={confirmed ? "success" : "warning"}>{confirmed ? "Advance paid (demo)" : "Payment pending"}</Badge>} />
          <FareBreakdownView fare={fare} />
          {!confirmed && (
            <Button className="mt-6 w-full py-3" onClick={pay} disabled={paying}>
              <CreditCard className="h-4 w-4" /> {paying ? "Processing demo payment…" : `Pay ${inr(fare.advance)} advance`}
            </Button>
          )}
          <p className="mt-3 text-xs text-muted">{USE_API ? "Payments are recorded as simulated transactions in the backend." : "Payments are simulated. A payment gateway connects in the Spring Boot phase."}</p>
        </Card>
      </div>
    </>
  );
}
