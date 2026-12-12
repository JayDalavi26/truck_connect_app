"use client";

import { Clock, Phone, Route, Truck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { getSession } from "@/lib/session";
import { KEYS, load } from "@/lib/storage";
import { USE_API, bookingService, type ConfirmedBooking } from "@/services/api";
import type { BookingDetail } from "@/types";

const ROUTE = "M 90 110 C 260 60, 380 300, 560 250 S 780 360, 860 420";

export default function TrackingPage() {
  const toast = useToast();
  const pathRef = useRef<SVGPathElement>(null);
  const [progress, setProgress] = useState(0.62);
  const [point, setPoint] = useState({ x: 0, y: 0 });
  const [detail, setDetail] = useState<BookingDetail | null>(null);

  useEffect(() => {
    if (!USE_API || !getSession()?.token) return;
    const params = new URLSearchParams(window.location.search);
    const refFromUrl = params.get("ref");
    const savedRef = load<ConfirmedBooking | null>(KEYS.booking, null)?.reference;
    const targetRef = refFromUrl ?? savedRef;
    if (targetRef) {
      bookingService.get(targetRef).then(setDetail).catch(() => {});
      return;
    }
    bookingService.mine().then((list) => {
      const active = list.find((b) => b.status === "In Transit" || b.status === "Confirmed") ?? list[0];
      if (active) return bookingService.get(active.id).then(setDetail);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const id = setInterval(() => setProgress((p) => Math.min(p + 0.004, 1)), 2000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    const pt = path.getPointAtLength(path.getTotalLength() * progress);
    setPoint({ x: pt.x, y: pt.y });
  }, [progress]);

  const refLabel = detail?.reference ?? "TC-24817";
  const pickup = detail?.pickup ?? "Nagpur";
  const destination = detail?.destination ?? "Pune";
  const totalKm = detail?.fare.distanceKm ?? 712;
  const driverName = detail?.driver.name ?? "Manjunath Gowda";
  const driverMeta = detail ? `${detail.driver.detail} · ${detail.truck.name} · ${detail.truck.detail}` : "4.5 ★ · Heavy Truck · KA 01 •• ••73";
  const driverInitials = driverName.split(" ").map((p) => p[0]).slice(0, 2).join("");

  const remaining = Math.round(totalKm * (1 - progress));
  const etaMin = Math.round(remaining / 0.9);

  return (
    <>
      <PageHeader title="Live Tracking" subtitle={`Booking ${refLabel} · ${pickup} → ${destination}`} action={<StatusBadge status={progress >= 1 ? "Delivered" : (detail?.status ?? "In Transit")} />} />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden p-0">
          <div className="relative bg-[#EAF0F6]">
            <svg viewBox="0 0 960 520" className="h-auto w-full" role="img" aria-label={`Simulated route map from ${pickup} to ${destination}`}>
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="#D5DFEA" strokeWidth="1" /></pattern>
              </defs>
              <rect width="960" height="520" fill="url(#grid)" />
              <path d="M0 380 C 200 340, 300 470, 520 440 S 860 500, 960 470" fill="none" stroke="#C9D6E3" strokeWidth="14" />
              <path d="M120 0 C 160 160, 90 300, 200 520" fill="none" stroke="#C9D6E3" strokeWidth="10" />
              <path ref={pathRef} d={ROUTE} fill="none" stroke="#1E3A5F" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 10" />
              <path d={ROUTE} fill="none" stroke="#FF8A24" strokeWidth="5" strokeLinecap="round" pathLength={1} strokeDasharray={`${progress} 1`} />
              <g><circle cx="90" cy="110" r="10" fill="#16A34A" stroke="#fff" strokeWidth="4" /><text x="108" y="100" fontSize="15" fontWeight="600" fill="#172B43">Pickup · {pickup}</text></g>
              <g><circle cx="860" cy="420" r="10" fill="#DC2626" stroke="#fff" strokeWidth="4" /><text x="700" y="455" fontSize="15" fontWeight="600" fill="#172B43">Destination · {destination}</text></g>
              <g transform={`translate(${point.x - 18} ${point.y - 18})`}>
                <circle cx="18" cy="18" r="24" fill="#FF8A24" opacity="0.18" />
                <rect width="36" height="36" rx="10" fill="#142B45" />
                <path d="M9 22h14v-9H9zM23 16h3l2 3v3h-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
              </g>
            </svg>
            <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-muted shadow-sm">Simulated GPS · map integration pending</span>
          </div>
        </Card>
        <div className="space-y-6">
          <Card>
            <div className="grid grid-cols-2 gap-4">
              <div><Clock className="h-4 w-4 text-accent" /><p className="mt-2 text-xs text-muted">Estimated arrival</p><p className="text-lg font-semibold">{Math.floor(etaMin / 60)} h {etaMin % 60} min</p></div>
              <div><Route className="h-4 w-4 text-accent" /><p className="mt-2 text-xs text-muted">Remaining distance</p><p className="text-lg font-semibold">{remaining} km</p></div>
            </div>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress * 100}%` }} /></div>
            <p className="mt-2 text-xs text-muted">{Math.round(progress * 100)}% of the route covered</p>
          </Card>
          <Card>
            <CardHeader title="Driver" />
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-navy-2 font-semibold text-white">{driverInitials}</span>
              <div><p className="font-semibold">{driverName}</p><p className="text-sm text-muted">{driverMeta}</p></div>
            </div>
            <Button variant="outline" className="mt-4 w-full" onClick={() => toast("Calling is disabled in the demo.", "info")}><Phone className="h-4 w-4" /> Contact driver</Button>
          </Card>
          <Card>
            <CardHeader title="Booking status" />
            <ol className="space-y-3 text-sm">
              {["Booking confirmed", "Truck arrived at pickup", "Goods loaded", "In transit", "Delivered"].map((s, i) => {
                const done = i < 4 || progress >= 1;
                return <li key={s} className="flex items-center gap-3"><Truck className={`h-4 w-4 ${done ? "text-accent" : "text-slate-300"}`} /><span className={done ? "" : "text-muted"}>{s}</span></li>;
              })}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
