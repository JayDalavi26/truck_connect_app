import { CheckCircle2, Circle } from "lucide-react";
import { JOURNEY_STAGES } from "@/features/booking/workflow";
import type { BookingDetail } from "@/types";

export function JourneyTimeline({ booking }: { booking: BookingDetail }) {
  return (
    <ol className="space-y-4" aria-label="Saved shipment events">
      {JOURNEY_STAGES.map((status) => {
        const event = booking.timeline.find((entry) => entry.status === status);
        const current = booking.status === status;
        const Icon = event ? CheckCircle2 : Circle;
        return (
          <li key={status} className="flex items-start gap-3 text-sm">
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${event ? "text-success" : "text-slate-300"}`} />
            <div className="flex flex-1 flex-wrap items-baseline justify-between gap-2">
              <span className={current ? "font-semibold text-ink" : "text-muted"}>{status === "Requested" ? "Request sent to driver" : status === "Accepted" ? "Driver accepted - advance pending" : status}</span>
              {event && <time dateTime={event.at} className="text-xs text-muted">{new Date(event.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST</time>}
            </div>
          </li>
        );
      })}
      {booking.status === "Cancelled" && <li className="rounded-xl bg-red-50 p-3 text-sm text-red-800">This request was cancelled or declined. No driver is confirmed.</li>}
    </ol>
  );
}
