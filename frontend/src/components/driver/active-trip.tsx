"use client";

import { Check, Navigation, Phone } from "lucide-react";
import { useToast } from "@/components/common/toast";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { inr } from "@/lib/format";
import type { DriverRequest } from "@/types";

const STAGES = ["Assigned", "At pickup", "Goods loaded", "In transit", "Delivered"];
const ACTIONS = ["Arrived at Pickup", "Confirm Goods Pickup", "Start Trip", "Confirm Delivery"];

export function ActiveTrip({ trip, stage, onAdvance }: { trip: DriverRequest | null; stage: number; onAdvance: () => void }) {
  const toast = useToast();
  return (
    <Card id="trip">
      <CardHeader title="Active trip" subtitle={trip ? `${trip.id} · ${trip.customer}` : "Accept a booking request to start a trip"} />
      {trip ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-surface p-4 text-sm">
              <p className="text-xs text-muted">Pickup</p><p className="font-medium">{trip.pickup}</p>
              <p className="mt-3 text-xs text-muted">Destination</p><p className="font-medium">{trip.destination}</p>
            </div>
            <div className="rounded-xl bg-surface p-4 text-sm">
              <p className="text-xs text-muted">Truck</p><p className="font-medium">Heavy Truck · MH 31 FC 2042</p>
              <p className="mt-3 text-xs text-muted">Load and fare</p><p className="font-medium">{trip.goods}, {trip.weightTons} t · {inr(trip.fare)}</p>
            </div>
          </div>
          <ol className="mt-5 flex items-center gap-1" aria-label="Trip progress">
            {STAGES.map((s, i) => (
              <li key={s} className="flex flex-1 flex-col items-center gap-1.5 text-center">
                <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${i <= stage ? "bg-accent text-white" : "bg-slate-100 text-muted"}`}>{i < stage ? <Check className="h-4 w-4" /> : i + 1}</span>
                <span className={`text-[11px] ${i <= stage ? "text-ink" : "text-muted"}`}>{s}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap gap-2">
            {stage < ACTIONS.length ? <Button onClick={onAdvance}>{ACTIONS[stage]}</Button> : <p className="text-sm font-medium text-success">Delivered. Settlement will appear in Earnings (simulated).</p>}
            <Button variant="outline" onClick={() => toast("Calling is disabled in the demo.", "info")}><Phone className="h-4 w-4" /> Contact customer</Button>
            <Button variant="outline" onClick={() => toast("Turn-by-turn navigation needs a maps API key.", "info")}><Navigation className="h-4 w-4" /> Navigate</Button>
          </div>
        </>
      ) : (
        <p className="rounded-xl bg-surface p-6 text-center text-sm text-muted">No active trip right now.</p>
      )}
    </Card>
  );
}
