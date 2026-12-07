import {
  addHours,
  formatDuration,
  fromPickerValue,
  getNextWholeHour,
  toPickerValue,
} from '../../lib/dates';
import type { Shift, ShiftInput } from './types';

const DEFAULT_SHIFT_HOURS = 8;

/** Field values as the inputs hold them; dates are picker strings until submit. */
export interface ShiftFormValues {
  memberId: string | null;
  start: string | null;
  end: string | null;
}

/** A new shift starts at the next whole hour and lasts DEFAULT_SHIFT_HOURS. */
export function getDefaultFormValues(now: Date): ShiftFormValues {
  const start = getNextWholeHour(now);
  return {
    memberId: null,
    start: toPickerValue(start),
    end: toPickerValue(addHours(start, DEFAULT_SHIFT_HOURS)),
  };
}

/** Editing starts from the shift's current values. */
export function shiftToFormValues({ member, start, end }: Shift): ShiftFormValues {
  return { memberId: member.id, start: toPickerValue(start), end: toPickerValue(end) };
}

function isEndAfterStart(start: string, end: string): boolean {
  return fromPickerValue(end) > fromPickerValue(start);
}

/** Client-side checks only; every other rule is enforced by the server. */
export const shiftFormValidation = {
  memberId: (value: string | null) => (value ? null : 'Choose a team member'),
  start: (value: string | null) => (value ? null : 'Choose a start time'),
  end: (value: string | null, { start }: ShiftFormValues) => {
    if (!value) return 'Choose an end time';
    if (start && !isEndAfterStart(start, value)) return 'End must be after start';
    return null;
  },
};

/** Called after validation passes, so every field is set. */
export function toShiftInput({ memberId, start, end }: ShiftFormValues): ShiftInput {
  return {
    memberId: memberId ?? '',
    start: fromPickerValue(start ?? ''),
    end: fromPickerValue(end ?? ''),
  };
}

/** "8h" while start and end form a valid range, otherwise null. */
export function getFormDuration({ start, end }: ShiftFormValues): string | null {
  if (!start || !end || !isEndAfterStart(start, end)) return null;
  return formatDuration(fromPickerValue(start), fromPickerValue(end));
}
