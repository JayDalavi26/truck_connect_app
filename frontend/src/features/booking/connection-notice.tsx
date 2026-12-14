import { PlugZap } from "lucide-react";
import { Card } from "@/components/ui/card";

export function ConnectionNotice() {
  return (
    <Card className="space-y-3 border border-amber-200 bg-amber-50">
      <h2 className="flex items-center gap-2 font-semibold"><PlugZap className="h-5 w-5" /> Connect the backend to test the full journey</h2>
      <p className="text-sm">This screen does not invent a successful booking. Start the Spring Boot API and set the following in frontend/.env.local, then restart Next.js:</p>
      <code className="block overflow-x-auto rounded-lg bg-white p-3 text-xs">NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1</code>
      <p className="text-sm">Use a customer account in one browser and a driver account in a separate private browser window. Acceptance and trip progress are saved on the server. Payments and location remain simulated.</p>
    </Card>
  );
}
