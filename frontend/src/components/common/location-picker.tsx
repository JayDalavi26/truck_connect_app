"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { CITIES, CITY_COORDS } from "@/constants/catalog";
import { parseLocationInput } from "@/features/booking/schemas";
import type { LocationProps } from "./location-map";

export function LocationPicker({ label, value, address, onChange, autoLocate = false }: LocationProps) {
  const id = useId();
  const [city, setCity] = useState("");
  const [latitude, setLatitude] = useState(value ? String(value.lat) : "");
  const [longitude, setLongitude] = useState(value ? String(value.lng) : "");
  const [text, setText] = useState(address);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const change = useRef(onChange);
  change.current = onChange;
  const initial = useRef(value);

  useEffect(() => {
    setLatitude(value ? String(value.lat) : "");
    setLongitude(value ? String(value.lng) : "");
    setText(address);
    setCity(CITIES.find((name) => CITY_COORDS[name][0] === value?.lat && CITY_COORDS[name][1] === value?.lng) ?? "");
  }, [value?.lat, value?.lng, address]);

  const cancelLocate = () => {
    requestId.current++;
    setBusy(false);
  };

  const locate = () => {
    const request = ++requestId.current;
    setError(null);
    if (!navigator.geolocation) {
      setError("Device location is unavailable. Select a city or enter coordinates instead.");
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition((position) => {
      if (request !== requestId.current) return;
      setBusy(false);
      const point = { lat: position.coords.latitude, lng: position.coords.longitude };
      setCity("");
      setLatitude(String(point.lat));
      setLongitude(String(point.lng));
      setText("Device GPS location");
      change.current?.(point, "Device GPS location");
    }, () => {
      if (request !== requestId.current) return;
      setBusy(false);
      setError("Could not get your location. Allow location access on HTTPS or localhost, or select a city / enter coordinates.");
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  };
  const locateRef = useRef(locate);
  locateRef.current = locate;

  useEffect(() => {
    if (autoLocate && !initial.current && change.current) locateRef.current();
    return () => { requestId.current++; };
  }, [autoLocate]);

  const apply = () => {
    cancelLocate();
    try {
      const selected = parseLocationInput(latitude, longitude, text);
      setError(null);
      change.current?.(selected.point, selected.address);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not select this location.");
    }
  };

  return (
    <section className="min-w-0 space-y-3" aria-label={label}>
      <h3 className="text-sm font-semibold">{label}</h3>
      {onChange && <>
        <p className="text-xs text-muted">No map service is used. City selections are approximate city centres, not exact pickup or delivery addresses. Use GPS or edit coordinates for a precise location. Address text does not look up coordinates.</p>
        <Field label="City (approximate)" htmlFor={`${id}-city`}>
          <select id={`${id}-city`} className={inputClass} value={city} onChange={(event) => {
            cancelLocate();
            setCity(event.target.value);
            setError(null);
            const coords = CITY_COORDS[event.target.value];
            if (!coords) return;
            const point = { lat: coords[0], lng: coords[1] };
            const description = `${event.target.value} city centre (approximate)`;
            setLatitude(String(point.lat));
            setLongitude(String(point.lng));
            setText(description);
            change.current?.(point, description);
          }}>
            <option value="">Select a city or enter coordinates</option>
            {CITIES.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </Field>
        <Field label="Address / landmark (optional)" htmlFor={`${id}-address`}>
          <input id={`${id}-address`} className={inputClass} value={text} maxLength={300} placeholder="Enter a landmark or delivery instructions" onChange={(event) => { cancelLocate(); setText(event.target.value); }} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Latitude" htmlFor={`${id}-latitude`}>
            <input id={`${id}-latitude`} className={inputClass} type="number" step="any" min={-90} max={90} value={latitude} onChange={(event) => { cancelLocate(); setCity(""); setLatitude(event.target.value); }} />
          </Field>
          <Field label="Longitude" htmlFor={`${id}-longitude`}>
            <input id={`${id}-longitude`} className={inputClass} type="number" step="any" min={-180} max={180} value={longitude} onChange={(event) => { cancelLocate(); setCity(""); setLongitude(event.target.value); }} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={apply}>Use entered location</Button>
          <Button type="button" variant="outline" onClick={locate} disabled={busy}>{busy ? "Locating..." : "Use current location"}</Button>
        </div>
        <p className="text-xs text-muted">City and GPS selections apply immediately. After editing the address or coordinates, click Use entered location. GPS does not require a Google Maps key.</p>
      </>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-800">{error}</p>}
      <p className="break-words rounded-xl bg-slate-100 p-3 text-sm">{value ? `Selected: ${address} (${value.lat.toFixed(6)}, ${value.lng.toFixed(6)})` : "No location selected."}</p>
    </section>
  );
}
