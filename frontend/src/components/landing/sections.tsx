import {
  BadgeCheck, Box, CircleDollarSign, Container, CreditCard, IndianRupee, Lock, MapPinned, Package,
  Route, ShieldCheck, Star, Truck, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/common/logo";
import { ButtonLink } from "@/components/ui/button";
import { TRUCK_CATEGORIES } from "@/constants/catalog";

const Wrap = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>
);

const TRUST: { icon: LucideIcon; title: string; stat: string }[] = [
  { icon: BadgeCheck, title: "Verified Drivers", stat: "2,400+ drivers document-checked" },
  { icon: IndianRupee, title: "Transparent Pricing", stat: "Itemised fare before you book" },
  { icon: MapPinned, title: "Live Truck Tracking", stat: "Location refresh every 30 seconds" },
  { icon: Lock, title: "Secure Payments", stat: "20% advance, 80% on delivery" },
];

export function TrustBar() {
  return (
    <Wrap className="py-16">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {TRUST.map(({ icon: Icon, title, stat }) => (
          <div key={title} className="flex items-start gap-3">
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-muted">{stat}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-6 text-xs text-muted">Figures shown are illustrative demo content.</p>
    </Wrap>
  );
}

const STEPS = [
  { icon: Package, title: "Enter transportation requirements", text: "Pickup, drop, goods type and weight. Takes under a minute." },
  { icon: Truck, title: "Choose a verified available truck", text: "Compare drivers by rating, distance, capacity and the full fare breakdown." },
  { icon: Route, title: "Track your goods until delivery", text: "Follow the truck live and pay the balance only after delivery is confirmed." },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 border-y border-slate-200 bg-white py-20">
      <Wrap>
        <h2 className="max-w-xl text-3xl font-semibold tracking-tight">From requirement to delivery in three steps</h2>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="relative">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-navy text-sm font-semibold text-white">{i + 1}</span>
                <Icon className="h-5 w-5 text-accent" />
              </div>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </Wrap>
    </section>
  );
}

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: ShieldCheck, title: "Verified Drivers and Owners", text: "Licence, RC, insurance and fitness documents reviewed before a truck goes live." },
  { icon: CircleDollarSign, title: "Distance-Based Pricing", text: "Base fare plus a per-kilometre rate, with loading and toll charges listed separately." },
  { icon: MapPinned, title: "Real-Time Truck Tracking", text: "See where your goods are, the remaining distance and an updated arrival time." },
  { icon: CreditCard, title: "Secure Payment Processing", text: "Pay a 20% advance to confirm and settle the rest once delivery is confirmed." },
  { icon: Star, title: "Two-Way Ratings", text: "Customers rate drivers and drivers rate customers, so both sides stay accountable." },
  { icon: Box, title: "Transparent Booking", text: "One booking reference ties together the truck, driver, route, goods and payments." },
];

export function WhyTruckConnect() {
  return (
    <section id="customers" className="scroll-mt-20 py-20">
      <Wrap>
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">Why businesses ship with TruckConnect</h2>
            <p className="mt-4 text-muted">Built for manufacturers, traders and retailers who need a dependable truck without calling five brokers.</p>
            <ButtonLink href="/customer/book" className="mt-8">Book Transportation</ButtonLink>
          </div>
          <div className="grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="bg-white p-6">
                <Icon className="h-5 w-5 text-navy-2" />
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </Wrap>
    </section>
  );
}

export function TruckCategories() {
  return (
    <section className="bg-navy py-20 text-white">
      <Wrap>
        <h2 className="text-3xl font-semibold tracking-tight">The right truck for every load</h2>
        <p className="mt-3 max-w-xl text-white/65">From a single pallet across town to a full container to the port.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TRUCK_CATEGORIES.map((c, i) => {
            const Icon = i === 5 ? Container : Truck;
            return (
              <Link key={c.name} href="/customer/book" className="group rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition-colors hover:border-accent/60 hover:bg-white/[0.07]">
                <div className="flex items-center justify-between">
                  <Icon className="h-7 w-7 text-accent" style={{ transform: `scale(${0.85 + i * 0.06})` }} />
                  <span className="text-sm font-medium text-white/80">{c.capacity}</span>
                </div>
                <h3 className="mt-6 text-lg font-semibold">{c.name}</h3>
                <p className="mt-1 text-sm text-white/60">{c.use}</p>
              </Link>
            );
          })}
        </div>
      </Wrap>
    </section>
  );
}

export function CtaBanner() {
  return (
    <Wrap className="py-20">
      <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-white p-10 ring-1 ring-slate-200 md:flex-row md:items-center">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight">Ready to move your goods?</h2>
          <p className="mt-2 text-muted">Get an itemised fare from verified trucks near your pickup.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/customer/book" className="px-6 py-3">Book Transportation</ButtonLink>
          <ButtonLink href="/register?role=driver" variant="secondary" className="px-6 py-3">Join as a Driver</ButtonLink>
        </div>
      </div>
    </Wrap>
  );
}

const FOOTER = [
  { title: "Company", links: [["About Us", "/#about"], ["How It Works", "/#how"], ["Careers", "/#about"]] },
  { title: "Join", links: [["Driver Registration", "/register?role=driver"], ["Owner Registration", "/register?role=owner"], ["Customer Sign Up", "/register"]] },
  { title: "Support", links: [["Customer Support", "mailto:support@truckconnect.demo"], ["Terms and Conditions", "/#about"], ["Privacy Policy", "/#about"]] },
];

export function Footer() {
  return (
    <footer id="about" className="scroll-mt-20 bg-navy text-white/70">
      <Wrap className="grid gap-10 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm">Connecting Goods. Empowering Transport. A logistics marketplace for India’s shippers, drivers and fleet owners.</p>
          <p className="mt-4 text-sm">support@truckconnect.demo<br />+91 00000 00000 (demo)<br />Nagpur, Maharashtra</p>
        </div>
        {FOOTER.map((col) => (
          <div key={col.title}>
            <h3 className="text-sm font-semibold text-white">{col.title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {col.links.map(([label, href]) => <li key={label}><Link href={href} className="hover:text-white">{label}</Link></li>)}
            </ul>
          </div>
        ))}
      </Wrap>
      <div className="border-t border-white/10 py-6 text-center text-xs text-white/45">© 2026 TruckConnect. Prototype with simulated data.</div>
    </footer>
  );
}
