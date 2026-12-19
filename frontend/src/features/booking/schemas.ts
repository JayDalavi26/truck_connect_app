import { z } from "zod";
import { routeDistanceKm } from "./locations.ts";

export const geoPointSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
});

export function parseLocationInput(latitude: string, longitude: string, address: string) {
  if (!latitude.trim() || !longitude.trim()) throw new Error("Enter both latitude and longitude.");
  const point = geoPointSchema.safeParse({ lat: Number(latitude), lng: Number(longitude) });
  if (!point.success) throw new Error("Latitude must be between -90 and 90, and longitude between -180 and 180.");
  const text = address.trim();
  if (text.length > 300) throw new Error("Keep the address under 300 characters.");
  return { point: point.data, address: text || `${point.data.lat.toFixed(6)}, ${point.data.lng.toFixed(6)}` };
}

export function pickupDateBounds(now = new Date()) {
  const dateAfter = (days: number) => new Date(now.getTime() + 330 * 60000 + days * 86400000).toISOString().slice(0, 10);
  return { today: dateAfter(0), tomorrow: dateAfter(1), latest: dateAfter(30) };
}

const base = z.object({
  pickup: z.string().min(1, "Select a pickup location").max(300),
  destination: z.string().min(1, "Select a destination").max(300),
  goodsCategory: z.string().min(1, "Select the goods type"),
  weightTons: z
    .number({ invalid_type_error: "Enter the weight in tonnes" })
    .positive("Weight must be more than 0")
    .max(25, "Maximum load is 25 tonnes"),
});

const differentCities = (d: { pickup: string; destination: string }) => d.pickup !== d.destination;
const differentMsg = { message: "Pickup and delivery cities must differ", path: ["destination"] };

export const quickSearchSchema = base.refine(differentCities, differentMsg);
export type QuickSearch = z.infer<typeof quickSearchSchema>;

export const bookingSchema = base
  .extend({
    date: z.string().date("Choose a valid pickup date").refine((value) => {
      const { today, latest } = pickupDateBounds();
      return value >= today && value <= latest;
    }, "Choose today through 30 days ahead (IST)"),
    pickupWindowStart: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Choose a valid start time"),
    pickupWindowEnd: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Choose a valid end time"),
    goodsValue: z
      .number({ invalid_type_error: "Enter the declared goods value" })
      .min(1000, "Declared value must be at least ₹1,000"),
    truckCategory: z.string(),
    notes: z.string().max(300, "Keep instructions under 300 characters"),
    pickupLocation: geoPointSchema.optional(),
    destinationLocation: geoPointSchema.optional(),
  })
  .refine((value) => value.pickupLocation && value.destinationLocation
    ? routeDistanceKm(value.pickupLocation, value.destinationLocation) >= 0.1 : differentCities(value),
  { message: "Choose pickup and destination at least 100 metres apart", path: ["destination"] })
  .refine((value) => {
    const minutes = (time: string) => {
      const [hours, mins] = time.split(":").map(Number);
      return hours * 60 + mins;
    };
    const duration = minutes(value.pickupWindowEnd) - minutes(value.pickupWindowStart);
    return duration >= 30 && duration <= 240;
  }, {
    message: "Choose a same-day window lasting 30 minutes to 4 hours", path: ["pickupWindowEnd"],
  })
  .refine((value) => new Date(`${value.date}T${value.pickupWindowEnd}:00+05:30`).getTime() > Date.now(), {
    message: "Pickup window must end in the future (IST)", path: ["pickupWindowEnd"],
  });
export type BookingInput = z.infer<typeof bookingSchema>;

export const mapBookingSchema = bookingSchema.and(z.object({
  pickupLocation: geoPointSchema,
  destinationLocation: geoPointSchema,
}));
export type MapBookingInput = z.infer<typeof mapBookingSchema>;
