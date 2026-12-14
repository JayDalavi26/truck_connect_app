import { StatusBadge } from "@/components/ui/badge";
import Link from "next/link";
import { formatDate, inr } from "@/lib/format";
import type { Booking } from "@/types";

export function BookingsTable({ bookings, showCustomer = false }: { bookings: Booking[]; showCustomer?: boolean }) {
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="text-xs text-muted">
          <tr className="border-b border-slate-100">
            <th className="px-5 py-2 font-medium">Booking</th>
            {showCustomer && <th className="px-3 py-2 font-medium">Customer</th>}
            <th className="px-3 py-2 font-medium">Route</th>
            <th className="px-3 py-2 font-medium">Truck / Driver</th>
            <th className="px-3 py-2 font-medium">Fare</th>
            <th className="px-3 py-2 font-medium">Status</th>
            <th className="px-5 py-2 font-medium">Date</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id} className="border-b border-slate-100 last:border-0 hover:bg-surface/60">
              <td className="px-5 py-3 font-medium">{showCustomer ? b.id : <Link className="text-navy-2 underline decoration-slate-300 underline-offset-4 hover:text-accent" href={`/customer/bookings/${encodeURIComponent(b.id)}`}>{b.id}</Link>}</td>
              {showCustomer && <td className="px-3 py-3">{b.customer}</td>}
              <td className="px-3 py-3">{b.pickup} → {b.destination}</td>
              <td className="px-3 py-3"><span className="block">{b.truck}</span><span className="text-xs text-muted">{b.driver}</span></td>
              <td className="px-3 py-3 tabular-nums">{inr(b.fare)}</td>
              <td className="px-3 py-3"><StatusBadge status={b.status} /></td>
              <td className="px-5 py-3 text-muted">{formatDate(b.date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
