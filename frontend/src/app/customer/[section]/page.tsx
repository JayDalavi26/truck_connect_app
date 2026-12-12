import { PhaseTwo } from "@/components/common/phase-two";

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return <PhaseTwo section={section} backHref="/customer/dashboard" />;
}
