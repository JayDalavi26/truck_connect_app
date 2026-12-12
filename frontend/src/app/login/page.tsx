"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { AuthLayout } from "@/components/common/auth-layout";
import { useToast } from "@/components/common/toast";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { DEMO_PASSWORD, DEMO_USERS } from "@/constants/catalog";
import { loginSchema, type LoginInput } from "@/features/authentication/schemas";
import { setSession } from "@/lib/session";
import { ApiError, authService } from "@/services/api";

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const { register, handleSubmit, setValue, setError, formState: { errors, isSubmitting } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "", remember: true },
  });

  const onSubmit = async (v: LoginInput) => {
    try {
      const session = await authService.login(v.identifier.trim(), v.password);
      setSession(session, v.remember);
      toast(`Signed in as ${session.user.name}`);
      router.push(`/${session.user.role}/dashboard`);
    } catch (e) {
      setError("password", { message: e instanceof ApiError ? e.message : "Something went wrong. Please try again." });
    }
  };

  const fill = (email: string) => {
    setValue("identifier", email, { shouldValidate: true });
    setValue("password", DEMO_PASSWORD, { shouldValidate: true });
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to manage bookings, trips and your fleet.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label="Mobile number or email" htmlFor="identifier" error={errors.identifier?.message}>
          <input id="identifier" autoComplete="username" className={inputClass} aria-invalid={!!errors.identifier} placeholder="you@company.com" {...register("identifier")} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <input id="password" type="password" autoComplete="current-password" className={inputClass} aria-invalid={!!errors.password} {...register("password")} />
        </Field>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-accent" {...register("remember")} /> Remember me</label>
          <button type="button" onClick={() => toast("Password reset isn’t available yet.", "info")} className="font-medium text-navy-2 hover:text-accent">Forgot password?</button>
        </div>
        <Button type="submit" className="w-full py-3" disabled={isSubmitting}>{isSubmitting ? "Logging in…" : "Login"}</Button>
      </form>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-sm font-semibold">Demo accounts</p>
        <p className="text-xs text-muted">Password for all: {DEMO_PASSWORD}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {Object.entries(DEMO_USERS).map(([email, u]) => (
            <button key={email} type="button" onClick={() => fill(email)} className="rounded-lg border border-slate-200 px-3 py-2 text-left text-xs hover:border-accent">
              <span className="block font-semibold capitalize">{u.role}</span>
              <span className="text-muted">{email}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="mt-6 text-center text-sm text-muted">New to TruckConnect? <Link href="/register" className="font-semibold text-navy-2 hover:text-accent">Create an account</Link></p>
    </AuthLayout>
  );
}
