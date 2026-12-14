import type { Metadata } from "next";
import { ToastProvider } from "@/components/common/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "TruckConnect — Connecting Goods. Empowering Transport.",
  description: "Book verified trucks, compare transparent fares and track shipments across India.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
