const TONES = {
  success: "bg-green-50 text-green-700 ring-green-600/20",
  warning: "bg-amber-50 text-amber-700 ring-amber-600/20",
  danger: "bg-red-50 text-red-700 ring-red-600/20",
  info: "bg-sky-50 text-sky-700 ring-sky-600/20",
  accent: "bg-orange-50 text-orange-700 ring-orange-500/25",
  neutral: "bg-slate-100 text-slate-600 ring-slate-500/20",
} as const;

export type Tone = keyof typeof TONES;

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[tone]}`}>
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  Delivered: "success", Verified: "success", Available: "success", Paid: "success",
  "In Transit": "info", "On Trip": "info", "At Pickup": "info", Loading: "info", "At Dropoff": "info",
  Confirmed: "accent", Accepted: "accent",
  Pending: "warning", Requested: "warning", "Resubmission Required": "warning", Maintenance: "warning",
  Rejected: "danger", Cancelled: "danger",
  "Not Submitted": "neutral",
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONE[status] ?? "neutral"}>{status}</Badge>;
}
