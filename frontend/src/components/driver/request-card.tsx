import { CalendarClock, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate, inr } from "@/lib/format";
import type { BookingDetail } from "@/types";

export function RequestCard({ request, disabled, onAccept, onReject }: {
  request: BookingDetail; disabled: boolean; onAccept: () => void; onReject: () => void;
}) {
  return (
    <article className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{request.pickup} → {request.destination}</h3>
          <p className="mt-1 text-xs text-muted">{request.reference} · {request.customer.name}</p>
          <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Package className="h-4 w-4" />{request.weightTons} t · {request.goodsCategory}</p>
          <p className="mt-2 flex items-center gap-2 text-xs text-muted"><CalendarClock className="h-4 w-4" />{formatDate(request.pickupDate)}, {request.pickupWindowStart}–{request.pickupWindowEnd} IST</p>
        </div>
        <div className="text-right"><p className="text-xs text-muted">Gross trip fare, not take-home</p><p className="text-lg font-semibold">{inr(request.fare.total)}</p></div>
      </div>
      {request.notes && <p className="mt-3 text-xs text-muted">{request.notes}</p>}
      <p className="mt-3 text-xs text-muted">Accepting reserves this planned time interval. The server rechecks your vehicle and schedule; customer advance confirmation follows.</p>
      <div className="mt-4 flex gap-2">
        <Button onClick={onAccept} disabled={disabled}>Accept request</Button>
        <Button variant="danger" onClick={onReject} disabled={disabled}>Decline</Button>
      </div>
    </article>
  );
}
