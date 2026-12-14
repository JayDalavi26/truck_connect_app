"use client";

import { AlertTriangle, PackageCheck, SearchX, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { TruckCard } from "@/components/customer/truck-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, inputClass } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { TRUCK_CATEGORY_NAMES } from "@/constants/catalog";
import { FareBreakdownView } from "@/features/booking/fare-breakdown";
import { payloadFit, recommendTruck } from "@/features/booking/workflow";
import { ConnectionNotice } from "@/features/booking/connection-notice";
import { calculateFare } from "@/lib/fare";
import { inr } from "@/lib/format";
import { KEYS, load, remove, save } from "@/lib/storage";
import { USE_API, truckService } from "@/services/api";
import type { BookingSearch, Truck } from "@/types";

type Sort = "price" | "distance" | "rating";

export default function AvailableTrucksPage() {
  const router = useRouter();
  const toast = useToast();
  const [search, setSearch] = useState<BookingSearch | null>(null);
  const [trucks, setTrucks] = useState<Truck[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState("Any");
  const [maxFare, setMaxFare] = useState(100000);
  const [maxDistance, setMaxDistance] = useState(10);
  const [minRating, setMinRating] = useState(0);
  const [minCapacity, setMinCapacity] = useState(0);
  const [sort, setSort] = useState<Sort>("distance");
  const [details, setDetails] = useState<Truck | null>(null);
  const [initialized, setInitialized] = useState(false);

  const fetchTrucks = useCallback((s: BookingSearch | null) => {
    setError(null);
    setTrucks(null);
    truckService.available(s ? { ...s, truckCategory: "Any" } : s).then(setTrucks).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load trucks. Please retry."));
  }, []);

  useEffect(() => {
    const s = load<BookingSearch | null>(KEYS.search, null);
    setSearch(s);
    if (s) {
      if (s.truckCategory !== "Any") setType(s.truckCategory);
      setMinCapacity(s.weightTons);
    }
    if (s?.pickupLocation && s.destinationLocation) fetchTrucks(s);
    setInitialized(true);
  }, [fetchTrucks]);

  const tripKm = search?.tripKm ?? 350;
  const results = useMemo(() => {
    const list = (trucks ?? [])
      .filter((t) => t.verified && (type === "Any" || t.category === type) && t.distanceKm <= maxDistance && t.driverRating >= minRating && t.capacityTons >= Math.max(minCapacity, search?.weightTons ?? 0))
      .map((t) => ({ truck: t, fare: calculateFare(t, tripKm) }))
      .filter((r) => r.fare.total <= maxFare);
    const by: Record<Sort, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      price: (a, b) => a.fare.total - b.fare.total,
      distance: (a, b) => a.truck.distanceKm - b.truck.distanceKm,
      rating: (a, b) => b.truck.driverRating - a.truck.driverRating,
    };
    return list.sort(by[sort]);
  }, [trucks, type, maxDistance, minRating, minCapacity, maxFare, sort, tripKm, search]);

  const recommended = recommendTruck(results.map((result) => result.truck), search?.weightTons ?? 0);

  const select = (t: Truck) => {
    remove(KEYS.booking);
    remove(KEYS.request);
    save(KEYS.truck, t);
    toast(`${t.category} tariff selected. Your request will go to all eligible nearby drivers.`);
    router.push("/customer/confirm");
  };

  const reset = () => { setType("Any"); setMaxFare(100000); setMaxDistance(10); setMinRating(0); setMinCapacity(search?.weightTons ?? 0); };

  if (!initialized) return <p role="status">Loading your search...</p>;
  if (!search?.pickupLocation || !search.destinationLocation) return <EmptyState icon={SearchX} title="Pin your pickup and destination" text="Precise map pins are required for nearby-driver dispatch." action={<Link href="/customer/book">Choose locations</Link>} />;

  return (
    <>
      <PageHeader
        title="Available Trucks"
        subtitle={search ? `${search.pickup} → ${search.destination} · ${search.date}, ${search.pickupWindowStart ?? "09:00"}–${search.pickupWindowEnd ?? "11:00"} · ${search.weightTons} t` : "Start from Book a Truck to choose a route and pickup window."}
        action={<Link href="/customer/book?edit=1" className="text-sm font-semibold text-navy-2 hover:text-accent">Edit search</Link>}
      />
      {!USE_API && <div className="mb-6"><ConnectionNotice /></div>}
      <p className="mb-6 text-xs text-muted">Compare tariffs from eligible trucks within 10 km of your pickup pin. Your request is broadcast to all eligible nearby drivers, not reserved for the truck used for pricing. Required category and payload still apply. Distance and approach times are approximations, not road ETA.</p>
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Card className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold"><SlidersHorizontal className="h-4 w-4" /> Filters</h2>
            <button onClick={reset} className="text-xs font-medium text-navy-2 hover:text-accent">Reset</button>
          </div>
          <Field label="Sort by" htmlFor="sort">
            <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={inputClass}>
              <option value="price">Lowest price</option><option value="distance">Nearest</option><option value="rating">Highest rated</option>
            </select>
          </Field>
          <Field label="Truck type" htmlFor="type">
            <select id="type" value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
              <option value="Any">All types</option>{TRUCK_CATEGORY_NAMES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label={`Max fare: ${inr(maxFare)}`} htmlFor="fare">
            <input id="fare" type="range" min={5000} max={100000} step={1000} value={maxFare} onChange={(e) => setMaxFare(+e.target.value)} className="accent-accent" />
          </Field>
          <Field label={`Within ${maxDistance} km of pickup`} htmlFor="dist">
            <input id="dist" type="range" min={2} max={10} value={maxDistance} onChange={(e) => setMaxDistance(+e.target.value)} className="accent-accent" />
          </Field>
          <Field label="Minimum rating" htmlFor="rating">
            <select id="rating" value={minRating} onChange={(e) => setMinRating(+e.target.value)} className={inputClass}>
              <option value={0}>Any</option><option value={4.5}>4.5 and above</option><option value={4.8}>4.8 and above</option>
            </select>
          </Field>
          <Field label="Minimum capacity (t)" htmlFor="cap">
            <input id="cap" type="number" min={0} step={0.5} value={minCapacity} onChange={(e) => setMinCapacity(+e.target.value || 0)} className={inputClass} />
          </Field>
        </Card>

        <div className="space-y-4">
          {error ? (
            <EmptyState icon={AlertTriangle} title="Couldn’t load trucks" text={error} action={<Button onClick={() => fetchTrucks(search)}>Try again</Button>} />
          ) : trucks === null ? (
            Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200/70" />)
          ) : results.length === 0 ? (
            <EmptyState icon={SearchX} title="No suitable trucks for this search" text="Try another pickup window or vehicle class. In connected mode the driver must be online and the vehicle verified; required payload is never relaxed." action={<Button variant="outline" onClick={reset}>Reset filters</Button>} />
          ) : (
            <>
              {recommended && search && (
                <Card className="border border-green-200 bg-green-50">
                  <h2 className="flex items-center gap-2 font-semibold text-green-800"><PackageCheck className="h-5 w-5" /> Recommended payload match</h2>
                  <p className="mt-2 text-sm">{recommended.driverName}&apos;s {recommended.category}: {payloadFit(recommended, search.weightTons)}</p>
                  <p className="mt-2 text-xs text-muted">Nearest verified payload-fit truck among your filtered results, with spare capacity and rating as tie-breaks. Dimensions and specialist handling need manual checks. Driver acceptance is still required.</p>
                  <Button className="mt-4" onClick={() => select(recommended)}>Review recommended truck</Button>
                </Card>
              )}
              <p className="text-sm text-muted">{results.length} trucks available</p>
              {results.map(({ truck, fare }) => (
                <TruckCard key={truck.id} truck={truck} fare={fare} onDetails={() => setDetails(truck)} onSelect={() => select(truck)} />
              ))}
            </>
          )}
        </div>
      </div>

      <Modal open={!!details} onClose={() => setDetails(null)} title={details ? `${details.category} · ${details.driverName}` : ""}>
        {details && (
          <>
            <p className="mb-4 text-sm text-muted">{details.registration} · {details.capacityTons} t capacity · {details.trips} completed trips</p>
            <FareBreakdownView fare={calculateFare(details, tripKm)} />
            <Button className="mt-6 w-full" onClick={() => select(details)}>Select Truck</Button>
          </>
        )}
      </Modal>
    </>
  );
}
