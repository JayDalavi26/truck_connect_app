"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import type { BookingDetail } from "@/types";

export function ReturnLoadDemo({ trip }: { trip: BookingDetail | null }) {
  const [evaluated, setEvaluated] = useState(false);
  return (
    <Card>
      <CardHeader title="Explore a return load" action={<Badge tone="warning">Illustrative only</Badge>} />
      <p className="text-sm text-muted">An idea to reduce empty running after delivery. This is generated example content, not a live customer load or guaranteed savings.</p>
      {trip ? (
        <div className="mt-4 rounded-xl bg-surface p-4">
          <p className="flex items-center gap-2 font-semibold"><ArrowLeftRight className="h-4 w-4 text-accent" />{trip.destination} → {trip.pickup}</p>
          <p className="mt-2 text-sm text-muted">Example general cargo · {Math.min(trip.weightTons, 2)} t · hypothetical next-day pickup</p>
          <Button className="mt-4" variant="outline" onClick={() => setEvaluated((value) => !value)}>{evaluated ? "Hide evaluation" : "How would this be evaluated?"}</Button>
          {evaluated && <ul className="mt-4 list-inside list-disc space-y-2 text-xs text-muted"><li>Confirm current delivery and available driving/rest hours.</li><li>Check actual truck capability and the next pickup window.</li><li>Calculate road detour, empty distance and incremental earnings.</li><li>Recheck reservations and obtain driver acceptance.</li><li>No booking, earnings or availability have been created by this example.</li></ul>}
        </div>
      ) : <p className="mt-4 text-xs text-muted">Accept a trip to see a return-lane example based on its destination.</p>}
    </Card>
  );
}
