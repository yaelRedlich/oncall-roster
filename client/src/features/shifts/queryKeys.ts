import type { DateRange } from '../../lib/dates';
import type { ShiftListParams } from './types';

export const shiftKeys = {
  all: ['shifts'] as const,
  current: () => [...shiftKeys.all, 'current'] as const,
  range: ({ from, to }: DateRange) =>
    [...shiftKeys.all, 'range', from.toISOString(), to.toISOString()] as const,
  list: (params: ShiftListParams) => [...shiftKeys.all, 'list', params] as const,
};
