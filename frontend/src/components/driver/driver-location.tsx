"use client";

import { useEffect, useState } from "react";
import { LocationMap } from "@/components/common/location-map";
import { Card, CardHeader } from "@/components/ui/card";
import { driverService } from "@/services/api";
import type { GeoPoint } from "@/types";

export function DriverLocation({ online, location, updatedAt, onSaved }: {
  online: boolean; location: GeoPoint | null; updatedAt: string | null; onSaved: () => void;
}) {
  const [gps, setGps] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!online || !gps) return;
    let active = true;
    let pending = false;
    const update = () => {
      if (pending) return;
      if (!navigator.geolocation) { setError("Device location is unavailable. Select your position below instead."); return; }
      pending = true;
      navigator.geolocation.getCurrentPosition(async (position) => {
        if (!active) return;
        try {
          await driverService.location({ lat: position.coords.latitude, lng: position.coords.longitude });
          if (active) { setError(null); onSaved(); }
        } catch (cause) {
          if (active) setError(cause instanceof Error ? cause.message : "Could not share driver location.");
        } finally { pending = false; }
      }, () => {
        pending = false;
        if (active) setError("Location access failed. Allow permission or disable device GPS and select your position below.");
      }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 });
    };
    update();
    const timer = window.setInterval(update, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [online, gps, onSaved]);

  const pin = async (point: GeoPoint) => {
    setGps(false);
    try { await driverService.location(point); setError(null); onSaved(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save your position."); }
  };
  return (
    <Card>
      <CardHeader title="Your dispatch location" subtitle="Requests use a 10 km radius and a location shared within the last five minutes." />
      <p className="mb-3 text-xs text-muted">Enable device GPS below to share your self-reported position every 30 seconds while online, or select your position manually. Going offline or leaving this page stops updates. This is not background or customer-facing live tracking.</p>
      <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={gps} onChange={(event) => setGps(event.target.checked)} />Use device GPS while online</label>
      {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
      {online ? <LocationMap label="Driver position" value={location} address="Self-reported driver position" onChange={pin} /> : <p className="text-sm text-muted">Go online to share your position and see nearby requests.</p>}
      {updatedAt && <p className="mt-3 text-xs text-muted">Last saved: {new Date(updatedAt).toLocaleString()}. Manual positions expire after five minutes unless updated.</p>}
    </Card>
  );
}
