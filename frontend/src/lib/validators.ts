import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export const registerSchema = loginSchema.extend({
  company_name: z.string().max(255).optional(),
  first_name: z.string().max(100).optional(),
  last_name: z.string().max(100).optional()
});

export const claimSchema = z.object({
  claim_number: z.string().min(1).max(100),
  insured_name: z.string().min(1).max(255),
  date_of_loss: z.string().optional().nullable(),
  policy_number: z.string().max(100).optional().nullable(),
  vehicle_year: z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.coerce.number().int().min(1900).max(2100).optional().nullable()
  ),
  vehicle_make: z.string().max(100).optional().nullable(),
  vehicle_model: z.string().max(100).optional().nullable(),
  vehicle_vin: z.string().max(50).optional().nullable()
});

export const settingsSchema = z.object({
  first_name: z.string().max(100).optional(),
  last_name: z.string().max(100).optional(),
  company_name: z.string().max(255).optional(),
  password: z.string().min(8).optional().or(z.literal(""))
});
