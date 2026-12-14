"use client";

import { FlaskConical, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/common/logo";
import { NAV, ROLE_LABEL } from "@/constants/navigation";
import { DEMO_USERS } from "@/constants/catalog";
import { clearSession, getSession } from "@/lib/session";
import { USE_API } from "@/services/api";
import type { Role } from "@/types";

const DEFAULT_NAME: Record<Role, string> = Object.fromEntries(
  Object.values(DEMO_USERS).map((u) => [u.role, u.name]),
) as Record<Role, string>;

export function DashboardShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const [name, setName] = useState(DEFAULT_NAME[role]);
  const [authorized, setAuthorized] = useState(!USE_API);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const session = getSession();
    if (USE_API && (!session?.token || session.user.role !== role)) {
      router.replace("/login");
      return;
    }
    if (session?.user.role === role) setName(session.user.name);
    setAuthorized(true);
  }, [role, router]);

  if (!authorized) return <p role="status" className="p-8 text-sm text-muted">Checking your session...</p>;

  return (
    <div className="min-h-screen">
      {open && <div className="fixed inset-0 z-30 bg-navy/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy px-4 py-5 transition-transform lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
        aria-label={`${ROLE_LABEL[role]} navigation`}
      >
        <div className="flex items-center justify-between px-2">
          <Logo light />
          <button className="rounded-lg p-1 text-white/70 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-6 px-3 text-xs font-medium text-white/40">{ROLE_LABEL[role]} workspace</p>
        <nav className="mt-2 flex flex-1 flex-col gap-0.5 overflow-y-auto">
          {NAV[role].map(({ label, href, icon: Icon }) => {
            const active = pathname === href || (href === "/customer/confirm" && pathname.startsWith("/customer/bookings/"));
            return (
              <Link key={href} href={href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${active ? "bg-white/10 font-semibold text-white" : "text-white/65 hover:bg-white/5 hover:text-white"}`}>
                <Icon className={`h-4 w-4 ${active ? "text-accent" : ""}`} />
                {label}
              </Link>
            );
          })}
        </nav>
        <Link href="/login" onClick={clearSession}
          className="mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/65 hover:bg-white/5 hover:text-white">
          <LogOut className="h-4 w-4" /> Logout
        </Link>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 text-ink lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <span className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-600/20 sm:inline-flex">
            <FlaskConical className="h-3.5 w-3.5" /> {USE_API ? "Backend workflow · payments simulated · no live shipment tracking" : "Preview mode · connect API for shared bookings"}
          </span>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold leading-tight">{name}</p>
              <p className="text-xs text-muted">{ROLE_LABEL[role]}</p>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-navy-2 text-sm font-semibold text-white">
              {name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
