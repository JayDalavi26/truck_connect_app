import type { FareBreakdown, Truck } from "@/types";

/** Demo fare model. The Spring Boot pricing service will own this logic later. */
export function calculateFare(truck: Truck, distanceKm: number): FareBreakdown {
  const baseFare = 1500;
  const distanceCharge = Math.round(distanceKm * truck.ratePerKm);
  const loading = truck.capacityTons >= 9 ? 2500 : 800;
  const toll = Math.round(distanceKm * 2.2);
  const additional = 300;
  const total = baseFare + distanceCharge + loading + toll + additional;
  const advance = Math.round(total * 0.2);
  return { baseFare, distanceKm, ratePerKm: truck.ratePerKm, distanceCharge, loading, toll, additional, total, advance, remaining: total - advance };
}
