import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <p className="text-sm font-semibold text-accent">404</p>
        <h1 className="mt-2 text-3xl font-semibold">This route isn’t on the map</h1>
        <p className="mt-2 text-muted">Check the address or head back to the home page.</p>
        <ButtonLink href="/" className="mt-6">Go to home</ButtonLink>
      </div>
    </main>
  );
}
