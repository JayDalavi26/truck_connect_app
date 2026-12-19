"use client";

import { CheckCircle2, IndianRupee, Plus, RefreshCw, Route, Truck, UserMinus, UserPlus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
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
import { usePolling } from "@/lib/use-polling";
import { OWNER_DRIVERS, OWNER_TRUCKS } from "@/mock-data";
import { ApiError, ownerService, USE_API } from "@/services/api";
import type { OwnerDriver, OwnerTruck, TruckCategory } from "@/types";

const REG_PATTERN = /^[A-Z]{2} \d{2} [A-Z]{1,2} \d{4}$/;

export default function OwnerDashboard() {
  const toast = useToast();
  const [ownerName, setOwnerName] = useState("Vidarbha Roadlines");
  const [previewTrucks, setTrucks] = useState<OwnerTruck[]>(OWNER_TRUCKS);
  const loader = useCallback(async (signal: AbortSignal) => {
    const [trucks, drivers] = await Promise.all([ownerService.trucks(signal), ownerService.drivers(signal)]);
    return { trucks, drivers };
  }, []);
  const { data, error, refresh, setData } = usePolling(loader, USE_API);
  const [busy, setBusy] = useState(false);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);
  const trucks = USE_API ? data?.trucks ?? [] : previewTrucks;

  useEffect(() => {
    const session = getSession();
    if (session?.user.name) setOwnerName(session.user.name);
  }, []);
  const [assigning, setAssigning] = useState<OwnerTruck | null>(null);
  const [driver, setDriver] = useState("");
  const [editing, setEditing] = useState<OwnerTruck | "new" | null>(null);
  const [form, setForm] = useState({ registration: "", category: TRUCK_CATEGORY_NAMES[0] as TruckCategory, capacity: "1.5", ratePerKm: "" });
  const [formError, setFormError] = useState("");
  const [savingTruck, setSavingTruck] = useState(false);

  const assigned = new Set(trucks.map((t) => t.driver).filter(Boolean));
  const drivers: OwnerDriver[] = USE_API ? data?.drivers ?? [] : OWNER_DRIVERS.map((name, index) => ({
    id: index + 1, name, city: null, truckCategory: null, assignedTruckCategory: null, assigned: assigned.has(name),
  }));
  const freeDrivers = drivers.filter((d) => !d.assigned);

  const openEditor = (t: OwnerTruck | "new") => {
    setEditing(t);
    setFormError("");
    setForm(t === "new" ? { registration: "", category: TRUCK_CATEGORY_NAMES[0], capacity: "1.5", ratePerKm: "" } : { registration: t.registration, category: t.category, capacity: String(t.capacityTons), ratePerKm: "" });
  };

  const saveTruck = async () => {
    if (savingTruck) return;
    const registration = form.registration.trim().toUpperCase();
    const capacity = Number(form.capacity);
    if (!REG_PATTERN.test(registration)) return setFormError("Use the format MH 31 AB 1234");
    if (!(capacity > 0 && capacity <= 40)) return setFormError("Capacity must be between 0 and 40 tonnes");
    if (USE_API && editing === "new") {
      const ratePerKm = Number(form.ratePerKm);
      if (!Number.isInteger(ratePerKm) || ratePerKm <= 0 || ratePerKm > 2147483647)
        return setFormError("Enter a positive whole-number rate per kilometre.");
      setSavingTruck(true);
      setFormError("");
      try {
        const created = await ownerService.createTruck({ registration, category: form.category, capacityTons: capacity, ratePerKm });
        setData((current) => current && ({ ...current, trucks: current.trucks.some((t) => t.id === created.id) ? current.trucks : [...current.trucks, created] }));
        refresh();
        setEditing(null);
        toast(`${created.registration} saved. Truck verification is required before dispatch.`);
      } catch (cause) {
        setFormError(cause instanceof ApiError && Object.keys(cause.fieldErrors).length
          ? Object.values(cause.fieldErrors).join(" ")
          : cause instanceof Error ? cause.message : "Could not save the truck.");
      } finally {
        setSavingTruck(false);
      }
      return;
    }
    if (editing === "new") {
      setTrucks((ts) => [...ts, { id: `o${Date.now()}`, registration, category: form.category, capacityTons: capacity, driver: null, status: "Available", verification: "Pending" }]);
      toast(`${registration} added. Documents pending verification.`);
    } else if (editing) {
      setTrucks((ts) => ts.map((t) => (t.id === editing.id ? { ...t, registration, category: form.category, capacityTons: capacity } : t)));
      toast(`${registration} updated`);
    }
    setEditing(null);
  };

  const saveAssignment = async (truck: OwnerTruck, driverId: number | null) => {
    setBusy(true);
    setAssignmentError(null);
    try {
      const updated = await ownerService.assign(truck.id, driverId);
      setData((current) => current && ({ ...current, trucks: current.trucks.map((t) => t.id === updated.id ? updated : t) }));
      refresh();
      setAssigning(null);
      toast(driverId === null ? `Driver removed from ${truck.registration}` : `Driver assigned to ${truck.registration}`);
    } catch (cause) {
      setAssignmentError(cause instanceof Error ? cause.message : "Could not save the driver assignment.");
      refresh();
    } finally {
      setBusy(false);
    }
  };

  const assign = async () => {
    if (!assigning || !driver) return;
    if (USE_API) { await saveAssignment(assigning, Number(driver)); return; }
    const selected = drivers.find((d) => String(d.id) === driver);
    if (!selected || selected.assigned) { setAssignmentError("Select an unassigned driver."); return; }
    setTrucks((ts) => ts.map((t) => (t.id === assigning.id ? { ...t, driver: selected.name, driverId: selected.id } : t)));
    toast(`${selected.name} assigned to ${assigning.registration} (preview only)`);
    setAssigning(null);
  };

  const unassign = async (t: OwnerTruck) => {
    if (USE_API) { await saveAssignment(t, null); return; }
    if (t.status === "On Trip") return toast("Can’t remove a driver while the truck is on a trip.", "error");
    setTrucks((ts) => ts.map((x) => (x.id === t.id ? { ...x, driver: null } : x)));
    toast(`Driver removed from ${t.registration}`, "info");
  };

  if (USE_API && !data) return <>
    <PageHeader title={ownerName} subtitle="Database-backed fleet and driver assignments" action={<Button variant="outline" onClick={refresh}><RefreshCw className="h-4 w-4" />Retry</Button>} />
    {error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p> : <p role="status">Loading your fleet and registered drivers...</p>}
  </>;

  return (
    <>
      <PageHeader title={ownerName} subtitle={USE_API ? "Your database fleet · trucks and driver assignments are saved" : "Fleet overview (preview only)"} action={<div className="flex gap-2">{USE_API && <Button variant="outline" onClick={refresh}><RefreshCw className="h-4 w-4" />Refresh</Button>}<Button disabled={busy || savingTruck || !!error} onClick={() => openEditor("new")}><Plus className="h-4 w-4" /> Add Truck</Button></div>} />
      {USE_API && <p className="mb-4 text-xs text-muted">All registered database drivers are listed with their self-reported truck category and current assignment. Categories are not driving-licence verification. New trucks are saved unassigned and unverified; verification and a fresh driver position are required before dispatch. Editing existing trucks is not connected yet.</p>}
      {(error || assignmentError) && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">{assignmentError ?? error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Truck} label="Total Trucks" value={String(trucks.length)} />
        <KpiCard icon={CheckCircle2} label="Available Trucks" value={String(trucks.filter((t) => t.status === "Available").length)} />
        <KpiCard icon={Route} label="Trucks on Trip" value={String(trucks.filter((t) => t.status === "On Trip").length)} />
        <KpiCard icon={IndianRupee} label="Total Earnings" value={inr(842600)} hint="This financial year (demo)" />
      </div>

      <Card id="trucks" className="mt-6">
        <CardHeader title="My trucks and assignments" subtitle={`${freeDrivers.length} of ${drivers.length} registered drivers unassigned`} />
        {!trucks.length && <p className="text-sm text-muted">No trucks are linked to your owner account.</p>}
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
                <Button variant="outline" className="px-3 py-2 text-xs" disabled={USE_API} onClick={() => openEditor(t)}>Edit</Button>
                {t.driver ? (
                  <Button variant="danger" className="px-3 py-2 text-xs" disabled={busy || !!error} onClick={() => unassign(t)}><UserMinus className="h-3.5 w-3.5" /> Remove Assignment</Button>
                ) : (
                  <Button variant="secondary" className="px-3 py-2 text-xs" disabled={busy || !!error} onClick={() => { setAssigning(t); setAssignmentError(null); setDriver(freeDrivers[0] ? String(freeDrivers[0].id) : ""); }}><UserPlus className="h-3.5 w-3.5" /> Assign Driver</Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Modal open={!!assigning} onClose={() => { if (!busy) setAssigning(null); }} title={`Assign driver to ${assigning?.registration ?? ""}`}>
        {drivers.length === 0 ? (
          <p className="text-sm text-muted">No registered drivers found. Register a driver account first.</p>
        ) : (
          <div className="space-y-4">
            <Field label="Driver" htmlFor="driver">
              <select id="driver" value={driver} disabled={busy} onChange={(e) => setDriver(e.target.value)} className={inputClass}>
                <option value="">Select an unassigned driver</option>
                {drivers.map((d) => <option key={d.id} value={d.id} disabled={d.assigned}>
                  {d.name} (#{d.id}) · {d.truckCategory || "Truck category not provided"}{d.city ? ` · ${d.city}` : ""} · {d.assigned ? `Assigned${d.assignedTruckCategory ? `: ${d.assignedTruckCategory}` : ""}` : "Unassigned"}
                </option>)}
              </select>
            </Field>
            {!freeDrivers.length && <p className="text-sm text-muted">All registered drivers are assigned. Remove an assignment first.</p>}
            {assignmentError && <p role="alert" className="text-sm text-danger">{assignmentError}</p>}
            <Button className="w-full" disabled={busy || !!error || !drivers.some((d) => String(d.id) === driver && !d.assigned)} onClick={assign}>{busy ? "Saving..." : "Assign Driver"}</Button>
          </div>
        )}
      </Modal>

      <Modal open={editing !== null} onClose={() => { if (!savingTruck) setEditing(null); }} title={editing === "new" ? "Add truck" : "Edit truck"}>
        <div className="space-y-4">
          <Field label="Registration number" htmlFor="reg" hint={USE_API ? "Saved to your owner account" : "Demo data only"}>
            <input id="reg" disabled={savingTruck} value={form.registration} onChange={(e) => setForm({ ...form, registration: e.target.value })} placeholder="MH 31 AB 1234" className={inputClass} />
          </Field>
          <Field label="Truck category" htmlFor="cat">
            <select id="cat" disabled={savingTruck} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as TruckCategory })} className={inputClass}>{TRUCK_CATEGORY_NAMES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="Capacity (tonnes)" htmlFor="capacity">
            <input id="capacity" disabled={savingTruck} type="number" step="0.01" min="0.01" max="40" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className={inputClass} />
          </Field>
          {USE_API && editing === "new" && <>
            <Field label="Rate per kilometre (₹)" htmlFor="ratePerKm" hint="Whole rupees per kilometre, used for fare estimates">
              <input id="ratePerKm" disabled={savingTruck} type="number" step="1" min="1" value={form.ratePerKm} onChange={(e) => setForm({ ...form, ratePerKm: e.target.value })} className={inputClass} />
            </Field>
            <p className="text-xs text-muted">The truck will appear with verification Not Submitted. Adding a truck does not approve it for customer dispatch.</p>
          </>}
          {formError && <p role="alert" className="text-sm text-danger">{formError}</p>}
          <Button className="w-full" disabled={savingTruck} onClick={saveTruck}>{savingTruck ? "Saving..." : editing === "new" ? "Add Truck" : "Save changes"}</Button>
        </div>
      </Modal>
    </>
  );
}
