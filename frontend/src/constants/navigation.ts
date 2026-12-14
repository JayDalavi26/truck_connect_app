import {
  BadgeCheck, BarChart3, BookOpen, CalendarCheck, CircleUser, ClipboardList, CreditCard, FileCheck2,
  Gauge, Landmark, LayoutDashboard, MapPinned, MessageSquareWarning, Navigation, PackagePlus, Settings,
  Star, Truck, Users, Wallet, type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types";

export interface NavItem { label: string; href: string; icon: LucideIcon }

export const ROLE_LABEL: Record<Role, string> = {
  customer: "Customer", driver: "Driver", owner: "Truck Owner", admin: "Administrator",
};

export const NAV: Record<Role, NavItem[]> = {
  customer: [
    { label: "Overview", href: "/customer/dashboard", icon: LayoutDashboard },
    { label: "Book a Truck", href: "/customer/book", icon: PackagePlus },
    { label: "Available Trucks", href: "/customer/trucks", icon: Truck },
    { label: "Request / Booking", href: "/customer/confirm", icon: ClipboardList },
    { label: "Shipment Status", href: "/customer/tracking", icon: MapPinned },
    { label: "Payments", href: "/customer/payments", icon: CreditCard },
    { label: "Ratings and Reviews", href: "/customer/ratings", icon: Star },
    { label: "Profile", href: "/customer/profile", icon: CircleUser },
  ],
  driver: [
    { label: "Dashboard", href: "/driver/dashboard", icon: LayoutDashboard },
    { label: "Booking Requests", href: "/driver/dashboard#requests", icon: ClipboardList },
    { label: "Active Trip", href: "/driver/dashboard#trip", icon: Navigation },
    { label: "Documents and KYC", href: "/driver/documents", icon: FileCheck2 },
    { label: "My Trucks", href: "/driver/trucks", icon: Truck },
    { label: "Earnings", href: "/driver/earnings", icon: Wallet },
    { label: "Ratings", href: "/driver/ratings", icon: Star },
    { label: "Profile", href: "/driver/profile", icon: CircleUser },
  ],
  owner: [
    { label: "Overview", href: "/owner/dashboard", icon: LayoutDashboard },
    { label: "My Trucks", href: "/owner/dashboard#trucks", icon: Truck },
    { label: "Manage Drivers", href: "/owner/drivers", icon: Users },
    { label: "Bookings", href: "/owner/bookings", icon: CalendarCheck },
    { label: "Earnings", href: "/owner/earnings", icon: Wallet },
    { label: "Settlements", href: "/owner/settlements", icon: Landmark },
    { label: "Documents", href: "/owner/documents", icon: FileCheck2 },
    { label: "Profile", href: "/owner/profile", icon: CircleUser },
  ],
  admin: [
    { label: "Dashboard", href: "/admin/dashboard", icon: Gauge },
    { label: "KYC Verification", href: "/admin/kyc", icon: BadgeCheck },
    { label: "Bookings", href: "/admin/dashboard#bookings", icon: BookOpen },
    { label: "Customers", href: "/admin/customers", icon: Users },
    { label: "Drivers", href: "/admin/drivers", icon: Users },
    { label: "Fleet Management", href: "/admin/fleet", icon: Truck },
    { label: "Live Tracking", href: "/admin/tracking", icon: MapPinned },
    { label: "Payments", href: "/admin/payments", icon: CreditCard },
    { label: "Ratings and Complaints", href: "/admin/complaints", icon: MessageSquareWarning },
    { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
    { label: "Settings", href: "/admin/settings", icon: Settings },
  ],
};
