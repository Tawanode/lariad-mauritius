import { z } from "zod";

export const smoobuMeResponseSchema = z.object({
  id: z.union([z.number().int(), z.string().min(1)]),
  firstName: z.string().optional().nullable(),
  lastName: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  isRealCustomer: z.boolean().optional().nullable(),
});

export const smoobuApartmentItemSchema = z
  .object({
    id: z.union([z.number().int(), z.string().min(1)]),
    name: z.string().min(1),
    rooms: z
      .object({
        maxOccupancy: z.number().int().positive().optional().nullable(),
        bedrooms: z.number().int().nonnegative().optional().nullable(),
        bathrooms: z.number().nonnegative().optional().nullable(),
      })
      .optional()
      .nullable(),
    currency: z.string().optional().nullable(),
    timeZone: z.string().optional().nullable(),
    timezone: z.string().optional().nullable(),
    type: z
      .union([
        z.string(),
        z.object({ name: z.string().optional() }),
      ])
      .optional()
      .nullable(),
  })
  .passthrough();

export const smoobuApartmentsListResponseSchema = z.object({
  apartments: z.array(smoobuApartmentItemSchema),
});
