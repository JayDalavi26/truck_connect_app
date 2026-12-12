import { AuthLayout } from "@/components/common/auth-layout";
import { RegisterForm } from "@/features/authentication/register-form";

type RoleParam = "customer" | "driver" | "owner";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  const initial: RoleParam = role === "driver" || role === "owner" ? role : "customer";
  return (
    <AuthLayout title="Create your account" subtitle="Choose how you’ll use TruckConnect.">
      <RegisterForm initialRole={initial} />
    </AuthLayout>
  );
}
