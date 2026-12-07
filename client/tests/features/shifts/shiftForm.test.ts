import { describe, expect, it } from 'vitest';
import {
  getDefaultFormValues,
  getFormDuration,
  shiftFormValidation,
  shiftToFormValues,
  toShiftInput,
  type ShiftFormValues,
} from '../../../src/features/shifts/shiftForm';
import type { Shift } from '../../../src/features/shifts/types';

const values = (overrides: Partial<ShiftFormValues> = {}): ShiftFormValues => ({
  memberId: 'member-1',
  start: '2026-12-07 09:00:00',
  end: '2026-12-07 17:00:00',
  ...overrides,
});

describe('getDefaultFormValues', () => {
  it('starts at the next whole hour and lasts 8 hours', () => {
    expect(getDefaultFormValues(new Date(2026, 11, 7, 14, 20))).toEqual({
      memberId: null,
      start: '2026-12-07 15:00:00',
      end: '2026-12-07 23:00:00',
    });
  });
});

describe('shiftFormValidation', () => {
  it('requires every field', () => {
    const empty = values({ memberId: null, start: null, end: null });
    expect(shiftFormValidation.memberId(empty.memberId)).toBe('Choose a team member');
    expect(shiftFormValidation.start(empty.start)).toBe('Choose a start time');
    expect(shiftFormValidation.end(empty.end, empty)).toBe('Choose an end time');
  });

  it.each([
    { name: 'before the start', end: '2026-12-07 08:00:00' },
    { name: 'equal to the start', end: '2026-12-07 09:00:00' },
  ])('rejects an end $name', ({ end }) => {
    expect(shiftFormValidation.end(end, values({ end }))).toBe('End must be after start');
  });

  it('accepts a valid shift', () => {
    const valid = values();
    expect(shiftFormValidation.memberId(valid.memberId)).toBeNull();
    expect(shiftFormValidation.start(valid.start)).toBeNull();
    expect(shiftFormValidation.end(valid.end, valid)).toBeNull();
  });
});

describe('toShiftInput', () => {
  it('converts picker strings to dates', () => {
    expect(toShiftInput(values())).toEqual({
      memberId: 'member-1',
      start: new Date(2026, 11, 7, 9),
      end: new Date(2026, 11, 7, 17),
    });
  });
});

describe('getFormDuration', () => {
  it('shows the duration of a valid range', () => {
    expect(getFormDuration(values())).toBe('8h');
  });

  it.each([
    { name: 'the end is before the start', change: { end: '2026-12-07 08:00:00' } },
    { name: 'a time is missing', change: { end: null } },
  ])('is null when $name', ({ change }) => {
    expect(getFormDuration(values(change))).toBeNull();
  });
});

describe('shiftToFormValues', () => {
  it('prefills the form from a shift', () => {
    const shift: Shift = {
      id: 'shift-1',
      start: new Date(2026, 11, 7, 9),
      end: new Date(2026, 11, 7, 17),
      member: {
        id: 'member-1',
        name: 'Dana Levi',
        jobTitle: 'Backend Engineer',
        email: 'dana@example.com',
        phone: '050-1000001',
      },
    };
    expect(shiftToFormValues(shift)).toEqual(values());
  });
});
