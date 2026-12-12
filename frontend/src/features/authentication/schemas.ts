import { z } from "zod";

const emailOrMobile = (v: string) => /^\S+@\S+\.\S+$/.test(v) || /^[6-9]\d{9}$/.test(v);

export const loginSchema = z.object({
  identifier: z.string().min(1, "Enter your email or mobile number").refine(emailOrMobile, "Enter a valid email or 10-digit mobile number"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  remember: z.boolean(),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  role: z.enum(["customer", "driver", "owner"]),
  fullName: z.string().min(2, "Enter your full name"),
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  email: z.string().email("Enter a valid email address"),
  city: z.string().min(1, "Select your city"),
  extra: z.string().min(1, "This field is required"),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .regex(/[A-Z]/, "Include an uppercase letter")
    .regex(/\d/, "Include a number"),
  terms: z.boolean().refine((v) => v, "Accept the terms to continue"),
});
export type RegisterInput = z.infer<typeof registerSchema>;
