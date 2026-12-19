"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { GOOGLE_MAPS_ENABLED, loadGoogleMaps } from "@/lib/google-maps";
import { LocationPicker } from "@/components/common/location-picker";
import type { GeoPoint } from "@/types";

export interface LocationProps {
  label: string; value: GeoPoint | null; address: string;
  onChange?: (point: GeoPoint, address: string) => void; autoLocate?: boolean;
}

export function LocationMap(props: LocationProps) {
  return GOOGLE_MAPS_ENABLED ? <GoogleLocationMap {...props} /> : <LocationPicker {...props} />;
}

function GoogleLocationMap({ label, value, address, onChange, autoLocate = false }: LocationProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const marker = useRef<google.maps.Marker | null>(null);
  const change = useRef(onChange);
  change.current = onChange;
  const initial = useRef(value);
  const locateRef = useRef<() => void>(() => {});
  const requestId = useRef(0);
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const select = async (point: GeoPoint) => {
    const id = ++requestId.current;
    setBusy(false);
    setError(null);
    change.current?.(point, `${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`);
    try {
      const result = await new google.maps.Geocoder().geocode({ location: point });
      if (id === requestId.current && result.results[0])
        change.current?.(point, result.results[0].formatted_address.slice(0, 300));
    } catch {
      if (id === requestId.current) setError("Address lookup failed. Your selected coordinates are saved; you can still use this pin.");
    }
  };

  const locate = () => {
    if (!navigator.geolocation) { setError("Location access is unavailable. Search an address or pin the map."); return; }
    const id = ++requestId.current;
    setBusy(true);
    setError(null);
    navigator.geolocation.getCurrentPosition((position) => {
      if (id !== requestId.current) return;
      setBusy(false);
      void select({ lat: position.coords.latitude, lng: position.coords.longitude });
    }, () => {
      if (id !== requestId.current) return;
      setBusy(false);
      setError("Could not get your location. Allow location access, or search and pin a location manually.");
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  };
  locateRef.current = locate;

  useEffect(() => {
    let active = true;
    const authenticationError = () => { if (active) setError("Google Maps could not authenticate. Check the key, enabled APIs, billing and website restrictions."); };
    window.addEventListener("truckconnect-map-error", authenticationError);
    loadGoogleMaps().then(() => {
      if (!active || !container.current) return;
      map.current = new google.maps.Map(container.current, {
        center: initial.current ?? { lat: 20.5937, lng: 78.9629 }, zoom: initial.current ? 15 : 5,
        streetViewControl: false, mapTypeControl: false,
      });
      marker.current = new google.maps.Marker({ map: map.current, position: initial.current ?? undefined, draggable: !!change.current });
      if (change.current) {
        map.current.addListener("click", (event: google.maps.MapMouseEvent) => { if (event.latLng) void select(event.latLng.toJSON()); });
        marker.current.addListener("dragend", (event: google.maps.MapMouseEvent) => { if (event.latLng) void select(event.latLng.toJSON()); });
      }
      setReady(true);
      if (autoLocate && !initial.current) locateRef.current();
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load the map."); });
    return () => {
      active = false;
      requestId.current++;
      window.removeEventListener("truckconnect-map-error", authenticationError);
      if (map.current) google.maps.event.clearInstanceListeners(map.current);
      if (marker.current) { google.maps.event.clearInstanceListeners(marker.current); marker.current.setMap(null); }
      map.current = null;
      marker.current = null;
    };
  }, [autoLocate]);

  useEffect(() => {
    if (ready && value) { marker.current?.setPosition(value); map.current?.panTo(value); map.current?.setZoom(15); }
  }, [ready, value]);

  const search = async () => {
    const id = ++requestId.current;
    setBusy(true);
    setError(null);
    try {
      const result = await new google.maps.Geocoder().geocode({ address: query });
      if (id !== requestId.current) return;
      const location = result.results[0];
      if (!location) throw new Error("No matching address. Try a more specific address.");
      change.current?.(location.geometry.location.toJSON(), location.formatted_address.slice(0, 300));
    } catch (cause) {
      if (id === requestId.current) setError(cause instanceof Error ? cause.message : "Could not find that address.");
    } finally { if (id === requestId.current) setBusy(false); }
  };

  return (
    <section className="min-w-0 space-y-3" aria-label={label}>
      <h3 className="text-sm font-semibold">{label}</h3>
      {onChange && <div className="flex flex-wrap gap-2">
        <input aria-label={`${label} address search`} className={`${inputClass} min-w-0 flex-1`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a full address or landmark" onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); if (ready && query.trim()) void search(); } }} />
        <Button type="button" variant="outline" onClick={search} disabled={!ready || busy || !query.trim()}>Find on map</Button>
        <Button type="button" variant="outline" onClick={locate} disabled={!ready || busy}>{busy ? "Locating..." : "Use current location"}</Button>
      </div>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-800">{error}</p>}
      {!ready && !error && <p role="status" className="text-sm text-muted">Loading Google Maps...</p>}
      <div ref={container} className="h-64 w-full rounded-xl bg-slate-100" aria-label={`${label} Google Map`} />
      <p className="break-words text-xs text-muted">{value ? `${address} (${value.lat.toFixed(6)}, ${value.lng.toFixed(6)})` : "No pin selected."} {onChange && "Click the map or drag the pin to adjust."}</p>
    </section>
  );
}
