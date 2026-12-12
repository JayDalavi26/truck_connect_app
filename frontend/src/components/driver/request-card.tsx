import { Package, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { inr } from "@/lib/format";
import type { DriverRequest } from "@/types";

export function RequestCard({ request: r, disabled, onAccept, onReject }: { request: DriverRequest; disabled: boolean; onAccept: () => void; onReject: () => void }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{r.pickup} → {r.destination}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span>{r.distanceKm} km</span>
            <span className="flex items-center gap-1"><Package className="h-3.5 w-3.5" />{r.goods}, {r.weightTons} t</span>
            <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-accent text-accent" />{r.customer} ({r.customerRating})</span>
          </p>
        </div>
        <p className="text-lg font-semibold tabular-nums">{inr(r.fare)}</p>
      </div>
      <div className="mt-4 flex gap-2">
        <Button onClick={onAccept} disabled={disabled}>Accept Request</Button>
        <Button variant="danger" onClick={onReject} disabled={disabled}>Reject Request</Button>
      </div>
    </div>
  );
}
