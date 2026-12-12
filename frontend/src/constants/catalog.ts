import type { Role, TruckCategory } from "@/types";

/** Approximate city coordinates, used for demo distance estimates. */
export const CITY_COORDS: Record<string, [number, number]> = {
  Nagpur: [21.15, 79.09],
  Pune: [18.52, 73.86],
  Mumbai: [19.08, 72.88],
  Hyderabad: [17.39, 78.49],
  Bengaluru: [12.97, 77.59],
  Nashik: [20.0, 73.79],
  Aurangabad: [19.88, 75.34],
  Solapur: [17.66, 75.91],
};

export const CITIES = Object.keys(CITY_COORDS);

/** Straight-line distance x 1.3 road factor. A routing API replaces this later. */
export function getTripKm(from: string, to: string): number {
  const a = CITY_COORDS[from];
  const b = CITY_COORDS[to];
  if (!a || !b) return 350;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 1.3);
}

export const GOODS_CATEGORIES = [
  "Industrial Machinery",
  "FMCG & Retail",
  "Agricultural Produce",
  "Construction Material",
  "Furniture & Household",
  "Electronics",
  "Pharmaceuticals",
];

export const TRUCK_CATEGORIES: { name: TruckCategory; capacity: string; use: string }[] = [
  { name: "Mini Truck", capacity: "Up to 1.5 t", use: "Intra-city parcels and shop deliveries" },
  { name: "Pickup Truck", capacity: "Up to 2 t", use: "Furniture, appliances and small moves" },
  { name: "Light Commercial Vehicle", capacity: "2 – 4 t", use: "FMCG distribution and e-commerce" },
  { name: "Medium Truck", capacity: "5 – 9 t", use: "Inter-city retail and agri produce" },
  { name: "Heavy Truck", capacity: "10 – 16 t", use: "Machinery and construction material" },
  { name: "Container Truck", capacity: "Up to 25 t", use: "Port, export and sealed cargo" },
];

export const TRUCK_CATEGORY_NAMES = TRUCK_CATEGORIES.map((c) => c.name);

export const DEMO_USERS: Record<string, { role: Role; name: string }> = {
  "customer@truckconnect.demo": { role: "customer", name: "Parth Deshmukh" },
  "driver@truckconnect.demo": { role: "driver", name: "Ramesh Pawar" },
  "owner@truckconnect.demo": { role: "owner", name: "Vidarbha Roadlines" },
  "admin@truckconnect.demo": { role: "admin", name: "Platform Admin" },
};
export const DEMO_PASSWORD = "Demo@123";
