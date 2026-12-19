"use client";

import { useState } from "react";
import { Phone, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, inputClass } from "@/components/ui/field";
import { TripNavigation } from "@/components/driver/trip-navigation";
import { JourneyTimeline } from "@/features/booking/journey-timeline";
import { DRIVER_ACTIONS } from "@/features/booking/workflow";
import { formatDate } from "@/lib/format";
import { customerCallUrl } from "@/features/booking/locations";
import type { BookingDetail, BookingStatus } from "@/types";

export function ActiveTrip({ trip, busy, onProgress }: {
  trip: BookingDetail | null; busy: boolean;
  onProgress: (status: BookingStatus, code?: string) => Promise<boolean>;
}) {
  const [code, setCode] = useState("");
  const action = trip ? DRIVER_ACTIONS[trip.status] : undefined;
  const callUrl = customerCallUrl(trip?.customerPhone);
  const pickupCodeRequired = trip?.broadcast && trip.status === "At Pickup" && !trip.pickupVerified;
  const codeRequired = pickupCodeRequired || trip?.status === "At Dropoff";
  const submit = async () => {
    if (action && await onProgress(action.status, codeRequired ? code : undefined)) setCode("");
  };
  return (
    <Card id="trip">
      <CardHeader title="Selected trip" subtitle={trip?.reference ?? "Accept a request or select an upcoming trip"} action={trip && <StatusBadge status={trip.status} />} />
      {!trip ? <p className="rounded-xl bg-surface p-6 text-center text-sm text-muted">No accepted trip selected.</p> : (
        <>
          <h3 className="font-semibold">{trip.pickup} → {trip.destination}</h3>
          <p className="mt-1 text-xs text-muted">{formatDate(trip.pickupDate)} · {trip.pickupWindowStart}–{trip.pickupWindowEnd} IST</p>
          <p className="mt-3 text-sm text-muted">{trip.truck.name} · {trip.truck.detail} · {trip.weightTons} t {trip.goodsCategory}</p>
          {callUrl && <a className={buttonClass("outline", "mt-4")} href={callUrl}><Phone className="h-4 w-4" />Call customer</a>}
          {!callUrl && !["Delivered", "Cancelled"].includes(trip.status) && <p className="mt-3 text-xs text-muted">Customer calling is unavailable for this trip. Refresh after the backend is updated.</p>}
          <TripNavigation trip={trip} />
          <div className="my-6"><JourneyTimeline booking={trip} /></div>
          {trip.status === "Accepted" && <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Waiting for the customer to confirm the simulated advance. You cannot start pickup yet.</p>}
          {codeRequired && (
            <div className="mb-4 rounded-xl bg-green-50 p-4">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-green-800"><ShieldCheck className="h-4 w-4" />{pickupCodeRequired ? "Verify pickup with the customer before loading" : "Ask the recipient after goods handover"}</p>
              <Field label={pickupCodeRequired ? "Six-digit pickup code" : "Six-digit delivery code"} htmlFor="verificationCode">
                <input id="verificationCode" inputMode="numeric" autoComplete="off" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} className={inputClass} placeholder="Enter customer code" />
              </Field>
              <p className="mt-2 text-xs text-muted">Five failed attempts lock this verification for 15 minutes. Pickup and delivery use different codes.</p>
              {pickupCodeRequired && <p className="mt-2 text-sm font-semibold text-green-800">Loading and transit are blocked until the customer's pickup code is verified.</p>}
            </div>
          )}
          {action && <Button className="w-full" onClick={submit} disabled={busy || (codeRequired && !/^\d{6}$/.test(code))}>{busy ? "Saving..." : pickupCodeRequired ? "Verify pickup and unlock destination" : action.label}</Button>}
          {trip.status === "Delivered" && <p className="text-sm font-semibold text-success">Delivery recorded. New bookings require a recipient code. No real payout or balance collection is performed.</p>}
          <p className="mt-4 text-xs text-muted">Only update stages or operate maps when safe and stationary. Google Maps navigation is separate from customer shipment-status tracking.</p>
        </>
      )}
    </Card>
  );
}
