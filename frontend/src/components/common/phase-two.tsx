import { Hammer } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ButtonLink } from "@/components/ui/button";

export function PhaseTwo({ section, backHref }: { section: string; backHref: string }) {
  const title = section.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  return (
    <EmptyState
      icon={Hammer}
      title={`${title} is scheduled for phase 2`}
      text="This screen is on the build checklist in README.md. The overview page already covers its key data with mock records."
      action={<ButtonLink href={backHref} variant="outline">Back to overview</ButtonLink>}
    />
  );
}
