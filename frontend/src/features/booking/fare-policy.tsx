import { Clock, ShieldCheck } from "lucide-react";

export function FarePolicy() {
  return (
    <div className="space-y-3 rounded-xl bg-surface p-4 text-xs leading-relaxed text-muted">
      <p className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /><span>Prototype tariff: straight-line distance with a planning multiplier, loading, estimated tolls, and platform fee. Not Google road-distance pricing. Declared value is not insurance coverage. No real money is collected.</span></p>
      <p className="flex items-start gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0" /><span>Waiting policy for this prototype: no automatic detention fees. Any extra loading or waiting charge needs a separate agreement; it is not silently added to this fare. Pickup windows are planning estimates, not guaranteed arrival times.</span></p>
    </div>
  );
}
