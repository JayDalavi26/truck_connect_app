"use client";

import { FileText, ShieldAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/common/page-header";
import { useToast } from "@/components/common/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { formatDate } from "@/lib/format";
import { KEYS, save } from "@/lib/storage";
import { KYC_QUEUE } from "@/mock-data";
import { USE_API, kycService } from "@/services/api";
import type { KycDocument, KycStatus } from "@/types";

const FILTERS: (KycStatus | "All")[] = ["All", "Pending", "Verified", "Rejected", "Resubmission Required"];

export default function KycPage() {
  const toast = useToast();
  const [docs, setDocs] = useState<KycDocument[]>(USE_API ? [] : KYC_QUEUE);
  const [filter, setFilter] = useState<KycStatus | "All">("Pending");
  const [reviewing, setReviewing] = useState<KycDocument | null>(null);

  useEffect(() => {
    kycService.list().then(setDocs).catch((e: unknown) => toast(e instanceof Error ? e.message : "Couldn’t load the KYC queue.", "error"));
  }, [toast]);

  const visible = useMemo(() => docs.filter((d) => filter === "All" || d.status === filter), [docs, filter]);

  const decide = async (status: KycStatus) => {
    if (!reviewing) return;
    try {
      const updated = await kycService.review(reviewing, status);
      const next = docs.map((d) => (d.id === updated.id ? updated : d));
      setDocs(next);
      if (!USE_API) save(KEYS.kyc, next);
      toast(`${reviewing.applicant} · ${reviewing.docType}: ${status}`, status === "Verified" ? "success" : "info");
      setReviewing(null);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn’t save the decision.", "error");
    }
  };

  return (
    <>
      <PageHeader title="KYC verification" subtitle={USE_API ? "Decisions are saved to the database. No real identity documents are uploaded or verified." : "Decisions are stored in this browser only. No real identity documents are processed."} />
      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
            className={`rounded-lg px-3 py-2 text-xs font-medium ${filter === f ? "bg-navy text-white" : "bg-white text-muted ring-1 ring-slate-200 hover:text-ink"}`}>
            {f} ({f === "All" ? docs.length : docs.filter((d) => d.status === f).length})
          </button>
        ))}
      </div>
      <Card className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="text-xs text-muted"><tr className="border-b border-slate-100">
              <th className="px-5 py-3 font-medium">Applicant</th><th className="px-3 py-3 font-medium">Document type</th>
              <th className="px-3 py-3 font-medium">Submitted</th><th className="px-3 py-3 font-medium">Status</th><th className="px-5 py-3 text-right font-medium">Actions</th>
            </tr></thead>
            <tbody>
              {visible.map((d) => (
                <tr key={d.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-5 py-3"><span className="block font-medium">{d.applicant}</span><span className="text-xs text-muted">{d.role} · {d.id}</span></td>
                  <td className="px-3 py-3">{d.docType}</td>
                  <td className="px-3 py-3 text-muted">{formatDate(d.submitted)}</td>
                  <td className="px-3 py-3"><StatusBadge status={d.status} /></td>
                  <td className="px-5 py-3 text-right"><Button variant="outline" className="px-3 py-1.5 text-xs" onClick={() => setReviewing(d)}>Review</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {visible.length === 0 && <p className="py-12 text-center text-sm text-muted">Nothing in this queue. Pick another status above.</p>}
        </div>
      </Card>

      <Modal open={!!reviewing} onClose={() => setReviewing(null)} title="Document review">
        {reviewing && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-navy-2 font-semibold text-white">{reviewing.applicant.split(" ").map((p) => p[0]).slice(0, 2).join("")}</span>
              <div><p className="font-semibold">{reviewing.applicant}</p><p className="text-sm text-muted">{reviewing.role} · Nagpur · joined Nov 2026</p></div>
              <span className="ml-auto"><StatusBadge status={reviewing.status} /></span>
            </div>
            <div className="grid aspect-[16/10] place-items-center rounded-xl border-2 border-dashed border-slate-200 bg-surface text-center">
              <div><FileText className="mx-auto h-8 w-8 text-muted" /><p className="mt-2 text-sm font-medium">{reviewing.docType}</p><p className="text-xs text-muted">Demo placeholder, no file attached</p></div>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-muted">Submitted</dt><dd className="font-medium">{formatDate(reviewing.submitted)}</dd></div>
              <div><dt className="text-xs text-muted">Automated checks</dt><dd className="flex items-center gap-1 font-medium"><ShieldAlert className="h-4 w-4 text-warning" />Not run (demo)</dd></div>
            </dl>
            <div className="grid gap-2 sm:grid-cols-3">
              <Button variant="success" onClick={() => decide("Verified")}>Approve</Button>
              <Button variant="danger" onClick={() => decide("Rejected")}>Reject</Button>
              <Button variant="outline" onClick={() => decide("Resubmission Required")}>Request Resubmission</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
