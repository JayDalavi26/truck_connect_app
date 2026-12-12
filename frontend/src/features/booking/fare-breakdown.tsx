import { inr } from "@/lib/format";
import type { FareBreakdown } from "@/types";

export function FareBreakdownView({ fare }: { fare: FareBreakdown }) {
  const rows: [string, string][] = [
    ["Base fare", inr(fare.baseFare)],
    [`Distance (${fare.distanceKm} km × ${inr(fare.ratePerKm)}/km)`, inr(fare.distanceCharge)],
    ["Loading charges", inr(fare.loading)],
    ["Toll charges (estimated)", inr(fare.toll)],
    ["Platform and insurance fee", inr(fare.additional)],
  ];
  return (
    <div>
      <dl className="space-y-2.5 text-sm">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="font-medium tabular-nums">{v}</dd></div>)}
      </dl>
      <div className="mt-4 flex justify-between border-t border-slate-200 pt-4">
        <span className="font-semibold">Total estimated fare</span>
        <span className="text-lg font-semibold tabular-nums">{inr(fare.total)}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-orange-50 p-3"><p className="text-xs text-orange-800">20% advance to confirm</p><p className="mt-0.5 font-semibold tabular-nums">{inr(fare.advance)}</p></div>
        <div className="rounded-xl bg-surface p-3"><p className="text-xs text-muted">80% after delivery</p><p className="mt-0.5 font-semibold tabular-nums">{inr(fare.remaining)}</p></div>
      </div>
    </div>
  );
}
