"use client";

import { AlertTriangle, SearchX, SlidersHorizontal } from "lucide-react";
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
import { calculateFare } from "@/lib/fare";
import { inr } from "@/lib/format";
import { KEYS, load, remove, save } from "@/lib/storage";
import { truckService } from "@/services/api";
import type { BookingSearch, Truck } from "@/types";

type Sort = "price" | "distance" | "rating";

export default function AvailableTrucksPage() {
  const router = useRouter();
  const toast = useToast();
  const [search, setSearch] = useState<BookingSearch | null>(null);
  const [trucks, setTrucks] = useState<Truck[] | null>(null);
  const [error, setError] = useState(false);
  const [type, setType] = useState("Any");
  const [maxFare, setMaxFare] = useState(100000);
  const [maxDistance, setMaxDistance] = useState(50);
  const [minRating, setMinRating] = useState(0);
  const [minCapacity, setMinCapacity] = useState(0);
  const [sort, setSort] = useState<Sort>("price");
  const [details, setDetails] = useState<Truck | null>(null);

  const fetchTrucks = useCallback((s: BookingSearch | null) => {
    setError(false);
    setTrucks(null);
    truckService.available(s).then(setTrucks).catch(() => setError(true));
  }, []);

  useEffect(() => {
    const s = load<BookingSearch | null>(KEYS.search, null);
    setSearch(s);
    if (s) {
      if (s.truckCategory !== "Any") setType(s.truckCategory);
      setMinCapacity(s.weightTons);
    }
    fetchTrucks(s);
  }, [fetchTrucks]);

  const tripKm = search?.tripKm ?? 350;
  const results = useMemo(() => {
    const list = (trucks ?? [])
      .filter((t) => (type === "Any" || t.category === type) && t.distanceKm <= maxDistance && t.driverRating >= minRating && t.capacityTons >= minCapacity)
      .map((t) => ({ truck: t, fare: calculateFare(t, tripKm) }))
      .filter((r) => r.fare.total <= maxFare);
    const by: Record<Sort, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      price: (a, b) => a.fare.total - b.fare.total,
      distance: (a, b) => a.truck.distanceKm - b.truck.distanceKm,
      rating: (a, b) => b.truck.driverRating - a.truck.driverRating,
    };
    return list.sort(by[sort]);
  }, [trucks, type, maxDistance, minRating, minCapacity, maxFare, sort, tripKm]);

  const select = (t: Truck) => {
    remove(KEYS.booking);
    save(KEYS.truck, t);
    toast(`${t.driverName}’s ${t.category} selected`);
    router.push("/customer/confirm");
  };

  const reset = () => { setType("Any"); setMaxFare(100000); setMaxDistance(50); setMinRating(0); setMinCapacity(0); };

  return (
    <>
      <PageHeader
        title="Available Trucks"
        subtitle={search ? `${search.pickup} → ${search.destination} · about ${tripKm} km · ${search.weightTons} t of ${search.goodsCategory}` : "Sample trip of 350 km. Start from Book a Truck to use your own route."}
        action={<Link href="/customer/book" className="text-sm font-semibold text-navy-2 hover:text-accent">Edit search</Link>}
      />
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
            <input id="dist" type="range" min={2} max={50} value={maxDistance} onChange={(e) => setMaxDistance(+e.target.value)} className="accent-accent" />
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
            <EmptyState icon={AlertTriangle} title="Couldn’t load trucks" text="The truck list didn’t load. Check your connection and try again." action={<Button onClick={() => fetchTrucks(search)}>Try again</Button>} />
          ) : trucks === null ? (
            Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200/70" />)
          ) : results.length === 0 ? (
            <EmptyState icon={SearchX} title="No trucks match these filters" text="Widen the distance, lower the minimum capacity or allow any truck type." action={<Button variant="outline" onClick={reset}>Reset filters</Button>} />
          ) : (
            <>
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
