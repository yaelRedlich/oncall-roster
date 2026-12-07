import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .toLowerCase()
  .regex(/^[a-f\d]{24}$/, 'Invalid id');

export const idParamSchema = z.object({ id: objectIdSchema });

/** ISO-8601 date-time with a time zone (e.g. `2026-12-06T08:00:00Z`), parsed to a Date. */
export const isoDateTimeSchema = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value));

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
