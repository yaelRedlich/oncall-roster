export const MAX_SHIFT_DURATION_HOURS = 7 * 24;

export const MAX_RANGE_QUERY_DAYS = 31;

export const ShiftScope = {
  Upcoming: 'upcoming',
  All: 'all',
} as const;

export type ShiftScope = (typeof ShiftScope)[keyof typeof ShiftScope];
