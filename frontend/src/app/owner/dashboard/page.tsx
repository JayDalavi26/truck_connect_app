"use client";

import { CheckCircle2, IndianRupee, Plus, Route, Truck, UserMinus, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { KpiCard } from "@/components/common/kpi-card";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, inputClass } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { TRUCK_CATEGORY_NAMES } from "@/constants/catalog";
import { inr } from "@/lib/format";
import { getSession } from "@/lib/session";
import { OWNER_DRIVERS, OWNER_TRUCKS } from "@/mock-data";
import type { OwnerTruck, TruckCategory } from "@/types";

const REG_PATTERN = /^[A-Z]{2} \d{2} [A-Z]{1,2} \d{4}$/;

export default function OwnerDashboard() {
  const toast = useToast();
  const [ownerName, setOwnerName] = useState("Vidarbha Roadlines");
  const [trucks, setTrucks] = useState<OwnerTruck[]>(OWNER_TRUCKS);

  useEffect(() => {
    const session = getSession();
    if (session?.user.name) setOwnerName(session.user.name);
  }, []);
  const [assigning, setAssigning] = useState<OwnerTruck | null>(null);
  const [driver, setDriver] = useState("");
  const [editing, setEditing] = useState<OwnerTruck | "new" | null>(null);
  const [form, setForm] = useState({ registration: "", category: TRUCK_CATEGORY_NAMES[0] as TruckCategory, capacity: "1.5" });
  const [formError, setFormError] = useState("");

  const assigned = new Set(trucks.map((t) => t.driver).filter(Boolean));
  const freeDrivers = OWNER_DRIVERS.filter((d) => !assigned.has(d));

  const openEditor = (t: OwnerTruck | "new") => {
    setEditing(t);
    setFormError("");
    setForm(t === "new" ? { registration: "", category: TRUCK_CATEGORY_NAMES[0], capacity: "1.5" } : { registration: t.registration, category: t.category, capacity: String(t.capacityTons) });
  };

  const saveTruck = () => {
    const registration = form.registration.trim().toUpperCase();
    const capacity = Number(form.capacity);
    if (!REG_PATTERN.test(registration)) return setFormError("Use the format MH 31 AB 1234");
    if (!(capacity > 0 && capacity <= 40)) return setFormError("Capacity must be between 0 and 40 tonnes");
    if (editing === "new") {
      setTrucks((ts) => [...ts, { id: `o${Date.now()}`, registration, category: form.category, capacityTons: capacity, driver: null, status: "Available", verification: "Pending" }]);
      toast(`${registration} added. Documents pending verification.`);
    } else if (editing) {
      setTrucks((ts) => ts.map((t) => (t.id === editing.id ? { ...t, registration, category: form.category, capacityTons: capacity } : t)));
      toast(`${registration} updated`);
    }
    setEditing(null);
  };

  const assign = () => {
    if (!assigning || !driver) return;
    setTrucks((ts) => ts.map((t) => (t.id === assigning.id ? { ...t, driver } : t)));
    toast(`${driver} assigned to ${assigning.registration}`);
    setAssigning(null);
  };

  const unassign = (t: OwnerTruck) => {
    if (t.status === "On Trip") return toast("Can’t remove a driver while the truck is on a trip.", "error");
    setTrucks((ts) => ts.map((x) => (x.id === t.id ? { ...x, driver: null } : x)));
    toast(`Driver removed from ${t.registration}`, "info");
  };

  return (
    <>
      <PageHeader title={ownerName} subtitle="Fleet overview · Nagpur" action={<Button onClick={() => openEditor("new")}><Plus className="h-4 w-4" /> Add Truck</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Truck} label="Total Trucks" value={String(trucks.length)} />
        <KpiCard icon={CheckCircle2} label="Available Trucks" value={String(trucks.filter((t) => t.status === "Available").length)} />
        <KpiCard icon={Route} label="Trucks on Trip" value={String(trucks.filter((t) => t.status === "On Trip").length)} />
        <KpiCard icon={IndianRupee} label="Total Earnings" value={inr(842600)} hint="This financial year (demo)" />
      </div>

      <Card id="trucks" className="mt-6">
        <CardHeader title="My trucks and assignments" subtitle={`${freeDrivers.length} drivers unassigned`} />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {trucks.map((t) => (
            <div key={t.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-semibold">{t.registration}</p><p className="text-sm text-muted">{t.category} · {t.capacityTons} t</p></div>
                <StatusBadge status={t.status} />
              </div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-muted">Driver</span><span className="font-medium">{t.driver ?? "Unassigned"}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-muted">Verification</span><StatusBadge status={t.verification} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" className="px-3 py-2 text-xs" onClick={() => openEditor(t)}>Edit</Button>
                {t.driver ? (
                  <Button variant="danger" className="px-3 py-2 text-xs" onClick={() => unassign(t)}><UserMinus className="h-3.5 w-3.5" /> Remove Assignment</Button>
                ) : (
                  <Button variant="secondary" className="px-3 py-2 text-xs" onClick={() => { setAssigning(t); setDriver(freeDrivers[0] ?? ""); }}><UserPlus className="h-3.5 w-3.5" /> Assign Driver</Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Modal open={!!assigning} onClose={() => setAssigning(null)} title={`Assign driver to ${assigning?.registration ?? ""}`}>
        {freeDrivers.length === 0 ? (
          <p className="text-sm text-muted">All your drivers are assigned. Remove an assignment first or invite a driver.</p>
        ) : (
          <div className="space-y-4">
            <Field label="Driver" htmlFor="driver">
              <select id="driver" value={driver} onChange={(e) => setDriver(e.target.value)} className={inputClass}>{freeDrivers.map((d) => <option key={d}>{d}</option>)}</select>
            </Field>
            <Button className="w-full" onClick={assign}>Assign Driver</Button>
          </div>
        )}
      </Modal>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Add truck" : "Edit truck"}>
        <div className="space-y-4">
          <Field label="Registration number" htmlFor="reg" error={formError} hint="Demo data only">
            <input id="reg" value={form.registration} onChange={(e) => setForm({ ...form, registration: e.target.value })} placeholder="MH 31 AB 1234" className={inputClass} />
          </Field>
          <Field label="Truck category" htmlFor="cat">
            <select id="cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as TruckCategory })} className={inputClass}>{TRUCK_CATEGORY_NAMES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="Capacity (tonnes)" htmlFor="capacity">
            <input id="capacity" type="number" step="0.5" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className={inputClass} />
          </Field>
          <Button className="w-full" onClick={saveTruck}>{editing === "new" ? "Add Truck" : "Save changes"}</Button>
        </div>
      </Modal>
    </>
  );
}
