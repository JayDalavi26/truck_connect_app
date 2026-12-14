"use client";

import { BadgeCheck, Clock, MapPin, Star, Truck as TruckIcon, Weight } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { inr } from "@/lib/format";
import type { FareBreakdown, Truck } from "@/types";

export function TruckCard({ truck, fare, onDetails, onSelect }: { truck: Truck; fare: FareBreakdown; onDetails: () => void; onSelect: () => void }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white sm:flex-row">
      <div className="relative h-44 shrink-0 bg-navy-2 sm:h-auto sm:w-56">
        {imageFailed ? <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-white/80"><TruckIcon className="h-16 w-16" aria-hidden /><span className="text-sm">{truck.category}</span><span className="text-xs">Vehicle illustration</span></div> : <Image src={truck.image} alt={`${truck.category} photo`} fill sizes="(min-width: 640px) 224px, 100vw" className="object-cover" onError={() => setImageFailed(true)} />}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5 md:flex-row md:items-center">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{truck.category}</h3>
            {truck.verified ? <Badge tone="success"><BadgeCheck className="h-3 w-3" /> Vehicle verification recorded</Badge> : <Badge tone="warning">Verification pending</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted">{truck.registration} · {truck.driverName}</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted">
            <span className="flex items-center gap-1.5"><Star className="h-4 w-4 fill-accent text-accent" />{truck.driverRating} · {truck.trips} trips</span>
            <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" />{truck.distanceKm} km from pickup</span>
            <span className="flex items-center gap-1.5"><Weight className="h-4 w-4" />{truck.capacityTons} t capacity</span>
            <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" />Approx. approach: {truck.etaMin} min</span>
          </div>
        </div>
        <div className="flex items-end justify-between gap-4 md:flex-col md:items-end">
          <div className="md:text-right">
            <p className="text-xs text-muted">Estimated fare</p>
            <p className="text-xl font-semibold tabular-nums">{inr(fare.total)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onDetails}>View Details</Button>
            <Button onClick={onSelect}>Review request</Button>
          </div>
        </div>
      </div>
    </article>
  );
}
