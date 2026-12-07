import { describe, expect, it } from 'vitest';
import { getShiftStatus } from '../../../src/features/shifts/shiftStatus';
import { ShiftStatus } from '../../../src/features/shifts/types';

const shift = {
  start: new Date('2026-12-07T09:00:00Z'),
  end: new Date('2026-12-07T17:00:00Z'),
};

describe('getShiftStatus', () => {
  it.each([
    { now: '2026-12-07T08:59:00Z', expected: ShiftStatus.Upcoming },
    { now: '2026-12-07T09:00:00Z', expected: ShiftStatus.Active },
    { now: '2026-12-07T12:00:00Z', expected: ShiftStatus.Active },
    { now: '2026-12-07T17:00:00Z', expected: ShiftStatus.Ended },
    { now: '2026-12-08T00:00:00Z', expected: ShiftStatus.Ended },
  ])('is $expected at $now', ({ now, expected }) => {
    expect(getShiftStatus(shift, new Date(now))).toBe(expected);
  });
});
