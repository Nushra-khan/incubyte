import { z } from 'zod';

export const EVENT_CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

const code = z
  .string()
  .trim()
  .toUpperCase()
  .min(2, 'Event code must be at least 2 characters.')
  .max(20, 'Event code must be at most 20 characters.')
  .regex(/^[A-Z0-9-]+$/, 'Event code can only use letters, numbers and hyphens.');

const text = (label: string) => z.string().trim().min(1, `${label} is required.`).max(200);

// ISO 8601 with an explicit offset (e.g. 2027-02-14T14:00:00Z) so there is no time zone guessing.
const startsAt = z.iso
  .datetime({ offset: true, message: 'Use an ISO date and time with a time zone, e.g. 2027-02-14T19:30:00+05:30.' })
  .transform((value) => new Date(value));

/** Price in paise (minor units). */
const ticketPrice = z.number().int('Price must be a whole number of paise.').min(0, 'Price cannot be negative.');

/** Optional link to the organiser's own page. Only https, so tickets never point at unsafe pages. */
const organiserUrl = z
  .url({ protocol: /^https$/, message: 'Organiser link must be a full https:// address.' })
  .trim()
  .max(500)
  .nullable()
  .optional();

/** Optional free text for the event details page. */
const description = z.string().trim().max(2000, 'Description must be at most 2000 characters.').nullable().optional();

export const createEventSchema = z.object({
  code,
  name: text('Name'),
  venue: text('Venue'),
  category: z.enum(EVENT_CATEGORIES, { message: `Category must be one of ${EVENT_CATEGORIES.join(', ')}.` }),
  startsAt,
  ticketPrice,
  seatsAvailable: z.number().int('Seats must be a whole number.').min(0, 'Seats cannot be negative.'),
  organiserUrl,
  description,
});

export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .extend({
    // Seats only change through bookings, cancellations and add-seats, so a concurrent booking is never overwritten.
    seatsAvailable: z.never({ message: 'Seats cannot be edited here. Use add seats instead.' }).optional(),
  })
  .refine((input) => Object.values(input).some((value) => value !== undefined), {
    message: 'Provide at least one field to update.',
  });

export const addSeatsSchema = z.object({
  seats: z.number().int('Seats must be a whole number.').min(1, 'Add at least 1 seat.'),
});

const priceParam = z.coerce.number().int('Price must be a whole number of paise.').min(0);

export const searchEventsSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional(),
    minPrice: priceParam.optional(),
    maxPrice: priceParam.optional(),
  })
  .refine((q) => !(q.dateFrom && q.dateTo) || q.dateFrom <= q.dateTo, {
    message: 'dateFrom must be on or before dateTo.',
    path: ['dateFrom'],
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice must not be more than maxPrice.',
    path: ['minPrice'],
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = Omit<z.infer<typeof updateEventSchema>, 'seatsAvailable'>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
