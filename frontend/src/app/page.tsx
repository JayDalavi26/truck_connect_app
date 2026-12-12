import { Hero } from "@/components/landing/hero";
import { Navbar } from "@/components/landing/navbar";
import { CtaBanner, Footer, HowItWorks, TruckCategories, TrustBar, WhyTruckConnect } from "@/components/landing/sections";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <TrustBar />
        <HowItWorks />
        <WhyTruckConnect />
        <TruckCategories />
        <CtaBanner />
      </main>
      <Footer />
    </>
  );
}
