"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Search, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { CITIES, GOODS_CATEGORIES, getTripKm } from "@/constants/catalog";
import { pickupDateBounds, quickSearchSchema, type QuickSearch } from "@/features/booking/schemas";
import { KEYS, remove, save } from "@/lib/storage";
import { HERO_IMAGE } from "@/mock-data";
import type { BookingSearch } from "@/types";

export function Hero() {
  const router = useRouter();
  const { register, handleSubmit, formState: { errors } } = useForm<QuickSearch>({
    resolver: zodResolver(quickSearchSchema),
    defaultValues: { pickup: "Nagpur", destination: "Pune", goodsCategory: "", weightTons: 2 },
  });

  const onSubmit = (v: QuickSearch) => {
    const { tomorrow } = pickupDateBounds();
    const search: BookingSearch = {
      ...v, date: tomorrow, pickupWindowStart: "09:00", pickupWindowEnd: "11:00", goodsValue: 50000, truckCategory: "Any", notes: "",
      tripKm: getTripKm(v.pickup, v.destination),
    };
    remove(KEYS.booking);
    remove(KEYS.request);
    save(KEYS.search, search);
    router.push("/customer/book");
  };

  return (
    <>
      <section id="top" className="relative bg-navy pb-32 pt-32 text-white lg:pt-40">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:px-8">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/80">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" /> Every driver and truck is document-checked before listing
            </span>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.6rem]">
              Move Your Goods. Find Your Truck. Track Every Mile.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/70">
              Connect with verified truck drivers, compare transparent transportation fares, and manage your shipments with confidence.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/customer/book" className="px-6 py-3">Book a Truck</ButtonLink>
              <ButtonLink href="/register?role=driver" variant="outline-light" className="px-6 py-3">Become a Driver</ButtonLink>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.1 }}
            className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-navy-2 ring-1 ring-white/10">
            <Image src={HERO_IMAGE} alt="Loaded cargo truck on an open highway" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/95 p-4 text-ink shadow-xl backdrop-blur">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">Nagpur to Pune</span>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700">In transit</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-[62%] rounded-full bg-accent" /></div>
              <p className="mt-2 text-xs text-muted">Sample shipment: 271 km to go, arriving in about 4 h 20 min</p>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-20 max-w-6xl px-4 sm:px-6">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 rounded-2xl bg-white p-5 shadow-[0_20px_50px_-20px_rgba(20,43,69,0.35)] sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_0.7fr_auto] lg:items-start">
          <Field label="Pickup location" htmlFor="h-pickup" error={errors.pickup?.message}>
            <select id="h-pickup" className={inputClass} {...register("pickup")}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="Delivery location" htmlFor="h-dest" error={errors.destination?.message}>
            <select id="h-dest" className={inputClass} aria-invalid={!!errors.destination} {...register("destination")}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="Goods type" htmlFor="h-goods" error={errors.goodsCategory?.message}>
            <select id="h-goods" className={inputClass} aria-invalid={!!errors.goodsCategory} {...register("goodsCategory")}>
              <option value="">Select goods</option>
              {GOODS_CATEGORIES.map((g) => <option key={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="Weight (tonnes)" htmlFor="h-weight" error={errors.weightTons?.message}>
            <input id="h-weight" type="number" step="0.1" min="0" className={inputClass} aria-invalid={!!errors.weightTons} {...register("weightTons", { valueAsNumber: true })} />
          </Field>
          <Button type="submit" className="h-[42px] lg:mt-7"><Search className="h-4 w-4" /> Search Trucks</Button>
        </form>
      </div>
    </>
  );
}
