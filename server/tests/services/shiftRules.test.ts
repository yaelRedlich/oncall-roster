import { addHours, addMinutes, addSeconds } from 'date-fns';
import { describe, expect, it } from 'vitest';
import { MAX_SHIFT_DURATION_HOURS } from '../../src/constants/shift';
import { ValidationError } from '../../src/errors/AppError';
import {
  ShiftStatus,
  assertCanCreate,
  assertCanDelete,
  assertCanUpdate,
  assertValidTimeRange,
  getShiftStatus,
} from '../../src/services/shiftRules';
import type { ShiftRecord } from '../../src/types/shift';
import { captureError } from '../helpers/captureError';

const NOW = new Date('2026-12-06T12:00:00Z');
const MEMBER_ID = '6754c3b2c3d4e5f6a7b8c9d0';
const OTHER_MEMBER_ID = '6754c3b2c3d4e5f6a7b8c9d1';

function shiftFrom(startOffsetHours: number, durationHours: number): ShiftRecord {
  const start = addHours(NOW, startOffsetHours);
  return { id: 'shift-1', memberId: MEMBER_ID, start, end: addHours(start, durationHours) };
}

describe('getShiftStatus', () => {
  it.each([
    { offset: 2, duration: 4, expected: ShiftStatus.Upcoming },
    { offset: -2, duration: 4, expected: ShiftStatus.Active },
    { offset: -6, duration: 4, expected: ShiftStatus.Ended },
  ])('starts $offset h from now for $duration h → $expected', ({ offset, duration, expected }) => {
    expect(getShiftStatus(shiftFrom(offset, duration), NOW)).toBe(expected);
  });
});

describe('assertValidTimeRange', () => {
  const start = addHours(NOW, 1);

  it('accepts a shift of exactly the maximum length', () => {
    const end = addHours(start, MAX_SHIFT_DURATION_HOURS);
    expect(() => assertValidTimeRange({ start, end })).not.toThrow();
  });

  it('accepts any whole minute', () => {
    expect(() => assertValidTimeRange({ start, end: addMinutes(start, 68) })).not.toThrow();
  });

  it.each([
    { name: 'end before start', end: addHours(start, -1) },
    { name: 'end equal to start', end: start },
    { name: 'longer than the maximum', end: addMinutes(start, MAX_SHIFT_DURATION_HOURS * 60 + 1) },
    { name: 'a time with seconds', end: addSeconds(addHours(start, 1), 30) },
  ])('rejects $name', ({ end }) => {
    expect(() => assertValidTimeRange({ start, end })).toThrow(ValidationError);
  });
});

describe('assertCanCreate', () => {
  it('accepts a valid future shift', () => {
    expect(() => assertCanCreate(shiftFrom(1, 8), NOW)).not.toThrow();
  });

  it('rejects a shift starting in the past', () => {
    expect(() => assertCanCreate(shiftFrom(-1, 8), NOW)).toThrow(ValidationError);
  });
});

describe('assertCanUpdate', () => {
  describe('ended shift', () => {
    it('rejects any change', () => {
      const ended = shiftFrom(-10, 4);
      expect(captureError(() => assertCanUpdate(ended, ended, NOW))).toMatchObject({
        code: 'SHIFT_ENDED',
      });
    });
  });

  describe('shift in progress', () => {
    const active = shiftFrom(-2, 8);

    it('allows shortening the end', () => {
      expect(() =>
        assertCanUpdate(active, { ...active, end: addHours(NOW, 1) }, NOW),
      ).not.toThrow();
    });

    it.each([
      { name: 'the member', change: { memberId: OTHER_MEMBER_ID } },
      { name: 'the start', change: { start: addHours(active.start, 1) } },
    ])('rejects changing $name', ({ change }) => {
      expect(
        captureError(() => assertCanUpdate(active, { ...active, ...change }, NOW)),
      ).toMatchObject({
        code: 'SHIFT_IN_PROGRESS',
      });
    });

    it('allows extending the end', () => {
      const extended = { ...active, end: addHours(active.end, 2) };
      expect(() => assertCanUpdate(active, extended, NOW)).not.toThrow();
    });

    it('rejects extending beyond the maximum length', () => {
      const tooLong = { ...active, end: addHours(active.start, MAX_SHIFT_DURATION_HOURS + 1) };
      expect(() => assertCanUpdate(active, tooLong, NOW)).toThrow(ValidationError);
    });

    it('rejects moving the end into the past', () => {
      const endedNow = { ...active, end: NOW };
      expect(() => assertCanUpdate(active, endedNow, NOW)).toThrow(ValidationError);
    });
  });

  describe('upcoming shift', () => {
    const upcoming = shiftFrom(2, 8);

    it('allows changing member and times', () => {
      const next = { memberId: OTHER_MEMBER_ID, start: addHours(NOW, 3), end: addHours(NOW, 9) };
      expect(() => assertCanUpdate(upcoming, next, NOW)).not.toThrow();
    });

    it('rejects moving the start into the past', () => {
      const next = { ...upcoming, start: addHours(NOW, -1) };
      expect(() => assertCanUpdate(upcoming, next, NOW)).toThrow(ValidationError);
    });
  });
});

describe('assertCanDelete', () => {
  it('rejects deleting an ended shift', () => {
    expect(captureError(() => assertCanDelete(shiftFrom(-10, 4), NOW))).toMatchObject({
      code: 'SHIFT_ENDED',
    });
  });

  it.each([
    { name: 'in progress', shift: shiftFrom(-2, 8) },
    { name: 'upcoming', shift: shiftFrom(2, 8) },
  ])('allows deleting a shift that is $name', ({ shift }) => {
    expect(() => assertCanDelete(shift, NOW)).not.toThrow();
  });
});
