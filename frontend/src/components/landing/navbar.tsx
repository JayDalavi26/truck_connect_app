"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/common/logo";
import { ButtonLink } from "@/components/ui/button";

const LINKS = [
  { label: "Home", href: "/#top" },
  { label: "How It Works", href: "/#how" },
  { label: "For Customers", href: "/#customers" },
  { label: "For Drivers", href: "/register?role=driver" },
  { label: "For Truck Owners", href: "/register?role=owner" },
  { label: "About Us", href: "/#about" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors ${scrolled || open ? "bg-navy/95 shadow-lg backdrop-blur" : "bg-transparent"}`}>
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Logo light />
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.label} href={l.href} className="text-sm text-white/75 transition-colors hover:text-white">{l.label}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <Link href="/login" className="text-sm font-semibold text-white hover:text-accent">Login</Link>
          <ButtonLink href="/register">Get Started</ButtonLink>
        </div>
        <button className="rounded-lg p-2 text-white lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {open && (
        <nav className="border-t border-white/10 px-4 pb-6 pt-2 lg:hidden" aria-label="Mobile">
          {LINKS.map((l) => (
            <Link key={l.label} href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-2 py-3 text-white/80 hover:bg-white/5">{l.label}</Link>
          ))}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <ButtonLink href="/login" variant="outline-light">Login</ButtonLink>
            <ButtonLink href="/register">Get Started</ButtonLink>
          </div>
        </nav>
      )}
    </header>
  );
}
