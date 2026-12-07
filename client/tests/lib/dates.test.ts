import { describe, expect, it } from 'vitest';
import {
  addHours,
  formatDuration,
  formatTimeOnDay,
  formatTimeRange,
  fromPickerValue,
  getLocalDayRange,
  getNextWholeHour,
  toPickerValue,
} from '../../src/lib/dates';

/** A local time in December 2026 (Monday 7 December is the first day used). */
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute);

describe('formatDuration', () => {
  it.each([
    { from: at(7, 9), to: at(7, 17), expected: '8h' },
    { from: at(7, 9), to: at(7, 11, 30), expected: '2h 30m' },
    { from: at(7, 9), to: at(7, 9, 45), expected: '45m' },
    { from: at(7, 8), to: at(11, 18), expected: '4d 10h' },
    { from: at(7, 9), to: at(7, 9), expected: '0m' },
  ])('returns "$expected"', ({ from, to, expected }) => {
    expect(formatDuration(from, to)).toBe(expected);
  });

  it('never returns a negative duration', () => {
    expect(formatDuration(at(7, 10), at(7, 9))).toBe('0m');
  });
});

describe('formatTimeRange', () => {
  it('shows times only for a shift shorter than a day, even across midnight', () => {
    expect(formatTimeRange(at(7, 17), at(8, 1))).toBe('17:00 – 01:00');
  });

  it('adds the weekday for a shift of a day or longer', () => {
    expect(formatTimeRange(at(14, 8), at(18, 18))).toBe('Mon 08:00 – Fri 18:00');
  });
});

describe('formatTimeOnDay', () => {
  it('shows the time alone on the same day', () => {
    expect(formatTimeOnDay(at(7, 17), at(7, 9))).toBe('17:00');
  });

  it('adds the weekday on another day', () => {
    expect(formatTimeOnDay(at(8, 1), at(7, 9))).toBe('Tue 01:00');
  });
});

describe('getNextWholeHour', () => {
  it.each([
    { now: at(7, 14, 20), expected: at(7, 15) },
    { now: at(7, 14), expected: at(7, 15) },
    { now: at(7, 23, 30), expected: at(8, 0) },
  ])('$now → $expected', ({ now, expected }) => {
    expect(getNextWholeHour(now)).toEqual(expected);
  });
});

describe('addHours', () => {
  it('adds hours across midnight', () => {
    expect(addHours(at(7, 20), 8)).toEqual(at(8, 4));
  });
});

describe('getLocalDayRange', () => {
  it('spans the local calendar day', () => {
    const { from, to } = getLocalDayRange(at(7, 14, 20));
    expect(from).toEqual(at(7, 0));
    expect(to).toEqual(new Date(2026, 11, 7, 23, 59, 59, 999));
  });
});

describe('picker values', () => {
  it('converts a date to the picker format and back', () => {
    const date = at(7, 9, 5);
    expect(toPickerValue(date)).toBe('2026-12-07 09:05:00');
    expect(fromPickerValue('2026-12-07 09:05:00')).toEqual(date);
  });
});
