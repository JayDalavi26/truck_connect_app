import { z } from "zod";

const base = z.object({
  pickup: z.string().min(1, "Select a pickup city"),
  destination: z.string().min(1, "Select a delivery city"),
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
    date: z.string().min(1, "Choose a pickup date"),
    goodsValue: z
      .number({ invalid_type_error: "Enter the declared goods value" })
      .min(1000, "Declared value must be at least ₹1,000"),
    truckCategory: z.string(),
    notes: z.string().max(300, "Keep instructions under 300 characters"),
  })
  .refine(differentCities, differentMsg);
export type BookingInput = z.infer<typeof bookingSchema>;
