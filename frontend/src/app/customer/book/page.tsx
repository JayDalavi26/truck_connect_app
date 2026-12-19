"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarClock, PackageCheck, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { PageHeader } from "@/components/common/page-header";
import { LocationMap } from "@/components/common/location-map";
import { useToast } from "@/components/common/toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, inputClass } from "@/components/ui/field";
import { GOODS_CATEGORIES, TRUCK_CATEGORY_NAMES } from "@/constants/catalog";
import { mapBookingSchema, pickupDateBounds, type MapBookingInput } from "@/features/booking/schemas";
import { routeDistanceKm } from "@/features/booking/locations";
import { FarePolicy } from "@/features/booking/fare-policy";
import { GOOGLE_MAPS_ENABLED } from "@/lib/google-maps";
import { KEYS, load, remove, save } from "@/lib/storage";
import type { BookingSearch } from "@/types";

export default function BookTruckPage() {
  const router = useRouter();
  const toast = useToast();
  const { today, tomorrow, latest } = pickupDateBounds();
  const [restored, setRestored] = useState(false);
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<MapBookingInput>({
    resolver: zodResolver(mapBookingSchema),
    defaultValues: { pickup: "", destination: "", date: tomorrow, pickupWindowStart: "09:00", pickupWindowEnd: "11:00", goodsCategory: "", weightTons: 3, goodsValue: 250000, truckCategory: "Any", notes: "" },
  });
  useEffect(() => {
    const saved = load<BookingSearch | null>(KEYS.search, null);
    if (saved) {
      setValue("goodsCategory", saved.goodsCategory);
      setValue("weightTons", saved.weightTons);
      if (saved.pickupLocation && saved.destinationLocation && new URLSearchParams(window.location.search).has("edit")) {
        setValue("pickup", saved.pickup); setValue("destination", saved.destination);
        setValue("pickupLocation", saved.pickupLocation); setValue("destinationLocation", saved.destinationLocation);
        setValue("date", saved.date); setValue("pickupWindowStart", saved.pickupWindowStart ?? "09:00");
        setValue("pickupWindowEnd", saved.pickupWindowEnd ?? "11:00");
        setValue("goodsValue", saved.goodsValue); setValue("notes", saved.notes); setValue("truckCategory", saved.truckCategory);
      }
    }
    setRestored(true);
  }, [setValue]);
  const [pickup, destination, pickupLocation, destinationLocation] = watch(["pickup", "destination", "pickupLocation", "destinationLocation"]);
  const km = pickupLocation && destinationLocation ? Math.max(1, Math.round(routeDistanceKm(pickupLocation, destinationLocation) * 1.3)) : 0;

  const onSubmit = (v: MapBookingInput) => {
    remove(KEYS.booking);
    remove(KEYS.request);
    remove(KEYS.truck);
    save(KEYS.search, { ...v, tripKm: km });
    toast("Searching verified trucks near your pickup…", "info");
    router.push("/customer/trucks");
  };

  const err = (k: keyof MapBookingInput) => ({ "aria-invalid": !!errors[k] });

  return (
    <>
      <PageHeader title="Move your load, your way" subtitle="1. Your load and pickup window  →  2. Compare suitable trucks  →  3. Driver accepts  →  4. Confirm and follow the trip" />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-5 lg:col-span-2">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-5 sm:col-span-2">
              <p className="text-xs text-muted">{GOOGLE_MAPS_ENABLED ? "Search an address or click/drag either map pin. Google receives map/address requests." : "Select pickup and destination using a city, coordinates or device GPS. City centres are approximate; locations must be at least 100 metres apart."} Allow browser location access to default pickup to your current position. Location access requires HTTPS or localhost.</p>
              {restored && <>
                <LocationMap label="Pickup location" value={pickupLocation ?? null} address={pickup} autoLocate onChange={(point, address) => { setValue("pickupLocation", point, { shouldValidate: true }); setValue("pickup", address, { shouldValidate: true }); }} />
                {(errors.pickup || errors.pickupLocation) && <p role="alert" className="text-xs text-danger">{errors.pickup?.message ?? "Select valid pickup coordinates."}</p>}
                <LocationMap label="Destination" value={destinationLocation ?? null} address={destination} onChange={(point, address) => { setValue("destinationLocation", point, { shouldValidate: true }); setValue("destination", address, { shouldValidate: true }); }} />
                {(errors.destination || errors.destinationLocation) && <p role="alert" className="text-xs text-danger">{errors.destination?.message ?? "Select valid destination coordinates."}</p>}
              </>}
            </div>
            <Field label="Pickup date" htmlFor="date" error={errors.date?.message}>
              <input id="date" type="date" min={today} max={latest} className={inputClass} {...err("date")} {...register("date")} />
            </Field>
            <div className="flex items-center gap-2 rounded-xl bg-orange-50 p-3 text-xs text-orange-800"><CalendarClock className="h-5 w-5 shrink-0" /> All times are IST. Choose a 30-minute to four-hour window. The server checks scheduling conflicts again when the driver accepts.</div>
            <Field label="Pickup window starts" htmlFor="pickupWindowStart" error={errors.pickupWindowStart?.message}>
              <input id="pickupWindowStart" type="time" className={inputClass} {...err("pickupWindowStart")} {...register("pickupWindowStart")} />
            </Field>
            <Field label="Pickup window ends" htmlFor="pickupWindowEnd" error={errors.pickupWindowEnd?.message}>
              <input id="pickupWindowEnd" type="time" className={inputClass} {...err("pickupWindowEnd")} {...register("pickupWindowEnd")} />
            </Field>
            <Field label="Goods category" htmlFor="goodsCategory" error={errors.goodsCategory?.message}>
              <select id="goodsCategory" className={inputClass} {...err("goodsCategory")} {...register("goodsCategory")}>
                <option value="">Select category</option>{GOODS_CATEGORIES.map((g) => <option key={g}>{g}</option>)}
              </select>
            </Field>
            <Field label="Goods weight (tonnes)" htmlFor="weightTons" error={errors.weightTons?.message}>
              <input id="weightTons" type="number" step="0.1" className={inputClass} {...err("weightTons")} {...register("weightTons", { valueAsNumber: true })} />
            </Field>
            <Field label="Declared goods value (₹)" htmlFor="goodsValue" error={errors.goodsValue?.message} hint="For shipment records only. Insurance is not included or issued.">
              <input id="goodsValue" type="number" step="1000" className={inputClass} {...err("goodsValue")} {...register("goodsValue", { valueAsNumber: true })} />
            </Field>
            <Field label="Required truck category" htmlFor="truckCategory">
              <select id="truckCategory" className={inputClass} {...register("truckCategory")}>
                <option value="Any">Any suitable truck</option>{TRUCK_CATEGORY_NAMES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Additional instructions" htmlFor="notes" error={errors.notes?.message}>
            <textarea id="notes" rows={3} placeholder="E.g. forklift available at pickup, fragile cartons, gate pass needed" className={inputClass} {...register("notes")} />
          </Field>
        </Card>
        <Card className="h-fit space-y-4 lg:sticky lg:top-24">
          <h2 className="font-semibold">Trip summary</h2>
          <div className="rounded-xl bg-surface p-4 text-sm">
            <p className="break-words font-medium">{pickup || "Choose pickup"} → {destination || "Choose destination"}</p>
            <p className="mt-1 text-muted">{km ? `About ${km} km (straight line × 1.3 estimate)` : "Select both locations"}</p>
          </div>
          <p className="text-xs text-muted">Distances are approximate in this prototype. A routing service will provide exact kilometres later.</p>
          <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold text-green-800"><PackageCheck className="h-4 w-4" /> Cargo-fit guidance</p>
            <p className="mt-2 text-xs text-green-800">We screen for payload and verified vehicle status, then recommend a nearby match. Body type, dimensions, access and specialist handling still need manual confirmation.</p>
          </div>
          <Button type="submit" className="w-full py-3"><Search className="h-4 w-4" /> Search Trucks</Button>
          <FarePolicy />
        </Card>
      </form>
    </>
  );
}
