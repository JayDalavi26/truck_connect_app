import { CustomerJourney } from "@/features/booking/customer-journey";

export default async function BookingPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <CustomerJourney key={reference} reference={reference} />;
}
