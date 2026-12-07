import { differenceInDays } from 'date-fns';
import { z } from 'zod';
import { MAX_RANGE_QUERY_DAYS, ShiftScope } from '../constants/shift';
import { isoDateTimeSchema, objectIdSchema, paginationQuerySchema } from './common.schemas';

export const createShiftSchema = z.object({
  memberId: objectIdSchema,
  start: isoDateTimeSchema,
  end: isoDateTimeSchema,
});

export const updateShiftSchema = createShiftSchema
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'At least one field must be provided');

export const listShiftsQuerySchema = paginationQuerySchema.extend({
  scope: z.enum(ShiftScope).default(ShiftScope.Upcoming),
  memberId: objectIdSchema.optional(),
});

export const shiftRangeQuerySchema = z
  .object({ from: isoDateTimeSchema, to: isoDateTimeSchema })
  .refine(({ from, to }) => to > from, { message: '"to" must be after "from"', path: ['to'] })
  .refine(({ from, to }) => differenceInDays(to, from) <= MAX_RANGE_QUERY_DAYS, {
    message: `Range cannot exceed ${MAX_RANGE_QUERY_DAYS} days`,
    path: ['to'],
  });

export type CreateShiftInput = z.infer<typeof createShiftSchema>;
export type UpdateShiftInput = z.infer<typeof updateShiftSchema>;
export type ListShiftsQuery = z.infer<typeof listShiftsQuerySchema>;
export type ShiftRangeQuery = z.infer<typeof shiftRangeQuerySchema>;
