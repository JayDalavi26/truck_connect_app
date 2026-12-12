"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Package, Truck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useToast } from "@/components/common/toast";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { setSession } from "@/lib/session";
import { ApiError, authService } from "@/services/api";
import { CITIES, GOODS_CATEGORIES, TRUCK_CATEGORY_NAMES } from "@/constants/catalog";
import { registerSchema, type RegisterInput } from "@/features/authentication/schemas";

type RoleKey = RegisterInput["role"];

const ROLES: { key: RoleKey; label: string; icon: LucideIcon; extra: string; options?: string[]; note: string }[] = [
  { key: "customer", label: "Customer", icon: Package, extra: "What do you usually ship?", options: GOODS_CATEGORIES, note: "Book trucks and track shipments." },
  { key: "driver", label: "Driver", icon: Truck, extra: "Truck category you drive", options: TRUCK_CATEGORY_NAMES, note: "Licence and RC are uploaded after sign-up in Documents and KYC." },
  { key: "owner", label: "Truck Owner", icon: Building2, extra: "Company or fleet name", note: "Add trucks and assign drivers after sign-up." },
];

export function RegisterForm({ initialRole }: { initialRole: RoleKey }) {
  const router = useRouter();
  const toast = useToast();
  const { register, handleSubmit, watch, setValue, setError, formState: { errors, isSubmitting } } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: initialRole, fullName: "", mobile: "", email: "", city: "", extra: "", password: "", terms: false },
  });
  const role = watch("role");
  const current = ROLES.find((r) => r.key === role) ?? ROLES[0];

  const onSubmit = async (v: RegisterInput) => {
    try {
      const session = await authService.register(v);
      setSession(session);
      toast(`Welcome to TruckConnect, ${session.user.name}!`);
      router.push(`/${session.user.role}/dashboard`);
    } catch (e) {
      if (e instanceof ApiError) {
        const field = Object.keys(e.fieldErrors)[0] as keyof RegisterInput | undefined;
        if (field) setError(field, { message: e.fieldErrors[field] });
        toast(e.message, "error");
      } else {
        toast("Something went wrong. Please try again.", "error");
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div role="radiogroup" aria-label="Account type" className="grid grid-cols-3 gap-2">
        {ROLES.map(({ key, label, icon: Icon }) => (
          <button key={key} type="button" role="radio" aria-checked={role === key}
            onClick={() => { setValue("role", key); setValue("extra", ""); }}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-sm font-medium transition-colors ${role === key ? "border-accent bg-orange-50 text-ink" : "border-slate-200 bg-white text-muted hover:border-slate-300"}`}>
            <Icon className={`h-5 w-5 ${role === key ? "text-accent" : ""}`} />{label}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted">{current.note}</p>

      <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
        <input id="fullName" autoComplete="name" className={inputClass} {...register("fullName")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Mobile number" htmlFor="mobile" error={errors.mobile?.message}>
          <input id="mobile" inputMode="numeric" autoComplete="tel" placeholder="10 digits" className={inputClass} {...register("mobile")} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" className={inputClass} {...register("email")} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="City" htmlFor="city" error={errors.city?.message}>
          <select id="city" className={inputClass} {...register("city")}>
            <option value="">Select city</option>{CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label={current.extra} htmlFor="extra" error={errors.extra?.message}>
          {current.options ? (
            <select id="extra" className={inputClass} {...register("extra")}>
              <option value="">Select</option>{current.options.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : (
            <input id="extra" className={inputClass} {...register("extra")} />
          )}
        </Field>
      </div>
      <Field label="Password" htmlFor="password" error={errors.password?.message} hint="At least 8 characters with an uppercase letter and a number.">
        <input id="password" type="password" autoComplete="new-password" className={inputClass} {...register("password")} />
      </Field>
      <div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-accent" {...register("terms")} />
          I agree to the Terms and Conditions and Privacy Policy.
        </label>
        {errors.terms && <p role="alert" className="mt-1 text-xs font-medium text-danger">{errors.terms.message}</p>}
      </div>
      <Button type="submit" className="w-full py-3" disabled={isSubmitting}>{isSubmitting ? "Creating account…" : `Create ${current.label} Account`}</Button>
      <p className="text-center text-sm text-muted">Already registered? <Link href="/login" className="font-semibold text-navy-2 hover:text-accent">Log in</Link></p>
    </form>
  );
}
