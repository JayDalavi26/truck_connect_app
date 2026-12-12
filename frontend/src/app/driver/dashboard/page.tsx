"use client";

import { CircleDollarSign, Clock, Inbox, Route, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { TrendChart } from "@/components/common/charts";
import { KpiCard } from "@/components/common/kpi-card";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { ActiveTrip } from "@/components/driver/active-trip";
import { RequestCard } from "@/components/driver/request-card";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { inr } from "@/lib/format";
import { getSession } from "@/lib/session";
import { KEYS, load, save } from "@/lib/storage";
import { DRIVER_EARNINGS, DRIVER_KYC, DRIVER_REQUESTS } from "@/mock-data";
import type { DriverRequest } from "@/types";

const ACTION_TOASTS = ["Marked as arrived at pickup", "Goods pickup confirmed", "Trip started. Drive safe!", "Delivery confirmed"];

export default function DriverDashboard() {
  const toast = useToast();
  const [name, setName] = useState("Ramesh");
  const [online, setOnline] = useState(true);
  const [requests, setRequests] = useState<DriverRequest[]>(DRIVER_REQUESTS);
  const [trip, setTrip] = useState<DriverRequest | null>(null);
  const [stage, setStage] = useState(0);
  const [trips, setTrips] = useState(1284);

  useEffect(() => {
    setOnline(load(KEYS.online, true));
    const session = getSession();
    if (session?.user.name) setName(session.user.name.split(" ")[0]);
  }, []);

  const toggle = () => {
    const next = !online;
    setOnline(next);
    save(KEYS.online, next);
    toast(next ? "You’re online and visible to customers" : "You’re offline. New requests are paused.", next ? "success" : "info");
  };

  const accept = (r: DriverRequest) => {
    if (trip && stage < 4) { toast("Finish your active trip before accepting another.", "error"); return; }
    setTrip(r); setStage(0);
    setRequests((rs) => rs.filter((x) => x.id !== r.id));
    toast(`Accepted ${r.id}. Customer notified (simulated).`);
  };

  const reject = (r: DriverRequest) => {
    setRequests((rs) => rs.filter((x) => x.id !== r.id));
    toast(`Rejected ${r.id}`, "info");
  };

  const advance = () => {
    toast(ACTION_TOASTS[stage]);
    if (stage === 3) setTrips((t) => t + 1);
    setStage((s) => s + 1);
  };

  return (
    <>
      <PageHeader
        title={`Good morning, ${name}`}
        subtitle="Nagpur region · Heavy Truck MH 31 FC 2042"
        action={
          <button role="switch" aria-checked={online} onClick={toggle}
            className={`flex items-center gap-3 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${online ? "border-green-600/30 bg-green-50 text-green-800" : "border-slate-200 bg-white text-muted"}`}>
            <span className={`relative h-5 w-9 rounded-full transition-colors ${online ? "bg-success" : "bg-slate-300"}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${online ? "left-[18px]" : "left-0.5"}`} />
            </span>
            {online ? "Online" : "Offline"}
          </button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={CircleDollarSign} label="Today's Earnings" value={inr(3900)} hint="2 trips completed today" />
        <KpiCard icon={Route} label="Total Trips" value={trips.toLocaleString("en-IN")} />
        <KpiCard icon={Star} label="Average Rating" value="4.8" hint="From 1,102 customer ratings" />
        <KpiCard icon={Clock} label="Pending Payments" value={inr(18450)} hint="Settles every Monday (simulated)" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Card id="requests">
          <CardHeader title="Booking requests" subtitle={online ? `${requests.length} near you` : "Go online to receive requests"} />
          <div className="space-y-3">
            {requests.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center text-sm text-muted"><Inbox className="mb-2 h-6 w-6" />No pending requests. New ones appear here as customers book.</div>
            ) : requests.map((r) => (
              <RequestCard key={r.id} request={r} disabled={!online} onAccept={() => accept(r)} onReject={() => reject(r)} />
            ))}
          </div>
        </Card>
        <ActiveTrip trip={trip} stage={stage} onAdvance={advance} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader title="Earnings this week" subtitle={`${inr(DRIVER_EARNINGS.reduce((s, d) => s + d.earnings, 0))} after 10% platform commission`} />
          <TrendChart bar data={DRIVER_EARNINGS} xKey="day" series={[{ key: "earnings", color: "#1E3A5F", name: "Earnings (₹)" }]} />
        </Card>
        <Card id="kyc">
          <CardHeader title="Documents and KYC" subtitle="Demo placeholders, no real documents stored" />
          <ul className="divide-y divide-slate-100">
            {DRIVER_KYC.map((d) => (
              <li key={d.doc} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span>{d.doc}</span>
                <span className="flex items-center gap-2">
                  <StatusBadge status={d.status} />
                  {(d.status === "Not Submitted" || d.status === "Resubmission Required") && (
                    <button onClick={() => toast(`${d.doc}: demo upload recorded, now pending review`, "info")} className="text-xs font-semibold text-navy-2 hover:text-accent">Upload</button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
