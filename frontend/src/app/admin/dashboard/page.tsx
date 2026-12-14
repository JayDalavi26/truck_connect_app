"use client";

import { BadgeCheck, CheckCircle2, FileClock, IndianRupee, Route, Truck, UserCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { BookingManagement } from "@/components/admin/booking-management";
import { TrendChart } from "@/components/common/charts";
import { KpiCard } from "@/components/common/kpi-card";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { isActiveBooking } from "@/features/booking/workflow";
import { getSession } from "@/lib/session";
import { ADMIN_MONTHLY, BOOKINGS, KYC_QUEUE } from "@/mock-data";
import { USE_API, bookingService, kycService } from "@/services/api";
import type { Booking, KycDocument } from "@/types";

const UTILIZATION = [
  { category: "Mini", utilization: 71 }, { category: "Pickup", utilization: 64 }, { category: "LCV", utilization: 82 },
  { category: "Medium", utilization: 77 }, { category: "Heavy", utilization: 88 }, { category: "Container", utilization: 69 },
];

export default function AdminDashboard() {
  const toast = useToast();
  const [bookings, setBookings] = useState<Booking[]>(USE_API ? [] : BOOKINGS);
  const [kycQueue, setKycQueue] = useState<KycDocument[]>(USE_API ? [] : KYC_QUEUE);

  useEffect(() => {
    if (!USE_API) return;
    if (!getSession()?.token) return;
    bookingService
      .adminList()
      .then(setBookings)
      .catch((e: unknown) => toast(e instanceof Error ? e.message : "Couldn’t load bookings.", "error"));
    kycService
      .list()
      .then(setKycQueue)
      .catch((e: unknown) => toast(e instanceof Error ? e.message : "Couldn’t load KYC queue.", "error"));
  }, [toast]);

  const pendingKyc = kycQueue.filter((k) => k.status === "Pending").length;
  return (
    <>
      <PageHeader title="Marketplace overview" subtitle={USE_API ? "Bookings & KYC are live from the backend; aggregate marketplace charts are illustrative demo data." : "All figures are demo data for December 2026"}
        action={<ButtonLink href="/admin/kyc" variant="secondary"><BadgeCheck className="h-4 w-4" /> Review KYC ({pendingKyc})</ButtonLink>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Users} label="Total Customers" value="5,087" hint="+1,122 this month" />
        <KpiCard icon={UserCheck} label="Registered Drivers" value="2,463" />
        <KpiCard icon={BadgeCheck} label="Verified Drivers" value="2,118" hint="86% of registered" />
        <KpiCard icon={Truck} label="Total Trucks" value="1,936" />
        <KpiCard icon={Route} label="Active Bookings" value={USE_API ? String(bookings.filter((b) => isActiveBooking(b.status)).length) : "318"} />
        <KpiCard icon={CheckCircle2} label="Completed Trips" value={USE_API ? String(bookings.filter((b) => b.status === "Delivered").length) : "10,812"} />
        <KpiCard icon={IndianRupee} label="Total Revenue" value="₹1.67 Cr" hint="Gross booking value, Jul–Dec" />
        <KpiCard icon={FileClock} label="Pending KYC" value={String(pendingKyc)} hint={USE_API ? "Live queue count" : "Oldest waiting 3 days"} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card><CardHeader title="Monthly bookings" /><TrendChart bar data={ADMIN_MONTHLY} xKey="month" series={[{ key: "bookings", color: "#1E3A5F", name: "Bookings" }]} /></Card>
        <Card><CardHeader title="Revenue growth" subtitle="₹ lakh per month" /><TrendChart data={ADMIN_MONTHLY} xKey="month" series={[{ key: "revenue", color: "#FF8A24", name: "Revenue (₹ lakh)" }]} /></Card>
        <Card><CardHeader title="Registrations" subtitle="New customers and drivers per month" />
          <TrendChart data={ADMIN_MONTHLY} xKey="month" series={[{ key: "customers", color: "#1E3A5F", name: "Customers" }, { key: "drivers", color: "#FF8A24", name: "Drivers" }]} />
        </Card>
        <Card><CardHeader title="Truck utilization" subtitle="% of active days on trip, by category" />
          <TrendChart bar data={UTILIZATION} xKey="category" series={[{ key: "utilization", color: "#16A34A", name: "Utilization %" }]} />
        </Card>
      </div>

      <BookingManagement bookings={bookings} />
    </>
  );
}
