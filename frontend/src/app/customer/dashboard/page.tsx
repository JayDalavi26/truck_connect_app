"use client";

import { CheckCircle2, IndianRupee, Package, Truck } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TrendChart } from "@/components/common/charts";
import { KpiCard } from "@/components/common/kpi-card";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { BookingsTable } from "@/components/customer/bookings-table";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { formatDate, inr } from "@/lib/format";
import { getSession } from "@/lib/session";
import { BOOKINGS, CUSTOMER_PAYMENTS, SPENDING_TREND } from "@/mock-data";
import { USE_API, bookingService } from "@/services/api";
import type { Booking } from "@/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function CustomerDashboard() {
  const toast = useToast();
  const [name, setName] = useState("Parth");
  const [bookings, setBookings] = useState<Booking[] | null>(
    USE_API ? null : BOOKINGS.filter((b) => b.customer === "Parth Deshmukh"),
  );

  useEffect(() => {
    const session = getSession();
    if (session?.user.name) setName(session.user.name.split(" ")[0]);
    if (!USE_API) return;
    if (!session?.token) return;
    bookingService
      .mine()
      .then(setBookings)
      .catch((e: unknown) => {
        setBookings([]);
        toast(e instanceof Error ? e.message : "Couldn’t load your bookings.", "error");
      });
  }, [toast]);

  const mine = bookings ?? [];
  const active = useMemo(() => mine.filter((b) => b.status === "In Transit" || b.status === "Confirmed"), [mine]);
  const delivered = useMemo(() => mine.filter((b) => b.status === "Delivered"), [mine]);
  const spend = useMemo(() => mine.filter((b) => b.status !== "Cancelled").reduce((s, b) => s + b.fare, 0), [mine]);

  const payments = useMemo(() => {
    if (!USE_API) return CUSTOMER_PAYMENTS;
    return mine
      .filter((b) => b.status !== "Cancelled" && b.status !== "Requested")
      .slice(0, 4)
      .map((b) => ({
        id: b.id,
        booking: b.id,
        label: b.status === "Delivered" ? "Paid in full (simulated)" : "20% advance (simulated)",
        amount: b.status === "Delivered" ? b.fare : Math.round(b.fare * 0.2),
        date: formatDate(b.date),
      }));
  }, [mine]);

  const spendingTrend = useMemo(() => {
    if (!USE_API) return SPENDING_TREND;
    const byMonth = new Map<string, number>();
    for (const b of mine) {
      if (b.status === "Cancelled") continue;
      const monthIdx = Number(b.date.slice(5, 7)) - 1;
      const label = MONTHS[monthIdx] ?? b.date.slice(0, 7);
      byMonth.set(label, (byMonth.get(label) ?? 0) + b.fare);
    }
    return byMonth.size > 0
      ? Array.from(byMonth.entries()).map(([month, total]) => ({ month, spend: total }))
      : [{ month: "Current", spend: 0 }];
  }, [mine]);

  return (
    <>
      <PageHeader title={`Good morning, ${name}!`} subtitle="Here’s how your shipments are moving today."
        action={<ButtonLink href="/customer/book"><Truck className="h-4 w-4" /> Book a Truck</ButtonLink>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Package} label="Total Bookings" value={String(mine.length)} hint={USE_API ? "Synced with backend" : "Since July 2026"} />
        <KpiCard icon={Truck} label="Active Shipments" value={String(active.length)} hint={`${mine.filter((b) => b.status === "In Transit").length} in transit, ${mine.filter((b) => b.status === "Confirmed").length} scheduled`} />
        <KpiCard icon={CheckCircle2} label="Completed Deliveries" value={String(delivered.length)} />
        <KpiCard icon={IndianRupee} label="Total Spending" value={inr(spend)} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Recent bookings" action={<Link href="/customer/confirm" className="text-sm font-medium text-navy-2 hover:text-accent">Latest booking</Link>} />
          {bookings === null ? (
            <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
          ) : mine.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">No bookings yet. Book your first truck to see it here.</p>
          ) : (
            <BookingsTable bookings={mine} />
          )}
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Upcoming transportation" />
            {active.length === 0 ? (
              <p className="text-sm text-muted">No active or upcoming trips right now.</p>
            ) : active.map((b) => (
              <Link key={b.id} href={`/customer/tracking?ref=${encodeURIComponent(b.id)}`} className="mb-3 block rounded-xl border border-slate-200 p-4 last:mb-0 hover:border-accent">
                <div className="flex items-center justify-between"><span className="text-sm font-semibold">{b.pickup} → {b.destination}</span><StatusBadge status={b.status} /></div>
                <p className="mt-1 text-xs text-muted">{b.id} · {b.truck} · {b.driver}</p>
              </Link>
            ))}
          </Card>
          <Card>
            <CardHeader title="Recent payments" subtitle="Simulated transactions" />
            {payments.length === 0 ? (
              <p className="text-sm text-muted">No payments recorded yet.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {payments.map((p) => (
                  <li key={p.id} className="flex justify-between"><span><span className="block font-medium">{p.label}</span><span className="text-xs text-muted">{p.booking} · {p.date}</span></span><span className="font-medium tabular-nums">{inr(p.amount)}</span></li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Monthly spending" subtitle={USE_API ? "Total fare across your bookings" : "Total fare paid, July to December"} />
          <TrendChart data={spendingTrend} xKey="month" series={[{ key: "spend", color: "#FF8A24", name: "Spend (₹)" }]} />
        </Card>
        <Card className="flex flex-col justify-between bg-navy text-white">
          <div>
            <h2 className="text-lg font-semibold">Need a truck today?</h2>
            <p className="mt-2 text-sm text-white/70">Verified trucks are available near Nagpur right now. Compare fares in under a minute.</p>
          </div>
          <ButtonLink href="/customer/book" className="mt-6 self-start">Get a quote</ButtonLink>
        </Card>
      </div>
    </>
  );
}
