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

export const smoobuBookingSchema = z
  .object({
    id: z.union([z.number().int(), z.string().min(1)]),
    "reference-id": z.string().optional().nullable(),
    type: z.string().optional().nullable(),
    arrival: z.string().optional().nullable(),
    departure: z.string().optional().nullable(),
    "created-at": z.string().optional().nullable(),
    "modified-at": z.string().optional().nullable(),
    modifiedAt: z.string().optional().nullable(),
    "updated-at": z.string().optional().nullable(),
    apartment: z
      .object({
        id: z.union([z.number().int(), z.string().min(1)]),
        name: z.string().optional().nullable(),
      })
      .optional()
      .nullable(),
    channel: z
      .object({
        id: z.union([z.number().int(), z.string()]).optional().nullable(),
        channel_id: z.union([z.number().int(), z.string()]).optional().nullable(),
        name: z.string().optional().nullable(),
      })
      .optional()
      .nullable(),
    "guest-name": z.string().optional().nullable(),
    firstname: z.string().optional().nullable(),
    lastname: z.string().optional().nullable(),
    email: z.string().optional().nullable(),
    phone: z.string().optional().nullable(),
    language: z.string().optional().nullable(),
    adults: z.number().int().nonnegative().optional().nullable(),
    children: z.number().int().nonnegative().optional().nullable(),
    "check-in": z.string().optional().nullable(),
    "check-out": z.string().optional().nullable(),
    notice: z.string().optional().nullable(),
    price: z.union([z.number(), z.string()]).optional().nullable(),
    currency: z.string().optional().nullable(),
    priceElements: z
      .array(
        z
          .object({
            currencyCode: z.string().optional().nullable(),
          })
          .passthrough()
      )
      .optional()
      .nullable(),
    "commission-included": z.union([z.number(), z.string()]).optional().nullable(),
    prepayment: z.union([z.number(), z.string()]).optional().nullable(),
    "prepayment-paid": z.union([z.number(), z.string(), z.boolean()]).optional().nullable(),
    "price-paid": z.union([z.number(), z.string(), z.boolean()]).optional().nullable(),
    "is-blocked-booking": z.boolean().optional().nullable(),
    cancelled: z.boolean().optional().nullable(),
  })
  .passthrough();

export const smoobuReservationsListResponseSchema = z.object({
  page_count: z.number().int().nonnegative().optional().default(1),
  page_size: z.number().int().nonnegative().optional().default(25),
  total_items: z.number().int().nonnegative().optional().default(0),
  page: z.number().int().positive().optional().default(1),
  bookings: z.array(smoobuBookingSchema),
});

export const smoobuWebhookPayloadSchema = z.object({
  action: z.string().trim().min(1).max(80),
  user: z.union([z.number().int(), z.string().min(1)]).optional().nullable(),
  data: z
    .object({
      id: z.union([z.number().int(), z.string().min(1)]).optional().nullable(),
      "modified-at": z.string().optional().nullable(),
      modifiedAt: z.string().optional().nullable(),
      "updated-at": z.string().optional().nullable(),
    })
    .passthrough()
    .optional()
    .nullable(),
});

