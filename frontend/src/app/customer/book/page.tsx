"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, inputClass } from "@/components/ui/field";
import { CITIES, GOODS_CATEGORIES, TRUCK_CATEGORY_NAMES, getTripKm } from "@/constants/catalog";
import { bookingSchema, type BookingInput } from "@/features/booking/schemas";
import { KEYS, remove, save } from "@/lib/storage";

export default function BookTruckPage() {
  const router = useRouter();
  const toast = useToast();
  const offset = new Date().getTimezoneOffset() * 60000;
  const today = new Date(Date.now() - offset).toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 864e5 - offset).toISOString().slice(0, 10);
  const { register, handleSubmit, watch, formState: { errors } } = useForm<BookingInput>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { pickup: "Nagpur", destination: "Pune", date: tomorrow, goodsCategory: "", weightTons: 3, goodsValue: 250000, truckCategory: "Any", notes: "" },
  });
  const [pickup, destination] = watch(["pickup", "destination"]);
  const km = pickup !== destination ? getTripKm(pickup, destination) : 0;

  const onSubmit = (v: BookingInput) => {
    remove(KEYS.booking);
    save(KEYS.search, { ...v, tripKm: getTripKm(v.pickup, v.destination) });
    toast("Searching verified trucks near your pickup…", "info");
    router.push("/customer/trucks");
  };

  const err = (k: keyof BookingInput) => ({ "aria-invalid": !!errors[k] });

  return (
    <>
      <PageHeader title="Book a Truck" subtitle="Tell us what you’re moving. You’ll see itemised fares before confirming anything." />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-5 lg:col-span-2">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Pickup location" htmlFor="pickup" error={errors.pickup?.message}>
              <select id="pickup" className={inputClass} {...err("pickup")} {...register("pickup")}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
            </Field>
            <Field label="Delivery location" htmlFor="destination" error={errors.destination?.message}>
              <select id="destination" className={inputClass} {...err("destination")} {...register("destination")}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
            </Field>
            <Field label="Pickup date" htmlFor="date" error={errors.date?.message}>
              <input id="date" type="date" min={today} className={inputClass} {...err("date")} {...register("date")} />
            </Field>
            <Field label="Goods category" htmlFor="goodsCategory" error={errors.goodsCategory?.message}>
              <select id="goodsCategory" className={inputClass} {...err("goodsCategory")} {...register("goodsCategory")}>
                <option value="">Select category</option>{GOODS_CATEGORIES.map((g) => <option key={g}>{g}</option>)}
              </select>
            </Field>
            <Field label="Goods weight (tonnes)" htmlFor="weightTons" error={errors.weightTons?.message}>
              <input id="weightTons" type="number" step="0.1" className={inputClass} {...err("weightTons")} {...register("weightTons", { valueAsNumber: true })} />
            </Field>
            <Field label="Declared goods value (₹)" htmlFor="goodsValue" error={errors.goodsValue?.message} hint="Used for transit insurance cover.">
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
            <p className="font-medium">{pickup} → {destination}</p>
            <p className="mt-1 text-muted">{km ? `About ${km} km by road (estimate)` : "Choose two different cities"}</p>
          </div>
          <p className="text-xs text-muted">Distances are approximate in this prototype. A routing service will provide exact kilometres later.</p>
          <Button type="submit" className="w-full py-3"><Search className="h-4 w-4" /> Search Trucks</Button>
        </Card>
      </form>
    </>
  );
}
