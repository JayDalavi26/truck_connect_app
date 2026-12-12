import { Truck } from "lucide-react";
import Link from "next/link";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight" aria-label="TruckConnect home">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-white">
        <Truck className="h-5 w-5" />
      </span>
      <span className={light ? "text-white" : "text-navy"}>TruckConnect</span>
    </Link>
  );
}
