"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { BookingsTable } from "@/components/customer/bookings-table";
import { Card, CardHeader } from "@/components/ui/card";
import { inputClass } from "@/components/ui/field";
import type { Booking, BookingStatus } from "@/types";
import { JOURNEY_STAGES } from "@/features/booking/workflow";

const STATUSES: (BookingStatus | "All")[] = ["All", ...JOURNEY_STAGES, "Cancelled"];

export function BookingManagement({ bookings }: { bookings: Booking[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<BookingStatus | "All">("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) =>
      (status === "All" || b.status === status) &&
      (!q || [b.id, b.customer, b.driver, b.pickup, b.destination].some((f) => f.toLowerCase().includes(q))));
  }, [bookings, query, status]);

  return (
    <Card id="bookings" className="mt-6">
      <CardHeader title="Booking management" subtitle={`${filtered.length} of ${bookings.length} bookings`} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search bookings</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by ID, customer, driver or city" className={`${inputClass} pl-9`} />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
          {STATUSES.map((s) => (
            <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s}
              className={`rounded-lg px-3 py-2 text-xs font-medium ${status === s ? "bg-navy text-white" : "bg-surface text-muted hover:text-ink"}`}>{s}</button>
          ))}
        </div>
      </div>
      {filtered.length ? <BookingsTable bookings={filtered} showCustomer /> : <p className="py-10 text-center text-sm text-muted">No bookings match. Clear the search or choose another status.</p>}
    </Card>
  );
}
