import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/common/logo";
import { USE_API } from "@/services/api";

const POINTS = ["Payload-fit truck guidance", "Itemised fares before you request", "Shared pickup-to-delivery timeline"];

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="hidden flex-col justify-between bg-navy p-12 text-white lg:flex">
        <Logo light />
        <div>
          <p className="text-3xl font-semibold leading-tight tracking-tight">Connecting Goods.<br />Empowering Transport.</p>
          <ul className="mt-8 space-y-3">
            {POINTS.map((p) => <li key={p} className="flex items-center gap-3 text-white/75"><CheckCircle2 className="h-5 w-5 text-accent" />{p}</li>)}
          </ul>
        </div>
        <p className="text-xs text-white/40">{USE_API ? "Connected prototype: accounts and trips are saved by the API. Payment and GPS are not real integrations." : "Preview mode: connect the API to test shared customer and driver workflows."}</p>
      </aside>
      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
